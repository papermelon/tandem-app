import { randomUUID } from "crypto";
import { NextResponse } from "next/server";

import { createSeedData } from "@/lib/seed-data";
import { getErrorMessage } from "@/lib/error-message";
import { getInitials, getUserDisplayName } from "@/lib/user-utils";
import {
  mapCareSignalRow,
  mapDocumentRow,
  mapHandoverRow,
  mapCircleMemberRows,
  mapRecipientRow,
  mapTaskRow,
  mapTimelineRow
} from "@/lib/supabase/row-mappers";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import type { AppData } from "@/lib/types";

export const runtime = "nodejs";

type RecipientDraft = {
  name?: string;
  age?: number;
  relationship?: string;
  country?: string;
  context?: string;
  address?: string;
};

async function getSignedInProfile(request: Request) {
  const session = await requireAuthenticatedUser(request, createSupabaseAdmin());
  if ("error" in session) return session;

  const { supabase, user } = session;
  const displayName = getUserDisplayName(user);

  const existing = await supabase
    .from("users")
    .select("id, name, role, avatar, phone, is_default_caregiver")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (existing.error) {
    return { error: NextResponse.json({ error: existing.error.message }, { status: 500 }) };
  }

  if (existing.data) {
    return { supabase, profile: existing.data };
  }

  const inserted = await supabase
    .from("users")
    .insert({
      id: `user-${user.id.slice(0, 8)}`,
      auth_user_id: user.id,
      name: displayName,
      role: "Family caregiver",
      avatar: getInitials(displayName),
      is_default_caregiver: true
    })
    .select("id, name, role, avatar, phone, is_default_caregiver")
    .single();

  if (inserted.error) {
    return { error: NextResponse.json({ error: inserted.error.message }, { status: 500 }) };
  }

  return { supabase, profile: inserted.data };
}

async function loadCircleData(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdmin>>,
  userId: string
) {
  const membershipsResult = await supabase
    .from("circle_members")
    .select("care_circle_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (membershipsResult.error) {
    throw new Error(membershipsResult.error.message);
  }

  const careCircleId = membershipsResult.data?.[0]?.care_circle_id;
  if (!careCircleId) {
    return { needsOnboarding: true as const, data: null };
  }

  const [
    membersResult,
    recipientResult,
    timelineResult,
    tasksResult,
    documentsResult,
    signalsResult,
    handoversResult
  ] = await Promise.all([
    supabase
      .from("circle_members")
      .select("users:user_id(id, name, role, avatar, phone, is_default_caregiver, category_preferences, load_capacity_pct)")
      .eq("care_circle_id", careCircleId),
    supabase.from("care_recipients").select("*").eq("care_circle_id", careCircleId).limit(1).maybeSingle(),
    supabase.from("timeline_items").select("*").eq("care_circle_id", careCircleId).order("timestamp", { ascending: false }),
    supabase.from("tasks").select("*").eq("care_circle_id", careCircleId).order("due_date", { ascending: true }),
    supabase.from("documents").select("*").eq("care_circle_id", careCircleId).order("uploaded_at", { ascending: false }),
    supabase.from("care_signals").select("*").eq("care_circle_id", careCircleId).order("timestamp", { ascending: false }),
    supabase.from("handovers").select("*").eq("care_circle_id", careCircleId).order("created_at", { ascending: false })
  ]);

  if (
    membersResult.error ||
    recipientResult.error ||
    timelineResult.error ||
    tasksResult.error ||
    documentsResult.error ||
    signalsResult.error ||
    handoversResult.error
  ) {
    throw new Error(
      membersResult.error?.message ||
        recipientResult.error?.message ||
        timelineResult.error?.message ||
        tasksResult.error?.message ||
        documentsResult.error?.message ||
        signalsResult.error?.message ||
        handoversResult.error?.message ||
        "Supabase query failed"
    );
  }

  if (!recipientResult.data) {
    return { needsOnboarding: true as const, data: null };
  }

  const seed = createSeedData();
  const data: AppData = {
    members: mapCircleMemberRows(membersResult.data ?? []),
    recipient: mapRecipientRow(recipientResult.data, { careProfile: seed.recipient.careProfile }),
    timeline: (timelineResult.data ?? []).map(mapTimelineRow),
    tasks: (tasksResult.data ?? []).map(mapTaskRow),
    documents: (documentsResult.data ?? []).map(mapDocumentRow),
    careSignals: (signalsResult.data ?? []).map(mapCareSignalRow),
    handovers: (handoversResult.data ?? []).map(mapHandoverRow),
    handoverSessions: seed.handoverSessions,
    loadCategories: seed.loadCategories
  };

  return { needsOnboarding: false as const, data };
}

export async function GET(request: Request) {
  const session = await getSignedInProfile(request);
  if ("error" in session) return session.error;

  try {
    const result = await loadCircleData(session.supabase, session.profile.id);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Could not load live care data") },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSignedInProfile(request);
  if ("error" in session) return session.error;

  const body = (await request.json().catch(() => ({}))) as { recipient?: RecipientDraft };
  const draft = body.recipient ?? {};
  const name = draft.name?.trim();

  if (!name) {
    return NextResponse.json({ error: "Care recipient name is required" }, { status: 400 });
  }

  const careCircleId = `circle-${randomUUID().slice(0, 8)}`;
  const recipientId = `recipient-${randomUUID().slice(0, 8)}`;
  const relationship = draft.relationship?.trim() || "Family member";
  const country = draft.country?.trim() || "Singapore";

  const circleResult = await session.supabase
    .from("care_circles")
    .insert({
      id: careCircleId,
      name: `${name}'s care circle`,
      created_by: session.profile.id
    });

  if (circleResult.error) {
    return NextResponse.json({ error: circleResult.error.message }, { status: 500 });
  }

  const memberResult = await session.supabase.from("circle_members").insert({
    care_circle_id: careCircleId,
    user_id: session.profile.id,
    member_role: "lead caregiver"
  });

  if (memberResult.error) {
    return NextResponse.json({ error: memberResult.error.message }, { status: 500 });
  }

  const recipientResult = await session.supabase.from("care_recipients").insert({
    id: recipientId,
    care_circle_id: careCircleId,
    name,
    age: Number.isFinite(draft.age) ? draft.age : 0,
    relationship,
    country,
    context: draft.context?.trim() || `${relationship} in ${country}. Add care notes as you learn them.`,
    address: draft.address?.trim() || country,
    care_profile: {
      summary: "New care profile. Add food, mobility, medication, and safety notes during setup.",
      updatedAt: new Date().toISOString().slice(0, 10),
      sections: []
    }
  });

  if (recipientResult.error) {
    return NextResponse.json({ error: recipientResult.error.message }, { status: 500 });
  }

  try {
    const result = await loadCircleData(session.supabase, session.profile.id);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: getErrorMessage(error, "Created circle but could not reload live care data") },
      { status: 500 }
    );
  }
}
