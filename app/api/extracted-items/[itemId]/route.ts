import { NextResponse } from "next/server";

import { authenticateApiRequest } from "@/lib/api-auth";
import { updateExtractedItem } from "@/lib/captures";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  const { itemId } = await params;
  const body = (await request.json().catch(() => ({}))) as {
    patch?: Parameters<typeof updateExtractedItem>[1];
  };

  if (auth.mode === "mock") {
    return NextResponse.json({ ok: true, mode: "mock" });
  }

  try {
    await updateExtractedItem(itemId, body.patch ?? {}, auth.actor.careCircleIds);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not update item." },
      { status: 500 }
    );
  }
}
