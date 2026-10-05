'use strict';

const { buildProcessingPlan } = require('./lunch-email-processor');
const {
  cloneState,
  markFailure,
  markMessageComplete,
  markPartialSuccess,
  markReviewRequired,
} = require('./processing-state');

const DEFAULT_LABELS = Object.freeze({
  processed: 'n8n/lunch-processed',
  review: 'n8n/lunch-review',
  failed: 'n8n/lunch-failed',
});

function mergeLabels(inputLabels) {
  return {
    processed: inputLabels?.processed || DEFAULT_LABELS.processed,
    review: inputLabels?.review || DEFAULT_LABELS.review,
    failed: inputLabels?.failed || DEFAULT_LABELS.failed,
  };
}

function planWorkflowRun(input) {
  const labels = mergeLabels(input.labels);
  const currentState = cloneState(input.state);
  const plan = buildProcessingPlan({
    messageId: input.messageId,
    receivedDate: input.receivedDate,
    html: input.html,
    processedMessageIds: currentState.processedMessageIds,
    processedEntryKeys: currentState.processedEntryKeys,
  });

  if (plan.status === 'already-processed') {
    return {
      status: 'already-processed',
      messageId: String(input.messageId ?? '').trim(),
      state: currentState,
      reviewItems: [],
      calendarCommands: [],
      labelCommands: [],
      summary: 'Message was already processed earlier.',
    };
  }

  if (plan.status === 'review') {
    const nextState = markReviewRequired(currentState, input.messageId);
    return {
      status: 'review',
      messageId: String(input.messageId ?? '').trim(),
      state: nextState,
      reviewItems: plan.reviewItems,
      calendarCommands: [],
      labelCommands: [
        {
          action: 'add',
          labelName: labels.review,
        },
      ],
      summary: 'Message needs manual review before event creation.',
    };
  }

  return {
    status: 'ready',
    messageId: String(input.messageId ?? '').trim(),
    state: currentState,
    reviewItems: [],
    calendarCommands: plan.pendingEvents.map((draft) => ({
      action: 'create_all_day_event',
      entryKey: draft.entryKey,
      calendarId: input.calendarId,
      title: draft.title,
      startDate: draft.startDate,
      endDate: draft.endDate,
      metadata: {
        diner: draft.diner,
        meal: draft.meal,
      },
    })),
    labelCommands: [],
    summary: 'Message parsed and ready for calendar create operations.',
  };
}

function completeWorkflowRun(input) {
  const labels = mergeLabels(input.labels);
  const baseState = cloneState(input.state);
  const messageId = String(input.messageId ?? '').trim();
  const totalEntryKeys = Array.isArray(input.totalEntryKeys) ? input.totalEntryKeys : [];
  const createdEntryKeys = Array.isArray(input.createdEntryKeys) ? input.createdEntryKeys : [];
  const failedEntryKeys = Array.isArray(input.failedEntryKeys) ? input.failedEntryKeys : [];

  if (!messageId) {
    return {
      status: 'failed',
      state: baseState,
      labelCommands: [{ action: 'add', labelName: labels.failed }],
      summary: 'Cannot finalize workflow run without a message ID.',
    };
  }

  if (failedEntryKeys.length > 0) {
    const partialState = markPartialSuccess(baseState, createdEntryKeys);
    const failedState = markFailure(partialState, messageId);
    return {
      status: 'partial-failure',
      state: failedState,
      labelCommands: [{ action: 'add', labelName: labels.failed }],
      summary: 'One or more event creates failed; message not marked processed.',
    };
  }

  const completeState = markMessageComplete(baseState, messageId, totalEntryKeys);
  return {
    status: 'completed',
    state: completeState,
    labelCommands: [{ action: 'add', labelName: labels.processed }],
    summary: 'All event creates succeeded; message marked processed.',
  };
}

module.exports = {
  DEFAULT_LABELS,
  planWorkflowRun,
  completeWorkflowRun,
};
