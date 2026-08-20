import { strict as assert } from "node:assert";
import { test } from "node:test";

import { ALL_PERMISSIONS, PERMISSION_LABELS, ROLE_LABELS, defaultPermissions, describeAccessExpiry } from "./permissions.ts";

const DAY = 24 * 60 * 60 * 1000;

function inDays(days: number) {
  return new Date(Date.now() + days * DAY).toISOString();
}

test("every permission and role has a label", () => {
  for (const permission of ALL_PERMISSIONS) {
    assert.ok(PERMISSION_LABELS[permission], `missing label for ${permission}`);
  }
  assert.equal(Object.keys(PERMISSION_LABELS).length, ALL_PERMISSIONS.length);
  assert.deepEqual(Object.keys(ROLE_LABELS), ["primary_caregiver", "family_member", "temporary_caregiver"]);
});

test("primary caregivers get every permission", () => {
  const permissions = defaultPermissions("primary_caregiver");
  assert.deepEqual(Object.keys(permissions).sort(), [...ALL_PERMISSIONS].sort());
  assert.ok(ALL_PERMISSIONS.every((permission) => permissions[permission]));
});

test("temporary caregivers can act on care but not administer the circle", () => {
  const permissions = defaultPermissions("temporary_caregiver");
  assert.deepEqual(permissions, {
    see_care_history: true,
    get_notified_care_updates: true,
    create_tasks: true,
    edit_patient_profile: false,
    manage_permissions: false,
    invite_others: false,
    view_documents: true,
    edit_care_notes: true
  });
});

test("family members are read-only on history and updates", () => {
  const permissions = defaultPermissions("family_member");
  assert.deepEqual(permissions, {
    see_care_history: true,
    get_notified_care_updates: true,
    create_tasks: false,
    edit_patient_profile: false,
    manage_permissions: false,
    invite_others: false,
    view_documents: false,
    edit_care_notes: false
  });
});

test("describeAccessExpiry summarizes remaining access", () => {
  assert.equal(describeAccessExpiry(undefined), null);
  assert.equal(describeAccessExpiry("not a date"), null);
  assert.equal(describeAccessExpiry(inDays(-1)), "Access expired");
  assert.equal(describeAccessExpiry(new Date(Date.now() + 1000).toISOString()), "Expires today");
  assert.equal(describeAccessExpiry(inDays(1)), "1 day left");
  assert.equal(describeAccessExpiry(inDays(9)), "9 days left");
  assert.equal(describeAccessExpiry(inDays(30)), "30 days left");
  assert.equal(describeAccessExpiry(inDays(40)), "1 month left");
  assert.equal(describeAccessExpiry(inDays(90)), "3 months left");
});
