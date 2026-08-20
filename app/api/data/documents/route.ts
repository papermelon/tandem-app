import { NextResponse } from "next/server";

import { authenticateApiRequest, forbidden, primaryCircleId } from "@/lib/api-auth";
import { persistDocument } from "@/lib/supabase/mutations";
import type { DocumentRecord } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  try {
    const { document } = (await request.json()) as { document?: DocumentRecord };
    if (!document) {
      return NextResponse.json({ error: "Missing document payload" }, { status: 400 });
    }

    if (auth.mode === "mock") {
      return NextResponse.json({ persisted: false, mode: "mock" });
    }

    const careCircleId = primaryCircleId(auth.actor);
    if (!careCircleId) return forbidden("Join a care space before saving documents.");

    const persisted = await persistDocument(document, careCircleId);
    return NextResponse.json({ persisted });
  } catch {
    return NextResponse.json({ error: "Could not persist document" }, { status: 500 });
  }
}
