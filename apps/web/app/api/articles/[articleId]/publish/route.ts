import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../../lib/server";

export async function POST(_: Request, { params }: { params: { articleId: string } }) {
  const { articleId } = params;
  const { env, workflow } = getPlatformRuntime();
  const result = await workflow.publishArticle(articleId, env.APP_BASE_URL);
  return NextResponse.json(result);
}
