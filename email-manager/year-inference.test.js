'use strict';

const assert = require('node:assert/strict');
const { inferDateFromMonthDayAndWeekday } = require('./year-inference');

const cases = [
  {
    name: 'infers same-year next occurrence when date is still ahead',
    input: {
      receivedDate: '2026-09-10T17:42:00Z',
      monthDayText: 'Sep 16',
      weekdayText: 'Wed',
    },
    expected: { ok: true, isoDate: '2026-09-16' },
  },
  {
    name: 'rolls to next year when month/day is before received date',
    input: {
      receivedDate: '2026-09-17T09:00:00Z',
      monthDayText: 'Sep 16',
      weekdayText: 'Thu',
    },
    expected: { ok: true, isoDate: '2027-09-16' },
  },
  {
    name: 'rolls to next year when month/day is the same as received date',
    input: {
      receivedDate: '2026-09-16T00:00:00Z',
      monthDayText: 'Sep 16',
      weekdayText: 'Thu',
    },
    expected: { ok: true, isoDate: '2027-09-16' },
  },
  {
    name: 'flags weekday mismatch for review',
    input: {
      receivedDate: '2026-09-10T17:42:00Z',
      monthDayText: 'Sep 16',
      weekdayText: 'Mon',
    },
    expectedReason: 'weekday-mismatch',
  },
  {
    name: 'rejects invalid calendar dates',
    input: {
      receivedDate: '2026-01-01T00:00:00Z',
      monthDayText: 'Apr 31',
      weekdayText: 'Mon',
    },
    expectedReason: 'invalid-month-day',
  },
  {
    name: 'accepts leap-day in leap year when next valid occurrence exists',
    input: {
      receivedDate: '2027-01-01T00:00:00Z',
      monthDayText: 'Feb 29',
      weekdayText: 'Tue',
    },
    expected: { ok: true, isoDate: '2028-02-29' },
  },
];

for (const testCase of cases) {
  const result = inferDateFromMonthDayAndWeekday(testCase.input);

  if (testCase.expected) {
    assert.deepEqual(result, testCase.expected, testCase.name);
    continue;
  }

  assert.equal(result.ok, false, testCase.name);
  assert.equal(result.reason, testCase.expectedReason, testCase.name);
}

console.log(`Year inference tests passed (${cases.length} cases).`);
