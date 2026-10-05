'use strict';

const WEEKDAY_TO_INDEX = Object.freeze({
  sunday: 0,
  sun: 0,
  monday: 1,
  mon: 1,
  tuesday: 2,
  tue: 2,
  tues: 2,
  wednesday: 3,
  wed: 3,
  thursday: 4,
  thu: 4,
  thur: 4,
  thurs: 4,
  friday: 5,
  fri: 5,
  saturday: 6,
  sat: 6,
});

const MONTH_TO_INDEX = Object.freeze({
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
});

function normalizeWeekday(weekdayText) {
  if (typeof weekdayText !== 'string') {
    return null;
  }

  const normalized = weekdayText.trim().toLowerCase().replace(/\./g, '');
  return WEEKDAY_TO_INDEX[normalized] ?? null;
}

function parseMonthDay(monthDayText) {
  if (typeof monthDayText !== 'string' || monthDayText.trim() === '') {
    return { ok: false, reason: 'missing-month-day' };
  }

  const cleaned = monthDayText.trim().replace(',', ' ').replace(/\s+/g, ' ');
  const monthNameMatch = cleaned.match(/^([A-Za-z]+)\s+(\d{1,2})$/);
  const numericMatch = cleaned.match(/^(\d{1,2})\/(\d{1,2})$/);

  let month = null;
  let day = null;

  if (monthNameMatch) {
    month = MONTH_TO_INDEX[monthNameMatch[1].toLowerCase()];
    day = Number.parseInt(monthNameMatch[2], 10);
  } else if (numericMatch) {
    month = Number.parseInt(numericMatch[1], 10);
    day = Number.parseInt(numericMatch[2], 10);
  }

  if (!month || !Number.isInteger(day)) {
    return { ok: false, reason: 'invalid-month-day' };
  }

  if (month < 1 || month > 12 || day < 1) {
    return { ok: false, reason: 'invalid-month-day' };
  }

  const maxDaysByMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day > maxDaysByMonth[month - 1]) {
    return { ok: false, reason: 'invalid-month-day' };
  }

  return {
    ok: true,
    month,
    day,
  };
}

function toUtcDateOnly(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function inferDateFromMonthDayAndWeekday(input) {
  const receivedDate = toUtcDateOnly(input.receivedDate);
  if (!receivedDate) {
    return { ok: false, reason: 'invalid-received-date' };
  }

  const parsedMonthDay = parseMonthDay(input.monthDayText);
  if (!parsedMonthDay.ok) {
    return parsedMonthDay;
  }

  const weekdayIndex = normalizeWeekday(input.weekdayText);
  if (weekdayIndex === null) {
    return { ok: false, reason: 'invalid-weekday' };
  }

  let candidateDate = null;
  let foundValidCalendarDate = false;

  for (let yearOffset = 0; yearOffset <= 8; yearOffset += 1) {
    const candidateYear = receivedDate.getUTCFullYear() + yearOffset;
    const probe = new Date(Date.UTC(candidateYear, parsedMonthDay.month - 1, parsedMonthDay.day));
    const isExactMonthDay =
      probe.getUTCMonth() + 1 === parsedMonthDay.month && probe.getUTCDate() === parsedMonthDay.day;

    if (!isExactMonthDay) {
      continue;
    }

    foundValidCalendarDate = true;
    if (probe > receivedDate) {
      candidateDate = probe;
      break;
    }
  }

  if (!foundValidCalendarDate || !candidateDate) {
    return { ok: false, reason: 'invalid-calendar-date' };
  }

  if (candidateDate.getUTCDay() !== weekdayIndex) {
    return {
      ok: false,
      reason: 'weekday-mismatch',
      inferredDate: candidateDate.toISOString().slice(0, 10),
      inferredWeekday: candidateDate.getUTCDay(),
      sourceWeekday: weekdayIndex,
    };
  }

  return {
    ok: true,
    isoDate: candidateDate.toISOString().slice(0, 10),
  };
}

module.exports = {
  inferDateFromMonthDayAndWeekday,
  normalizeWeekday,
  parseMonthDay,
};
