import { NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/api-auth";
import { approveCapture } from "@/lib/captures";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ captureId: string }> }) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  const { captureId } = await params;

  if (auth.mode === "mock") {
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  try {
    const result = await approveCapture(captureId, auth.actor.careCircleIds);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not approve capture." },
      { status: 500 }
    );
  }
}
