import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";

export async function GET() {
  const { workflow } = getPlatformRuntime();
  const result = await workflow.ingestNews();
  return NextResponse.json(result);
}

export const POST = GET;
