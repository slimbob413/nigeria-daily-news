import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";
import { requireApiSession } from "../../../../server/middleware/auth";

export async function GET() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { store } = getPlatformRuntime();
  const packets = await store.listStoryPackets();
  return NextResponse.json({ packets });
}

export async function POST() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { workflow } = getPlatformRuntime();
  const result = await workflow.buildStoryPackets();
  return NextResponse.json(result);
}
