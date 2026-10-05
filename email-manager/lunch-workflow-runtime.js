'use strict';

const { buildProcessingPlan } = require('./lunch-email-processor');
const {
  buildFailedLabelCommands,
  buildProcessedLabelCommands,
  buildReviewLabelCommands,
  resolveLabels,
} = require('./gmail-label-commands');
const {
  cloneState,
  markFailure,
  markMessageComplete,
  markPartialSuccess,
  markReviewRequired,
} = require('./processing-state');

function planWorkflowRun(input) {
  const labels = resolveLabels(input.labels);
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
      labelCommands: buildReviewLabelCommands(input.messageId, labels),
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
  const labels = resolveLabels(input.labels);
  const baseState = cloneState(input.state);
  const messageId = String(input.messageId ?? '').trim();
  const totalEntryKeys = Array.isArray(input.totalEntryKeys) ? input.totalEntryKeys : [];
  const createdEntryKeys = Array.isArray(input.createdEntryKeys) ? input.createdEntryKeys : [];
  const failedEntryKeys = Array.isArray(input.failedEntryKeys) ? input.failedEntryKeys : [];

  if (!messageId) {
    return {
      status: 'failed',
      state: baseState,
      labelCommands: buildFailedLabelCommands(messageId, labels),
      summary: 'Cannot finalize workflow run without a message ID.',
    };
  }

  if (failedEntryKeys.length > 0) {
    const partialState = markPartialSuccess(baseState, createdEntryKeys);
    const failedState = markFailure(partialState, messageId);
    return {
      status: 'partial-failure',
      state: failedState,
      labelCommands: buildFailedLabelCommands(messageId, labels),
      summary: 'One or more event creates failed; message not marked processed.',
    };
  }

  const completeState = markMessageComplete(baseState, messageId, totalEntryKeys);
  return {
    status: 'completed',
    state: completeState,
    labelCommands: buildProcessedLabelCommands(messageId, labels),
    summary: 'All event creates succeeded; message marked processed.',
  };
}

module.exports = {
  planWorkflowRun,
  completeWorkflowRun,
};
