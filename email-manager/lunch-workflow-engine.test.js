'use strict';

const assert = require('node:assert/strict');
const { runCompletionStep, runPlanningStep } = require('./lunch-workflow-engine');

function toBase64Url(text) {
  return Buffer.from(text, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

const sampleHtml = `
<div>Order confirmation</div>
<table>
  <thead>
    <tr><th>Diner</th><th>Date</th><th>Meal</th></tr>
  </thead>
  <tbody>
    <tr><td rowspan="2">Adriaan</td><td>Monday, October 5</td><td>Chicken Fried Rice</td></tr>
    <tr><td>Wednesday, October 7</td><td>Pasta</td></tr>
  </tbody>
</table>
`;

{
  const planning = runPlanningStep({
    gmailMessage: {
      id: 'msg-500',
      internalDate: String(Date.parse('2026-10-01T12:00:00Z')),
      payload: {
        headers: [
          { name: 'From', value: 'info@nslunch.ca' },
          { name: 'Subject', value: 'School lunches: Order Confirmation' },
        ],
        parts: [{ mimeType: 'text/html', body: { data: toBase64Url(sampleHtml) } }],
      },
    },
    calendarId: 'koorzenfamilie@gmail.com',
    labels: {
      processed: 'n8n/lunch-processed',
      review: 'n8n/lunch-review',
      failed: 'n8n/lunch-failed',
    },
    state: {
      processedMessageIds: [],
      processedEntryKeys: [],
      reviewMessageIds: [],
      failedMessageIds: [],
    },
  });

  assert.equal(planning.status, 'ready');
  assert.equal(planning.calendarCommands.length, 2);

  const completion = runCompletionStep({
    messageId: planning.messageId,
    totalEntryKeys: planning.calendarCommands.map((command) => command.entryKey),
    createdEntryKeys: planning.calendarCommands.map((command) => command.entryKey),
    failedEntryKeys: [],
    labels: {
      processed: 'n8n/lunch-processed',
      review: 'n8n/lunch-review',
      failed: 'n8n/lunch-failed',
    },
    state: planning.state,
  });

  assert.equal(completion.status, 'completed');
  assert.equal(completion.state.processedMessageIds.includes('msg-500'), true);
}

{
  const planning = runPlanningStep({
    gmailMessage: {
      id: 'msg-ignored',
      internalDate: String(Date.parse('2026-10-01T12:00:00Z')),
      payload: {
        headers: [
          { name: 'From', value: 'someone-else@example.com' },
          { name: 'Subject', value: 'School lunches: Order Confirmation' },
        ],
        parts: [{ mimeType: 'text/html', body: { data: toBase64Url(sampleHtml) } }],
      },
    },
    calendarId: 'koorzenfamilie@gmail.com',
    labels: {
      processed: 'n8n/lunch-processed',
      review: 'n8n/lunch-review',
      failed: 'n8n/lunch-failed',
    },
    state: {
      processedMessageIds: [],
      processedEntryKeys: [],
      reviewMessageIds: [],
      failedMessageIds: [],
    },
  });

  assert.equal(planning.status, 'ignored');
  assert.equal(planning.ignoreReason, 'sender-mismatch');
  assert.equal(planning.calendarCommands.length, 0);
}

{
  const planning = runPlanningStep({
    gmailMessage: {
      payload: {
        headers: [{ name: 'Date', value: 'invalid-date' }],
      },
    },
    calendarId: 'koorzenfamilie@gmail.com',
    labels: {
      processed: 'n8n/lunch-processed',
      review: 'n8n/lunch-review',
      failed: 'n8n/lunch-failed',
    },
    state: {
      processedMessageIds: [],
      processedEntryKeys: [],
      reviewMessageIds: [],
      failedMessageIds: [],
    },
  });

  assert.equal(planning.status, 'review');
  assert.equal(planning.reviewItems.length > 0, true);
  assert.equal(planning.calendarCommands.length, 0);
}

console.log('Lunch workflow engine tests passed.');
