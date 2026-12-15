import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { isCalendarWeekend } from './calendar-weekend';

const sunThroughThursday = [0, 1, 2, 3, 4];
const mondayThroughFriday = [1, 2, 3, 4, 5];

test('Friday and Saturday are weekends for a Sunday-through-Thursday employee calendar', () => {
  assert.equal(isCalendarWeekend('2026-12-04', sunThroughThursday), true);
  assert.equal(isCalendarWeekend('2026-12-05', sunThroughThursday), true);
  assert.equal(isCalendarWeekend('2026-12-06', sunThroughThursday), false);
});

test('Saturday and Sunday are weekends for a Monday-through-Friday employee calendar', () => {
  assert.equal(isCalendarWeekend('2026-12-04', mondayThroughFriday), false);
  assert.equal(isCalendarWeekend('2026-12-05', mondayThroughFriday), true);
  assert.equal(isCalendarWeekend('2026-12-06', mondayThroughFriday), true);
});
