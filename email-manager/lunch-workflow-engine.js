'use strict';

const { DEFAULT_RULES, evaluateGmailMessageFilter } = require('./gmail-message-filter');
const { normalizeGmailMessage } = require('./gmail-message-normalizer');
const { completeWorkflowRun, planWorkflowRun } = require('./lunch-workflow-runtime');

function runPlanningStep(input) {
  const normalized = normalizeGmailMessage(input.gmailMessage);
  if (!normalized.ok) {
    return {
      status: 'review',
      normalized: normalized.value,
      reviewItems: normalized.errors.map((reason, index) => ({
        rowNumber: index + 1,
        reason,
        detail: 'Failed Gmail message normalization.',
      })),
      calendarCommands: [],
      labelCommands: [{ action: 'add', labelName: input.labels?.review || 'n8n/lunch-review' }],
      state: input.state,
    };
  }

  const filterResult = evaluateGmailMessageFilter(normalized.value, input.filterRules || DEFAULT_RULES);
  if (!filterResult.matches) {
    return {
      status: 'ignored',
      normalized: normalized.value,
      reviewItems: [],
      calendarCommands: [],
      labelCommands: [],
      state: input.state,
      ignoreReason: filterResult.reason,
    };
  }

  return planWorkflowRun({
    messageId: normalized.value.messageId,
    receivedDate: normalized.value.receivedDate,
    html: normalized.value.html || normalized.value.text,
    calendarId: input.calendarId,
    labels: input.labels,
    state: input.state,
  });
}

function runCompletionStep(input) {
  return completeWorkflowRun({
    messageId: input.messageId,
    totalEntryKeys: input.totalEntryKeys,
    createdEntryKeys: input.createdEntryKeys,
    failedEntryKeys: input.failedEntryKeys,
    labels: input.labels,
    state: input.state,
  });
}

module.exports = {
  runPlanningStep,
  runCompletionStep,
};
