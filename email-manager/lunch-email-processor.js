'use strict';

const { parseLunchOrderTable } = require('./lunch-table-parser');

function normalizeValue(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function buildEntryKey(entry) {
  return `${normalizeValue(entry.diner)}|${entry.date}|${normalizeValue(entry.meal)}`;
}

function addOneDayIso(dateIso) {
  const date = new Date(`${dateIso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function buildEventTitle(entry) {
  return `Lunch — ${entry.diner}: ${entry.meal}`;
}

function toSet(values) {
  const source = Array.isArray(values) ? values : [];
  return new Set(source.map((value) => String(value)));
}

function buildProcessingPlan(input) {
  const messageId = String(input.messageId ?? '').trim();
  if (!messageId) {
    return {
      status: 'review',
      reviewItems: [{ rowNumber: 0, reason: 'missing-message-id', detail: 'Missing Gmail message ID.' }],
      entries: [],
      pendingEvents: [],
    };
  }

  const processedMessageIds = toSet(input.processedMessageIds);
  if (processedMessageIds.has(messageId)) {
    return {
      status: 'already-processed',
      reviewItems: [],
      entries: [],
      pendingEvents: [],
    };
  }

  const parseResult = parseLunchOrderTable({
    receivedDate: input.receivedDate,
    html: input.html,
  });

  const processedEntryKeys = toSet(input.processedEntryKeys);
  const pendingEvents = [];
  const skippedEntries = [];

  for (const entry of parseResult.entries) {
    const entryKey = buildEntryKey(entry);
    const endDate = addOneDayIso(entry.date);
    if (!endDate) {
      skippedEntries.push({ entry, reason: 'invalid-event-date' });
      continue;
    }

    if (processedEntryKeys.has(entryKey)) {
      skippedEntries.push({ entry, reason: 'duplicate-entry' });
      continue;
    }

    pendingEvents.push({
      entryKey,
      title: buildEventTitle(entry),
      startDate: entry.date,
      endDate,
      diner: entry.diner,
      meal: entry.meal,
    });
  }

  if (parseResult.reviewItems.length > 0) {
    return {
      status: 'review',
      reviewItems: parseResult.reviewItems,
      entries: parseResult.entries,
      skippedEntries,
      pendingEvents,
    };
  }

  return {
    status: 'ready',
    reviewItems: [],
    entries: parseResult.entries,
    skippedEntries,
    pendingEvents,
  };
}

module.exports = {
  buildProcessingPlan,
  buildEntryKey,
  addOneDayIso,
  buildEventTitle,
};
