import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";

import { createSupabaseAdmin } from "@/lib/supabase/server";

type SupabaseAdmin = NonNullable<ReturnType<typeof createSupabaseAdmin>>;
type AuthenticatedUserResult =
  | { supabase: SupabaseAdmin; user: User }
  | { error: NextResponse };

export async function requireAuthenticatedUser(
  request: Request,
  supabase: SupabaseAdmin | null
): Promise<AuthenticatedUserResult> {
  if (!supabase) {
    return { error: NextResponse.json({ error: "Supabase is not configured" }, { status: 503 }) };
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return { error: NextResponse.json({ error: "Missing bearer token" }, { status: 401 }) };
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return { error: NextResponse.json({ error: "Invalid session" }, { status: 401 }) };
  }

  return { supabase, user: data.user };
}
