/**
 * シートアクセスの共通処理。
 * 列は必ず「列名」で参照する（列を差し込んでもコードが壊れないように）。
 */

function ss_() {
  return SpreadsheetApp.getActive();
}

function sheet_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('シートが見つかりません: ' + name + '（メニューの「初期セットアップ」を実行してください）');
  return sh;
}

/** ヘッダー行を読み、列名 -> 0始まりインデックス の対応表を返す。 */
function headerMap_(sh) {
  const lastCol = sh.getLastColumn();
  if (lastCol === 0) return {};
  const header = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  const map = {};
  header.forEach(function (h, i) {
    const key = String(h).trim();
    if (key) map[key] = i;
  });
  return map;
}

/**
 * シート全行をオブジェクト配列で返す。
 * 各要素は { 列名: 値, ... , _row: シート上の行番号 }。
 */
function readRows_(name) {
  const sh = sheet_(name);
  const lastRow = sh.getLastRow();
  const lastCol = sh.getLastColumn();
  if (lastRow < 2 || lastCol === 0) return [];

  const header = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  const values = sh.getRange(2, 1, lastRow - 1, lastCol).getValues();

  return values.map(function (row, i) {
    const obj = { _row: i + 2 };
    header.forEach(function (h, c) {
      const key = String(h).trim();
      if (key) obj[key] = row[c];
    });
    return obj;
  }).filter(function (obj) {
    // 完全な空行は除く
    return Object.keys(obj).some(function (k) {
      return k !== '_row' && obj[k] !== '' && obj[k] !== null;
    });
  });
}

/** オブジェクトを 1 行追記する。未指定の列は空のまま。 */
function appendRow_(name, obj) {
  const sh = sheet_(name);
  const map = headerMap_(sh);
  const row = new Array(sh.getLastColumn()).fill('');
  Object.keys(obj).forEach(function (k) {
    if (map[k] !== undefined) row[map[k]] = obj[k];
  });
  sh.appendRow(row);
  return sh.getLastRow();
}

/** 複数行をまとめて追記する（1 行ずつ appendRow するより速い）。 */
function appendRows_(name, objs) {
  if (!objs.length) return;
  const sh = sheet_(name);
  const map = headerMap_(sh);
  const width = sh.getLastColumn();
  const rows = objs.map(function (obj) {
    const row = new Array(width).fill('');
    Object.keys(obj).forEach(function (k) {
      if (map[k] !== undefined) row[map[k]] = obj[k];
    });
    return row;
  });
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, width).setValues(rows);
}

/** 指定行・指定列名のセルを更新する。 */
function setCell_(name, rowIndex, colName, value) {
  const sh = sheet_(name);
  const map = headerMap_(sh);
  if (map[colName] === undefined) throw new Error('列が見つかりません: ' + colName + ' in ' + name);
  sh.getRange(rowIndex, map[colName] + 1).setValue(value);
}

/** 一意な ID を採番する。 */
function newId_(prefix) {
  return prefix + '-' + Utilities.getUuid().slice(0, 8);
}

// ---- 日付ユーティリティ ----------------------------------------------------

/** 値を Date に寄せる。文字列 '2026/08/23' や '2026-08-23 10:00' も受ける。 */
function toDate_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  if (v === '' || v === null || v === undefined) return null;

  const s = String(v).trim();
  const m = s.match(/(\d{4})\s*[\/年-]\s*(\d{1,2})\s*[\/月-]\s*(\d{1,2})/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));

  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

/** 時刻を落として日付だけにする。 */
function dateOnly_(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function today_() {
  return dateOnly_(new Date());
}

function addDays_(d, n) {
  const r = new Date(d.getTime());
  r.setDate(r.getDate() + n);
  return r;
}

/** 日数差（a - b）。両方とも日付のみに丸めて計算する。 */
function diffDays_(a, b) {
  return Math.round((dateOnly_(a).getTime() - dateOnly_(b).getTime()) / 86400000);
}

function fmtDate_(d) {
  if (!d) return '';
  return Utilities.formatDate(toDate_(d), tz_(), 'yyyy/MM/dd');
}

function fmtDateTime_(d) {
  return Utilities.formatDate(d || new Date(), tz_(), 'yyyy/MM/dd HH:mm');
}

function yearMonth_(d) {
  return Utilities.formatDate(toDate_(d), tz_(), 'yyyy-MM');
}

/** 数値化。'8:30' → 8.5、'1,200円' → 1200、'8時間' → 8。 */
function toNumber_(v) {
  if (typeof v === 'number') return v;
  if (v === '' || v === null || v === undefined) return 0;

  const s = String(v).trim();
  const hm = s.match(/^(\d+)\s*[:時]\s*(\d{1,2})/);
  if (hm) return Number(hm[1]) + Number(hm[2]) / 60;

  const n = parseFloat(s.replace(/[,¥円\s]/g, ''));
  return isNaN(n) ? 0 : n;
}

function truthy_(v) {
  if (v === true) return true;
  const s = String(v).trim().toLowerCase();
  return s === 'true' || s === '1' || s === '済' || s === '✓' || s === 'yes';
}
