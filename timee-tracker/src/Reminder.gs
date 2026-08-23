/**
 * リマインド。
 * 求人出稿・URL送付・メッセージ送信は手動で行う前提なので、
 * 「やり忘れていること」を毎朝まとめて通知する。
 */

/** 毎朝のトリガーから呼ぶ本体。 */
function dailyReminder() {
  const sections = [];

  sections.push(section_('未掲載の求人', unpostedJobs_()));
  sections.push(section_('明日の勤務', tomorrowWorks_()));
  sections.push(section_('未送信のメッセージ', pendingMessageLines_()));
  sections.push(section_('実績が未入力', missingResults_()));

  const lines = sections.filter(Boolean).reduce(function (acc, s) { return acc.concat(s); }, []);

  if (!lines.length) {
    console.log('リマインド対象なし');
    return 0;
  }

  const title = fmtDate_(today_()) + ' のやり残し ' + countItems_(lines) + ' 件';
  const body = title + '\n' + lines.join('\n');
  if (alreadyNotifiedToday_('daily', body)) {
    console.log('本日は同一内容を通知済みのためスキップ');
    return 0;
  }

  notify_('daily', title, lines);
  return countItems_(lines);
}

/** 週次サマリ。月曜の朝に今月の数字を流す。 */
function weeklySummary() {
  rebuildSummary();
  const digest = summaryDigest_();
  if (!digest) {
    console.log('サマリ対象データなし');
    return;
  }
  notify_('weekly', '今週のタイミー集計', digest.split('\n'));
}

// ---- 各チェック ------------------------------------------------------------

function section_(heading, lines) {
  if (!lines.length) return null;
  return ['', '■ ' + heading + '（' + lines.length + '）'].concat(lines);
}

function countItems_(lines) {
  return lines.filter(function (l) { return l.indexOf('・') === 0; }).length;
}

/** 勤務日が近いのに掲載 URL が入っていない求人。 */
function unpostedJobs_() {
  const lead = cfgInt_('JOB_POST_LEAD_DAYS');
  const t = today_();

  return readRows_(SHEETS.JOBS).filter(function (j) {
    const d = toDate_(j['勤務日']);
    if (!d) return false;
    if (String(j['ステータス']).trim() === JOB_STATUS.CANCELED) return false;
    if (String(j['掲載URL']).trim()) return false;
    const until = diffDays_(d, t);
    return until >= 0 && until <= lead;
  }).sort(function (a, b) {
    return toDate_(a['勤務日']) - toDate_(b['勤務日']);
  }).map(function (j) {
    const until = diffDays_(toDate_(j['勤務日']), t);
    return '・' + fmtDate_(j['勤務日']) + '（あと' + until + '日） ' +
      (j['店舗'] || '') + ' ' + (j['職種'] || '') + ' ' + (j['募集人数'] || '?') + '名 — まだ掲載していません';
  });
}

/** 明日勤務するワーカーの一覧。前日の最終確認用。 */
function tomorrowWorks_() {
  const tomorrow = addDays_(today_(), 1);
  const byJob = {};

  readRows_(SHEETS.WORK).forEach(function (w) {
    const d = toDate_(w['勤務日']);
    if (!d || diffDays_(d, tomorrow) !== 0) return;
    const status = String(w['ステータス']).trim();
    if (status === WORK_STATUS.CANCELED || status === WORK_STATUS.NOSHOW) return;

    const key = (w['店舗'] || '') + ' ' + (w['求人名'] || '');
    if (!byJob[key]) byJob[key] = [];
    byJob[key].push(String(w['ワーカー名']).trim());
  });

  return Object.keys(byJob).map(function (key) {
    return '・' + key + '： ' + byJob[key].length + '名（' + byJob[key].join('、') + '）';
  });
}

/** 予定日を過ぎた未送信メッセージ。種別ごとにまとめる。 */
function pendingMessageLines_() {
  const pending = pendingMessages_();
  const byType = {};

  pending.forEach(function (m) {
    const type = String(m['種別']).trim();
    if (!byType[type]) byType[type] = [];
    byType[type].push(String(m['ワーカー名']).trim() + '(' + fmtDate_(m['勤務日']) + ')');
  });

  return Object.keys(byType).map(function (type) {
    const names = byType[type];
    const shown = names.slice(0, 10).join('、') + (names.length > 10 ? ' ほか' + (names.length - 10) + '名' : '');
    return '・' + type + ' 未送信 ' + names.length + '件： ' + shown;
  });
}

/** 勤務日を過ぎたのにステータスや実働時間が埋まっていない実績。 */
function missingResults_() {
  const grace = cfgInt_('WORK_RESULT_GRACE_DAYS');
  const t = today_();

  return readRows_(SHEETS.WORK).filter(function (w) {
    const d = toDate_(w['勤務日']);
    if (!d) return false;
    if (diffDays_(t, d) < grace) return false;

    const status = String(w['ステータス']).trim();
    if (status === WORK_STATUS.CANCELED || status === WORK_STATUS.NOSHOW) return false;
    return status !== WORK_STATUS.DONE || !w['実働時間'];
  }).sort(function (a, b) {
    return toDate_(a['勤務日']) - toDate_(b['勤務日']);
  }).slice(0, 20).map(function (w) {
    const reason = String(w['ステータス']).trim() !== WORK_STATUS.DONE ? 'ステータス未確定' : '実働時間が空';
    return '・' + fmtDate_(w['勤務日']) + ' ' + (w['店舗'] || '') + ' ' +
      String(w['ワーカー名']).trim() + ' — ' + reason;
  });
}
