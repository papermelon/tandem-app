import { NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/api-auth";
import { ignoreCapture } from "@/lib/captures";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ captureId: string }> }) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  const { captureId } = await params;

  if (auth.mode === "mock") {
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  try {
    await ignoreCapture(captureId, auth.actor.careCircleIds);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not ignore capture." },
      { status: 500 }
    );
  }
}
