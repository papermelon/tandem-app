import { NextResponse } from "next/server";

import { updateExtractedItem } from "@/lib/captures";
import { getErrorMessage } from "@/lib/error-message";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ itemId: string }> }) {
  const { itemId } = await params;
  const body = (await request.json()) as {
    patch?: Parameters<typeof updateExtractedItem>[1];
  };

  try {
    await updateExtractedItem(itemId, body.patch ?? {});
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: getErrorMessage(error, "Could not update item.") },
      { status: 500 }
    );
  }
}
