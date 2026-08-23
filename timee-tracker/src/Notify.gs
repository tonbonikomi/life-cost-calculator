/**
 * 通知の送信。Slack Incoming Webhook とメールに対応。
 * どちらも未設定なら実行ログに出すだけ（通知ログには必ず残す）。
 */
function notify_(rule, title, lines) {
  if (!lines.length) return false;

  const body = title + '\n' + lines.join('\n');
  const targets = [];
  const errors = [];

  const webhook = cfg_('SLACK_WEBHOOK_URL');
  if (webhook) {
    try {
      const res = UrlFetchApp.fetch(webhook, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({ text: body }),
        muteHttpExceptions: true,
      });
      const code = res.getResponseCode();
      if (code >= 200 && code < 300) targets.push('Slack');
      else errors.push('Slack:' + code + ' ' + res.getContentText().slice(0, 100));
    } catch (e) {
      errors.push('Slack:' + e.message);
    }
  }

  const mail = cfg_('NOTIFY_EMAIL');
  if (mail) {
    try {
      MailApp.sendEmail({
        to: mail,
        subject: '[タイミー] ' + title,
        body: body + '\n\n' + ss_().getUrl(),
      });
      targets.push('Mail');
    } catch (e) {
      errors.push('Mail:' + e.message);
    }
  }

  if (!targets.length && !errors.length) {
    console.log(body);
    targets.push('ログのみ');
  }

  appendRow_(SHEETS.NOTIFY_LOG, {
    '日時': new Date(),
    'ルール': rule,
    '件数': lines.length,
    '本文': body.slice(0, 5000),
    '送信先': targets.join(','),
    '結果': errors.length ? 'エラー: ' + errors.join(' / ') : 'OK',
  });

  return true;
}

/** 同じルールで今日すでに同じ内容を送っていれば true。 */
function alreadyNotifiedToday_(rule, body) {
  const t = today_();
  return readRows_(SHEETS.NOTIFY_LOG).some(function (r) {
    const at = toDate_(r['日時']);
    return at && diffDays_(at, t) === 0 &&
      String(r['ルール']) === rule &&
      String(r['本文']).slice(0, 200) === body.slice(0, 200);
  });
}
