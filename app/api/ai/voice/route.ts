import { NextResponse } from "next/server";

import { extractCareVoice } from "@/lib/ai/extract-care-voice";
import { authenticateApiRequest } from "@/lib/api-auth";
import { assertUploadSize, clampText, MAX_UPLOAD_BYTES } from "@/lib/limits";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  const formData = await request.formData();
  const text = clampText(String(formData.get("text") ?? ""));
  const file = formData.get("audio");

  if (file instanceof File) {
    try {
      assertUploadSize(file);
    } catch {
      return NextResponse.json(
        { error: `Audio is too large. Limit is ${Math.floor(MAX_UPLOAD_BYTES / (1024 * 1024))}MB.` },
        { status: 413 }
      );
    }
  }

  const extraction = await extractCareVoice({
    text,
    file: file instanceof File ? file : undefined
  });

  return NextResponse.json({ result: extraction.result, mode: extraction.mode });
}
