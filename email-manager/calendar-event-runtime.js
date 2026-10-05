'use strict';

function buildCalendarCreateRequest(calendarCommand) {
  if (!calendarCommand || String(calendarCommand.action ?? '') !== 'create_all_day_event') {
    return {
      ok: false,
      reason: 'unsupported-action',
    };
  }

  const calendarId = String(calendarCommand.calendarId ?? '').trim();
  const summary = String(calendarCommand.title ?? '').trim();
  const startDate = String(calendarCommand.startDate ?? '').trim();
  const endDate = String(calendarCommand.endDate ?? '').trim();
  const diner = String(calendarCommand.metadata?.diner ?? '').trim();
  const meal = String(calendarCommand.metadata?.meal ?? '').trim();

  if (!calendarId || !summary || !startDate || !endDate) {
    return {
      ok: false,
      reason: 'missing-required-fields',
    };
  }

  return {
    ok: true,
    request: {
      calendarId,
      body: {
        summary,
        start: { date: startDate },
        end: { date: endDate },
        description: `Diner: ${diner}\nMeal: ${meal}`.trim(),
      },
    },
  };
}

module.exports = {
  buildCalendarCreateRequest,
};
