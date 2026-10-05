'use strict';

const assert = require('node:assert/strict');
const { completeWorkflowRun, planWorkflowRun } = require('./lunch-workflow-runtime');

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
  </tbody>
</table>
`;

{
  const result = planWorkflowRun({
    messageId: 'msg-100',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleHtml,
    calendarId: 'koorzenfamilie@gmail.com',
    state: {
      processedMessageIds: [],
      processedEntryKeys: [],
      reviewMessageIds: [],
      failedMessageIds: [],
    },
  });

  assert.equal(result.status, 'ready');
  assert.equal(result.calendarCommands.length, 2);
  assert.equal(result.labelCommands.length, 0);
}

{
  const result = planWorkflowRun({
    messageId: 'msg-101',
    receivedDate: '2026-10-01T12:00:00Z',
    html: '<table><tr><td>Adriaan</td><td>October 5</td><td>Meal</td></tr></table>',
    calendarId: 'koorzenfamilie@gmail.com',
    state: {
      processedMessageIds: [],
      processedEntryKeys: [],
      reviewMessageIds: [],
      failedMessageIds: [],
    },
  });

  assert.equal(result.status, 'review');
  assert.equal(result.reviewItems.length > 0, true);
  assert.equal(result.labelCommands[0].provider, 'gmail');
  assert.equal(result.labelCommands[0].labelName, 'n8n/lunch-review');
  assert.equal(result.state.reviewMessageIds.includes('msg-101'), true);
}

{
  const result = planWorkflowRun({
    messageId: 'msg-102',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleHtml,
    calendarId: 'koorzenfamilie@gmail.com',
    state: {
      processedMessageIds: ['msg-102'],
      processedEntryKeys: [],
      reviewMessageIds: [],
      failedMessageIds: [],
    },
  });

  assert.equal(result.status, 'already-processed');
  assert.equal(result.calendarCommands.length, 0);
}

{
  const completion = completeWorkflowRun({
    messageId: 'msg-200',
    totalEntryKeys: ['a|2026-10-05|meal', 'a|2026-10-07|meal'],
    createdEntryKeys: ['a|2026-10-05|meal', 'a|2026-10-07|meal'],
    failedEntryKeys: [],
    state: {
      processedMessageIds: [],
      processedEntryKeys: [],
      reviewMessageIds: ['msg-200'],
      failedMessageIds: [],
    },
  });

  assert.equal(completion.status, 'completed');
  assert.equal(completion.state.processedMessageIds.includes('msg-200'), true);
  assert.equal(completion.state.reviewMessageIds.includes('msg-200'), false);
  assert.equal(completion.labelCommands.length, 3);
  assert.equal(completion.labelCommands[0].provider, 'gmail');
  assert.equal(completion.labelCommands[0].labelName, 'n8n/lunch-processed');
}

{
  const completion = completeWorkflowRun({
    messageId: 'msg-300',
    totalEntryKeys: ['a|2026-10-05|meal', 'a|2026-10-07|meal'],
    createdEntryKeys: ['a|2026-10-05|meal'],
    failedEntryKeys: ['a|2026-10-07|meal'],
    state: {
      processedMessageIds: [],
      processedEntryKeys: [],
      reviewMessageIds: [],
      failedMessageIds: [],
    },
  });

  assert.equal(completion.status, 'partial-failure');
  assert.equal(completion.state.processedMessageIds.includes('msg-300'), false);
  assert.equal(completion.state.processedEntryKeys.includes('a|2026-10-05|meal'), true);
  assert.equal(completion.state.failedMessageIds.includes('msg-300'), true);
  assert.equal(completion.labelCommands[0].provider, 'gmail');
  assert.equal(completion.labelCommands[0].labelName, 'n8n/lunch-failed');
}

console.log('Lunch workflow runtime tests passed.');
