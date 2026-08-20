import { strict as assert } from "node:assert";
import { test } from "node:test";

import { formatDay, formatRelative, formatTime, offsetDate } from "./date.ts";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function fromNow(days: number) {
  return new Date(Date.now() + days * MS_PER_DAY).toISOString();
}

test("offsetDate shifts by whole days and pins the time of day", () => {
  const tomorrowMorning = new Date(offsetDate(1));
  const expected = new Date();
  expected.setHours(9, 0, 0, 0);
  expected.setTime(expected.getTime() + MS_PER_DAY);

  assert.equal(tomorrowMorning.getTime(), expected.getTime());

  const custom = new Date(offsetDate(-2, 14, 30));
  assert.equal(custom.getHours(), 14);
  assert.equal(custom.getMinutes(), 30);
  assert.equal(custom.getSeconds(), 0);
  assert.equal(custom.getMilliseconds(), 0);
  assert.equal(Math.round((Date.now() - custom.getTime()) / MS_PER_DAY), 2);
});

test("formatDay and formatTime render a weekday and a clock time", () => {
  const value = "2026-05-10T10:30:00.000Z";
  assert.match(formatDay(value), /^[A-Z][a-z]{2}, \d{1,2} [A-Z][a-z]{2}$/);
  assert.match(formatTime(value), /\d{1,2}:\d{2}/);
});

test("formatRelative describes nearby days in words", () => {
  assert.equal(formatRelative(fromNow(0)), "Today");
  assert.equal(formatRelative(fromNow(1)), "Tomorrow");
  assert.equal(formatRelative(fromNow(-1)), "Yesterday");
  assert.equal(formatRelative(fromNow(3)), "In 3 days");
  assert.equal(formatRelative(fromNow(-3)), "3 days ago");
});

test("formatRelative falls back to a formatted day beyond a week", () => {
  const future = fromNow(10);
  const past = fromNow(-10);
  assert.equal(formatRelative(future), formatDay(future));
  assert.equal(formatRelative(past), formatDay(past));
  const oneWeek = fromNow(7);
  assert.equal(formatRelative(oneWeek), formatDay(oneWeek));
});
