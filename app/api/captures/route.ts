import { NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/api-auth";
import { listCaptureEvents, listCaptureEventsByIds } from "@/lib/captures";
import { getErrorMessage } from "@/lib/error-message";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "pending_review";
  const captureId = searchParams.get("capture");

  if (auth.mode === "mock") {
    return NextResponse.json({ captures: [], mode: "mock" });
  }

  const careCircleIds = auth.actor.careCircleIds;

  try {
    const captures = captureId
      ? await listCaptureEventsByIds([captureId], careCircleIds)
      : await listCaptureEvents(status, careCircleIds);
    return NextResponse.json({ captures });
  } catch (error) {
    console.error("Failed to load capture events", error);
    return NextResponse.json({ captures: [], error: getErrorMessage(error, "Could not load captures.") }, { status: 500 });
  }
}
