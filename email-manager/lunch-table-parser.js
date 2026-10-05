'use strict';

const { inferDateFromMonthDayAndWeekday, normalizeWeekday } = require('./year-inference');

function decodeHtmlEntities(value) {
  if (typeof value !== 'string') {
    return '';
  }

  const namedEntities = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&nbsp;': ' ',
  };

  return value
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
    const attributes = match[1] ?? '';
    const body = match[2] ?? '';
    const rowSpanMatch = attributes.match(/rowspan\s*=\s*["']?(\d+)/i);

    cells.push({
      text: htmlToText(body),
      rowSpan: rowSpanMatch ? Number.parseInt(rowSpanMatch[1], 10) : 1,
    });

    match = cellRegex.exec(rowHtml);
  }

  return cells;
}

function normalizeDateAndWeekday(monthDayText, weekdayText) {
  const normalizedDate = (monthDayText ?? '').trim();
  const normalizedWeekday = (weekdayText ?? '').trim();

  if (normalizedDate && normalizedWeekday) {
    return { monthDayText: normalizedDate, weekdayText: normalizedWeekday };
  }

  const leadingWeekdayMatch = normalizedDate.match(
    /^(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\.?,?\s+(.+)$/i,
  );
  if (leadingWeekdayMatch) {
    return {
      monthDayText: leadingWeekdayMatch[2].trim(),
      weekdayText: leadingWeekdayMatch[1].trim(),
    };
  }

  const trailingWeekdayMatch = normalizedDate.match(
    /^(.+?)\s+\((sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\)$/i,
  );
  if (trailingWeekdayMatch) {
    return {
      monthDayText: trailingWeekdayMatch[1].trim(),
      weekdayText: trailingWeekdayMatch[2].trim(),
    };
  }

  return { monthDayText: normalizedDate, weekdayText: normalizedWeekday };
}

function toReviewIssue(rowNumber, reason, detail) {
  return {
    rowNumber,
    reason,
    detail,
  };
}

function isHeaderRow(cells) {
  return cells.every((cell) => /^(diner|student|name|date|day|meal)$/i.test(cell.text));
}

function inferTableLayout(rows) {
  for (const row of rows) {
    const cells = extractCells(row);
    if (cells.length === 0 || !isHeaderRow(cells)) {
      continue;
    }

    return {
      hasRecognizedHeader: true,
      hasSeparateDayColumn: cells.some((cell) => /^day$/i.test(cell.text)),
    };
  }

  return {
    hasRecognizedHeader: false,
    hasSeparateDayColumn: null,
  };
}

function extractTargetTable(html) {
  const tables = String(html ?? '').match(/<table\b[\s\S]*?<\/table>/gi) ?? [];
  if (tables.length === 0) {
    return null;
  }

  for (const table of tables) {
    const rows = extractRows(table);
    const layout = inferTableLayout(rows);
    if (layout.hasRecognizedHeader) {
      return table;
    }
  }

  return tables[0];
}

function parseRowWithKnownLayout(cells, layout, state) {
  if (layout.hasSeparateDayColumn) {
    if (cells.length === 4) {
      state.activeDiner = cells[0].text;
      state.dinerRowsRemaining = Math.max(cells[0].rowSpan - 1, 0);
      return {
        diner: cells[0].text,
        monthDayText: cells[1].text,
        weekdayText: cells[2].text,
        mealText: cells[3].text,
      };
    }

    if (cells.length === 3 && state.activeDiner && state.dinerRowsRemaining > 0) {
      state.dinerRowsRemaining -= 1;
      return {
        diner: state.activeDiner,
        monthDayText: cells[0].text,
        weekdayText: cells[1].text,
        mealText: cells[2].text,
      };
    }

    return null;
  }

  if (cells.length === 3) {
    state.activeDiner = cells[0].text;
    state.dinerRowsRemaining = Math.max(cells[0].rowSpan - 1, 0);
    return {
      diner: cells[0].text,
      monthDayText: cells[1].text,
      weekdayText: '',
      mealText: cells[2].text,
    };
  }

  if (cells.length === 2 && state.activeDiner && state.dinerRowsRemaining > 0) {
    state.dinerRowsRemaining -= 1;
    return {
      diner: state.activeDiner,
      monthDayText: cells[0].text,
      weekdayText: '',
      mealText: cells[1].text,
    };
  }

  return null;
}

function parseRowWithHeuristics(cells, state) {
  if (cells.length >= 4) {
    state.activeDiner = cells[0].text;
    state.dinerRowsRemaining = Math.max(cells[0].rowSpan - 1, 0);
    return {
      diner: cells[0].text,
      monthDayText: cells[1].text,
      weekdayText: cells[2].text,
      mealText: cells[3].text,
    };
  }

  if (cells.length === 3) {
    const cell1IsWeekday = normalizeWeekday(cells[1].text) !== null;
    if (state.activeDiner && state.dinerRowsRemaining > 0 && cell1IsWeekday) {
      state.dinerRowsRemaining -= 1;
      return {
        diner: state.activeDiner,
        monthDayText: cells[0].text,
        weekdayText: cells[1].text,
        mealText: cells[2].text,
      };
    }

    state.activeDiner = cells[0].text;
    state.dinerRowsRemaining = Math.max(cells[0].rowSpan - 1, 0);
    return {
      diner: cells[0].text,
      monthDayText: cells[1].text,
      weekdayText: '',
      mealText: cells[2].text,
    };
  }

  if (cells.length === 2 && state.activeDiner && state.dinerRowsRemaining > 0) {
    state.dinerRowsRemaining -= 1;
    return {
      diner: state.activeDiner,
      monthDayText: cells[0].text,
      weekdayText: '',
      mealText: cells[1].text,
    };
  }

  return null;
}

function parseLunchOrderTable(input) {
  const tableHtml = extractTargetTable(input.html);
  if (!tableHtml) {
    return {
      entries: [],
      reviewItems: [toReviewIssue(0, 'missing-table', 'No HTML table was found in message body.')],
    };
  }

  const rows = extractRows(tableHtml);
  const layout = inferTableLayout(rows);
  const entries = [];
  const reviewItems = [];
  const state = {
    activeDiner: '',
    dinerRowsRemaining: 0,
  };

  for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
    const rowNumber = rowIndex + 1;
    const cells = extractCells(rows[rowIndex]);
    if (cells.length === 0) {
      continue;
    }

    if (isHeaderRow(cells)) {
      continue;
    }

    let parsedRow = null;
    if (layout.hasRecognizedHeader) {
      parsedRow = parseRowWithKnownLayout(cells, layout, state);
    } else {
      parsedRow = parseRowWithHeuristics(cells, state);
    }

    if (!parsedRow) {
      reviewItems.push(
        toReviewIssue(rowNumber, 'unexpected-table-shape', `Could not parse row with ${cells.length} cells.`),
      );
      continue;
    }

    const normalizedDiner = parsedRow.diner.trim();
    const normalizedMeal = parsedRow.mealText.trim();
    const normalizedDatePieces = normalizeDateAndWeekday(parsedRow.monthDayText, parsedRow.weekdayText);

    if (!normalizedDiner) {
      reviewItems.push(toReviewIssue(rowNumber, 'missing-diner', 'Diner value was empty after normalization.'));
      continue;
    }

    if (!normalizedMeal) {
      reviewItems.push(toReviewIssue(rowNumber, 'missing-meal', 'Meal value was empty after normalization.'));
      continue;
    }

    if (!normalizedDatePieces.monthDayText || !normalizedDatePieces.weekdayText) {
      reviewItems.push(
        toReviewIssue(rowNumber, 'missing-date-or-weekday', 'Could not read both date and weekday values for row.'),
      );
      continue;
    }

    const inferredDate = inferDateFromMonthDayAndWeekday({
      receivedDate: input.receivedDate,
      monthDayText: normalizedDatePieces.monthDayText,
      weekdayText: normalizedDatePieces.weekdayText,
    });

    if (!inferredDate.ok) {
      reviewItems.push(
        toReviewIssue(
          rowNumber,
          inferredDate.reason,
          `Date/weekday could not be safely inferred for diner "${normalizedDiner}".`,
        ),
      );
      continue;
    }

    entries.push({
      diner: normalizedDiner,
      date: inferredDate.isoDate,
      meal: normalizedMeal,
    });
  }

  return {
    entries,
    reviewItems,
  };
}

module.exports = {
  parseLunchOrderTable,
  decodeHtmlEntities,
  htmlToText,
  normalizeDateAndWeekday,
};
