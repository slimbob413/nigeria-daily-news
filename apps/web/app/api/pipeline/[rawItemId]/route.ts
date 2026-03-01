import { NextResponse } from "next/server";

import { getPlatformRuntime } from "../../../../lib/server";

export async function POST(_: Request, { params }: { params: { rawItemId: string } }) {
  const { rawItemId } = params;
  const { workflow } = getPlatformRuntime();
  const result = await workflow.rewriteWithPipeline(rawItemId);
  return NextResponse.json({
    draft: result.draft,
    pipeline: result.pipeline
      ? {
          storyPacketId: result.pipeline.storyPacketId,
          stages: result.pipeline.stages,
          riskAssessment: result.pipeline.riskAssessment,
          overallConfidence: result.pipeline.overallConfidence,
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
