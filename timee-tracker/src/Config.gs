/**
 * 設定値。
 *
 * 本番の値（Webhook URL や Drive フォルダ ID など）はコードに直書きせず、
 * スクリプトプロパティ（プロジェクトの設定 > スクリプト プロパティ）に入れる。
 * ここに書いてあるのは「プロパティが未設定のときのデフォルト」。
 */
const DEFAULTS = {
  // 通知先。両方設定すれば両方に飛ぶ。空なら実行ログのみ。
  SLACK_WEBHOOK_URL: '',
  NOTIFY_EMAIL: '',

  // タイミー管理画面からダウンロードした CSV を置く Google Drive フォルダ ID。
  // フォルダ URL の /folders/ 以降の文字列。
  DRIVE_FOLDER_ID: '',

  // Gmail 取込の検索クエリ。ラベルを付けて運用するなら 'label:timee newer_than:14d' など。
  GMAIL_QUERY: 'from:(timee.co.jp) newer_than:14d',

  // 求人の掲載忘れを何日前から催促するか
  JOB_POST_LEAD_DAYS: '7',

  // 勤務実績（実働時間）の入力を勤務日の何日後まで待つか
  WORK_RESULT_GRACE_DAYS: '2',
};

const SHEETS = {
  JOBS: '求人',
  WORK: 'ワーカー実績',
  MSG: 'メッセージログ',
  SUMMARY: 'サマリ',
  NOTIFY_LOG: '通知ログ',
  IMPORT_LOG: '取込履歴',
  IMPORT_ERR: '取込エラー',
};

/** 各シートの列定義。Setup がこの通りにヘッダーを作り、コードは列名で参照する。 */
const SCHEMA = {
  [SHEETS.JOBS]: [
    '求人ID', '店舗', '職種', '勤務日', '開始', '終了',
    '募集人数', '時給', '掲載URL', '掲載日', 'ステータス', 'メモ',
  ],
  [SHEETS.WORK]: [
    '実績ID', '求人ID', '勤務日', '店舗', '求人名', 'ワーカー名',
    'ステータス', '実働時間', '支払額', '取込元', '取込日時', 'メモ',
  ],
  [SHEETS.MSG]: [
    'メッセージID', '実績ID', '求人ID', '勤務日', 'ワーカー名',
    '種別', '予定日', '送信済', '送信日', 'メモ',
  ],
  [SHEETS.SUMMARY]: [
    '年月', '店舗', '求人数', 'のべ人数', 'ユニーク人数', '完了人数', 'キャンセル人数',
    '総実働時間', '総支払額', '平均時給', 'リピート率', 'メッセージ送信率',
  ],
  [SHEETS.NOTIFY_LOG]: ['日時', 'ルール', '件数', '本文', '送信先', '結果'],
  [SHEETS.IMPORT_LOG]: ['日時', '種別', 'ファイル名/件名', 'ID', '取込件数', 'スキップ件数'],
  [SHEETS.IMPORT_ERR]: ['日時', '種別', '元データ', '理由'],
};

/** 求人ステータス */
const JOB_STATUS = { PLANNED: '予定', POSTED: '掲載中', CLOSED: '終了', CANCELED: '中止' };

/** ワーカー実績ステータス */
const WORK_STATUS = {
  MATCHED: 'マッチ',
  DONE: '完了',
  CANCELED: 'キャンセル',
  NOSHOW: '欠勤',
};

/**
 * メッセージの送信計画。
 * ワーカー実績が増えた／完了になったタイミングで、この定義に沿って
 * メッセージログに「予定行」を自動生成する。offset は勤務日からの日数。
 */
const MESSAGE_PLAN = [
  { type: 'URL送付', on: WORK_STATUS.MATCHED, offsetDays: -3 },
  { type: '事前案内', on: WORK_STATUS.MATCHED, offsetDays: -1 },
  { type: 'お礼', on: WORK_STATUS.DONE, offsetDays: 0 },
  { type: 'リピート打診', on: WORK_STATUS.DONE, offsetDays: 7 },
];

/**
 * CSV の列名ゆらぎ吸収表。
 * タイミーの CSV は種類・時期で列名が変わるので、実物を見て追記していく。
 */
const CSV_ALIASES = {
  worker: ['ワーカー名', 'ワーカー', '氏名', '名前', 'お名前'],
  workDate: ['勤務日', '就業日', '日付', '開始日時', '勤務開始日時', '就業開始日時'],
  jobTitle: ['求人名', '募集タイトル', 'お仕事名', '募集名', 'タイトル'],
  store: ['店舗名', '事業所名', '拠点名', '店舗', '事業所'],
  hours: ['実働時間', '勤務時間', '就業時間', '労働時間'],
  amount: ['支払額', '支払金額', '報酬額', '金額', '合計金額'],
  status: ['ステータス', '状態', '勤務状況'],
  jobId: ['求人ID', '募集ID', 'お仕事ID'],
};

/**
 * Gmail 取込の抽出ルール。
 * タイミーの通知メールは文面が変わるため、実際に届くメールを見て正規表現を調整すること。
 * マッチしなかったメールは「取込エラー」シートに本文の先頭が残るので、そこを見て直す。
 */
const GMAIL_RULES = [
  {
    name: 'マッチング成立',
    subject: /(マッチ|応募|確定)/,
    status: WORK_STATUS.MATCHED,
  },
  {
    name: '勤務完了',
    subject: /(勤務(が)?完了|就業(が)?完了|お仕事(が)?終了)/,
    status: WORK_STATUS.DONE,
  },
  {
    name: 'キャンセル',
    subject: /(キャンセル|取消)/,
    status: WORK_STATUS.CANCELED,
  },
];

/** 本文から値を拾う正規表現。ラベル付きの行を想定。 */
const GMAIL_FIELD_PATTERNS = {
  worker: [/(?:ワーカー名|ワーカー|お名前|氏名)\s*[:：]\s*(.+)/],
  jobTitle: [/(?:求人名|募集タイトル|お仕事名|募集名)\s*[:：]\s*(.+)/],
  store: [/(?:店舗名|事業所名|拠点名)\s*[:：]\s*(.+)/],
  workDate: [
    /(?:勤務日|就業日|勤務日時|就業日時)\s*[:：]\s*(.+)/,
    /(\d{4})[\/年-](\d{1,2})[\/月-](\d{1,2})日?/,
  ],
};

/** スクリプトプロパティ優先で設定値を読む。 */
function cfg_(key) {
  const v = PropertiesService.getScriptProperties().getProperty(key);
  if (v !== null && v !== '') return v;
  return DEFAULTS[key] !== undefined ? DEFAULTS[key] : '';
}

function cfgInt_(key) {
  const n = parseInt(cfg_(key), 10);
  return isNaN(n) ? 0 : n;
}

function tz_() {
  return SpreadsheetApp.getActive().getSpreadsheetTimeZone() || 'Asia/Tokyo';
}
