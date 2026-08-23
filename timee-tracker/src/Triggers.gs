/**
 * トリガーの設置。メニューから 1 回実行すれば、あとは自動で回る。
 */
function installTriggers() {
  removeTriggers();

  // 6 時間おきに取込（Gmail + Drive の CSV）
  ScriptApp.newTrigger('importAll').timeBased().everyHours(6).create();

  // 毎朝 8 時台にやり残しリマインド
  ScriptApp.newTrigger('dailyReminder').timeBased().everyDays(1).atHour(8).create();

  // 月曜の 9 時台に週次サマリ
  ScriptApp.newTrigger('weeklySummary').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(9).create();

  SpreadsheetApp.getActive().toast('トリガーを設置しました（取込6時間毎 / リマインド毎朝8時 / サマリ月曜9時）', 'Timee Tracker', 8);
}

function removeTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    // 単純トリガーの onEdit はプロジェクトトリガーには出てこないので消える心配はない
    ScriptApp.deleteTrigger(t);
  });
}

/** Gmail と Drive の両方から取り込む。片方が失敗しても続行する。 */
function importAll() {
  const results = [];

  try {
    const g = importFromGmail();
    results.push('Gmail: 取込' + g.imported + ' / 対象外' + g.skipped + ' / 失敗' + g.failed);
  } catch (e) {
    results.push('Gmail: エラー ' + e.message);
    console.error(e);
  }

  try {
    const c = importFromDrive();
    results.push('CSV: ' + c.files + 'ファイル / 取込' + c.imported + ' / スキップ' + c.skipped);
  } catch (e) {
    results.push('CSV: エラー ' + e.message);
    console.error(e);
  }

  console.log(results.join('\n'));
  return results.join('\n');
}
