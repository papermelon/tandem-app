import { NextResponse } from "next/server";

import { authenticateApiRequest, forbidden, primaryCircleId } from "@/lib/api-auth";
import { updatePersistedTask } from "@/lib/supabase/mutations";
import type { Task } from "@/lib/types";

export const runtime = "nodejs";

export async function PATCH(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  try {
    const { taskId } = await params;
    const { patch } = (await request.json()) as { patch?: Partial<Task> };
    if (!patch) {
      return NextResponse.json({ error: "Missing task patch" }, { status: 400 });
    }

    if (auth.mode === "mock") {
      return NextResponse.json({ persisted: false, mode: "mock" });
    }

    const careCircleId = primaryCircleId(auth.actor);
    if (!careCircleId) return forbidden("Join a care space before updating tasks.");

    const persisted = await updatePersistedTask(taskId, patch, careCircleId);
    return NextResponse.json({ persisted });
  } catch {
    return NextResponse.json({ error: "Could not update task" }, { status: 500 });
  }
}
