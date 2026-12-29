// path: src/utils/month.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addMonths, fromDayKey, getMonthDays, toDayKey } from './month.ts';

test('the next month starts on its first day, also in another year', () => {
  assert.deepEqual(addMonths(new Date(2026, 11, 31), 1), new Date(2027, 0, 1));
  assert.deepEqual(addMonths(new Date(2027, 0, 1), -1), new Date(2026, 11, 1));
});

test('every month has its days, after gaps since Monday', () => {
  function show(year: number, month: number) {
    const { dayCount, gapCount } = getMonthDays(new Date(year, month, 1), []);
    return [gapCount, dayCount];
  }

  assert.deepEqual(show(2026, 5), [0, 30]); // starts on a Monday
  assert.deepEqual(show(2026, 1), [6, 28]); // starts on a Sunday
  assert.deepEqual(show(2028, 1), [1, 29]); // leap year
});

test('only the dates of the month are active, each day once', () => {
  const dates = [
    new Date(2026, 11, 24, 8),
    new Date(2026, 11, 24, 23, 59),
    new Date(2026, 10, 24),
    new Date(2025, 11, 25),
  ];

  assert.deepEqual([...getMonthDays(new Date(2026, 11, 1), dates).activeDays], [24]);
});

test('a day stays the same when it is saved', () => {
  const lateEvening = new Date(2026, 0, 5, 23, 59);

  assert.equal(toDayKey(lateEvening), '2026-01-05');
  assert.deepEqual(fromDayKey('2026-01-05'), new Date(2026, 0, 5));
});
