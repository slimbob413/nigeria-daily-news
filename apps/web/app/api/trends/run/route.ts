import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";
import { requireApiSession } from "../../../../server/middleware/auth";

export async function POST() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { workflow } = getPlatformRuntime();
  const result = await workflow.ingestTrends();
  return NextResponse.json(result);
}
