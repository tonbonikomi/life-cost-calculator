/**
 * タイミーからの通知メールの取込。
 *
 * マッチング成立・勤務完了・キャンセルの通知メールを Gmail から拾い、
 * ワーカー実績シートに反映する。CSV と違って手作業ゼロで回るので、
 * 日次の速報はこちら、確定値（実働時間・支払額）は CSV、という二段構えにしている。
 *
 * 注意：メール文面は変わるため、GMAIL_RULES / GMAIL_FIELD_PATTERNS は
 * 実際に届くメールを見て調整する前提。取れなかったメールは「取込エラー」シートに残る。
 */

const GMAIL_MAX_THREADS = 50;

function importFromGmail() {
  const query = cfg_('GMAIL_QUERY');
  if (!query) throw new Error('GMAIL_QUERY が未設定です。');

  const seen = importedMessageIds_();
  const threads = GmailApp.search(query, 0, GMAIL_MAX_THREADS);

  resetIndexes_();

  let imported = 0;
  let skipped = 0;
  let failed = 0;

  threads.forEach(function (thread) {
    thread.getMessages().forEach(function (msg) {
      const id = msg.getId();
      if (seen[id]) return;
      seen[id] = true;

      const subject = msg.getSubject() || '';
      const rule = GMAIL_RULES.filter(function (r) { return r.subject.test(subject); })[0];

      if (!rule) {
        skipped++;
        return; // タイミーからの他の通知（請求など）。エラー扱いにはしない
      }

      const body = msg.getPlainBody() || '';
      const info = extractFields_(body, subject);

      if (!info.worker || !info.workDate) {
        failed++;
        appendRow_(SHEETS.IMPORT_ERR, {
          '日時': new Date(),
          '種別': 'Gmail',
          '元データ': subject + ' / ' + body.replace(/\s+/g, ' ').slice(0, 400),
          '理由': 'ワーカー名または勤務日を抽出できませんでした（GMAIL_FIELD_PATTERNS を調整してください）',
        });
        appendRow_(SHEETS.IMPORT_LOG, {
          '日時': new Date(), '種別': 'Gmail', 'ファイル名/件名': subject,
          'ID': id, '取込件数': 0, 'スキップ件数': 1,
        });
        return;
      }

      const r = upsertWorkRecord_({
        workDate: info.workDate,
        store: info.store,
        jobTitle: info.jobTitle,
        worker: info.worker,
        status: rule.status,
        source: 'Gmail:' + rule.name,
      });
      if (r !== 'skipped') imported++;

      appendRow_(SHEETS.IMPORT_LOG, {
        '日時': new Date(), '種別': 'Gmail', 'ファイル名/件名': subject,
        'ID': id, '取込件数': r === 'skipped' ? 0 : 1, 'スキップ件数': r === 'skipped' ? 1 : 0,
      });
    });
  });

  const added = syncMessagePlan();
  rebuildSummary();

  return { imported: imported, skipped: skipped, failed: failed, messagesPlanned: added };
}

function importedMessageIds_() {
  const map = {};
  readRows_(SHEETS.IMPORT_LOG).forEach(function (r) {
    if (r['種別'] === 'Gmail' && r['ID']) map[String(r['ID']).trim()] = true;
  });
  return map;
}

/** 本文（取れなければ件名）から各フィールドを拾う。 */
function extractFields_(body, subject) {
  const out = {};
  Object.keys(GMAIL_FIELD_PATTERNS).forEach(function (field) {
    out[field] = matchFirst_(GMAIL_FIELD_PATTERNS[field], body) ||
                 matchFirst_(GMAIL_FIELD_PATTERNS[field], subject) || '';
  });
  if (out.workDate) out.workDate = toDate_(out.workDate);
  return out;
}

function matchFirst_(patterns, text) {
  for (let i = 0; i < patterns.length; i++) {
    const m = text.match(patterns[i]);
    if (!m) continue;
    // 年月日を別グループで取る形式に対応
    if (m.length >= 4 && /^\d{4}$/.test(m[1])) return m[1] + '/' + m[2] + '/' + m[3];
    if (m[1]) return String(m[1]).trim();
  }
  return '';
}
