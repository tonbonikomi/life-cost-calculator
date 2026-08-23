/**
 * タイミー管理画面からダウンロードした CSV の取込。
 *
 * 運用：管理画面で「就業予定表」「労働者名簿」「利用明細」などを CSV でダウンロードし、
 * DRIVE_FOLDER_ID で指定した Google Drive フォルダに放り込むだけ。
 * 取込済みのファイルは _取込済 サブフォルダへ移動するので、二重取込は起きない。
 */

const PROCESSED_FOLDER_NAME = '_取込済';

function importFromDrive() {
  const folderId = cfg_('DRIVE_FOLDER_ID');
  if (!folderId) {
    throw new Error('DRIVE_FOLDER_ID が未設定です。スクリプトプロパティに Drive フォルダ ID を設定してください。');
  }

  const folder = DriveApp.getFolderById(folderId);
  const done = getOrCreateChildFolder_(folder, PROCESSED_FOLDER_NAME);
  const seen = importedFileIds_();

  resetIndexes_();

  let files = folder.getFiles();
  let totalIn = 0;
  let totalSkip = 0;
  let fileCount = 0;

  while (files.hasNext()) {
    const file = files.next();
    const name = file.getName();
    if (!/\.csv$/i.test(name)) continue;
    if (seen[file.getId()]) continue;

    const result = importCsvFile_(file);
    totalIn += result.inserted + result.updated;
    totalSkip += result.skipped;
    fileCount++;

    appendRow_(SHEETS.IMPORT_LOG, {
      '日時': new Date(),
      '種別': 'CSV',
      'ファイル名/件名': name,
      'ID': file.getId(),
      '取込件数': result.inserted + result.updated,
      'スキップ件数': result.skipped,
    });

    // 取込済みフォルダへ移す（Drive の同一ファイルを別フォルダに付け替える）
    done.addFile(file);
    folder.removeFile(file);
  }

  const added = syncMessagePlan();
  rebuildSummary();

  return { files: fileCount, imported: totalIn, skipped: totalSkip, messagesPlanned: added };
}

function getOrCreateChildFolder_(parent, name) {
  const it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function importedFileIds_() {
  const map = {};
  readRows_(SHEETS.IMPORT_LOG).forEach(function (r) {
    if (r['種別'] === 'CSV' && r['ID']) map[String(r['ID']).trim()] = true;
  });
  return map;
}

function importCsvFile_(file) {
  const text = decodeCsv_(file.getBlob());
  const table = Utilities.parseCsv(text);
  const result = { inserted: 0, updated: 0, skipped: 0 };

  const head = findHeaderRow_(table);
  if (head.index < 0) {
    appendRow_(SHEETS.IMPORT_ERR, {
      '日時': new Date(),
      '種別': 'CSV',
      '元データ': file.getName() + ' / ' + (table[0] || []).join(','),
      '理由': 'ヘッダー行を特定できませんでした。CSV_ALIASES に列名を追加してください',
    });
    return result;
  }

  for (let i = head.index + 1; i < table.length; i++) {
    const row = table[i];
    if (!row.join('').trim()) continue;

    const get = function (field) {
      const c = head.map[field];
      return c === undefined ? '' : String(row[c] || '').trim();
    };

    const workDate = toDate_(get('workDate'));
    const worker = get('worker');
    if (!workDate || !worker) {
      result.skipped++;
      if (row.join('').trim()) {
        appendRow_(SHEETS.IMPORT_ERR, {
          '日時': new Date(),
          '種別': 'CSV',
          '元データ': file.getName() + ' 行' + (i + 1) + ': ' + row.join(',').slice(0, 300),
          '理由': '勤務日またはワーカー名を取得できませんでした',
        });
      }
      continue;
    }

    const hours = get('hours');
    const r = upsertWorkRecord_({
      jobId: get('jobId'),
      workDate: workDate,
      store: get('store'),
      jobTitle: get('jobTitle'),
      worker: worker,
      status: normalizeStatus_(get('status'), hours),
      hours: hours,
      amount: get('amount'),
      source: 'CSV:' + file.getName(),
    });
    result[r === 'inserted' ? 'inserted' : r === 'updated' ? 'updated' : 'skipped']++;
  }

  return result;
}

/** UTF-8 で読んで文字化けするようなら Shift_JIS で読み直す。 */
function decodeCsv_(blob) {
  let text = blob.getDataAsString('UTF-8');
  if (text.indexOf('�') >= 0) {
    text = blob.getDataAsString('Shift_JIS');
  }
  return text.replace(/^﻿/, '');
}

/**
 * 先頭数行を見て、CSV_ALIASES に一番よく当たる行をヘッダーとみなす。
 * タイミーの CSV は上部に説明行が入ることがあるため。
 */
function findHeaderRow_(table) {
  let best = { index: -1, map: {}, hits: 0 };

  const limit = Math.min(table.length, 10);
  for (let i = 0; i < limit; i++) {
    const map = {};
    let hits = 0;

    table[i].forEach(function (cell, c) {
      const label = String(cell).trim();
      if (!label) return;
      Object.keys(CSV_ALIASES).forEach(function (field) {
        if (map[field] !== undefined) return;
        const matched = CSV_ALIASES[field].some(function (alias) {
          return label === alias || label.indexOf(alias) >= 0;
        });
        if (matched) {
          map[field] = c;
          hits++;
        }
      });
    });

    if (hits > best.hits) best = { index: i, map: map, hits: hits };
  }

  // ワーカー名と勤務日の両方が取れないと実績として使えない
  if (best.map.worker === undefined || best.map.workDate === undefined) {
    return { index: -1, map: {}, hits: 0 };
  }
  return best;
}

function normalizeStatus_(raw, hours) {
  const s = String(raw || '').trim();
  if (/キャンセル|取消/.test(s)) return WORK_STATUS.CANCELED;
  if (/欠勤|バックレ|無断/.test(s)) return WORK_STATUS.NOSHOW;
  if (/完了|終了|確定/.test(s)) return WORK_STATUS.DONE;
  // ステータス列が無い CSV でも、実働時間が入っていれば勤務済みとみなす
  if (toNumber_(hours) > 0) return WORK_STATUS.DONE;
  return WORK_STATUS.MATCHED;
}
