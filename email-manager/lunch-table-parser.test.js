'use strict';

const assert = require('node:assert/strict');
const { parseLunchOrderTable } = require('./lunch-table-parser');

function findReasons(result) {
  return result.reviewItems.map((item) => item.reason);
}

{
  const html = `
    <div>Greeting and unrelated content</div>
    <table><tr><td>not target</td></tr></table>
    <p>Order details below</p>
    <table>
      <tr><th>Diner</th><th>Date</th><th>Meal</th></tr>
      <tr>
        <td rowspan="2">Adriaan</td>
        <td>Wednesday, October 7</td>
        <td><img src="decorative.png" alt="">Chicken Fried Rice &amp; Peas</td>
      </tr>
      <tr>
        <td>Thursday, October 8</td>
        <td>Pasta</td>
      </tr>
      <tr>
        <td>Elise</td>
        <td>Wednesday, October 7</td>
        <td>Chicken Fried Rice &amp; Peas</td>
      </tr>
    </table>
  `;

  const result = parseLunchOrderTable({
    receivedDate: '2026-10-01T16:30:00Z',
    html,
  });

  assert.equal(result.reviewItems.length, 0, 'expected no review items for valid table');
  assert.deepEqual(result.entries, [
    { diner: 'Adriaan', date: '2026-10-07', meal: 'Chicken Fried Rice & Peas' },
    { diner: 'Adriaan', date: '2026-10-08', meal: 'Pasta' },
    { diner: 'Elise', date: '2026-10-07', meal: 'Chicken Fried Rice & Peas' },
  ]);
}

{
  const html = `
    <table>
      <tr><td>Adriaan</td><td>Sep 16</td><td>Mon</td><td>Burger</td></tr>
    </table>
  `;

  const result = parseLunchOrderTable({
    receivedDate: '2026-09-10T16:30:00Z',
    html,
  });

  assert.equal(result.entries.length, 0, 'should not create entries on weekday mismatch');
  assert.deepEqual(findReasons(result), ['weekday-mismatch']);
}

{
  const html = `
    <table>
      <tr><td>Sep 16</td><td>Wed</td><td>Burger</td></tr>
    </table>
  `;

  const result = parseLunchOrderTable({
    receivedDate: '2026-09-10T16:30:00Z',
    html,
  });

  assert.equal(result.entries.length, 0, 'should not create entries without an active diner');
  assert.deepEqual(findReasons(result), ['missing-date-or-weekday']);
}

{
  const html = '<div>No table here</div>';
  const result = parseLunchOrderTable({
    receivedDate: '2026-09-10T16:30:00Z',
    html,
  });

  assert.equal(result.entries.length, 0, 'missing table should yield no entries');
  assert.deepEqual(findReasons(result), ['missing-table']);
}

console.log('Lunch table parser tests passed.');
