'use strict';

const assert = require('node:assert/strict');
const { buildGmailModifyRequest, needsModifyCall } = require('./gmail-label-runtime');

{
  const modify = buildGmailModifyRequest(
    [
      { provider: 'gmail', action: 'add', labelName: 'n8n/lunch-processed' },
      { provider: 'gmail', action: 'remove', labelName: 'n8n/lunch-review' },
      { provider: 'gmail', action: 'remove', labelName: 'n8n/lunch-failed' },
    ],
    [
      { id: 'L1', name: 'n8n/lunch-processed' },
      { id: 'L2', name: 'n8n/lunch-review' },
      { id: 'L3', name: 'n8n/lunch-failed' },
    ],
  );

  assert.deepEqual(modify, {
    addLabelIds: ['L1'],
    removeLabelIds: ['L2', 'L3'],
    missingLabels: [],
  });
  assert.equal(needsModifyCall(modify), true);
}

{
  const modify = buildGmailModifyRequest(
    [
      { provider: 'gmail', action: 'add', labelName: 'n8n/lunch-review' },
      { provider: 'gmail', action: 'remove', labelName: 'missing-label' },
    ],
    [{ id: 'L2', name: 'n8n/lunch-review' }],
  );

  assert.deepEqual(modify.addLabelIds, ['L2']);
  assert.deepEqual(modify.removeLabelIds, []);
  assert.deepEqual(modify.missingLabels, ['missing-label']);
  assert.equal(needsModifyCall(modify), true);
}

{
  const modify = buildGmailModifyRequest([], []);
  assert.equal(needsModifyCall(modify), false);
}

console.log('Gmail label runtime tests passed.');
