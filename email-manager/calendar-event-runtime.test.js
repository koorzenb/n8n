'use strict';

const assert = require('node:assert/strict');
const { buildCalendarCreateRequest } = require('./calendar-event-runtime');

{
  const result = buildCalendarCreateRequest({
    action: 'create_all_day_event',
    calendarId: 'koorzenfamilie@gmail.com',
    title: 'Lunch — Adriaan: Chicken Fried Rice',
    startDate: '2026-10-05',
    endDate: '2026-10-06',
    metadata: {
      diner: 'Adriaan',
      meal: 'Chicken Fried Rice',
    },
  });

  assert.equal(result.ok, true);
  assert.equal(result.request.calendarId, 'koorzenfamilie@gmail.com');
  assert.equal(result.request.body.summary, 'Lunch — Adriaan: Chicken Fried Rice');
  assert.equal(result.request.body.start.date, '2026-10-05');
  assert.equal(result.request.body.end.date, '2026-10-06');
  assert.equal(result.request.body.description.includes('Diner: Adriaan'), true);
}

{
  const result = buildCalendarCreateRequest({
    action: 'noop',
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'unsupported-action');
}

{
  const result = buildCalendarCreateRequest({
    action: 'create_all_day_event',
    calendarId: '',
    title: 'x',
    startDate: '2026-10-05',
    endDate: '2026-10-06',
  });
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'missing-required-fields');
}

console.log('Calendar event runtime tests passed.');
