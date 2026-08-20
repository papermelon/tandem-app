import { strict as assert } from "node:assert";
import { test } from "node:test";

import { computeWrappedSnapshot, hashString } from "./compute.ts";
import type { AppData, CareRecipient, FamilyMember, Task, TimelineItem } from "../types.ts";

/** Local-time ISO string, so hour-of-day assertions do not depend on the runner timezone. */
function localIso(day: number, hour = 12, minute = 0) {
  return new Date(2026, 4, day, hour, minute, 0, 0).toISOString();
}

const members: FamilyMember[] = [
  { id: "rachel", name: "Rachel", role: "Lead", avatar: "R" },
  { id: "ming", name: "Ming", role: "Sibling", avatar: "M" }
];

const recipient: CareRecipient = {
  id: "recipient-mum",
  name: "Mum",
  age: 78,
  context: "Recovering after a hip fracture",
  address: "Blk 123",
  careCircleId: "circle-mum"
};

const tasks: Task[] = [
  { id: "t1", title: "Morning meds", category: "medication", assigneeId: "rachel", dueDate: localIso(4), status: "done", priority: "medium" },
  { id: "t2", title: "Evening meds", category: "medication", assigneeId: "rachel", dueDate: localIso(5), status: "claimed", priority: "medium" },
  { id: "t3", title: "Polyclinic review", category: "appointment", assigneeId: "rachel", dueDate: localIso(6), status: "done", priority: "medium" },
  { id: "t4", title: "Night check", category: "admin", assigneeId: "rachel", dueDate: localIso(7, 23, 30), status: "claimed", priority: "high" },
  { id: "t5", title: "Rehab invoice", category: "finance", assigneeId: "ming", dueDate: localIso(9), status: "claimed", priority: "low" }
];

const timeline: TimelineItem[] = [
  { id: "n1", type: "note", title: "Slept well", description: "Quiet night", authorId: "rachel", timestamp: localIso(4) },
  { id: "n2", type: "care signal", title: "Skipped dinner", description: "Two meals missed", authorId: "rachel", timestamp: localIso(8), severity: "alert" },
  { id: "n3", type: "meeting summary", title: "Family sync", description: "Agreed on rota", authorId: "rachel", timestamp: localIso(6) },
  { id: "n4", type: "note", title: "Ming's note", description: "Not Rachel's", authorId: "ming", timestamp: localIso(9) }
];

const data = { members, recipient, tasks, timeline } as AppData;

test("unknown members have no wrapped snapshot", () => {
  assert.equal(computeWrappedSnapshot(data, "nobody"), null);
});

test("snapshot counts only the member's own tasks and updates", () => {
  const snapshot = computeWrappedSnapshot(data, "rachel");
  assert.ok(snapshot);

  assert.equal(snapshot.wrappedId, "wrap-rachel");
  assert.equal(snapshot.memberName, "Rachel");
  assert.equal(snapshot.recipientName, "Mum");
  assert.equal(snapshot.totalTasksClaimed, 4);
  assert.equal(snapshot.totalTasksDone, 2);
  assert.equal(snapshot.serviceStart, localIso(4));
  assert.equal(snapshot.serviceEnd, localIso(8));
  assert.equal(snapshot.circleStartedOn, snapshot.serviceStart);
  assert.equal(snapshot.totalDaysActive, 5);
  assert.equal(snapshot.averageTasksPerDay, 2 / 5);
  assert.equal(snapshot.medicationOnTimeRatio, 0.5);
  assert.equal(snapshot.nightShiftCount, 1, "late-evening due dates count as night shifts");
  assert.equal(snapshot.emergencyResponseCount, 2, "high priority tasks plus appointments");
  assert.equal(snapshot.longestStreakDays, 5);
  assert.equal(snapshot.topCategory, "medication");
  assert.equal(snapshot.topCategoryShare, 0.5);
  assert.equal(
    snapshot.shareCaption,
    "5 days. 2 tasks. One grateful family. Here's Rachel's Tandem Caregiver Wrapped — a thank-you for showing up for Mum. #CaregiverWrapped"
  );
});

test("critical moments are capped at four highlights", () => {
  const snapshot = computeWrappedSnapshot(data, "rachel");
  assert.deepEqual(snapshot?.criticalMoments, [
    { emoji: "🌙", count: 1, label: "late-night reminders kept on track" },
    { emoji: "⚡", count: 1, label: "high-priority tasks owned" },
    { emoji: "🩺", count: 1, label: "appointments coordinated" },
    { emoji: "📡", count: 1, label: "care signals reviewed" }
  ]);
});

test("key moments rank severity and type over recency", () => {
  const snapshot = computeWrappedSnapshot(data, "rachel");
  assert.equal(snapshot?.keyMomentsTitle, "Your highlight moments");
  assert.deepEqual(
    snapshot?.keyMoments.map((moment) => [moment.id, moment.emoji, moment.closer]),
    [
      ["n2", "🚨", "You caught it. That mattered."],
      ["n3", "👨‍👩‍👧", "You helped the family decide together."],
      ["n1", "💙", "We remember this one."]
    ]
  );
});

test("key moment emojis and closers cover the remaining timeline types", () => {
  const typed: TimelineItem[] = [
    { id: "appt", type: "appointment", title: "Clinic", description: "", authorId: "rachel", timestamp: localIso(3) },
    { id: "voice", type: "voice update", title: "Voice note", description: "", authorId: "rachel", timestamp: localIso(2) },
    { id: "watch", type: "care signal", title: "Fewer steps", description: "", authorId: "rachel", timestamp: localIso(1), severity: "watch" }
  ];

  const snapshot = computeWrappedSnapshot({ ...data, tasks: [], timeline: typed }, "rachel");
  assert.deepEqual(
    snapshot?.keyMoments.map((moment) => [moment.id, moment.emoji, moment.closer]),
    [
      ["watch", "👀", "We remember this one."],
      ["voice", "🎙️", "Small notes, real attention."],
      ["appt", "🩺", "You made sure Mum was where she needed to be."]
    ]
  );
});

test("document and task timeline entries get their own emoji", () => {
  const snapshot = computeWrappedSnapshot(
    {
      ...data,
      tasks: [],
      timeline: [
        { id: "doc", type: "document", title: "Referral", description: "", authorId: "rachel", timestamp: localIso(3) },
        { id: "task", type: "task", title: "Task done", description: "", authorId: "rachel", timestamp: localIso(2) }
      ]
    },
    "rachel"
  );

  assert.deepEqual(
    snapshot?.keyMoments.map((moment) => moment.emoji),
    ["📄", "✅"]
  );
});

test("a member with no activity still gets an encouraging snapshot", () => {
  const snapshot = computeWrappedSnapshot({ ...data, tasks: [], timeline: [] }, "ming");
  assert.ok(snapshot);

  assert.equal(snapshot.totalTasksClaimed, 0);
  assert.equal(snapshot.totalDaysActive, 1);
  assert.equal(snapshot.averageTasksPerDay, 0);
  assert.equal(snapshot.medicationOnTimeRatio, 0);
  assert.equal(snapshot.longestStreakDays, 0);
  assert.equal(snapshot.topCategory, "general care");
  assert.equal(snapshot.topCategoryShare, 0);
  assert.deepEqual(snapshot.criticalMoments, [{ emoji: "❤️", count: 1, label: "showed up when it mattered" }]);
  assert.deepEqual(snapshot.keyMoments, []);
  assert.equal(snapshot.keyMomentsTitle, "Quiet care, big impact");
  assert.ok(snapshot.comparisons.length > 0, "comparisons always have at least a fallback");
});

test("streaks break on gaps and ignore unparseable dates", () => {
  const gapped: Task[] = [
    { id: "g1", title: "A", category: "admin", assigneeId: "rachel", dueDate: localIso(1), status: "claimed", priority: "low" },
    { id: "g2", title: "B", category: "admin", assigneeId: "rachel", dueDate: localIso(2), status: "claimed", priority: "low" },
    { id: "g3", title: "C", category: "admin", assigneeId: "rachel", dueDate: localIso(2), status: "claimed", priority: "low" },
    { id: "g4", title: "D", category: "admin", assigneeId: "rachel", dueDate: localIso(20), status: "claimed", priority: "low" },
    { id: "g5", title: "E", category: "admin", assigneeId: "rachel", dueDate: "not a date", status: "claimed", priority: "low" }
  ];

  const snapshot = computeWrappedSnapshot({ ...data, tasks: gapped, timeline: [] }, "rachel");
  assert.equal(snapshot?.longestStreakDays, 2, "duplicate days count once and the gap resets the streak");
  assert.equal(snapshot?.nightShiftCount, 0, "unparseable due dates are not night shifts");
});

test("comparisons are seeded and reproducible, and honour the requested count", () => {
  const first = computeWrappedSnapshot(data, "rachel", { seed: 7, comparisonCount: 2 });
  const second = computeWrappedSnapshot(data, "rachel", { seed: 7, comparisonCount: 2 });

  assert.equal(first?.seed, 7);
  assert.equal(first?.comparisons.length, 2);
  assert.deepEqual(
    first?.comparisons.map((comparison) => comparison.id),
    second?.comparisons.map((comparison) => comparison.id)
  );

  const derived = computeWrappedSnapshot(data, "rachel");
  assert.equal(derived?.seed, hashString("rachel|2|3"));
  assert.equal(derived?.comparisons.length, 4, "four comparisons by default");
});

test("a missing care recipient degrades to a generic name", () => {
  const snapshot = computeWrappedSnapshot({ ...data, recipient: undefined } as unknown as AppData, "rachel");
  assert.equal(snapshot?.recipientName, "your loved one");
});

test("hashString is deterministic and unsigned", () => {
  assert.equal(hashString("rachel|2|3"), hashString("rachel|2|3"));
  assert.notEqual(hashString("rachel|2|3"), hashString("rachel|3|3"));
  assert.ok(hashString("") >= 0);
  assert.ok(Number.isInteger(hashString("ming")) && hashString("ming") >= 0);
});
