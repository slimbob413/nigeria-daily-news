import { NextResponse } from "next/server";

import { ensureSeedData, getPlatformRuntime } from "../../../../../lib/server";

export const dynamic = "force-dynamic";

export async function GET(_: Request, { params }: { params: { slug: string } }) {
  await ensureSeedData();
  const { slug } = params;
  const { store } = getPlatformRuntime();
  const article = await store.getPublishedBySlug(slug);
  if (!article) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(article);
}
