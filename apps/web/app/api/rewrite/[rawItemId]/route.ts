import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";
import { requireApiSession } from "../../../../server/middleware/auth";

export async function POST(_: Request, { params }: { params: { rawItemId: string } }) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { rawItemId } = params;
  const { workflow } = getPlatformRuntime();
  const draft = await workflow.rewriteRawItem(rawItemId);
  return NextResponse.json(draft);
}
