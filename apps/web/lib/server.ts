import { getEnv } from "@newsroom/config";
import { createNewsroomWorkflow } from "@newsroom/core";
import { getConfiguredNewsroomStore } from "@newsroom/db";
import { createEditorialAdapter, createInstagramPublisher, createIntelligenceAdapter, createSourceAdapters, createTikTokMediaAdapter, createTikTokPublisher, createTrendAdapters, createXPublisher, generateArticleImage } from "@newsroom/integrations";
import { initScheduler } from "../server/scheduler";

// Use globalThis to persist singletons across Next.js hot-reloads in dev mode.
// Without this, each module re-evaluation creates a fresh in-memory store and
// the pipeline data is lost between route handler invocations.
interface RuntimeCache {
  env: ReturnType<typeof getEnv>;
  store: ReturnType<typeof getConfiguredNewsroomStore>;
  workflow: ReturnType<typeof createNewsroomWorkflow>;
  bootstrapped: boolean;
  bootstrapPromise: Promise<void> | undefined;
  backgroundRuntimeStarted: boolean;
}

const globalAny = globalThis as typeof globalThis & { __newsroom?: RuntimeCache };

function getOrCreateRuntime(): RuntimeCache {
  if (globalAny.__newsroom) {
    return globalAny.__newsroom;
  }

  const env = getEnv();
  const store = getConfiguredNewsroomStore();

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
    imageGenerator: {
      generateArticleImage: (headline, category) =>
        generateArticleImage(headline, category, env.OBJECT_STORAGE_BASE_URL),
    },
  });

  const runtime: RuntimeCache = {
    env,
    store,
    workflow,
    bootstrapped: false,
    bootstrapPromise: undefined,
    backgroundRuntimeStarted: false,
  };

  globalAny.__newsroom = runtime;
  return runtime;
}

function shouldRunInProcessBackgroundJobs(): boolean {
  if (typeof window !== "undefined") {
    return false;
  }

  if (process.env.NODE_ENV === "test") {
    return false;
  }

  const lifecycle = process.env.npm_lifecycle_event;
  if (lifecycle === "build" || lifecycle === "typecheck") {
    return false;
  }

  return process.env.NEWSROOM_STORE_MODE !== "prisma";
}

function startBackgroundRuntime(runtime: RuntimeCache): void {
  if (!shouldRunInProcessBackgroundJobs()) {
    return;
  }

  if (runtime.backgroundRuntimeStarted) {
    return;
  }
  runtime.backgroundRuntimeStarted = true;

  initScheduler();

  const { store, workflow, env } = runtime;

  // Fire-and-forget: don't block page rendering on AI pipeline
  (async () => {
    const existingPublished = await store.listPublishedArticles();
    if (existingPublished.length > 0) {
      return;
    }

    const existingRaw = await store.listRawItems();
    if (existingRaw.length === 0) {
      const ingestResult = await workflow.ingestNews();
      console.log(
        `[runtime] Primed in-memory store: fetched ${ingestResult.totalFetched}, inserted ${ingestResult.inserted}.`
      );
    }

    const rawItems = await store.listRawItems();
    if (rawItems.length > 0) {
      try {
        const publishResult = await workflow.autoPublishBatch(env.APP_BASE_URL, 10);
        console.log(
          `[runtime] Primed published content: ${publishResult.published} published, ${publishResult.failed} failed.`
        );
      } catch (error) {
        console.error("[runtime] Auto-publish priming failed:", error);
      }
    }

    let trendClusters = await store.listTrendClusters();
    if (trendClusters.length === 0) {
      try {
        const trendResult = await workflow.ingestTrends();
        console.log(
          `[runtime] Primed trends: ${trendResult.signals} signals, ${trendResult.clusters} clusters.`
        );
        trendClusters = await store.listTrendClusters();
      } catch (error) {
        console.error("[runtime] Trend priming failed:", error);
      }
    }

    const publishedAfterPriming = await store.listPublishedArticles();
    if (publishedAfterPriming.length === 0 && trendClusters.length > 0) {
      try {
        const aggregation = await workflow.runDailyAggregation(env.APP_BASE_URL);
        console.log(
          `[runtime] Fallback aggregation published: ${aggregation.draft.headline}`
        );
      } catch (error) {
        console.error("[runtime] Fallback aggregation failed:", error);
      }
    }
  })().catch((error) => {
    runtime.backgroundRuntimeStarted = false;
    console.error("[runtime] In-process background startup failed:", error);
  });
}

export async function ensureSeedData(): Promise<void> {
  const runtime = getOrCreateRuntime();
  if (runtime.bootstrapped) {
    return;
  }
  if (!runtime.bootstrapPromise) {
    runtime.bootstrapPromise = (async () => {
      startBackgroundRuntime(runtime);
      runtime.bootstrapped = true;
    })().catch((error) => {
      runtime.bootstrapPromise = undefined;
      throw error;
    });
  }
  await runtime.bootstrapPromise;
}

export function getPlatformRuntime() {
  const runtime = getOrCreateRuntime();
  return {
    env: runtime.env,
    store: runtime.store,
    workflow: runtime.workflow,
  };
}
