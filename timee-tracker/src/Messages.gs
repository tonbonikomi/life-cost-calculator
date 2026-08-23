/**
 * メッセージログの管理。
 *
 * 送信そのものはタイミー管理画面から手動で行う前提。ここでやるのは
 * 「誰に・いつ・どの種別を送る予定か」の行を先に作っておくことだけ。
 * 送ったら「送信済」のチェックを入れる（送信日は onEdit で自動記入）。
 */

/**
 * ワーカー実績を見て、足りないメッセージ予定行を作る。
 * 何度実行しても重複しない（実績ID + 種別 で一意）。
 */
function syncMessagePlan() {
  const works = readRows_(SHEETS.WORK);
  const existing = {};
  readRows_(SHEETS.MSG).forEach(function (m) {
    existing[String(m['実績ID']).trim() + '|' + String(m['種別']).trim()] = true;
  });

  const toAdd = [];

  works.forEach(function (w) {
    const workDate = toDate_(w['勤務日']);
    if (!workDate) return;

    const status = String(w['ステータス']).trim();
    // キャンセル・欠勤には案内もお礼も不要
    if (status === WORK_STATUS.CANCELED || status === WORK_STATUS.NOSHOW) return;

    MESSAGE_PLAN.forEach(function (plan) {
      // 「完了」時のみ作るものは、まだマッチ段階なら作らない
      if (plan.on === WORK_STATUS.DONE && status !== WORK_STATUS.DONE) return;

      const key = String(w['実績ID']).trim() + '|' + plan.type;
      if (existing[key]) return;
      existing[key] = true;

      toAdd.push({
        'メッセージID': newId_('M'),
        '実績ID': w['実績ID'],
        '求人ID': w['求人ID'],
        '勤務日': workDate,
        'ワーカー名': w['ワーカー名'],
        '種別': plan.type,
        '予定日': addDays_(workDate, plan.offsetDays),
        '送信済': false,
        '送信日': '',
        'メモ': '',
      });
    });
  });

  if (toAdd.length) {
    // 予定日順に並べておくと、シートを上から潰していける
    toAdd.sort(function (a, b) { return a['予定日'] - b['予定日']; });
    appendRows_(SHEETS.MSG, toAdd);
  }

  return toAdd.length;
}

/**
 * 「送信済」にチェックが入ったら送信日を自動で埋める。
 * （インストーラブルトリガーではなく単純トリガーで足りる）
 */
function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const sh = e.range.getSheet();
    if (sh.getName() !== SHEETS.MSG) return;

    const map = headerMap_(sh);
    if (map['送信済'] === undefined || e.range.getColumn() !== map['送信済'] + 1) return;
    if (e.range.getRow() < 2) return;

    const sentCol = map['送信日'] + 1;
    const cell = sh.getRange(e.range.getRow(), sentCol);
    if (truthy_(e.range.getValue())) {
      if (!cell.getValue()) cell.setValue(new Date());
    } else {
      cell.clearContent();
    }
  } catch (err) {
    // 単純トリガー内で例外を投げるとユーザーにダイアログが出るので握りつぶす
    console.error(err);
  }
}

/** 未送信のメッセージ予定を返す（予定日が今日以前のもの）。 */
function pendingMessages_(asOf) {
  const limit = asOf || today_();
  return readRows_(SHEETS.MSG).filter(function (m) {
    if (truthy_(m['送信済'])) return false;
    const due = toDate_(m['予定日']);
    return due && diffDays_(limit, due) >= 0;
  });
}
