import { getEnv } from "@newsroom/config";
import { createNewsroomWorkflow } from "@newsroom/core";
import { getConfiguredNewsroomStore } from "@newsroom/db";
import { createEditorialAdapter, createInstagramPublisher, createIntelligenceAdapter, createSourceAdapters, createTikTokMediaAdapter, createTikTokPublisher, createTrendAdapters, createXPublisher, generateArticleImage } from "@newsroom/integrations";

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

let bootstrapped = false;
let bootstrapPromise: Promise<void> | undefined;

export async function ensureSeedData(): Promise<void> {
  if (bootstrapped) {
    return;
  }
  if (!bootstrapPromise) {
    bootstrapPromise = (async () => {
      // Read routes call this helper. Keep it side-effect free so builds and page loads
      // do not perform ingestion, publishing, or scheduler startup.
      await store.listPublishedArticles();
      bootstrapped = true;
    })().catch((error) => {
      bootstrapPromise = undefined;
      throw error;
    });
  }
  await bootstrapPromise;
}

export function getPlatformRuntime() {
  return {
    env,
    store,
    workflow
  };
}
