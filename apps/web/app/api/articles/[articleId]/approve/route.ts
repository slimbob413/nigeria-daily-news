import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../../lib/server";

export async function POST(_: Request, { params }: { params: { articleId: string } }) {
  const { articleId } = params;
  const { workflow } = getPlatformRuntime();
  const result = await workflow.approveArticle(articleId, "admin-api");
  return NextResponse.json(result);
}
