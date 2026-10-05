'use strict';

const assert = require('node:assert/strict');
const { normalizeGmailMessage } = require('./gmail-message-normalizer');

function toBase64Url(text) {
  return Buffer.from(text, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

{
  const result = normalizeGmailMessage({
    id: 'msg-1',
    internalDate: String(Date.parse('2026-10-01T12:00:00Z')),
    from: 'info@nslunch.ca',
    subject: 'School lunches: Order Confirmation',
    html: '<table><tr><td>ok</td></tr></table>',
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.messageId, 'msg-1');
  assert.equal(result.value.from, 'info@nslunch.ca');
  assert.equal(result.value.subject, 'School lunches: Order Confirmation');
  assert.equal(result.value.receivedDate, '2026-10-01T12:00:00.000Z');
  assert.equal(result.value.html.includes('<table>'), true);
}

{
  const result = normalizeGmailMessage({
    id: 'msg-2',
    internalDate: String(Date.parse('2026-10-02T08:30:00Z')),
    payload: {
      headers: [
        { name: 'Subject', value: 'School lunches: Order Confirmation' },
        { name: 'From', value: 'info@nslunch.ca' },
      ],
      parts: [
        {
          mimeType: 'text/plain',
          body: { data: toBase64Url('fallback text') },
        },
        {
          mimeType: 'text/html',
          body: { data: toBase64Url('<table><tr><td>html body</td></tr></table>') },
        },
      ],
    },
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.messageId, 'msg-2');
  assert.equal(result.value.subject, 'School lunches: Order Confirmation');
  assert.equal(result.value.from, 'info@nslunch.ca');
  assert.equal(result.value.html.includes('html body'), true);
}

{
  const result = normalizeGmailMessage({
    payload: {
      headers: [{ name: 'Date', value: 'invalid date' }],
    },
  });

  assert.equal(result.ok, false);
  assert.equal(result.errors.includes('missing-message-id'), true);
  assert.equal(result.errors.includes('invalid-received-date'), true);
  assert.equal(result.errors.includes('missing-message-body'), true);
}

console.log('Gmail message normalizer tests passed.');
