'use strict';

const assert = require('node:assert/strict');
const {
  cloneState,
  isMessageProcessed,
  isEntryProcessed,
  markReviewRequired,
  markFailure,
  markPartialSuccess,
  markMessageComplete,
} = require('./processing-state');

{
  const initial = cloneState();
  assert.deepEqual(initial, {
    processedMessageIds: [],
    processedEntryKeys: [],
    reviewMessageIds: [],
    failedMessageIds: [],
  });
}

{
  const state = markReviewRequired({}, 'msg-1');
  assert.equal(state.reviewMessageIds.includes('msg-1'), true);
  assert.equal(isMessageProcessed(state, 'msg-1'), false);
}

{
  const state = markFailure({}, 'msg-2');
  assert.equal(state.failedMessageIds.includes('msg-2'), true);
}

{
  const state = markPartialSuccess({}, ['entry-a', 'entry-b']);
  assert.equal(isEntryProcessed(state, 'entry-a'), true);
  assert.equal(isEntryProcessed(state, 'entry-b'), true);
  assert.equal(isMessageProcessed(state, 'msg-3'), false);
}

{
  let state = markReviewRequired({}, 'msg-4');
  state = markFailure(state, 'msg-4');
  state = markMessageComplete(state, 'msg-4', ['entry-1', 'entry-2']);

  assert.equal(isMessageProcessed(state, 'msg-4'), true);
  assert.equal(isEntryProcessed(state, 'entry-1'), true);
  assert.equal(isEntryProcessed(state, 'entry-2'), true);
  assert.equal(state.reviewMessageIds.includes('msg-4'), false);
  assert.equal(state.failedMessageIds.includes('msg-4'), false);
}

console.log('Processing state tests passed.');
