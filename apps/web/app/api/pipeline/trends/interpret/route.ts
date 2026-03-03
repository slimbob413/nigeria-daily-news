import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../../lib/server";
import { requireApiSession } from "../../../../../server/middleware/auth";

export async function GET() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { store } = getPlatformRuntime();
  const interpretations = await store.listTrendInterpretations();
  return NextResponse.json({ interpretations });
}

export async function POST() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { workflow } = getPlatformRuntime();
  const interpretations = await workflow.interpretTrends();
  return NextResponse.json({
    count: interpretations.length,
    newsworthy: interpretations.filter((i) => i.newsworthy).length,
    interpretations,
  });
}
