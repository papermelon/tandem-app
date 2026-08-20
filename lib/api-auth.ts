import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createSupabaseAdmin, hasSupabaseServerEnv } from "@/lib/supabase/server";

export type ApiActor = {
  supabase: SupabaseClient;
  authUserId: string;
  userId: string;
  careCircleIds: string[];
};

export type ApiAuth =
  | { mode: "mock" }
  | { mode: "live"; actor: ApiActor }
  | { error: NextResponse };

function bearerToken(request: Request) {
  const header = request.headers.get("authorization");
  if (!header) return null;
  const token = header.replace(/^Bearer\s+/i, "").trim();
  return token || null;
}

/**
 * Without Supabase server env the app serves seeded local data, so routes stay
 * open in that mode. Once Supabase is configured, routes reach real records
 * through the service role key and a valid access token becomes mandatory.
 */
export async function authenticateApiRequest(request: Request): Promise<ApiAuth> {
  if (!hasSupabaseServerEnv()) return { mode: "mock" };

  const supabase = createSupabaseAdmin();
  if (!supabase) return { mode: "mock" };

  const token = bearerToken(request);
  if (!token) {
    return { error: NextResponse.json({ error: "Missing bearer token" }, { status: 401 }) };
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return { error: NextResponse.json({ error: "Invalid session" }, { status: 401 }) };
  }

  const profile = await supabase
    .from("users")
    .select("id")
    .eq("auth_user_id", data.user.id)
    .maybeSingle();

  if (profile.error) {
    return { error: NextResponse.json({ error: profile.error.message }, { status: 500 }) };
  }

  if (!profile.data?.id) {
    return {
      error: NextResponse.json({ error: "Create your Tandem profile first." }, { status: 403 })
    };
  }

  const userId = profile.data.id as string;
  const memberships = await supabase
    .from("circle_members")
    .select("care_circle_id")
    .eq("user_id", userId);

  if (memberships.error) {
    return { error: NextResponse.json({ error: memberships.error.message }, { status: 500 }) };
  }

  return {
    mode: "live",
    actor: {
      supabase,
      authUserId: data.user.id,
      userId,
      careCircleIds: (memberships.data ?? [])
        .map((row) => row.care_circle_id as string | null)
        .filter((id): id is string => Boolean(id))
    }
  };
}

export function primaryCircleId(actor: ApiActor) {
  return actor.careCircleIds[0];
}

export function forbidden(message = "You do not have access to that care space.") {
  return NextResponse.json({ error: message }, { status: 403 });
}

export function requireCircleMembership(actor: ApiActor, careCircleId?: string | null) {
  if (!careCircleId) return forbidden("That record is not linked to a care space.");
  if (!actor.careCircleIds.includes(careCircleId)) return forbidden();
  return null;
}
