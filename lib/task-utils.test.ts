import { strict as assert } from "node:assert";
import { test } from "node:test";

import { asTaskCategory, asTaskPriority, normalizeDueDate } from "./task-utils.ts";

test("normalizeDueDate keeps a parseable date as an ISO string", () => {
  assert.equal(normalizeDueDate("2026-05-10T10:30:00.000Z"), "2026-05-10T10:30:00.000Z");
  assert.equal(normalizeDueDate("2026-05-10"), "2026-05-10T00:00:00.000Z");
});

test("normalizeDueDate falls back to an evening slot a few days out", () => {
  for (const value of [undefined, "", "not a date"]) {
    const fallback = new Date(normalizeDueDate(value, 3));
    const expected = new Date();
    expected.setDate(expected.getDate() + 3);
    expected.setHours(18, 0, 0, 0);

    assert.equal(fallback.getTime(), expected.getTime());
  }
});

test("normalizeDueDate defaults to two days out", () => {
  const expected = new Date();
  expected.setDate(expected.getDate() + 2);
  expected.setHours(18, 0, 0, 0);

  assert.equal(normalizeDueDate(undefined), expected.toISOString());
});

test("asTaskCategory passes through known categories and defaults to admin", () => {
  for (const category of ["appointment", "transport", "medication", "admin", "finance", "check-in", "home safety"]) {
    assert.equal(asTaskCategory(category), category);
  }
  assert.equal(asTaskCategory("groceries"), "admin");
  assert.equal(asTaskCategory(""), "admin");
  assert.equal(asTaskCategory("Medication"), "admin");
});

test("asTaskPriority passes through known priorities and defaults to medium", () => {
  assert.equal(asTaskPriority("low"), "low");
  assert.equal(asTaskPriority("medium"), "medium");
  assert.equal(asTaskPriority("high"), "high");
  assert.equal(asTaskPriority("urgent"), "medium");
  assert.equal(asTaskPriority(""), "medium");
});
