'use strict';

const assert = require('node:assert/strict');
const {
  buildFailedLabelCommands,
  buildProcessedLabelCommands,
  buildReviewLabelCommands,
  resolveLabels,
} = require('./gmail-label-commands');

{
  const labels = resolveLabels();
  assert.equal(labels.processed, 'n8n/lunch-processed');
  assert.equal(labels.review, 'n8n/lunch-review');
  assert.equal(labels.failed, 'n8n/lunch-failed');
}

{
  const labels = resolveLabels({
    processed: 'custom/processed',
    review: 'custom/review',
    failed: 'custom/failed',
  });

  assert.equal(labels.processed, 'custom/processed');
  assert.equal(labels.review, 'custom/review');
  assert.equal(labels.failed, 'custom/failed');
}

{
  const commands = buildReviewLabelCommands('msg-1');
  assert.deepEqual(commands, [
    {
      provider: 'gmail',
      messageId: 'msg-1',
      action: 'add',
      labelName: 'n8n/lunch-review',
    },
  ]);
}

{
  const commands = buildFailedLabelCommands('msg-2');
  assert.deepEqual(commands, [
    {
      provider: 'gmail',
      messageId: 'msg-2',
      action: 'add',
      labelName: 'n8n/lunch-failed',
    },
  ]);
}

{
  const commands = buildProcessedLabelCommands('msg-3');
  assert.deepEqual(commands, [
    {
      provider: 'gmail',
      messageId: 'msg-3',
      action: 'add',
      labelName: 'n8n/lunch-processed',
    },
    {
      provider: 'gmail',
      messageId: 'msg-3',
      action: 'remove',
      labelName: 'n8n/lunch-review',
    },
    {
      provider: 'gmail',
      messageId: 'msg-3',
      action: 'remove',
      labelName: 'n8n/lunch-failed',
    },
  ]);
}

console.log('Gmail label command tests passed.');
