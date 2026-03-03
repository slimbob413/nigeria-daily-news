/**
 * Integration test — runs the full AI-native newsroom pipeline.
 * Tests: ingestion → semantic grouping → story packets → grounded rewrite → risk assessment → channel optimization
 * Usage: npx tsx test-pipeline.ts
 */
import "dotenv/config";
import { createNewsroomWorkflow, getNewsroomStore, groupRawItemsBySimilarity } from "@newsroom/core";
import {
  createEditorialAdapter,
  createInstagramPublisher,
  createIntelligenceAdapter,
  createSourceAdapters,
  createTikTokMediaAdapter,
  createTikTokPublisher,
  createTrendAdapters,
  createXPublisher,
} from "@newsroom/integrations";

async function main() {
  console.log("\n=== Nigeria AI-Native Newsroom Pipeline Test ===\n");

  // Force DRY_RUN so we don't accidentally post to X or generate paid assets
  process.env.DRY_RUN = "true";

  const store = getNewsroomStore();
  const workflow = createNewsroomWorkflow({
    store,
    sourceAdapters: createSourceAdapters(),
    trendAdapters: createTrendAdapters(),
    editorial: createEditorialAdapter(),
    intelligence: createIntelligenceAdapter(),
    xPublisher: createXPublisher(),
    tiktok: createTikTokMediaAdapter(),
    instagram: createInstagramPublisher(),
    tiktokPublisher: createTikTokPublisher(),
  });

  // Step 1: Ingest News
  console.log("--- Step 1: Ingest News ---");
  try {
    const ingestResult = await workflow.ingestNews();
    console.log(
      `  Fetched: ${ingestResult.totalFetched}, Inserted: ${ingestResult.inserted}, Duplicates: ${ingestResult.duplicates}`
    );
  } catch (err) {
    console.error("  News ingestion failed:", err);
  }

  // Step 2: Semantic Grouping (Phase 1)
  console.log("\n--- Step 2: Semantic Grouping ---");
  const rawItems = await store.listRawItems();
  const groups = groupRawItemsBySimilarity(rawItems);
  const multiSourceGroups = groups.filter((g) => g.rawItemIds.length >= 2);
  console.log(`  Total items: ${rawItems.length}`);
  console.log(`  Semantic groups: ${groups.length}`);
  console.log(`  Multi-source groups: ${multiSourceGroups.length}`);
  if (multiSourceGroups.length > 0) {
    console.log(`  Largest group: "${multiSourceGroups[0].representativeTitle}" (${multiSourceGroups[0].rawItemIds.length} sources)`);
  }

  // Step 3: AI Pipeline Rewrite (Phase 1-4)
  console.log("\n--- Step 3: AI Pipeline Rewrite ---");
  if (rawItems.length > 0) {
    const first = rawItems[0];
    console.log(`  Processing: "${first.title.slice(0, 80)}..."`);
    try {
      const { draft, pipeline } = await workflow.rewriteWithPipeline(first.id);
      console.log(`  Headline: ${draft.headline}`);
      console.log(`  Status: ${draft.status}`);
      console.log(`  Factuality: ${draft.factualityScore}`);

      if (pipeline) {
        console.log(`  Pipeline confidence: ${pipeline.overallConfidence}`);
        console.log(`  Risk: ${pipeline.riskAssessment.overallRisk} (${(pipeline.riskAssessment.overallScore * 100).toFixed(0)}%)`);
        console.log("  Stages:");
        for (const stage of pipeline.stages) {
          console.log(`    ${stage.stage}: ${stage.status} (${(stage.confidence * 100).toFixed(0)}%) [${stage.durationMs}ms]`);
        }
        console.log("  Channel variants generated:");
        console.log(`    X hook: "${pipeline.channelVariants.x.hook.slice(0, 60)}..."`);
        console.log(`    TikTok hook: "${pipeline.channelVariants.tiktok.hook.slice(0, 60)}..."`);
        console.log(`    Blog headline: "${pipeline.channelVariants.blog.headline.slice(0, 60)}..."`);
        console.log(`    Instagram: ${pipeline.channelVariants.instagram.hashtags.join(", ")}`);
      }
    } catch (err) {
      console.error("  Pipeline rewrite failed:", err);
    }
  }

  // Step 4: Ingest Trends
  console.log("\n--- Step 4: Ingest Trends ---");
  try {
    const trendResult = await workflow.ingestTrends();
    console.log(`  Signals: ${trendResult.signals}, Clusters: ${trendResult.clusters}`);
  } catch (err) {
    console.error("  Trend ingestion failed:", err);
  }

  // Step 5: Trend Intelligence (Phase 5)
  console.log("\n--- Step 5: Trend Intelligence ---");
  try {
    const interpretations = await workflow.interpretTrends();
    console.log(`  Interpreted: ${interpretations.length} trends`);
    const newsworthy = interpretations.filter((i) => i.newsworthy);
    console.log(`  Newsworthy: ${newsworthy.length}`);
    for (const interp of interpretations.slice(0, 3)) {
      console.log(`  [${interp.significance}] ${interp.label}: ${interp.explanation.slice(0, 100)}...`);
    }
  } catch (err) {
    console.error("  Trend interpretation failed:", err);
  }

  // Summary
  const allDrafts = await store.listDrafts();
  const allPublished = await store.listPublishedArticles();
  const allTrends = await store.listTrendClusters();
  const allJobs = await store.listJobRuns();
  const allPackets = await store.listStoryPackets();

  console.log("\n--- Final Snapshot ---");
  console.log(`  Raw Items: ${rawItems.length}`);
  console.log(`  Story Packets: ${allPackets.length}`);
  console.log(`  Drafts: ${allDrafts.length}`);
  console.log(`  Published: ${allPublished.length}`);
  console.log(`  Trend Clusters: ${allTrends.length}`);
  console.log(`  Job Runs: ${allJobs.length}`);

  console.log("\n=== Test Complete ===\n");
}

main().catch(console.error);
