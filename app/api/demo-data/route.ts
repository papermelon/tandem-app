import { NextResponse } from "next/server";

import { createSeedData } from "@/lib/seed-data";
import { createSupabaseAdmin, hasSupabaseServerEnv } from "@/lib/supabase/server";
import {
  mapCareSignalRow,
  mapDocumentRow,
  mapHandoverRow,
  mapMemberRow,
  mapRecipientRow,
  mapTaskRow,
  mapTimelineRow
} from "@/lib/supabase/row-mappers";
import type { AppData } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  if (!hasSupabaseServerEnv()) {
    return NextResponse.json({ data: createSeedData(), mockMode: true });
  }

  const supabase = createSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ data: createSeedData(), mockMode: true });
  }

  try {
    const [
      usersResult,
      recipientsResult,
      timelineResult,
      tasksResult,
      documentsResult,
      signalsResult,
      handoversResult
    ] = await Promise.all([
      supabase.from("users").select("*").order("created_at", { ascending: true }),
      supabase.from("care_recipients").select("*").limit(1).single(),
      supabase.from("timeline_items").select("*").order("timestamp", { ascending: false }),
      supabase.from("tasks").select("*").order("due_date", { ascending: true }),
      supabase.from("documents").select("*").order("uploaded_at", { ascending: false }),
      supabase.from("care_signals").select("*").order("timestamp", { ascending: false }),
      supabase.from("handovers").select("*").order("created_at", { ascending: false })
    ]);

    if (
      usersResult.error ||
      recipientsResult.error ||
      timelineResult.error ||
      tasksResult.error ||
      documentsResult.error ||
      signalsResult.error ||
      handoversResult.error
    ) {
      throw new Error("Supabase query failed");
    }

    const seed = createSeedData();
    const data: AppData = {
      members: usersResult.data
        ? usersResult.data
            .map((user) => mapMemberRow(user))
            .filter((user): user is NonNullable<typeof user> => Boolean(user))
        : seed.members,
      recipient: recipientsResult.data
        ? mapRecipientRow(recipientsResult.data, {
            careProfile: seed.recipient.careProfile!,
            relationship: seed.recipient.relationship,
            country: seed.recipient.country,
            phone: seed.recipient.phone
          })
        : seed.recipient,
      timeline: (timelineResult.data ?? []).map(mapTimelineRow),
      tasks: (tasksResult.data ?? []).map(mapTaskRow),
      documents: (documentsResult.data ?? []).map(mapDocumentRow),
      careSignals: (signalsResult.data ?? []).map(mapCareSignalRow),
      handovers: (handoversResult.data ?? []).map(mapHandoverRow),
      handoverSessions: seed.handoverSessions,
      loadCategories: seed.loadCategories
    };

    return NextResponse.json({ data, mockMode: false });
  } catch {
    return NextResponse.json({ data: createSeedData(), mockMode: true });
  }
}
