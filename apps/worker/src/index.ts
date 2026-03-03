import "dotenv/config";

import IORedis from "ioredis";
import { Queue, Worker } from "bullmq";

import { getEnv } from "@newsroom/config";
import { createNewsroomWorkflow } from "@newsroom/core";
import { getConfiguredNewsroomStore } from "@newsroom/db";
import {
  createEditorialAdapter,
  createInstagramPublisher,
  createIntelligenceAdapter,
  createSourceAdapters,
  createTikTokMediaAdapter,
  createTikTokPublisher,
  createTrendAdapters,
  createXPublisher,
  generateArticleImage,
} from "@newsroom/integrations";

const env = getEnv();
const storeMode = process.env.NEWSROOM_STORE_MODE ?? "memory";

if (storeMode !== "prisma") {
  console.warn(
    "[worker] NEWSROOM_STORE_MODE is not set to prisma. Skipping worker startup because memory-mode stores are process-local and cannot provide live shared data."
  );
  process.exit(0);
}

const workflow = createNewsroomWorkflow({
  store: getConfiguredNewsroomStore(),
  sourceAdapters: createSourceAdapters(),
  trendAdapters: createTrendAdapters(),
  editorial: createEditorialAdapter(),
  intelligence: createIntelligenceAdapter(),
  xPublisher: createXPublisher(),
  tiktok: createTikTokMediaAdapter(),
  instagram: createInstagramPublisher(),
  tiktokPublisher: createTikTokPublisher(),
  imageGenerator: {
    generateArticleImage: (headline, category) =>
      generateArticleImage(headline, category, env.OBJECT_STORAGE_BASE_URL),
  },
});

const connection = new IORedis(env.REDIS_URL, {
  maxRetriesPerRequest: null
});

const queue = new Queue("newsroom-jobs", {
  connection
});

const worker = new Worker(
  "newsroom-jobs",
  async (job) => {
    switch (job.name) {
      case "ingest-news": {
        const ingest = await workflow.ingestNews();
        const publish = await workflow.autoPublishBatchWithPipeline(env.APP_BASE_URL, 5);

        return { ingest, publish };
      }
      case "ingest-trends": {
        const trends = await workflow.ingestTrends();
        const interpretations = await workflow.interpretTrends();
        return {
          trends,
          interpretations: {
            total: interpretations.length,
            newsworthy: interpretations.filter((item) => item.newsworthy).length,
          },
        };
      }
      case "daily-aggregation":
        return workflow.runDailyAggregation(env.APP_BASE_URL);
      default:
        return { skipped: true, reason: `Unsupported job ${job.name}` };
    }
  },
  { connection }
);

worker.on("completed", (job) => {
  console.log(`[worker] completed ${job.name}`);
});

worker.on("failed", (job, error) => {
  console.error(`[worker] failed ${job?.name}`, error);
});

async function bootstrap() {
  await queue.add("ingest-news", {}, { removeOnComplete: true, removeOnFail: 100 });
  await queue.add("ingest-trends", {}, { removeOnComplete: true, removeOnFail: 100 });

  setInterval(async () => {
    await queue.add("ingest-news", {}, { removeOnComplete: true, removeOnFail: 100 });
  }, 15 * 60 * 1000);

  setInterval(async () => {
    await queue.add("ingest-trends", {}, { removeOnComplete: true, removeOnFail: 100 });
  }, 60 * 60 * 1000);

  setInterval(async () => {
    await queue.add("daily-aggregation", {}, { removeOnComplete: true, removeOnFail: 100 });
  }, 24 * 60 * 60 * 1000);
}

bootstrap().catch((error) => {
  console.error("[worker] bootstrap failed", error);
  process.exitCode = 1;
});
