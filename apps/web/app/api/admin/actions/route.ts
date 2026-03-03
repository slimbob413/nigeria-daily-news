import { NextResponse } from "next/server";

import { ensureSeedData, getPlatformRuntime } from "../../../../lib/server";
import { getSession } from "../../../../server/middleware/auth";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSeedData();
  const { workflow, env } = getPlatformRuntime();
  const body = await req.json();
  const action = body.action as string;

  try {
    switch (action) {
      case "ingest-and-publish": {
        const ingestResult = await workflow.ingestNews();
        const publishResult = await workflow.autoPublishBatchWithPipeline(env.APP_BASE_URL, 10);
        return NextResponse.json({
          ok: true,
          message: `Ingested ${ingestResult.inserted} new items, published ${publishResult.published} articles (AI pipeline).`,
          ingest: ingestResult,
          publish: publishResult,
        });
      }

      case "refresh-trends": {
        const result = await workflow.ingestTrends();
        return NextResponse.json({
          ok: true,
          message: `Refreshed trends: ${result.signals} signals, ${result.clusters} clusters.`,
          trends: result,
        });
      }

      case "publish-batch": {
        const limit = body.limit ?? 5;
        const result = await workflow.autoPublishBatchWithPipeline(env.APP_BASE_URL, limit);
        return NextResponse.json({
          ok: true,
          message: `Published ${result.published} articles, ${result.failed} failed (AI pipeline).`,
          publish: result,
        });
      }

      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
