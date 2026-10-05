'use strict';

const assert = require('node:assert/strict');
const { buildProcessingPlan, buildEntryKey } = require('./lunch-email-processor');

const sampleTable = `
  <table class="vendor-table">
    <thead>
      <tr><th>Diner</th><th>Date</th><th>Meal</th></tr>
    </thead>
    <tbody>
      <tr>
        <td rowspan="2">Adriaan</td>
        <td>Monday, October 5</td>
        <td>Chicken Fried Rice <img width="24" height="24"></td>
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

{
  const result = buildProcessingPlan({
    messageId: 'gmail-1',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleTable,
    processedMessageIds: [],
    processedEntryKeys: [],
  });

  assert.equal(result.status, 'ready');
  assert.equal(result.reviewItems.length, 0);
  assert.equal(result.pendingEvents.length, 3);
  assert.equal(result.pendingEvents[0].title, 'Lunch — Adriaan: Chicken Fried Rice');
  assert.equal(result.pendingEvents[0].startDate, '2026-10-05');
  assert.equal(result.pendingEvents[0].endDate, '2026-10-06');
}

{
  const result = buildProcessingPlan({
    messageId: 'gmail-1',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleTable,
    processedMessageIds: ['gmail-1'],
    processedEntryKeys: [],
  });

  assert.equal(result.status, 'already-processed');
  assert.equal(result.pendingEvents.length, 0);
}

{
  const duplicateKey = buildEntryKey({
    diner: 'Adriaan',
    date: '2026-10-05',
    meal: 'Chicken Fried Rice',
  });

  const result = buildProcessingPlan({
    messageId: 'gmail-2',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleTable,
    processedMessageIds: [],
    processedEntryKeys: [duplicateKey],
  });

  assert.equal(result.status, 'ready');
  assert.equal(result.pendingEvents.length, 2);
  assert.equal(result.skippedEntries.length, 1);
  assert.equal(result.skippedEntries[0].reason, 'duplicate-entry');
}

{
  const result = buildProcessingPlan({
    messageId: '',
    receivedDate: '2026-10-01T12:00:00Z',
    html: sampleTable,
    processedMessageIds: [],
    processedEntryKeys: [],
  });

  assert.equal(result.status, 'review');
  assert.equal(result.reviewItems[0].reason, 'missing-message-id');
}

{
  const result = buildProcessingPlan({
    messageId: 'gmail-3',
    receivedDate: '2026-10-01T12:00:00Z',
    html: '<table><tr><td>Adriaan</td><td>October 5</td><td>Meal</td></tr></table>',
    processedMessageIds: [],
    processedEntryKeys: [],
  });

  assert.equal(result.status, 'review');
  assert.ok(result.reviewItems.length > 0);
}

console.log('Lunch email processor tests passed.');
