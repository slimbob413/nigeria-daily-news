import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../../lib/server";
import { requireApiSession } from "../../../../../server/middleware/auth";

export async function POST(_: Request, { params }: { params: { articleId: string } }) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { articleId } = params;
  const { workflow } = getPlatformRuntime();
  const result = await workflow.approveArticle(articleId, "admin-api");
  return NextResponse.json(result);
}
