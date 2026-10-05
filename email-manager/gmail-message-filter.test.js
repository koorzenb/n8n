'use strict';

const assert = require('node:assert/strict');
const { DEFAULT_RULES, evaluateGmailMessageFilter } = require('./gmail-message-filter');

{
  const result = evaluateGmailMessageFilter({
    from: 'NS Lunch <info@nslunch.ca>',
    subject: 'School lunches: Order Confirmation #123',
  });

  assert.equal(result.matches, true);
  assert.equal(result.reason, 'matched');
}

{
  const result = evaluateGmailMessageFilter({
    from: 'another@sender.com',
    subject: 'School lunches: Order Confirmation',
  });

  assert.equal(result.matches, false);
  assert.equal(result.reason, 'sender-mismatch');
}

{
  const result = evaluateGmailMessageFilter({
    from: 'info@nslunch.ca',
    subject: 'Totally Different Subject',
  });

  assert.equal(result.matches, false);
  assert.equal(result.reason, 'subject-mismatch');
}

{
  const result = evaluateGmailMessageFilter(
    {
      from: 'orders@example.com',
      subject: 'order ready',
    },
    {
      sender: 'orders@example.com',
      subject: 'order ready',
    },
  );

  assert.equal(result.matches, true);
  assert.equal(result.reason, 'matched');
}

{
  assert.equal(DEFAULT_RULES.sender, 'info@nslunch.ca');
  assert.equal(DEFAULT_RULES.subject, 'School lunches: Order Confirmation');
}

console.log('Gmail message filter tests passed.');
