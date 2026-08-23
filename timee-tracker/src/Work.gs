/**
 * ワーカー実績の登録（重複排除つき）。
 * Gmail 取込・CSV 取込の両方からここを通す。
 */

// 1 回の取込処理の間だけ使うインデックス。resetIndexes_() で破棄する。
let _workIndex = null;
let _jobIndex = null;

function resetIndexes_() {
  _workIndex = null;
  _jobIndex = null;
}

function workKey_(workDate, worker, jobId) {
  return [fmtDate_(workDate), String(worker).trim(), String(jobId || '').trim()].join('|');
}

function workIndex_() {
  if (_workIndex) return _workIndex;
  _workIndex = {};
  readRows_(SHEETS.WORK).forEach(function (r) {
    _workIndex[workKey_(r['勤務日'], r['ワーカー名'], r['求人ID'])] = r;
  });
  return _workIndex;
}

function jobIndex_() {
  if (_jobIndex) return _jobIndex;
  _jobIndex = {};
  readRows_(SHEETS.JOBS).forEach(function (r) {
    const key = [fmtDate_(r['勤務日']), String(r['店舗']).trim(), String(r['職種']).trim()].join('|');
    _jobIndex[key] = r;
    _jobIndex['id:' + String(r['求人ID']).trim()] = r;
  });
  return _jobIndex;
}

/**
 * 勤務日・店舗・職種から求人 ID を引く。見つからなければ求人行を自動生成する。
 * （CSV やメールに求人 ID が入っていないケースを吸収するため）
 */
function resolveJobId_(info) {
  const idx = jobIndex_();
  if (info.jobId && idx['id:' + String(info.jobId).trim()]) return String(info.jobId).trim();

  const store = String(info.store || '').trim();
  const title = String(info.jobTitle || '').trim();
  const key = [fmtDate_(info.workDate), store, title].join('|');
  if (idx[key]) return String(idx[key]['求人ID']).trim();

  // 店舗だけ一致する同日の求人があればそれに寄せる（職種の表記ゆれ対策）
  const sameDay = Object.keys(idx).filter(function (k) {
    return k.indexOf(fmtDate_(info.workDate) + '|' + store + '|') === 0;
  });
  if (store && sameDay.length === 1) return String(idx[sameDay[0]]['求人ID']).trim();

  const jobId = info.jobId ? String(info.jobId).trim() : newId_('JOB');
  const row = {
    '求人ID': jobId,
    '店舗': store,
    '職種': title,
    '勤務日': toDate_(info.workDate),
    '募集人数': '',
    '時給': '',
    'ステータス': JOB_STATUS.POSTED,
    'メモ': '取込時に自動作成',
  };
  appendRow_(SHEETS.JOBS, row);
  idx[[fmtDate_(info.workDate), store, title].join('|')] = row;
  idx['id:' + jobId] = row;
  return jobId;
}

/**
 * ワーカー実績を登録／更新する。
 * @return {'inserted'|'updated'|'skipped'}
 */
function upsertWorkRecord_(info) {
  const workDate = toDate_(info.workDate);
  const worker = String(info.worker || '').trim();
  if (!workDate || !worker) return 'skipped';

  const jobId = resolveJobId_(info);
  const key = workKey_(workDate, worker, jobId);
  const idx = workIndex_();
  const existing = idx[key];

  if (!existing) {
    const row = {
      '実績ID': newId_('W'),
      '求人ID': jobId,
      '勤務日': workDate,
      '店舗': info.store || '',
      '求人名': info.jobTitle || '',
      'ワーカー名': worker,
      'ステータス': info.status || WORK_STATUS.MATCHED,
      '実働時間': info.hours === '' || info.hours === undefined ? '' : toNumber_(info.hours),
      '支払額': info.amount === '' || info.amount === undefined ? '' : toNumber_(info.amount),
      '取込元': info.source || '',
      '取込日時': new Date(),
      'メモ': '',
    };
    // 追記した行番号を控えておく。同じ実行内で後から更新が来ても setCell_ できるように。
    row._row = appendRow_(SHEETS.WORK, row);
    idx[key] = row;
    return 'inserted';
  }

  // 既存行は「情報が増えるときだけ」上書きする。手入力を消さないため。
  let changed = false;

  if (info.status && statusRank_(info.status) > statusRank_(existing['ステータス'])) {
    setCell_(SHEETS.WORK, existing._row, 'ステータス', info.status);
    existing['ステータス'] = info.status;
    changed = true;
  }
  if (info.hours !== '' && info.hours !== undefined && !existing['実働時間']) {
    const h = toNumber_(info.hours);
    setCell_(SHEETS.WORK, existing._row, '実働時間', h);
    existing['実働時間'] = h;
    changed = true;
  }
  if (info.amount !== '' && info.amount !== undefined && !existing['支払額']) {
    const a = toNumber_(info.amount);
    setCell_(SHEETS.WORK, existing._row, '支払額', a);
    existing['支払額'] = a;
    changed = true;
  }

  return changed ? 'updated' : 'skipped';
}

/**
 * ステータスの進行度。後戻り上書きを防ぐために使う。
 * キャンセル・欠勤は「確定した終状態」なので最上位に置く。
 */
function statusRank_(status) {
  switch (String(status).trim()) {
    case WORK_STATUS.MATCHED: return 1;
    case WORK_STATUS.DONE: return 2;
    case WORK_STATUS.CANCELED: return 3;
    case WORK_STATUS.NOSHOW: return 3;
    default: return 0;
  }
}
