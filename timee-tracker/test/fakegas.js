/**
 * Google Apps Script API の最低限のインメモリ実装。
 * node test/run.js でロジックを検証するためだけのもの（本番では使わない）。
 */
class FakeRange {
  constructor(sheet, r, c, nr, nc) { Object.assign(this, { sheet, r, c, nr, nc }); }
  getValues() {
    const out = [];
    for (let i = 0; i < this.nr; i++) {
      const row = [];
      for (let j = 0; j < this.nc; j++) row.push(this.sheet._get(this.r + i, this.c + j));
      out.push(row);
    }
    return out;
  }
  getValue() { return this.sheet._get(this.r, this.c); }
  setValues(v) { v.forEach((row, i) => row.forEach((cell, j) => this.sheet._set(this.r + i, this.c + j, cell))); return this; }
  setValue(v) { this.sheet._set(this.r, this.c, v); return this; }
  clearContent() { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sheet._set(this.r + i, this.c + j, ''); return this; }
  getColumn() { return this.c; }
  getRow() { return this.r; }
  getSheet() { return this.sheet; }
  setNumberFormat() { return this; } setDataValidation() { return this; }
  insertCheckboxes() { return this; } setFontWeight() { return this; }
  setBackground() { return this; } setVerticalAlignment() { return this; }
}
class FakeSheet {
  constructor(name) { this.name = name; this.grid = []; }
  getName() { return this.name; }
  _get(r, c) { return (this.grid[r - 1] && this.grid[r - 1][c - 1] !== undefined) ? this.grid[r - 1][c - 1] : ''; }
  _set(r, c, v) { while (this.grid.length < r) this.grid.push([]); const row = this.grid[r - 1]; while (row.length < c) row.push(''); row[c - 1] = v; }
  getLastRow() { let last = 0; this.grid.forEach((row, i) => { if (row.some(v => v !== '' && v !== null && v !== undefined)) last = i + 1; }); return last; }
  getLastColumn() { let last = 0; this.grid.forEach(row => { for (let j = row.length - 1; j >= 0; j--) if (row[j] !== '' && row[j] !== null) { last = Math.max(last, j + 1); break; } }); return last; }
  getMaxRows() { return Math.max(this.grid.length, 1000); }
  getRange(r, c, nr, nc) { return new FakeRange(this, r, c, nr === undefined ? 1 : nr, nc === undefined ? 1 : nc); }
  appendRow(values) { const r = this.getLastRow() + 1; values.forEach((v, j) => this._set(r, j + 1, v)); }
  setFrozenRows() {} autoResizeColumns() {}
}
class FakeSS {
  constructor() { this.sheets = []; }
  getSheetByName(n) { return this.sheets.filter(s => s.getName() === n)[0] || null; }
  insertSheet(n) { const s = new FakeSheet(n); this.sheets.push(s); return s; }
  getSpreadsheetTimeZone() { return 'Asia/Tokyo'; }
  setSpreadsheetTimeZone() {}
  toast(...a) { console.log('  [toast]', a[0]); }
  getUrl() { return 'https://example.invalid/sheet'; }
}
const _ss = new FakeSS();
const SpreadsheetApp = { getActive: () => _ss, newDataValidation: () => ({ requireValueInList: () => ({ setAllowInvalid: () => ({ build: () => ({}) }) }) }), getUi: () => ({ alert: () => {}, ButtonSet: { OK: 1 } }) };
const PropertiesService = { getScriptProperties: () => ({ getProperty: () => null }) };
const Utilities = {
  formatDate: (d, tz, fmt) => { const p = n => String(n).padStart(2, '0'); return fmt.replace('yyyy', d.getFullYear()).replace('MM', p(d.getMonth() + 1)).replace('dd', p(d.getDate())).replace('HH', p(d.getHours())).replace('mm', p(d.getMinutes())); },
  getUuid: () => { _uuid++; return ('u' + _uuid).padEnd(8, '0') + '-x'; },
  parseCsv: t => t.trim().split('\n').map(l => l.split(',')),
};
let _uuid = 0;
const NOTIFIED = [];
const MailApp = { sendEmail: o => NOTIFIED.push(o) };
const UrlFetchApp = { fetch: () => ({ getResponseCode: () => 200, getContentText: () => 'ok' }) };
const GmailApp = { search: () => [] };
const DriveApp = { getFolderById: () => { throw new Error('not used'); } };
const ScriptApp = { getProjectTriggers: () => [], newTrigger: () => ({}), WeekDay: { MONDAY: 1 } };
