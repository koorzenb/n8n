'use strict';

const assert = require('node:assert/strict');
const { buildProcessingPlan } = require('./lunch-email-processor');

const sampleHtml = `
<table>
  <thead>
    <tr><th>Diner</th><th>Date</th><th>Meal</th></tr>
  </thead>
  <tbody>
    <tr>
      <td rowspan="2">Adriaan</td>
      <td>Monday, October 5</td>
      <td>Chicken Fried Rice</td>
    </tr>
    <tr>
      <td>Wednesday, October 7</td>
      <td>Sweet &amp; Sour Meatballs with Rice &amp; Veggies</td>
    </tr>
    <tr>
      <td>Lourens</td>
      <td>Monday, October 5</td>
      <td>Chicken Fried Rice</td>
    </tr>
  </tbody>
</table>
`;

function simulateRun({ messageId, receivedDate, html, state, failEntryKey }) {
  const plan = buildProcessingPlan({
    messageId,
    receivedDate,
    html,
    processedMessageIds: [...state.processedMessageIds],
    processedEntryKeys: [...state.processedEntryKeys],
  });

  if (plan.status !== 'ready') {
    return { plan, createdEventKeys: [] };
  }

  const createdEventKeys = [];
  for (const draft of plan.pendingEvents) {
    if (draft.entryKey === failEntryKey) {
      continue;
    }
    state.processedEntryKeys.add(draft.entryKey);
    createdEventKeys.push(draft.entryKey);
  }

  const allCreated = createdEventKeys.length === plan.pendingEvents.length;
  if (allCreated) {
    state.processedMessageIds.add(messageId);
  }

  return { plan, createdEventKeys };
}

{
  const state = {
    processedMessageIds: new Set(),
    processedEntryKeys: new Set(),
  };

  const firstRun = simulateRun({
    messageId: 'msg-100',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleHtml,
    state,
  });

  assert.equal(firstRun.plan.status, 'ready', 'first run should be ready');
  assert.equal(firstRun.createdEventKeys.length, 3, 'first run should create all 3 events');
  assert.equal(state.processedEntryKeys.size, 3, 'entry keys should be persisted');
  assert.equal(state.processedMessageIds.size, 1, 'message should be marked processed after full success');

  const duplicateDelivery = simulateRun({
    messageId: 'msg-100',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleHtml,
    state,
  });

  assert.equal(duplicateDelivery.plan.status, 'already-processed', 'duplicate delivery should be ignored');
  assert.equal(duplicateDelivery.createdEventKeys.length, 0, 'duplicate delivery should not create events');
}

{
  const state = {
    processedMessageIds: new Set(),
    processedEntryKeys: new Set(),
  };

  const partial = simulateRun({
    messageId: 'msg-200',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleHtml,
    state,
    failEntryKey: 'adriaan|2026-10-07|sweet & sour meatballs with rice & veggies',
  });

  assert.equal(partial.plan.status, 'ready', 'partial run should still be ready');
  assert.equal(partial.createdEventKeys.length, 2, 'partial run should create only successful events');
  assert.equal(state.processedMessageIds.size, 0, 'message should not be marked processed on partial failure');
  assert.equal(state.processedEntryKeys.size, 2, 'successful entries should still be persisted');

  const retry = simulateRun({
    messageId: 'msg-200',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleHtml,
    state,
  });

  assert.equal(retry.plan.status, 'ready', 'retry should still proceed');
  assert.equal(retry.plan.pendingEvents.length, 1, 'retry should attempt only the missing entry');
  assert.equal(retry.createdEventKeys.length, 1, 'retry should create the remaining event');
  assert.equal(state.processedMessageIds.size, 1, 'message should be marked processed after retry completes');
  assert.equal(state.processedEntryKeys.size, 3, 'all entries should be persisted after retry');
}

{
  const state = {
    processedMessageIds: new Set(),
    processedEntryKeys: new Set(),
  };

  const ambiguous = simulateRun({
    messageId: 'msg-300',
    receivedDate: '2026-10-01T12:00:00Z',
    html: '<table><tr><td>Lourens</td><td>October 5</td><td>Chicken Fried Rice</td></tr></table>',
    state,
  });

  assert.equal(ambiguous.plan.status, 'review', 'ambiguous rows should be routed to review');
  assert.equal(ambiguous.createdEventKeys.length, 0, 'review path should not create events');
  assert.equal(state.processedMessageIds.size, 0, 'reviewed message must not be marked processed');
}

console.log('Lunch workflow simulation tests passed.');
