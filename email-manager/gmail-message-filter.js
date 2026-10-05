'use strict';

const DEFAULT_RULES = Object.freeze({
  sender: 'info@nslunch.ca',
  subject: 'School lunches: Order Confirmation',
});

function normalize(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

function includesNormalized(haystack, needle) {
  const left = normalize(haystack);
  const right = normalize(needle);
  if (!left || !right) {
    return false;
  }
  return left.includes(right);
}

function evaluateGmailMessageFilter(input, rules = DEFAULT_RULES) {
  const from = normalize(input?.from);
  const subject = normalize(input?.subject);
  const expectedSender = normalize(rules?.sender);
  const expectedSubject = normalize(rules?.subject);

  const senderOk = includesNormalized(from, expectedSender);
  const subjectOk = includesNormalized(subject, expectedSubject);

  if (senderOk && subjectOk) {
    return {
      matches: true,
      reason: 'matched',
    };
  }

  if (!senderOk) {
    return {
      matches: false,
      reason: 'sender-mismatch',
    };
  }

  return {
    matches: false,
    reason: 'subject-mismatch',
  };
}

module.exports = {
  DEFAULT_RULES,
  evaluateGmailMessageFilter,
};
