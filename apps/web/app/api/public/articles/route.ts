import { NextResponse } from "next/server";

import { ensureSeedData, getPlatformRuntime } from "../../../../lib/server";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeedData();
  const { store } = getPlatformRuntime();
  return NextResponse.json(await store.listPublishedArticles());
}
