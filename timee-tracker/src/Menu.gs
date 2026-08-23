/**
 * スプレッドシート上部のカスタムメニュー。
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('タイミー')
    .addItem('初期セットアップ', 'setupSpreadsheet')
    .addSeparator()
    .addItem('今すぐ取込（Gmail + CSV）', 'menuImportAll')
    .addItem('メッセージ予定を再生成', 'menuSyncMessages')
    .addItem('サマリを再計算', 'menuRebuildSummary')
    .addSeparator()
    .addItem('リマインドを今すぐ送る', 'menuRunReminder')
    .addItem('週次サマリを今すぐ送る', 'weeklySummary')
    .addSeparator()
    .addItem('自動実行トリガーを設置', 'installTriggers')
    .addItem('自動実行トリガーを解除', 'removeTriggers')
    .addItem('サンプルデータを入れる', 'insertSampleData')
    .addToUi();
}

function menuImportAll() {
  const msg = importAll();
  SpreadsheetApp.getUi().alert('取込結果', msg, SpreadsheetApp.getUi().ButtonSet.OK);
}

function menuSyncMessages() {
  const n = syncMessagePlan();
  SpreadsheetApp.getActive().toast(n + ' 件のメッセージ予定を追加しました', 'Timee Tracker', 5);
}

function menuRebuildSummary() {
  const n = rebuildSummary();
  SpreadsheetApp.getActive().toast('サマリ ' + n + ' 行を再計算しました', 'Timee Tracker', 5);
}

function menuRunReminder() {
  const n = dailyReminder();
  SpreadsheetApp.getActive().toast(
    n > 0 ? n + ' 件のやり残しを通知しました' : 'やり残しはありません（または本日通知済み）',
    'Timee Tracker', 5);
}
