/**
 * サマリシートの再計算。
 * 年月 × 店舗で「何人が・どれだけ働いたか」を集計する。全行を作り直す。
 */
function rebuildSummary() {
  const works = readRows_(SHEETS.WORK).filter(function (w) { return toDate_(w['勤務日']); });
  const jobs = readRows_(SHEETS.JOBS).filter(function (j) { return toDate_(j['勤務日']); });
  const msgs = readRows_(SHEETS.MSG);

  // 実績ID -> メッセージの送信状況
  const msgByWork = {};
  msgs.forEach(function (m) {
    const k = String(m['実績ID']).trim();
    if (!k) return;
    if (!msgByWork[k]) msgByWork[k] = { total: 0, sent: 0 };
    msgByWork[k].total++;
    if (truthy_(m['送信済'])) msgByWork[k].sent++;
  });

  // 店舗|ワーカー -> 勤務した年月の集合（リピート判定用）
  const historyByWorker = {};
  works.forEach(function (w) {
    if (String(w['ステータス']).trim() !== WORK_STATUS.DONE) return;
    const k = String(w['店舗']).trim() + '|' + String(w['ワーカー名']).trim();
    if (!historyByWorker[k]) historyByWorker[k] = {};
    historyByWorker[k][yearMonth_(w['勤務日'])] = true;
  });

  const buckets = {};
  const bucketOf = function (ym, store) {
    const key = ym + '|' + store;
    if (!buckets[key]) {
      buckets[key] = {
        ym: ym, store: store, jobIds: {}, workers: {}, repeaters: {},
        total: 0, done: 0, canceled: 0, hours: 0, amount: 0,
        msgTotal: 0, msgSent: 0,
      };
    }
    return buckets[key];
  };

  jobs.forEach(function (j) {
    if (String(j['ステータス']).trim() === JOB_STATUS.CANCELED) return;
    bucketOf(yearMonth_(j['勤務日']), String(j['店舗']).trim()).jobIds[String(j['求人ID']).trim()] = true;
  });

  works.forEach(function (w) {
    const ym = yearMonth_(w['勤務日']);
    const store = String(w['店舗']).trim();
    const b = bucketOf(ym, store);
    const status = String(w['ステータス']).trim();
    const worker = String(w['ワーカー名']).trim();

    if (status === WORK_STATUS.CANCELED || status === WORK_STATUS.NOSHOW) {
      b.canceled++;
      return;
    }

    b.total++;
    b.workers[worker] = true;
    if (status === WORK_STATUS.DONE) {
      b.done++;
      b.hours += toNumber_(w['実働時間']);
      b.amount += toNumber_(w['支払額']);

      // 同じ店舗で、この月より前にも勤務していればリピーター
      const hist = historyByWorker[store + '|' + worker] || {};
      const earlier = Object.keys(hist).some(function (m) { return m < ym; });
      if (earlier) b.repeaters[worker] = true;
    }

    const ms = msgByWork[String(w['実績ID']).trim()];
    if (ms) {
      b.msgTotal += ms.total;
      b.msgSent += ms.sent;
    }
  });

  const rows = Object.keys(buckets).sort().reverse().map(function (key) {
    const b = buckets[key];
    const uniq = Object.keys(b.workers).length;
    const rep = Object.keys(b.repeaters).length;
    return [
      b.ym,
      b.store,
      Object.keys(b.jobIds).length,
      b.total,
      uniq,
      b.done,
      b.canceled,
      round2_(b.hours),
      Math.round(b.amount),
      b.hours > 0 ? Math.round(b.amount / b.hours) : '',
      uniq > 0 ? round2_(rep / uniq) : '',
      b.msgTotal > 0 ? round2_(b.msgSent / b.msgTotal) : '',
    ];
  });

  const sh = sheet_(SHEETS.SUMMARY);
  const width = SCHEMA[SHEETS.SUMMARY].length;
  if (sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, width).clearContent();
  }
  if (rows.length) {
    sh.getRange(2, 1, rows.length, width).setValues(rows);
    const map = headerMap_(sh);
    sh.getRange(2, map['リピート率'] + 1, rows.length, 1).setNumberFormat('0.0%');
    sh.getRange(2, map['メッセージ送信率'] + 1, rows.length, 1).setNumberFormat('0.0%');
    sh.getRange(2, map['総支払額'] + 1, rows.length, 1).setNumberFormat('¥#,##0');
    sh.getRange(2, map['平均時給'] + 1, rows.length, 1).setNumberFormat('¥#,##0');
  }

  return rows.length;
}

function round2_(n) {
  return Math.round(n * 100) / 100;
}

/** 直近 1 か月の数字を 1 行のテキストにする（週次通知に使う）。 */
function summaryDigest_() {
  const ym = yearMonth_(new Date());
  const rows = readRows_(SHEETS.SUMMARY).filter(function (r) { return String(r['年月']) === ym; });
  if (!rows.length) return null;

  const lines = rows.map(function (r) {
    return '・' + (r['店舗'] || '(店舗未設定)') + '： 求人' + r['求人数'] + '件 / のべ' + r['のべ人数'] + '人' +
      '（ユニーク' + r['ユニーク人数'] + '人・完了' + r['完了人数'] + '・キャンセル' + r['キャンセル人数'] + '）' +
      ' / ' + r['総実働時間'] + 'h / ¥' + Number(r['総支払額'] || 0).toLocaleString();
  });
  return ym + ' の状況\n' + lines.join('\n');
}
