/**
 * 初期セットアップ。
 * スプレッドシートに必要なシートを作り、ヘッダー・入力規則・書式を整える。
 * 既存シートがある場合は、足りない列だけを右端に追加する（データは消さない）。
 */
function setupSpreadsheet() {
  const ss = ss_();

  Object.keys(SCHEMA).forEach(function (name) {
    const wanted = SCHEMA[name];
    let sh = ss.getSheetByName(name);

    if (!sh) {
      sh = ss.insertSheet(name);
      sh.getRange(1, 1, 1, wanted.length).setValues([wanted]);
    } else {
      const map = headerMap_(sh);
      const missing = wanted.filter(function (c) { return map[c] === undefined; });
      if (missing.length) {
        sh.getRange(1, sh.getLastColumn() + 1, 1, missing.length).setValues([missing]);
      }
    }

    const width = sh.getLastColumn();
    sh.getRange(1, 1, 1, width)
      .setFontWeight('bold')
      .setBackground('#f1f3f4')
      .setVerticalAlignment('middle');
    sh.setFrozenRows(1);
  });

  applyValidations_();
  autosizeAll_();
  ss.setSpreadsheetTimeZone('Asia/Tokyo');

  SpreadsheetApp.getActive().toast('セットアップ完了', 'Timee Tracker', 5);
}

function applyValidations_() {
  const jobs = sheet_(SHEETS.JOBS);
  const jobsMap = headerMap_(jobs);
  setListValidation_(jobs, jobsMap['ステータス'], Object.keys(JOB_STATUS).map(function (k) { return JOB_STATUS[k]; }));

  const work = sheet_(SHEETS.WORK);
  const workMap = headerMap_(work);
  setListValidation_(work, workMap['ステータス'], Object.keys(WORK_STATUS).map(function (k) { return WORK_STATUS[k]; }));

  const msg = sheet_(SHEETS.MSG);
  const msgMap = headerMap_(msg);
  setListValidation_(msg, msgMap['種別'], MESSAGE_PLAN.map(function (p) { return p.type; }));

  // 「送信済」はチェックボックスにして、手で 1 クリックで潰せるようにする
  if (msgMap['送信済'] !== undefined) {
    msg.getRange(2, msgMap['送信済'] + 1, Math.max(msg.getMaxRows() - 1, 1), 1)
      .insertCheckboxes();
  }
}

function setListValidation_(sh, colIndex, values) {
  if (colIndex === undefined) return;
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(values, true)
    .setAllowInvalid(true)
    .build();
  sh.getRange(2, colIndex + 1, Math.max(sh.getMaxRows() - 1, 1), 1).setDataValidation(rule);
}

function autosizeAll_() {
  Object.keys(SCHEMA).forEach(function (name) {
    const sh = ss_().getSheetByName(name);
    if (sh && sh.getLastColumn() > 0) sh.autoResizeColumns(1, sh.getLastColumn());
  });
}

/**
 * 動作確認用のサンプル行を入れる。
 * 求人 1 件と、それにマッチしたワーカー 2 名。実行後にリマインドを試すと挙動が見える。
 */
function insertSampleData() {
  const jobId = newId_('JOB');
  const workDate = addDays_(today_(), 3);

  appendRow_(SHEETS.JOBS, {
    '求人ID': jobId,
    '店舗': 'サンプル店',
    '職種': 'ホール',
    '勤務日': workDate,
    '開始': '10:00',
    '終了': '18:00',
    '募集人数': 2,
    '時給': 1200,
    '掲載URL': '',
    '掲載日': '',
    'ステータス': JOB_STATUS.PLANNED,
    'メモ': 'サンプル。不要になったら行ごと削除してください',
  });

  ['サンプル太郎', 'サンプル花子'].forEach(function (worker) {
    upsertWorkRecord_({
      jobId: jobId,
      workDate: workDate,
      store: 'サンプル店',
      jobTitle: 'ホール',
      worker: worker,
      status: WORK_STATUS.MATCHED,
      hours: '',
      amount: '',
      source: 'サンプル',
    });
  });

  syncMessagePlan();
  SpreadsheetApp.getActive().toast('サンプルデータを投入しました', 'Timee Tracker', 5);
}
