import { NextResponse } from "next/server";

import { authenticateApiRequest, forbidden, primaryCircleId } from "@/lib/api-auth";
import { persistTimelineItem } from "@/lib/supabase/mutations";
import type { TimelineItem } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  try {
    const { item } = (await request.json()) as { item?: TimelineItem };
    if (!item) {
      return NextResponse.json({ error: "Missing timeline item payload" }, { status: 400 });
    }

    if (auth.mode === "mock") {
      return NextResponse.json({ persisted: false, mode: "mock" });
    }

    const careCircleId = primaryCircleId(auth.actor);
    if (!careCircleId) return forbidden("Join a care space before saving updates.");

    const persisted = await persistTimelineItem(item, careCircleId);
    return NextResponse.json({ persisted });
  } catch {
    return NextResponse.json({ error: "Could not persist timeline item" }, { status: 500 });
  }
}
