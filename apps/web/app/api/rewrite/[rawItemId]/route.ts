import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";

export async function POST(_: Request, { params }: { params: { rawItemId: string } }) {
  const { rawItemId } = params;
  const { workflow } = getPlatformRuntime();
  const draft = await workflow.rewriteRawItem(rawItemId);
  return NextResponse.json(draft);
}
