import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";

export async function GET() {
  const { store } = getPlatformRuntime();
  const packets = await store.listStoryPackets();
  return NextResponse.json({ packets });
}

export async function POST() {
  const { workflow } = getPlatformRuntime();
  const result = await workflow.buildStoryPackets();
  return NextResponse.json(result);
}
