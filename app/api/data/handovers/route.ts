import { NextResponse } from "next/server";

import { authenticateApiRequest, forbidden, primaryCircleId } from "@/lib/api-auth";
import { persistHandover } from "@/lib/supabase/mutations";
import type { Handover } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  try {
    const { handover } = (await request.json()) as { handover?: Handover };
    if (!handover) {
      return NextResponse.json({ error: "Missing handover payload" }, { status: 400 });
    }

    if (auth.mode === "mock") {
      return NextResponse.json({ persisted: false, mode: "mock" });
    }

    const careCircleId = primaryCircleId(auth.actor);
    if (!careCircleId) return forbidden("Join a care space before saving handovers.");

    const persisted = await persistHandover(handover, careCircleId);
    return NextResponse.json({ persisted });
  } catch {
    return NextResponse.json({ error: "Could not persist handover" }, { status: 500 });
  }
}
