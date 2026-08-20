import { NextResponse } from "next/server";

import { authenticateApiRequest, requireCircleMembership } from "@/lib/api-auth";
import type { CareRecipient } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ recipientId: string }> },
) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  try {
    const { recipientId } = await params;
    const { patch } = (await request.json()) as { patch?: Partial<CareRecipient> };
    if (!patch) {
      return NextResponse.json({ error: "Missing care recipient patch" }, { status: 400 });
    }

    if (auth.mode === "mock") {
      return NextResponse.json({ persisted: false, mode: "mock" });
    }

    const { supabase } = auth.actor;
    const recipient = await supabase
      .from("care_recipients")
      .select("care_circle_id")
      .eq("id", recipientId)
      .maybeSingle();

    if (recipient.error) {
      return NextResponse.json({ error: recipient.error.message }, { status: 500 });
    }

    if (!recipient.data) {
      return NextResponse.json({ error: "Care recipient not found" }, { status: 404 });
    }

    const denied = requireCircleMembership(auth.actor, recipient.data.care_circle_id as string | null);
    if (denied) return denied;

    const row = Object.fromEntries(
      Object.entries({
        name: patch.name,
        age: patch.age,
        context: patch.context,
        address: patch.address,
        relationship: patch.relationship,
        country: patch.country,
        phone: patch.phone,
        care_profile: patch.careProfile,
      }).filter(([, value]) => value !== undefined),
    );

    const { error } = await supabase
      .from("care_recipients")
      .update(row)
      .eq("id", recipientId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ persisted: true });
  } catch {
    return NextResponse.json({ error: "Could not update care recipient" }, { status: 500 });
  }
}
