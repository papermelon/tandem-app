import { strict as assert } from "node:assert";
import { test } from "node:test";

import { computeCareLoadCategories, summarizeMemberLoad, topCareLoadMember } from "./care-load.ts";
import type { DocumentRecord, FamilyMember, Task, TimelineItem } from "./types.ts";

const members: FamilyMember[] = [
  { id: "rachel", name: "Rachel", role: "Lead", avatar: "R" },
  { id: "ming", name: "Ming", role: "Sibling", avatar: "M" }
];

function task(overrides: Partial<Task> & Pick<Task, "id">): Task {
  return {
    title: "Task",
    category: "admin",
    dueDate: "2026-05-10T00:00:00.000Z",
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
    timestamp: "2026-05-10T00:00:00.000Z",
    ...overrides
  };
}

function document(overrides: Partial<DocumentRecord> & Pick<DocumentRecord, "id">): DocumentRecord {
  return {
    documentType: "Referral",
    title: "Referral letter",
    summary: "Summary",
    uploadedById: "rachel",
    uploadedAt: "2026-05-10T00:00:00.000Z",
    importantDates: [],
    institutions: [],
    careItems: [],
    ...overrides
  };
}

const emptyData = { members, tasks: [], timeline: [], documents: [] };

test("only claimed tasks with a known assignee count toward care load", () => {
  const categories = computeCareLoadCategories({
    ...emptyData,
    tasks: [
      task({ id: "t1", category: "medication", assigneeId: "rachel" }),
      task({ id: "t2", category: "medication", assigneeId: "ming", status: "done" }),
      task({ id: "t3", category: "medication", status: "unclaimed", assigneeId: "ming" }),
      task({ id: "t4", category: "finance" }),
      task({ id: "t5", category: "finance", assigneeId: "stranger" })
    ]
  });

  assert.deepEqual(categories, [{ category: "medication", counts: { rachel: 1, ming: 1 } }]);
});

test("categories are returned in the canonical order", () => {
  const categories = computeCareLoadCategories({
    ...emptyData,
    tasks: [
      task({ id: "t1", category: "finance", assigneeId: "rachel" }),
      task({ id: "t2", category: "appointment", assigneeId: "rachel" }),
      task({ id: "t3", category: "medication", assigneeId: "ming" })
    ]
  });

  assert.deepEqual(
    categories.map((entry) => entry.category),
    ["appointment", "medication", "finance"]
  );
});

test("timeline items map onto care load categories by type", () => {
  const categories = computeCareLoadCategories({
    ...emptyData,
    tasks: [task({ id: "t1", category: "transport", assigneeId: "ming", status: "done" })],
    timeline: [
      timelineItem({ id: "n1" }),
      timelineItem({ id: "n2", type: "appointment" }),
      timelineItem({ id: "n3", type: "document" }),
      timelineItem({ id: "n4", type: "meeting summary" }),
      timelineItem({ id: "n5", type: "task", linkedTaskIds: ["t1"] }),
      timelineItem({ id: "n6", type: "task", linkedTaskIds: ["missing"] }),
      timelineItem({ id: "n7", type: "task" })
    ]
  });

  const byCategory = Object.fromEntries(categories.map((entry) => [entry.category, entry.counts.rachel]));
  assert.equal(byCategory["check-in"], 1, "notes count as check-ins");
  assert.equal(byCategory.appointment, 1);
  assert.equal(byCategory["document handling"], 1);
  assert.equal(byCategory.admin, 3, "meeting summaries and unresolved task links fall back to admin");
  assert.equal(byCategory.transport, 1, "task items inherit the linked task category");
});

test("uploaded documents count as document handling", () => {
  const categories = computeCareLoadCategories({
    ...emptyData,
    documents: [document({ id: "d1" }), document({ id: "d2", uploadedById: "ming" })]
  });

  assert.deepEqual(categories, [{ category: "document handling", counts: { rachel: 1, ming: 1 } }]);
});

test("empty data produces no categories", () => {
  assert.deepEqual(computeCareLoadCategories(emptyData), []);
});

test("summarizeMemberLoad totals counts and rounds share percentages", () => {
  const summaries = summarizeMemberLoad(members, [
    { category: "medication", counts: { rachel: 2, ming: 1 } },
    { category: "admin", counts: { rachel: 1 } }
  ]);

  assert.deepEqual(
    summaries.map((member) => [member.id, member.count, member.sharePct]),
    [
      ["rachel", 3, 75],
      ["ming", 1, 25]
    ]
  );
});

test("summarizeMemberLoad reports zero share when there is no load", () => {
  const summaries = summarizeMemberLoad(members, []);
  assert.deepEqual(
    summaries.map((member) => [member.count, member.sharePct]),
    [
      [0, 0],
      [0, 0]
    ]
  );
});

test("topCareLoadMember returns the heaviest member without mutating the input", () => {
  const summaries = summarizeMemberLoad(members, [{ category: "admin", counts: { rachel: 1, ming: 4 } }]);
  const order = summaries.map((member) => member.id);

  assert.equal(topCareLoadMember(summaries)?.id, "ming");
  assert.deepEqual(
    summaries.map((member) => member.id),
    order
  );
  assert.equal(topCareLoadMember([]), null);
});
