/**
 * ロジックの回帰テスト。
 *   cd timee-tracker && node test/run.js
 *
 * Apps Script のランタイムは test/fakegas.js で差し替えているので、
 * Google アカウントなしでも取込〜集計〜リマインドの一連を検証できる。
 */
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'src');
const ORDER = [
  'Config', 'Sheets', 'Work', 'Messages', 'Setup',
  'Summary', 'Notify', 'Reminder', 'CsvImport', 'GmailImport',
];

const runtime = fs.readFileSync(path.join(__dirname, 'fakegas.js'), 'utf8');
const source = ORDER.map(function (f) {
  return fs.readFileSync(path.join(SRC, f + '.gs'), 'utf8');
}).join('\n');

let failures = 0;
function eq(actual, expected, label) {
  const ok = String(actual) === String(expected);
  if (!ok) failures++;
  console.log((ok ? 'ok  ' : 'FAIL') + '  ' + label + '  => ' + actual + (ok ? '' : '  (期待: ' + expected + ')'));
}

const TESTS = `
// ---- 値のパース ----------------------------------------------------------
eq(fmtDate_(toDate_('2026/08/23')), '2026/08/23', 'toDate: スラッシュ区切り');
eq(fmtDate_(toDate_('2026年8月3日')), '2026/08/03', 'toDate: 日本語表記');
eq(fmtDate_(toDate_('2026-08-23 10:30')), '2026/08/23', 'toDate: 日時から日付だけ');
eq(toDate_(''), 'null', 'toDate: 空文字は null');
eq(toNumber_('8:30'), 8.5, 'toNumber: 時刻を小数時間に');
eq(toNumber_('8時間'), 8, 'toNumber: 時間表記');
eq(toNumber_('12,000円'), 12000, 'toNumber: 金額');
eq(diffDays_(new Date(2026,7,25), new Date(2026,7,23)), 2, 'diffDays');
eq(yearMonth_(new Date(2026,7,23)), '2026-08', 'yearMonth');

// ---- CSV のヘッダー検出 ---------------------------------------------------
const table = [
  ['タイミー 就業予定表'],
  ['店舗名','求人名','勤務開始日時','ワーカー名','実働時間','支払金額'],
  ['渋谷店','ホール','2026/08/25 10:00','山田太郎','7:30','9000'],
];
const h = findHeaderRow_(table);
eq(h.index, 1, 'CSV: 説明行を飛ばしてヘッダーを特定');
eq(h.map.worker, 3, 'CSV: ワーカー名の列位置');
eq(h.map.amount, 5, 'CSV: 金額の列位置');
eq(findHeaderRow_([['ID','値'],['1','2']]).index, -1, 'CSV: 判別できなければ -1');
eq(normalizeStatus_('', '7:30'), '完了', 'CSV: 実働時間があれば完了とみなす');
eq(normalizeStatus_('キャンセル', ''), 'キャンセル', 'CSV: キャンセル判定');
eq(normalizeStatus_('', ''), 'マッチ', 'CSV: 既定はマッチ');

// ---- メール本文の抽出 -----------------------------------------------------
const mail = 'いつもありがとうございます。\\n求人名： ホールスタッフ\\n店舗名： 渋谷店\\nワーカー名： 佐藤花子\\n勤務日： 2026/08/25\\n';
const f = extractFields_(mail, 'マッチングが成立しました');
eq(f.worker, '佐藤花子', 'メール: ワーカー名');
eq(f.jobTitle, 'ホールスタッフ', 'メール: 求人名');
eq(fmtDate_(f.workDate), '2026/08/25', 'メール: 勤務日');
const f2 = extractFields_('2026年8月26日のお仕事にマッチしました\\nお名前：鈴木一郎', '');
eq(f2.worker, '鈴木一郎', 'メール: ラベルのゆらぎ（お名前）');
eq(fmtDate_(f2.workDate), '2026/08/26', 'メール: 本文中の日付を拾う');

// ---- 取込〜集計〜リマインドの通し ------------------------------------------
setupSpreadsheet();
eq(readRows_(SHEETS.JOBS).length, 0, 'セットアップ直後は空');

const workDate = addDays_(today_(), 3);
const jobId = newId_('JOB');
appendRow_(SHEETS.JOBS, {'求人ID':jobId,'店舗':'渋谷店','職種':'ホール','勤務日':workDate,'募集人数':2,'時給':1200,'掲載URL':'','ステータス':JOB_STATUS.PLANNED});
resetIndexes_();

const base = {jobId:jobId, workDate:workDate, store:'渋谷店', jobTitle:'ホール', source:'test'};
eq(upsertWorkRecord_(Object.assign({}, base, {worker:'山田太郎', status:WORK_STATUS.MATCHED})), 'inserted', '実績: 新規登録');
eq(upsertWorkRecord_(Object.assign({}, base, {worker:'山田太郎', status:WORK_STATUS.MATCHED})), 'skipped', '実績: 同一データは重複しない');
upsertWorkRecord_(Object.assign({}, base, {worker:'佐藤花子', status:WORK_STATUS.MATCHED}));
eq(readRows_(SHEETS.WORK).length, 2, '実績: 2件');

eq(syncMessagePlan(), 4, 'メッセージ: マッチ段階は 2人 x 2種別');
eq(syncMessagePlan(), 0, 'メッセージ: 再実行しても重複しない');

eq(upsertWorkRecord_(Object.assign({}, base, {worker:'山田太郎', status:WORK_STATUS.DONE, hours:'7:30', amount:'9000'})), 'updated', '実績: 完了で実働時間が入る');
eq(upsertWorkRecord_(Object.assign({}, base, {worker:'山田太郎', status:WORK_STATUS.MATCHED})), 'skipped', '実績: ステータスは後戻りしない');
eq(syncMessagePlan(), 2, 'メッセージ: 完了で お礼+リピート打診 が増える');

eq(upsertWorkRecord_({workDate:workDate, store:'渋谷店', jobTitle:'ホール', worker:'鈴木一郎', status:WORK_STATUS.MATCHED, source:'csv'}), 'inserted', '実績: 求人ID無しでも登録できる');
eq(readRows_(SHEETS.JOBS).length, 1, '求人: 既存に寄るので自動増殖しない');

rebuildSummary();
const s = readRows_(SHEETS.SUMMARY)[0];
eq(s['店舗'], '渋谷店', 'サマリ: 店舗');
eq(s['求人数'], 1, 'サマリ: 求人数');
eq(s['のべ人数'], 3, 'サマリ: のべ人数');
eq(s['完了人数'], 1, 'サマリ: 完了人数');
eq(s['総実働時間'], 7.5, 'サマリ: 総実働時間');
eq(s['総支払額'], 9000, 'サマリ: 総支払額');
eq(s['平均時給'], 1200, 'サマリ: 平均時給');

eq(dailyReminder() > 0, true, 'リマインド: 未掲載と未送信を検知して通知');
eq(dailyReminder(), 0, 'リマインド: 同一内容は当日再送しない');
console.log('\\n--- 実際に飛ぶ通知本文 ---\\n' + readRows_(SHEETS.NOTIFY_LOG)[0]['本文'] + '\\n--------------------------');
`;

eval(runtime + source + TESTS);

console.log('\n' + (failures ? failures + ' 件失敗' : 'すべて成功'));
process.exit(failures ? 1 : 0);
