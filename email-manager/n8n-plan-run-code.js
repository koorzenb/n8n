function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeValue(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function buildEntryKey(entry) {
  return `${normalizeValue(entry.diner)}|${entry.date}|${normalizeValue(entry.meal)}`;
}

function decodeHtmlEntities(value) {
  const namedEntities = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&nbsp;': ' ',
  };

  return String(value ?? '')
    .replace(/&(?:amp|lt|gt|quot|#39|nbsp);/gi, (entity) => namedEntities[entity.toLowerCase()] ?? entity)
    .replace(/&#(\d+);/g, (_match, decimalCode) => String.fromCharCode(Number.parseInt(decimalCode, 10)));
}

function htmlToText(htmlFragment) {
  return decodeHtmlEntities(
    String(htmlFragment ?? '')
      .replace(/<img\b[^>]*>/gi, '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/?[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}

function extractRows(tableHtml) {
  return tableHtml.match(/<tr\b[\s\S]*?<\/tr>/gi) ?? [];
}

function extractCells(rowHtml) {
  const cells = [];
  const cellRegex = /<t[dh]\b([^>]*)>([\s\S]*?)<\/t[dh]>/gi;
  let match = cellRegex.exec(rowHtml);

  while (match) {
    const rowSpanMatch = (match[1] ?? '').match(/rowspan\s*=\s*["']?(\d+)/i);
    cells.push({
      text: htmlToText(match[2] ?? ''),
      rowSpan: rowSpanMatch ? Number.parseInt(rowSpanMatch[1], 10) : 1,
    });
    match = cellRegex.exec(rowHtml);
  }

  return cells;
}

function isHeaderRow(cells) {
  return cells.every((cell) => /^(diner|student|name|date|day|meal)$/i.test(cell.text));
}

function extractTargetTable(html) {
  const tables = String(html ?? '').match(/<table\b[\s\S]*?<\/table>/gi) ?? [];
  if (tables.length === 0) {
    return null;
  }

  for (const table of tables) {
    const rows = extractRows(table);
    for (const row of rows) {
      const cells = extractCells(row);
      if (cells.length > 0 && isHeaderRow(cells)) {
        return table;
      }
    }
  }

  return tables[0];
}

const WEEKDAY_TO_INDEX = {
  sunday: 0, sun: 0,
  monday: 1, mon: 1,
  tuesday: 2, tue: 2, tues: 2,
  wednesday: 3, wed: 3,
  thursday: 4, thu: 4, thur: 4, thurs: 4,
  friday: 5, fri: 5,
  saturday: 6, sat: 6,
};

const MONTH_TO_INDEX = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

function normalizeWeekday(weekdayText) {
  const normalized = String(weekdayText ?? '').trim().toLowerCase().replace(/\./g, '');
  return WEEKDAY_TO_INDEX[normalized] ?? null;
}

function normalizeDateAndWeekday(dateText) {
  const normalized = String(dateText ?? '').trim();
  const leadingWeekdayMatch = normalized.match(/^(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\.?[,]?\s+(.+)$/i);
  if (leadingWeekdayMatch) {
    return {
      weekdayText: leadingWeekdayMatch[1],
      monthDayText: leadingWeekdayMatch[2],
    };
  }
  return { weekdayText: '', monthDayText: normalized };
}

function parseMonthDay(monthDayText) {
  const cleaned = String(monthDayText ?? '').trim().replace(',', ' ').replace(/\s+/g, ' ');
  const match = cleaned.match(/^([A-Za-z]+)\s+(\d{1,2})$/);
  if (!match) {
    return { ok: false, reason: 'invalid-month-day' };
  }

  const month = MONTH_TO_INDEX[match[1].toLowerCase()];
  const day = Number.parseInt(match[2], 10);
  if (!month || !Number.isInteger(day) || day < 1) {
    return { ok: false, reason: 'invalid-month-day' };
  }

  const maxDaysByMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day > maxDaysByMonth[month - 1]) {
    return { ok: false, reason: 'invalid-month-day' };
  }

  return { ok: true, month, day };
}

function inferDate(receivedDateInput, monthDayText, weekdayText) {
  const receivedDateRaw = new Date(receivedDateInput);
  if (Number.isNaN(receivedDateRaw.getTime())) {
    return { ok: false, reason: 'invalid-received-date' };
  }

  const receivedDate = new Date(Date.UTC(receivedDateRaw.getUTCFullYear(), receivedDateRaw.getUTCMonth(), receivedDateRaw.getUTCDate()));
  const parsed = parseMonthDay(monthDayText);
  if (!parsed.ok) {
    return parsed;
  }

  const weekdayIndex = normalizeWeekday(weekdayText);
  if (weekdayIndex === null) {
    return { ok: false, reason: 'invalid-weekday' };
  }

  let candidate = null;
  for (let yearOffset = 0; yearOffset <= 8; yearOffset += 1) {
    const year = receivedDate.getUTCFullYear() + yearOffset;
    const probe = new Date(Date.UTC(year, parsed.month - 1, parsed.day));
    const exact = probe.getUTCMonth() + 1 === parsed.month && probe.getUTCDate() === parsed.day;
    if (!exact) {
      continue;
    }
    if (probe > receivedDate) {
      candidate = probe;
      break;
    }
  }

  if (!candidate) {
    return { ok: false, reason: 'invalid-calendar-date' };
  }

  if (candidate.getUTCDay() !== weekdayIndex) {
    return { ok: false, reason: 'weekday-mismatch' };
  }

  return { ok: true, isoDate: candidate.toISOString().slice(0, 10) };
}

function addOneDayIso(dateIso) {
  const date = new Date(`${dateIso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

const source = $input.first().json;
const messageId = String(source.messageId ?? '').trim();
const from = String(source.from ?? '').toLowerCase();
const subject = String(source.subject ?? '').toLowerCase();
const simulateExternalCalls = source.simulateExternalCalls !== false;
const gmailLabelCatalog = Array.isArray(source.gmailLabelCatalog) ? source.gmailLabelCatalog : [];
const labels = {
  processed: source.labels?.processed || 'n8n/lunch-processed',
  review: source.labels?.review || 'n8n/lunch-review',
  failed: source.labels?.failed || 'n8n/lunch-failed',
};

const expectedSender = String(source.filterRules?.sender || 'info@nslunch.ca').toLowerCase();
const expectedSubject = String(source.filterRules?.subject || 'School lunches: Order Confirmation').toLowerCase();

if (!from.includes(expectedSender) || !subject.includes(expectedSubject)) {
  return [{ json: {
    status: 'ignored',
    messageId,
    ignoreReason: !from.includes(expectedSender) ? 'sender-mismatch' : 'subject-mismatch',
    reviewItems: [],
    labelCommands: [],
    pendingEvents: [],
    allEntryKeys: [],
    simulateExternalCalls,
    gmailLabelCatalog,
    labels,
  } }];
}

const store = $getWorkflowStaticData('global');
if (!store.lunchState) {
  store.lunchState = {
    processedMessageIds: [],
    processedEntryKeys: [],
    reviewMessageIds: [],
    failedMessageIds: [],
  };
}

const processedMessageIds = new Set(asArray(store.lunchState.processedMessageIds).map(String));
const processedEntryKeys = new Set(asArray(store.lunchState.processedEntryKeys).map(String));
const reviewMessageIds = new Set(asArray(store.lunchState.reviewMessageIds).map(String));

if (!messageId) {
  return [{ json: {
    status: 'review',
    messageId: '',
    reviewItems: [{ rowNumber: 0, reason: 'missing-message-id', detail: 'Missing Gmail message ID.' }],
    labelCommands: [{ action: 'add', labelName: labels.review }],
    pendingEvents: [],
    allEntryKeys: [],
    simulateExternalCalls,
    gmailLabelCatalog,
    labels,
  } }];
}

if (processedMessageIds.has(messageId)) {
  return [{ json: {
    status: 'already-processed',
    messageId,
    reviewItems: [],
    labelCommands: [],
    pendingEvents: [],
    allEntryKeys: [],
    simulateExternalCalls,
    gmailLabelCatalog,
    labels,
  } }];
}

const table = extractTargetTable(source.html);
if (!table) {
  reviewMessageIds.add(messageId);
  store.lunchState.reviewMessageIds = [...reviewMessageIds];
  return [{ json: {
    status: 'review',
    messageId,
    reviewItems: [{ rowNumber: 0, reason: 'missing-table', detail: 'No HTML table found in email body.' }],
    labelCommands: [{ action: 'add', labelName: labels.review }],
    pendingEvents: [],
    allEntryKeys: [],
    simulateExternalCalls,
    gmailLabelCatalog,
    labels,
  } }];
}

const rows = extractRows(table);
const entries = [];
const reviewItems = [];
let activeDiner = '';
let dinerRowsRemaining = 0;

for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
  const rowNumber = rowIndex + 1;
  const cells = extractCells(rows[rowIndex]);
  if (cells.length === 0 || isHeaderRow(cells)) {
    continue;
  }

  let diner = '';
  let dateText = '';
  let meal = '';

  if (cells.length === 3) {
    diner = cells[0].text;
    dateText = cells[1].text;
    meal = cells[2].text;
    activeDiner = diner;
    dinerRowsRemaining = Math.max(cells[0].rowSpan - 1, 0);
  } else if (cells.length === 2 && activeDiner && dinerRowsRemaining > 0) {
    diner = activeDiner;
    dateText = cells[0].text;
    meal = cells[1].text;
    dinerRowsRemaining -= 1;
  } else {
    reviewItems.push({ rowNumber, reason: 'unexpected-table-shape', detail: `Could not parse row with ${cells.length} cells.` });
    continue;
  }

  const normalizedDate = normalizeDateAndWeekday(dateText);
  const normalizedDiner = String(diner ?? '').trim();
  const normalizedMeal = String(meal ?? '').trim();

  if (!normalizedDiner) {
    reviewItems.push({ rowNumber, reason: 'missing-diner', detail: 'Diner value was empty.' });
    continue;
  }

  if (!normalizedMeal) {
    reviewItems.push({ rowNumber, reason: 'missing-meal', detail: 'Meal value was empty.' });
    continue;
  }

  if (!normalizedDate.monthDayText || !normalizedDate.weekdayText) {
    reviewItems.push({ rowNumber, reason: 'missing-date-or-weekday', detail: 'Could not parse date and weekday.' });
    continue;
  }

  const inferred = inferDate(source.receivedDate, normalizedDate.monthDayText, normalizedDate.weekdayText);
  if (!inferred.ok) {
    reviewItems.push({ rowNumber, reason: inferred.reason, detail: `Date inference failed for diner ${normalizedDiner}.` });
    continue;
  }

  entries.push({ diner: normalizedDiner, date: inferred.isoDate, meal: normalizedMeal });
}

if (reviewItems.length > 0) {
  reviewMessageIds.add(messageId);
  store.lunchState.reviewMessageIds = [...reviewMessageIds];
  return [{ json: {
    status: 'review',
    messageId,
    reviewItems,
    entries,
    labelCommands: [{ action: 'add', labelName: labels.review }],
    pendingEvents: [],
    allEntryKeys: [],
    simulateExternalCalls,
    gmailLabelCatalog,
    labels,
  } }];
}

const pendingEvents = [];
for (const entry of entries) {
  const entryKey = buildEntryKey(entry);
  if (processedEntryKeys.has(entryKey)) {
    continue;
  }

  const endDate = addOneDayIso(entry.date);
  if (!endDate) {
    continue;
  }

  pendingEvents.push({
    entryKey,
    title: `Lunch — ${entry.diner}: ${entry.meal}`,
    startDate: entry.date,
    endDate,
    diner: entry.diner,
    meal: entry.meal,
  });
}

return [{ json: {
  status: 'ready',
  messageId,
  reviewItems: [],
  labelCommands: [],
  pendingEvents,
  allEntryKeys: pendingEvents.map((draft) => draft.entryKey),
  calendarId: source.calendarId,
  labels,
  simulateExternalCalls,
  gmailLabelCatalog,
} }];
