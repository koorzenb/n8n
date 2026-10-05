'use strict';

function ensureArray(value) {
  return Array.isArray(value) ? value : [];
}

function cloneState(state) {
  const source = state ?? {};
  return {
    processedMessageIds: [...ensureArray(source.processedMessageIds)],
    processedEntryKeys: [...ensureArray(source.processedEntryKeys)],
    reviewMessageIds: [...ensureArray(source.reviewMessageIds)],
    failedMessageIds: [...ensureArray(source.failedMessageIds)],
  };
}

function toSet(values) {
  return new Set(ensureArray(values).map((value) => String(value)));
}

function fromSets(sets) {
  return {
    processedMessageIds: [...sets.processedMessageIds],
    processedEntryKeys: [...sets.processedEntryKeys],
    reviewMessageIds: [...sets.reviewMessageIds],
    failedMessageIds: [...sets.failedMessageIds],
  };
}

function beginStateTransaction(state) {
  const normalized = cloneState(state);
  return {
    processedMessageIds: toSet(normalized.processedMessageIds),
    processedEntryKeys: toSet(normalized.processedEntryKeys),
    reviewMessageIds: toSet(normalized.reviewMessageIds),
    failedMessageIds: toSet(normalized.failedMessageIds),
  };
}

function isMessageProcessed(state, messageId) {
  const id = String(messageId ?? '').trim();
  if (!id) {
    return false;
  }
  return toSet(state?.processedMessageIds).has(id);
}

function isEntryProcessed(state, entryKey) {
  const key = String(entryKey ?? '').trim();
  if (!key) {
    return false;
  }
  return toSet(state?.processedEntryKeys).has(key);
}

function markReviewRequired(state, messageId) {
  const tx = beginStateTransaction(state);
  const id = String(messageId ?? '').trim();
  if (id) {
    tx.reviewMessageIds.add(id);
  }
  return fromSets(tx);
}

function markFailure(state, messageId) {
  const tx = beginStateTransaction(state);
  const id = String(messageId ?? '').trim();
  if (id) {
    tx.failedMessageIds.add(id);
  }
  return fromSets(tx);
}

function markPartialSuccess(state, createdEntryKeys) {
  const tx = beginStateTransaction(state);
  for (const entryKey of ensureArray(createdEntryKeys)) {
    const key = String(entryKey ?? '').trim();
    if (key) {
      tx.processedEntryKeys.add(key);
    }
  }
  return fromSets(tx);
}

function markMessageComplete(state, messageId, allEntryKeys) {
  const tx = beginStateTransaction(state);
  const id = String(messageId ?? '').trim();
  if (!id) {
    return fromSets(tx);
  }

  for (const entryKey of ensureArray(allEntryKeys)) {
    const key = String(entryKey ?? '').trim();
    if (key) {
      tx.processedEntryKeys.add(key);
    }
  }

  tx.processedMessageIds.add(id);
  tx.reviewMessageIds.delete(id);
  tx.failedMessageIds.delete(id);
  return fromSets(tx);
}

module.exports = {
  cloneState,
  isMessageProcessed,
  isEntryProcessed,
  markReviewRequired,
  markFailure,
  markPartialSuccess,
  markMessageComplete,
};
