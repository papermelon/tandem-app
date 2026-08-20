import { strict as assert } from "node:assert";
import { test } from "node:test";

import {
  autoBriefing,
  autoCareHistory,
  autoDailyChecklist,
  autoOtherCaregivers,
  autoUpcomingAppointments,
  buildHandoverDraft
} from "./handover-utils.ts";
import type { AppData, CareRecipient, FamilyMember, Task, TimelineItem } from "./types.ts";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function fromNow(days: number) {
  return new Date(Date.now() + days * MS_PER_DAY).toISOString();
}

const recipient: CareRecipient = {
  id: "recipient-mum",
  name: "Mum",
  age: 78,
  context: "Recovering after a hip fracture",
  address: "Blk 123",
  careCircleId: "circle-mum"
};

function task(overrides: Partial<Task> & Pick<Task, "id">): Task {
  return {
    title: "Task",
    category: "admin",
    dueDate: fromNow(1),
    status: "claimed",
    priority: "medium",
    ...overrides
  };
}

function timelineItem(overrides: Partial<TimelineItem> & Pick<TimelineItem, "id">): TimelineItem {
  return {
    type: "note",
    title: "Update",
    description: "Description",
    authorId: "rachel",
    timestamp: fromNow(-1),
    ...overrides
  };
}

test("autoBriefing highlights the latest note, acute signal, and open task count", () => {
  const briefing = autoBriefing(
    recipient,
    [
      timelineItem({ id: "n1", type: "voice update", title: "Slept well" }),
      timelineItem({ id: "n2", type: "care signal", title: "Skipped dinner", severity: "watch" })
    ],
    [task({ id: "t1" }), task({ id: "t2", status: "done" })]
  );

  assert.equal(
    briefing,
    "Mum — Recovering after a hip fracture. Recent: Slept well. Watch: Skipped dinner. 1 open task in the queue."
  );
});

test("autoBriefing reassures when there is nothing recent to flag", () => {
  const briefing = autoBriefing(recipient, [], []);
  assert.equal(
    briefing,
    "Mum — Recovering after a hip fracture. No new notes in the past few days. No acute issues flagged. 0 open tasks in the queue."
  );
});

test("autoCareHistory keeps only recent entries, newest-first order preserved, capped at 8", () => {
  const timeline = [
    timelineItem({ id: "old", timestamp: fromNow(-30) }),
    timelineItem({ id: "future", timestamp: fromNow(2) }),
    timelineItem({ id: "broken", timestamp: "not a date" }),
    ...Array.from({ length: 9 }, (_, index) =>
      timelineItem({ id: `recent-${index}`, title: `Recent ${index}`, timestamp: fromNow(-1) })
    )
  ];

  const history = autoCareHistory(timeline);

  assert.equal(history.length, 8);
  assert.deepEqual(
    history.map((entry) => entry.title),
    Array.from({ length: 8 }, (_, index) => `Recent ${index}`)
  );
  assert.ok(history.every((entry) => entry.id.startsWith("hh-")));
  assert.deepEqual(history[0]?.images, []);
  assert.equal(new Set(history.map((entry) => entry.id)).size, 8, "ids are unique");
});

test("autoCareHistory honours a custom window", () => {
  const timeline = [timelineItem({ id: "n1", timestamp: fromNow(-20) })];
  assert.equal(autoCareHistory(timeline, 7).length, 0);
  assert.equal(autoCareHistory(timeline, 30).length, 1);
});

test("autoUpcomingAppointments merges upcoming appointment tasks and timeline items", () => {
  const appointments = autoUpcomingAppointments(
    [
      task({ id: "t1", category: "appointment", title: "Polyclinic review", dueDate: fromNow(3) }),
      task({ id: "t2", category: "appointment", title: "Past review", dueDate: fromNow(-3) }),
      task({ id: "t3", category: "appointment", title: "Far review", dueDate: fromNow(30) }),
      task({ id: "t4", category: "admin", title: "AIC form", dueDate: fromNow(1) })
    ],
    [
      timelineItem({ id: "n1", type: "appointment", title: "Physio session", timestamp: fromNow(2) }),
      timelineItem({ id: "n2", type: "appointment", title: "Old session", timestamp: fromNow(-2) }),
      timelineItem({ id: "n3", type: "note", title: "Note", timestamp: fromNow(2) })
    ]
  );

  assert.deepEqual(
    appointments.map((entry) => entry.title),
    ["Polyclinic review", "Physio session"]
  );
  assert.ok(appointments.every((entry) => entry.id.startsWith("ha-")));
});

test("autoUpcomingAppointments caps the list at 8", () => {
  const tasks = Array.from({ length: 12 }, (_, index) =>
    task({ id: `t${index}`, category: "appointment", dueDate: fromNow(1) })
  );
  assert.equal(autoUpcomingAppointments(tasks, []).length, 8);
});

test("autoOtherCaregivers excludes the departing caregiver and flags availability", () => {
  const members: FamilyMember[] = [
    { id: "rachel", name: "Rachel", role: "Lead", avatar: "R", loadCapacityPct: 95, phone: "+65 1" },
    { id: "ming", name: "Ming", role: "Sibling", avatar: "M", loadCapacityPct: 30 },
    { id: "lina", name: "Lina", role: "Sibling", avatar: "L" }
  ];

  const others = autoOtherCaregivers(members, "rachel");

  assert.deepEqual(others, [
    { memberId: "ming", name: "Ming", loadPct: 30, phone: undefined, available: true },
    { memberId: "lina", name: "Lina", loadPct: 50, phone: undefined, available: true }
  ]);
  assert.equal(autoOtherCaregivers(members, "ming")[0]?.available, false, "95% load is unavailable");
  assert.equal(autoOtherCaregivers(members, "ming")[0]?.phone, "+65 1");
});

test("autoDailyChecklist picks one open task per category, capped at 5", () => {
  const tasks = [
    task({ id: "t1", category: "medication", title: "Morning meds", status: "done" }),
    task({ id: "t2", category: "medication", title: "Evening meds", notes: "After dinner" }),
    task({ id: "t3", category: "medication", title: "Refill" }),
    task({ id: "t4", category: "transport", title: "Ride to clinic" }),
    task({ id: "t5", category: "admin", title: "AIC form" }),
    task({ id: "t6", category: "finance", title: "Invoice" }),
    task({ id: "t7", category: "check-in", title: "Call" }),
    task({ id: "t8", category: "home safety", title: "Grab bar" })
  ];

  const checklist = autoDailyChecklist(tasks);

  assert.deepEqual(
    checklist.map((item) => item.label),
    ["Evening meds", "Ride to clinic", "AIC form", "Invoice", "Call"]
  );
  assert.equal(checklist[0]?.description, "After dinner");
  assert.ok(checklist.every((item) => item.completed === false && item.id.startsWith("hc-")));
});

test("autoDailyChecklist falls back to a default routine when nothing is open", () => {
  const checklist = autoDailyChecklist([task({ id: "t1", status: "done" })]);
  assert.deepEqual(
    checklist.map((item) => item.label),
    ["Morning medication routine", "Mobility exercises", "Evening check-in call"]
  );
});

test("buildHandoverDraft assembles every handover section", () => {
  const data = {
    recipient,
    members: [
      { id: "rachel", name: "Rachel", role: "Lead", avatar: "R" },
      { id: "ming", name: "Ming", role: "Sibling", avatar: "M" }
    ],
    tasks: [task({ id: "t1", category: "appointment", title: "Polyclinic review", dueDate: fromNow(2) })],
    timeline: [timelineItem({ id: "n1", title: "Slept well" })]
  } as AppData;

  const draft = buildHandoverDraft(data, "rachel");

  assert.match(draft.briefing, /^Mum — /);
  assert.deepEqual(
    draft.careHistory.map((entry) => entry.title),
    ["Slept well"]
  );
  assert.deepEqual(
    draft.upcomingAppointments.map((entry) => entry.title),
    ["Polyclinic review"]
  );
  assert.deepEqual(
    draft.otherCaregivers.map((entry) => entry.memberId),
    ["ming"]
  );
  assert.deepEqual(
    draft.dailyChecklist.map((item) => item.label),
    ["Polyclinic review"]
  );
});
