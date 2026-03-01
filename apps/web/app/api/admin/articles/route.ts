import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";

export async function GET() {
  const { workflow } = getPlatformRuntime();
  return NextResponse.json((await workflow.snapshot()).articleDrafts);
}
