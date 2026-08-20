import { strict as assert } from "node:assert";
import { test } from "node:test";

import { comparisonBuilders, pickComparisons } from "./comparisons.ts";
import type { WrappedSnapshot } from "./types.ts";

const emptySnapshot: WrappedSnapshot = {
  wrappedId: "wrap-rachel",
  memberId: "rachel",
  memberName: "Rachel",
  recipientName: "Mum",
  serviceStart: "2026-05-01T00:00:00.000Z",
  serviceEnd: "2026-05-10T00:00:00.000Z",
  totalDaysActive: 0,
  totalTasksDone: 0,
  totalTasksClaimed: 0,
  averageTasksPerDay: 0,
  medicationOnTimeRatio: 0,
  nightShiftCount: 0,
  emergencyResponseCount: 0,
  longestStreakDays: 0,
  topCategory: "general care",
  topCategoryShare: 0,
  criticalMoments: [],
  comparisons: [],
  keyMomentsTitle: "Quiet care, big impact",
  keyMoments: [],
  circleStartedOn: "2026-05-01T00:00:00.000Z",
  shareCaption: "caption",
  seed: 1
};

const fullSnapshot: WrappedSnapshot = {
  ...emptySnapshot,
  totalDaysActive: 21,
  totalTasksDone: 34,
  totalTasksClaimed: 40,
  averageTasksPerDay: 1.62,
  medicationOnTimeRatio: 0.9375,
  nightShiftCount: 6,
  emergencyResponseCount: 3,
  longestStreakDays: 9,
  topCategory: "medication",
  topCategoryShare: 0.4
};

test("each builder only fires when its metric is present", () => {
  assert.deepEqual(
    comparisonBuilders.map((build) => build(emptySnapshot)),
    comparisonBuilders.map(() => null)
  );

  const ids = comparisonBuilders.map((build) => build(fullSnapshot)?.id);
  assert.deepEqual(ids, [
    "med-adherence",
    "night-shifts",
    "streak",
    "specialty",
    "days-of-service",
    "task-volume",
    "emergencies"
  ]);
});

test("builders render their metrics into headlines and bullets", () => {
  const byId = new Map(
    comparisonBuilders
      .map((build) => build(fullSnapshot))
      .filter((comparison): comparison is NonNullable<typeof comparison> => comparison !== null)
      .map((comparison) => [comparison.id, comparison])
  );

  assert.equal(byId.get("med-adherence")?.headline, "Your medication on-time rate: 93.8%");
  assert.equal(byId.get("night-shifts")?.headline, "6 night-shift moments");
  assert.equal(byId.get("streak")?.headline, "9-day streak without missing a beat");
  assert.ok(byId.get("streak")?.bullets.some((bullet) => bullet.includes("Mum's care")));
  assert.equal(byId.get("specialty")?.headline, "Your specialty: medication (40% of your tasks)");
  assert.equal(byId.get("days-of-service")?.headline, "21 days of service");
  assert.ok(byId.get("days-of-service")?.bullets.some((bullet) => bullet.includes("3 weeks")));
  assert.equal(byId.get("task-volume")?.headline, "34 tasks completed");
  assert.ok(byId.get("task-volume")?.bullets.some((bullet) => bullet.includes("1.6 tasks")));
  assert.equal(byId.get("emergencies")?.headline, "3 high-priority moments handled");
});

test("a single-day snapshot still rounds up to one week of service", () => {
  const comparison = comparisonBuilders
    .map((build) => build({ ...emptySnapshot, totalDaysActive: 1 }))
    .find((entry) => entry?.id === "days-of-service");

  assert.ok(comparison?.bullets.some((bullet) => bullet.includes("1 weeks")));
});

test("pickComparisons returns the requested count deterministically for a seed", () => {
  const first = pickComparisons(fullSnapshot, 4, 42);
  const second = pickComparisons(fullSnapshot, 4, 42);

  assert.equal(first.length, 4);
  assert.deepEqual(
    first.map((comparison) => comparison.id),
    second.map((comparison) => comparison.id)
  );
  assert.equal(new Set(first.map((comparison) => comparison.id)).size, 4, "no duplicates");
});

test("pickComparisons never returns more than the available candidates", () => {
  const picked = pickComparisons({ ...emptySnapshot, nightShiftCount: 2 }, 5, 7);
  assert.deepEqual(
    picked.map((comparison) => comparison.id),
    ["night-shifts"]
  );
});

test("pickComparisons falls back to an encouraging card when no metrics qualify", () => {
  const picked = pickComparisons(emptySnapshot, 4, 1);
  assert.equal(picked.length, 1);
  assert.equal(picked[0]?.id, "fallback");
  assert.equal(picked[0]?.bullets.length, 3);
});
