import { NextResponse } from "next/server";

import { authenticateApiRequest, forbidden, primaryCircleId } from "@/lib/api-auth";
import { persistTasks } from "@/lib/supabase/mutations";
import type { Task } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await authenticateApiRequest(request);
  if ("error" in auth) return auth.error;

  try {
    const { tasks } = (await request.json()) as { tasks?: Task[] };
    if (!tasks?.length) {
      return NextResponse.json({ error: "Missing tasks payload" }, { status: 400 });
    }

    if (auth.mode === "mock") {
      return NextResponse.json({ persisted: false, mode: "mock" });
    }

    const careCircleId = primaryCircleId(auth.actor);
    if (!careCircleId) return forbidden("Join a care space before saving tasks.");

    const persisted = await persistTasks(tasks, careCircleId);
    return NextResponse.json({ persisted });
  } catch {
    return NextResponse.json({ error: "Could not persist tasks" }, { status: 500 });
  }
}
