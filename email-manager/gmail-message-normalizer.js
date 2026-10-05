'use strict';

function decodeBase64Url(value) {
  const text = String(value ?? '').trim();
  if (!text) {
    return '';
  }

  const padded = text.replace(/-/g, '+').replace(/_/g, '/');
  const missing = padded.length % 4;
  const normalized = missing === 0 ? padded : padded + '='.repeat(4 - missing);
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function headerMap(headers) {
  const map = new Map();
  for (const header of Array.isArray(headers) ? headers : []) {
    const name = String(header?.name ?? '').trim().toLowerCase();
    if (!name) {
      continue;
    }
    map.set(name, String(header?.value ?? ''));
  }
  return map;
}

function firstString(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim() !== '') {
      return value.trim();
    }
  }
  return '';
}

function collectBodiesFromParts(parts, collector) {
  for (const part of Array.isArray(parts) ? parts : []) {
    const mimeType = String(part?.mimeType ?? '').toLowerCase();
    const data = String(part?.body?.data ?? '');

    if (mimeType === 'text/html' && data) {
      collector.html.push(decodeBase64Url(data));
    } else if (mimeType === 'text/plain' && data) {
      collector.text.push(decodeBase64Url(data));
    }

    collectBodiesFromParts(part?.parts, collector);
  }
}

function normalizeGmailMessage(input) {
  const source = input ?? {};
  const payload = source.payload ?? {};
  const headers = headerMap(payload.headers);
  const collector = { html: [], text: [] };

  collectBodiesFromParts(payload.parts, collector);

  if (payload.body?.data) {
    const topLevelBody = decodeBase64Url(payload.body.data);
    const mimeType = String(payload.mimeType ?? '').toLowerCase();
    if (mimeType === 'text/html') {
      collector.html.push(topLevelBody);
    } else if (mimeType === 'text/plain') {
      collector.text.push(topLevelBody);
    }
  }

  const messageId = firstString(source.messageId, source.id);
  const subject = firstString(source.subject, headers.get('subject'));
  const from = firstString(source.from, headers.get('from'));
  const html = firstString(source.html, source.textHtml, ...collector.html);
  const text = firstString(source.textPlain, source.snippet, ...collector.text);

  const internalDateMs = Number.parseInt(String(source.internalDate ?? ''), 10);
  let receivedDate = '';

  if (Number.isFinite(internalDateMs)) {
    const fromInternalDate = new Date(internalDateMs);
    if (!Number.isNaN(fromInternalDate.getTime())) {
      receivedDate = fromInternalDate.toISOString();
    }
  }

  if (!receivedDate) {
    const fallbackDateText = firstString(source.receivedDate, headers.get('date'));
    if (fallbackDateText) {
      const parsedFallback = new Date(fallbackDateText);
      if (!Number.isNaN(parsedFallback.getTime())) {
        receivedDate = parsedFallback.toISOString();
      }
    }
  }

  const errors = [];
  if (!messageId) {
    errors.push('missing-message-id');
  }

  if (!receivedDate) {
    errors.push('invalid-received-date');
  }

  if (!html && !text) {
    errors.push('missing-message-body');
  }

  return {
    ok: errors.length === 0,
    errors,
    value: {
      messageId,
      subject,
      from,
      receivedDate,
      html,
      text,
    },
  };
}

module.exports = {
  normalizeGmailMessage,
  decodeBase64Url,
};
