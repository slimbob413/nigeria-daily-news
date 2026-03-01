import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../../lib/server";

export async function GET() {
  const { store } = getPlatformRuntime();
  const interpretations = await store.listTrendInterpretations();
  return NextResponse.json({ interpretations });
}

export async function POST() {
  const { workflow } = getPlatformRuntime();
  const interpretations = await workflow.interpretTrends();
  return NextResponse.json({
    count: interpretations.length,
    newsworthy: interpretations.filter((i) => i.newsworthy).length,
    interpretations,
  });
}
