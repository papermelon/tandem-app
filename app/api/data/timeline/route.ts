import { NextResponse } from "next/server";

import { getErrorMessage } from "@/lib/error-message";
import { persistTimelineItem } from "@/lib/supabase/mutations";
import type { TimelineItem } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { item } = (await request.json()) as { item?: TimelineItem };
    if (!item) {
      return NextResponse.json({ error: "Missing timeline item payload" }, { status: 400 });
    }

    const persisted = await persistTimelineItem(item);
    return NextResponse.json({ persisted });
  } catch (error) {
    console.error("Failed to persist timeline item", error);
    return NextResponse.json({ error: getErrorMessage(error, "Could not persist timeline item") }, { status: 500 });
  }
}
