const test = require('node:test');
const assert = require('node:assert/strict');
const { getCalendarDateRange } = require('../utils/calendarDateRange');

test('builds a 30-calendar-day Asia/Kolkata range including today', () => {
  const now = new Date('2026-12-07T18:00:00.000Z');
  const range = getCalendarDateRange(30, now);

  assert.equal(range.startDate, '2026-11-08');
  assert.equal(range.endDate, '2026-12-07');
  assert.equal(range.start.toISOString(), '2026-11-07T18:30:00.000Z');
  assert.equal(range.end.toISOString(), '2026-12-07T18:30:00.000Z');
  assert.equal(range.asOf.toISOString(), now.toISOString());
});

test('rejects invalid calendar range lengths', () => {
  assert.throws(() => getCalendarDateRange(0), RangeError);
  assert.throws(() => getCalendarDateRange(1.5), RangeError);
});
