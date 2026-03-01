import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../../lib/server";

export async function GET(_: Request, { params }: { params: { articleId: string } }) {
  const { articleId } = params;
  const { store } = getPlatformRuntime();
  return NextResponse.json(await store.getTikTokAssetPack(articleId));
}
