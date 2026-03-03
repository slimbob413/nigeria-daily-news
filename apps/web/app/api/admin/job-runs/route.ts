import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";
import { requireApiSession } from "../../../../server/middleware/auth";

export async function GET() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { store } = getPlatformRuntime();
  return NextResponse.json(await store.listJobRuns());
}
