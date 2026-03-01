import { PrismaClient } from "@prisma/client";
import type {
  ArticleCategory,
  ArticleDraft,
  ArticleRevision,
  ChannelPost,
  Channel,
  DraftStatus,
  EditorialDecision,
  EngagementMetrics,
  JobRun,
  NewsroomStore,
  NormalizedTrend,
  PerformanceInsight,
  PublishedArticle,
  PublicArticleSummary,
  RawItem,
  SourceType,
  SourceConfig,
  AssetStatus,
  StoryPacket,
  TikTokAssetPack,
  TikTokSceneAsset,
  TrendCluster,
  TrendInterpretation,
  VoiceoverAsset
} from "@newsroom/core";

const DEFAULT_SOURCES: SourceConfig[] = [
  {
    id: "world-news-api",
    label: "World News API",
    type: "api",
    url: "https://api.worldnewsapi.com/search-news",
    credibilityScore: 0.72
  },
  {
    id: "punch-rss",
    label: "Punch Nigeria",
    type: "rss",
    url: "https://punchng.com/feed/",
    credibilityScore: 0.84
  },
  {
    id: "channels-rss",
    label: "Channels TV",
    type: "rss",
    url: "https://www.channelstv.com/feed/",
    credibilityScore: 0.82
  }
];

let prismaClient: PrismaClient | undefined;
let prismaStore: NewsroomStore | undefined;

function getPrisma(): PrismaClient {
  if (!prismaClient) {
    prismaClient = new PrismaClient();
  }
  return prismaClient;
}

function mapRawItem(record: any): RawItem {
  return {
    id: record.id,
    source: record.source,
    sourceType: record.sourceType as SourceType,
    canonicalUrl: record.canonicalUrl ?? "",
    title: record.title,
    summary: record.summary,
    bodyText: record.bodyText,
    publishedAt: record.publishedAt.toISOString(),
    author: record.author ?? undefined,
    language: record.language,
    rawPayload: (record.rawPayload ?? {}) as Record<string, unknown>,
    contentHash: record.contentHash,
    createdAt: record.createdAt.toISOString()
  };
}

function mapDraft(record: any): ArticleDraft {
  return {
    id: record.id,
    rawItemId: record.rawItemId,
    headline: record.headline,
    dek: record.dek,
    excerpt: record.excerpt,
    body: record.body,
    category: record.category ?? "general",
    imageUrl: record.imageUrl ?? undefined,
    tone: record.tone,
    readingLevel: record.readingLevel,
    factualityScore: record.factualityScore,
    humanityScore: record.humanityScore,
    status: record.status as DraftStatus,
    seoTitle: record.seoTitle,
    seoDescription: record.seoDescription,
    xThread: (record.xThread ?? []) as string[],
    tiktokScript: record.tiktokScript,
    tiktokCaption: record.tiktokCaption,
    tiktokScenePrompts: (record.tiktokScenePrompts ?? []) as string[],
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString()
  };
}

function mapPublishedSummary(record: any): PublicArticleSummary {
  return {
    id: record.id,
    articleId: record.articleId,
    slug: record.slug,
    headline: record.article.headline,
    excerpt: record.article.excerpt,
    dek: record.article.dek,
    category: record.article.category ?? "general",
    imageUrl: record.article.imageUrl ?? undefined,
    publishedAt: record.publishedAt.toISOString(),
    featured: record.featured
  };
}

function mapTrendCluster(record: any): TrendCluster {
  return {
    id: record.id,
    label: record.label,
    keywords: (record.keywords ?? []) as string[],
    score: record.score,
    reasons: (record.reasons ?? []) as string[],
    observedAt: record.observedAt.toISOString()
  };
}

function mapChannelPost(record: any): ChannelPost {
  return {
    id: record.id,
    articleId: record.articleId,
    channel: record.channel as Channel,
    variant: record.variant,
    payload: (record.payload ?? {}) as Record<string, unknown>,
    publishStatus: record.publishStatus as ChannelPost["publishStatus"],
    externalId: record.externalId ?? undefined,
    publishedAt: record.publishedAt?.toISOString(),
    error: record.error ?? undefined
  };
}

function mapSceneAsset(record: any): TikTokSceneAsset {
  return {
    id: record.id,
    articleId: record.articleId,
    sceneIndex: record.sceneIndex,
    prompt: record.prompt,
    provider: record.provider,
    assetUrl: record.assetUrl ?? undefined,
    durationMs: record.durationMs ?? undefined,
    status: record.status as AssetStatus,
    error: record.error ?? undefined
  };
}

function mapVoiceover(record: any): VoiceoverAsset {
  return {
    id: record.id,
    articleId: record.articleId,
    provider: record.provider,
    script: record.script,
    voiceId: record.voiceId,
    audioUrl: record.audioUrl ?? undefined,
    durationMs: record.durationMs ?? undefined,
    status: record.status as AssetStatus,
    error: record.error ?? undefined
  };
}

function mapPack(record: any): TikTokAssetPack {
  return {
    id: record.id,
    articleId: record.articleId,
    script: record.script,
    caption: record.caption,
    hookLine: record.hookLine,
    status: record.status as AssetStatus,
    sceneAssetIds: (record.sceneAssetIds ?? []) as string[],
    voiceoverAssetId: record.voiceoverAssetId ?? undefined,
    timingMap: (record.timingMap ?? []) as Array<{ sceneAssetId: string; startsAtMs: number; durationMs: number }>,
    error: record.error ?? undefined
  };
}

// In-memory storage for new AI-native features (no Prisma models yet)
const storyPacketsCache = new Map<string, StoryPacket>();
const engagementCache = new Map<string, EngagementMetrics>();
const insightsCache = new Map<string, PerformanceInsight>();
const trendInterpretationsCache = new Map<string, TrendInterpretation>();

function createPrismaStore(): NewsroomStore {
  const prisma = getPrisma();

  return {
    sources: DEFAULT_SOURCES,
    async addRawItem(item) {
      const existing = await prisma.rawItem.findUnique({
        where: { contentHash: item.contentHash }
      });
      if (existing) {
        return null;
      }
      const created = await prisma.rawItem.create({
        data: {
          id: item.id,
          source: item.source,
          sourceType: item.sourceType,
          canonicalUrl: item.canonicalUrl,
          title: item.title,
          summary: item.summary,
          bodyText: item.bodyText,
          publishedAt: new Date(item.publishedAt),
          author: item.author,
          language: item.language,
          rawPayload: item.rawPayload as any,
          contentHash: item.contentHash,
          createdAt: new Date(item.createdAt)
        }
      });
      return mapRawItem(created);
    },
    async listRawItems() {
      const items = await prisma.rawItem.findMany({
        orderBy: { createdAt: "desc" }
      });
      return items.map(mapRawItem);
    },
    async getRawItem(id) {
      const item = await prisma.rawItem.findUnique({ where: { id } });
      return item ? mapRawItem(item) : undefined;
    },
    async saveDraft(draft) {
      const saved = await prisma.articleDraft.upsert({
        where: { id: draft.id },
        update: {
          headline: draft.headline,
          dek: draft.dek,
          excerpt: draft.excerpt,
          body: draft.body,
          category: draft.category ?? "general",
          imageUrl: draft.imageUrl ?? null,
          tone: draft.tone,
          readingLevel: draft.readingLevel,
          factualityScore: draft.factualityScore,
          humanityScore: draft.humanityScore,
          status: draft.status,
          seoTitle: draft.seoTitle,
          seoDescription: draft.seoDescription,
          xThread: draft.xThread as any,
          tiktokScript: draft.tiktokScript,
          tiktokCaption: draft.tiktokCaption,
          tiktokScenePrompts: draft.tiktokScenePrompts as any,
          updatedAt: new Date(draft.updatedAt)
        },
        create: {
          id: draft.id,
          rawItemId: draft.rawItemId,
          headline: draft.headline,
          dek: draft.dek,
          excerpt: draft.excerpt,
          body: draft.body,
          category: draft.category ?? "general",
          imageUrl: draft.imageUrl ?? null,
          tone: draft.tone,
          readingLevel: draft.readingLevel,
          factualityScore: draft.factualityScore,
          humanityScore: draft.humanityScore,
          status: draft.status,
          seoTitle: draft.seoTitle,
          seoDescription: draft.seoDescription,
          xThread: draft.xThread as any,
          tiktokScript: draft.tiktokScript,
          tiktokCaption: draft.tiktokCaption,
          tiktokScenePrompts: draft.tiktokScenePrompts as any,
          createdAt: new Date(draft.createdAt),
          updatedAt: new Date(draft.updatedAt)
        }
      });
      return mapDraft(saved);
    },
    async getDraft(id) {
      const draft = await prisma.articleDraft.findUnique({ where: { id } });
      return draft ? mapDraft(draft) : undefined;
    },
    async listDrafts() {
      const drafts = await prisma.articleDraft.findMany({
        orderBy: { updatedAt: "desc" }
      });
      return drafts.map(mapDraft);
    },
    async saveRevision(revision) {
      const saved = await prisma.articleRevision.create({
        data: {
          id: revision.id,
          articleId: revision.articleId,
          body: revision.body,
          notes: revision.notes,
          createdAt: new Date(revision.createdAt)
        }
      });
      return {
        id: saved.id,
        articleId: saved.articleId,
        body: saved.body,
        notes: saved.notes,
        createdAt: saved.createdAt.toISOString()
      } satisfies ArticleRevision;
    },
    async publishArticle(entry) {
      const saved = await prisma.publishedArticle.upsert({
        where: { articleId: entry.articleId },
        update: {
          slug: entry.slug,
          canonicalUrl: entry.canonicalUrl,
          publishedAt: new Date(entry.publishedAt),
          featured: entry.featured
        },
        create: {
          id: entry.id,
          articleId: entry.articleId,
          slug: entry.slug,
          canonicalUrl: entry.canonicalUrl,
          publishedAt: new Date(entry.publishedAt),
          featured: entry.featured
        }
      });
      return {
        id: saved.id,
        articleId: saved.articleId,
        slug: saved.slug,
        canonicalUrl: saved.canonicalUrl,
        publishedAt: saved.publishedAt.toISOString(),
        featured: saved.featured
      } satisfies PublishedArticle;
    },
    async listPublishedArticles() {
      const items = await prisma.publishedArticle.findMany({
        include: { article: true },
        orderBy: { publishedAt: "desc" }
      });
      return items.map(mapPublishedSummary);
    },
    async getPublishedBySlug(slug) {
      const item = await prisma.publishedArticle.findUnique({
        where: { slug },
        include: { article: true }
      });
      if (!item) {
        return undefined;
      }
      return {
        id: item.id,
        articleId: item.articleId,
        slug: item.slug,
        canonicalUrl: item.canonicalUrl,
        publishedAt: item.publishedAt.toISOString(),
        featured: item.featured,
        draft: mapDraft(item.article)
      };
    },
    async saveTrendSignals(signals) {
      await prisma.trendSignal.createMany({
        data: signals.map((signal) => ({
          id: signal.id,
          source: signal.source,
          keyword: signal.keyword,
          volume: signal.volume,
          region: signal.region,
          observedAt: new Date(signal.observedAt)
        })),
        skipDuplicates: true
      });
      return signals;
    },
    async clusterTrends(clusters) {
      await prisma.trendCluster.deleteMany();
      if (clusters.length > 0) {
        await prisma.trendCluster.createMany({
          data: clusters.map((cluster) => ({
            id: cluster.id,
            label: cluster.label,
            keywords: cluster.keywords as any,
            score: cluster.score,
            reasons: cluster.reasons as any,
            observedAt: new Date(cluster.observedAt)
          }))
        });
      }
      return clusters;
    },
    async listTrendClusters() {
      const items = await prisma.trendCluster.findMany({
        orderBy: { score: "desc" }
      });
      return items.map(mapTrendCluster);
    },
    async saveChannelPost(post) {
      const saved = await prisma.channelPost.upsert({
        where: {
          articleId_channel_variant: {
            articleId: post.articleId,
            channel: post.channel,
            variant: post.variant
          }
        },
        update: {
          payload: post.payload as any,
          publishStatus: post.publishStatus,
          externalId: post.externalId,
          publishedAt: post.publishedAt ? new Date(post.publishedAt) : null,
          error: post.error
        },
        create: {
          id: post.id,
          articleId: post.articleId,
          channel: post.channel,
          variant: post.variant,
          payload: post.payload as any,
          publishStatus: post.publishStatus,
          externalId: post.externalId,
          publishedAt: post.publishedAt ? new Date(post.publishedAt) : null,
          error: post.error
        }
      });
      return mapChannelPost(saved);
    },
    async listChannelPosts() {
      const items = await prisma.channelPost.findMany();
      return items.map(mapChannelPost);
    },
    async saveTikTokSceneAssets(assets) {
      if (assets.length === 0) {
        return assets;
      }
      await prisma.tikTokSceneAsset.deleteMany({
        where: { articleId: assets[0].articleId }
      });
      await prisma.tikTokSceneAsset.createMany({
        data: assets.map((asset) => ({
          id: asset.id,
          articleId: asset.articleId,
          sceneIndex: asset.sceneIndex,
          prompt: asset.prompt,
          provider: asset.provider,
          assetUrl: asset.assetUrl,
          durationMs: asset.durationMs,
          status: asset.status,
          error: asset.error
        }))
      });
      return assets;
    },
    async saveVoiceoverAsset(asset) {
      const saved = await prisma.voiceoverAsset.upsert({
        where: { articleId: asset.articleId },
        update: {
          provider: asset.provider,
          script: asset.script,
          voiceId: asset.voiceId,
          audioUrl: asset.audioUrl,
          durationMs: asset.durationMs,
          status: asset.status,
          error: asset.error
        },
        create: {
          id: asset.id,
          articleId: asset.articleId,
          provider: asset.provider,
          script: asset.script,
          voiceId: asset.voiceId,
          audioUrl: asset.audioUrl,
          durationMs: asset.durationMs,
          status: asset.status,
          error: asset.error
        }
      });
      return mapVoiceover(saved);
    },
    async saveTikTokAssetPack(pack) {
      await prisma.tikTokAssetPack.deleteMany({
        where: { articleId: pack.articleId }
      });
      const saved = await prisma.tikTokAssetPack.create({
        data: {
          id: pack.id,
          articleId: pack.articleId,
          script: pack.script,
          caption: pack.caption,
          hookLine: pack.hookLine,
          status: pack.status,
          sceneAssetIds: pack.sceneAssetIds as any,
          voiceoverAssetId: pack.voiceoverAssetId,
          timingMap: pack.timingMap as any,
          error: pack.error
        }
      });
      return mapPack(saved);
    },
    async getTikTokAssetPack(articleId) {
      const [pack, scenes, voiceover] = await Promise.all([
        prisma.tikTokAssetPack.findFirst({ where: { articleId } }),
        prisma.tikTokSceneAsset.findMany({ where: { articleId }, orderBy: { sceneIndex: "asc" } }),
        prisma.voiceoverAsset.findUnique({ where: { articleId } })
      ]);
      return {
        pack: pack ? mapPack(pack) : undefined,
        scenes: scenes.map(mapSceneAsset),
        voiceover: voiceover ? mapVoiceover(voiceover) : undefined
      };
    },
    async saveDecision(decision) {
      const saved = await prisma.editorialDecision.upsert({
        where: { articleId: decision.articleId },
        update: {
          approved: decision.approved,
          reason: decision.reason,
          reviewer: decision.reviewer,
          decidedAt: new Date(decision.decidedAt)
        },
        create: {
          articleId: decision.articleId,
          approved: decision.approved,
          reason: decision.reason,
          reviewer: decision.reviewer,
          decidedAt: new Date(decision.decidedAt)
        }
      });
      return {
        articleId: saved.articleId,
        approved: saved.approved,
        reason: saved.reason,
        reviewer: saved.reviewer,
        decidedAt: saved.decidedAt.toISOString()
      } satisfies EditorialDecision;
    },
    async listDecisions() {
      const items = await prisma.editorialDecision.findMany({
        orderBy: { decidedAt: "desc" }
      });
      return items.map((item: any) => ({
        articleId: item.articleId,
        approved: item.approved,
        reason: item.reason,
        reviewer: item.reviewer,
        decidedAt: item.decidedAt.toISOString()
      }));
    },
    async logJobRun(run) {
      const saved = await prisma.jobRun.create({
        data: {
          id: run.id,
          jobType: run.jobType,
          status: run.status,
          detail: run.detail,
          createdAt: new Date(run.createdAt)
        }
      });
      return {
        id: saved.id,
        jobType: saved.jobType,
        status: saved.status as JobRun["status"],
        detail: saved.detail,
        createdAt: saved.createdAt.toISOString()
      } satisfies JobRun;
    },
    async listJobRuns() {
      const items = await prisma.jobRun.findMany({
        orderBy: { createdAt: "desc" }
      });
      return items.map((item: any) => ({
        id: item.id,
        jobType: item.jobType,
        status: item.status as JobRun["status"],
        detail: item.detail,
        createdAt: item.createdAt.toISOString()
      }));
    },

    // ─── Story Packet Pipeline (Phase 1) ─────────────────────────
    async saveStoryPacket(packet) {
      storyPacketsCache.set(packet.id, packet);
      return packet;
    },
    async getStoryPacket(id) {
      return storyPacketsCache.get(id);
    },
    async listStoryPackets() {
      return [...storyPacketsCache.values()].sort(
        (a, b) => b.createdAt.localeCompare(a.createdAt)
      );
    },
    async findRawItemsByTitle(keywords) {
      const lowerKeywords = keywords.map((k) => k.toLowerCase());
      const items = await prisma.rawItem.findMany({
        orderBy: { createdAt: "desc" },
        take: 100
      });
      return items
        .filter((item: any) => {
          const lower = `${item.title} ${item.bodyText}`.toLowerCase();
          return lowerKeywords.some((kw) => lower.includes(kw));
        })
        .map(mapRawItem);
    },

    // ─── Engagement & Learning (Phase 6) ─────────────────────────
    async saveEngagementMetrics(metrics) {
      engagementCache.set(metrics.id, metrics);
      return metrics;
    },
    async listEngagementMetrics(articleId) {
      const all = [...engagementCache.values()];
      if (articleId) return all.filter((m) => m.articleId === articleId);
      return all;
    },
    async savePerformanceInsight(insight) {
      insightsCache.set(insight.id, insight);
      return insight;
    },
    async listPerformanceInsights(category) {
      const all = [...insightsCache.values()];
      if (category) return all.filter((i) => i.category === category);
      return all;
    },

    // ─── Trend Intelligence (Phase 5) ────────────────────────────
    async saveTrendInterpretation(interpretation) {
      trendInterpretationsCache.set(interpretation.clusterId, interpretation);
      return interpretation;
    },
    async listTrendInterpretations() {
      return [...trendInterpretationsCache.values()].sort((a, b) => b.score - a.score);
    }
  };
}

export function getSharedNewsroomStore(): NewsroomStore {
  if (!prismaStore) {
    prismaStore = createPrismaStore();
  }
  return prismaStore;
}
