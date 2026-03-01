import cron from "node-cron";

import { getPlatformRuntime } from "../../lib/server";

let initialized = false;

export function initScheduler() {
  if (initialized) return;
  initialized = true;

  const { workflow, env } = getPlatformRuntime();

  console.log("[scheduler] Starting node-cron jobs...");

  // Ingest news every 15 minutes, then auto-publish new articles
  cron.schedule("*/15 * * * *", async () => {
    console.log("[scheduler] Running news ingestion...");
    try {
      const result = await workflow.ingestNews();
      console.log(
        `[scheduler] Ingested: ${result.totalFetched} fetched, ${result.inserted} new, ${result.duplicates} dupes`
      );

      // Auto-publish via AI pipeline (story packets + grounded rewrite + risk assessment)
      if (result.inserted > 0) {
        console.log("[scheduler] Running AI pipeline auto-publish...");
        const pubResult = await workflow.autoPublishBatchWithPipeline(env.APP_BASE_URL, 5);
        console.log(
          `[scheduler] AI pipeline: ${pubResult.published} published, ${pubResult.failed} failed, ${pubResult.pipelineResults.length} processed`
        );
      }
    } catch (err) {
      console.error("[scheduler] News ingestion/publish failed:", err);
    }
  });

  // Ingest trends every hour
  cron.schedule("0 * * * *", async () => {
    console.log("[scheduler] Running trend ingestion...");
    try {
      const result = await workflow.ingestTrends();
      console.log(`[scheduler] Trends: ${result.signals} signals, ${result.clusters} clusters`);

      // Interpret trends with AI (Phase 5)
      const interpretations = await workflow.interpretTrends();
      const newsworthy = interpretations.filter((i) => i.newsworthy);
      console.log(
        `[scheduler] Trend intelligence: ${interpretations.length} interpreted, ${newsworthy.length} newsworthy`
      );
    } catch (err) {
      console.error("[scheduler] Trend ingestion failed:", err);
    }
  });

  // Daily aggregation at 6 AM WAT (5 AM UTC)
  cron.schedule("0 5 * * *", async () => {
    console.log("[scheduler] Running daily aggregation...");
    try {
      const result = await workflow.runDailyAggregation(env.APP_BASE_URL);
      console.log("[scheduler] Daily aggregation complete:", result);
    } catch (err) {
      console.error("[scheduler] Daily aggregation failed:", err);
    }
  });

  console.log("[scheduler] Cron jobs registered: news+publish/15min, trends/1h, aggregation/daily@6AM-WAT");
}
