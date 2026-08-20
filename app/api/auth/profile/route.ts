import { NextResponse } from "next/server";

import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { getInitials, getUserDisplayName } from "@/lib/user-utils";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const supabase = createSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ mode: "mock" });
  }

  const session = await requireAuthenticatedUser(request, supabase);
  if ("error" in session) return session.error;

  const body = (await request.json().catch(() => ({}))) as { name?: string };
  const displayName =
    body.name?.trim() ||
    getUserDisplayName(session.user);

  const existing = await supabase
    .from("users")
    .select("id, name, role, avatar, phone, is_default_caregiver")
    .eq("auth_user_id", session.user.id)
    .maybeSingle();

  if (existing.error) {
    return NextResponse.json({ error: existing.error.message }, { status: 500 });
  }

  if (existing.data) {
    return NextResponse.json({ profile: existing.data });
  }

  const inserted = await supabase
    .from("users")
    .insert({
      id: `user-${session.user.id.slice(0, 8)}`,
      auth_user_id: session.user.id,
      name: displayName,
      role: "Family caregiver",
      avatar: getInitials(displayName),
      is_default_caregiver: true,
    })
    .select("id, name, role, avatar, phone, is_default_caregiver")
    .single();

  if (inserted.error) {
    return NextResponse.json({ error: inserted.error.message }, { status: 500 });
  }

  return NextResponse.json({ profile: inserted.data });
}
