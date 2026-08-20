import { NextResponse } from "next/server";

import { approveCapture } from "@/lib/captures";
import { getErrorMessage } from "@/lib/error-message";

export const runtime = "nodejs";

export async function POST(_request: Request, { params }: { params: Promise<{ captureId: string }> }) {
  const { captureId } = await params;

  try {
    const result = await approveCapture(captureId);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: getErrorMessage(error, "Could not approve capture.") },
      { status: 500 }
    );
  }
}
