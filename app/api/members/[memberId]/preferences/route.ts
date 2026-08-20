import { NextResponse } from "next/server";

import { authenticateApiRequest, forbidden } from "@/lib/api-auth";
import type { TaskCategory } from "@/lib/types";

export const runtime = "nodejs";

const ALLOWED_CATEGORIES: TaskCategory[] = [
  "appointment",
  "transport",
  "medication",
  "admin",
  "finance",
  "check-in",
  "home safety"
];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  const { memberId } = await params;
  const body = (await request.json().catch(() => ({}))) as {
    categoryPreferences?: string[];
    loadCapacityPct?: number;
  };

  if (auth.mode === "mock") {
    // Mock mode — provider persists locally.
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  const { supabase, careCircleIds } = auth.actor;

  if (careCircleIds.length === 0) {
    return forbidden("Join a care space before updating caregiver preferences.");
  }

  const sharedCircle = await supabase
    .from("circle_members")
    .select("id")
    .eq("user_id", memberId)
    .in("care_circle_id", careCircleIds)
    .maybeSingle();

  if (sharedCircle.error) {
    return NextResponse.json({ ok: false, error: sharedCircle.error.message }, { status: 500 });
  }

  if (!sharedCircle.data) {
    return forbidden("That caregiver is not in your care space.");
  }

  const patch: Record<string, unknown> = {};
  if (Array.isArray(body.categoryPreferences)) {
    patch.category_preferences = body.categoryPreferences.filter((c): c is TaskCategory =>
      ALLOWED_CATEGORIES.includes(c as TaskCategory)
    );
  }
  if (typeof body.loadCapacityPct === "number" && Number.isFinite(body.loadCapacityPct)) {
    patch.load_capacity_pct = Math.max(0, Math.min(200, Math.round(body.loadCapacityPct)));
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabase.from("users").update(patch).eq("id", memberId);
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
