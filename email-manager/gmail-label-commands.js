'use strict';

const DEFAULT_LABELS = Object.freeze({
  processed: 'n8n/lunch-processed',
  review: 'n8n/lunch-review',
  failed: 'n8n/lunch-failed',
});

function normalizeLabelName(value, fallback) {
  const label = String(value ?? '').trim();
  return label || fallback;
}

function resolveLabels(inputLabels) {
  return {
    processed: normalizeLabelName(inputLabels?.processed, DEFAULT_LABELS.processed),
    review: normalizeLabelName(inputLabels?.review, DEFAULT_LABELS.review),
    failed: normalizeLabelName(inputLabels?.failed, DEFAULT_LABELS.failed),
  };
}

function buildLabelCommand(messageId, action, labelName) {
  return {
    provider: 'gmail',
    messageId: String(messageId ?? '').trim(),
    action,
    labelName,
  };
}

function buildReviewLabelCommands(messageId, labelsInput) {
  const labels = resolveLabels(labelsInput);
  return [buildLabelCommand(messageId, 'add', labels.review)];
}

function buildFailedLabelCommands(messageId, labelsInput) {
  const labels = resolveLabels(labelsInput);
  return [buildLabelCommand(messageId, 'add', labels.failed)];
}

function buildProcessedLabelCommands(messageId, labelsInput) {
  const labels = resolveLabels(labelsInput);
  return [
    buildLabelCommand(messageId, 'add', labels.processed),
    buildLabelCommand(messageId, 'remove', labels.review),
    buildLabelCommand(messageId, 'remove', labels.failed),
  ];
}

module.exports = {
  DEFAULT_LABELS,
  resolveLabels,
  buildReviewLabelCommands,
  buildFailedLabelCommands,
  buildProcessedLabelCommands,
};
