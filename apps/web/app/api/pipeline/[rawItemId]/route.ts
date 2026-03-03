import { NextResponse } from "next/server";
import type { RewriteMode } from "@newsroom/core";

import { getPlatformRuntime } from "../../../../lib/server";
import { requireApiSession } from "../../../../server/middleware/auth";

export async function POST(req: Request, { params }: { params: { rawItemId: string } }) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  const { rawItemId } = params;

  // Parse mode from query string or request body
  const url = new URL(req.url);
  let mode: RewriteMode = "grounded";
  const queryMode = url.searchParams.get("mode");
  if (queryMode === "faithful" || queryMode === "grounded") {
    mode = queryMode;
  } else {
    try {
      const body = await req.clone().json();
      if (body?.mode === "faithful" || body?.mode === "grounded") {
        mode = body.mode;
      }
    } catch {
      // No JSON body or parse error — use default
    }
  }

  const { workflow } = getPlatformRuntime();
  const result = await workflow.rewriteWithPipeline(rawItemId, mode);
  return NextResponse.json({
    draft: result.draft,
    rewriteMode: mode,
    entityValidation: result.pipeline?.entityValidation ?? null,
    fabricatedUncertainty: result.pipeline?.fabricatedUncertainty ?? null,
    pipeline: result.pipeline
      ? {
          storyPacketId: result.pipeline.storyPacketId,
          stages: result.pipeline.stages,
          riskAssessment: result.pipeline.riskAssessment,
          overallConfidence: result.pipeline.overallConfidence,
          rewriteMode: result.pipeline.rewriteMode,
          entityValidation: result.pipeline.entityValidation,
          fabricatedUncertainty: result.pipeline.fabricatedUncertainty,
          channelVariants: {
            x: result.pipeline.channelVariants.x,
            tiktok: { hook: result.pipeline.channelVariants.tiktok.hook },
            blog: { headline: result.pipeline.channelVariants.blog.headline },
            instagram: { caption: result.pipeline.channelVariants.instagram.caption.slice(0, 100) },
          },
        }
      : null,
  });
}
