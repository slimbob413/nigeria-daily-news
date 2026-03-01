import { createId } from "./content";
import type {
  AdminSnapshot,
  ArticleCategory,
  ArticleDraft,
  ArticleRevision,
  ChannelPost,
  EditorialDecision,
  EngagementMetrics,
  JobRun,
  NewsroomStore,
  NormalizedTrend,
  PerformanceInsight,
  PublishedArticle,
  PublicArticleSummary,
  RawItem,
  SourceConfig,
  StoryPacket,
  TikTokAssetPack,
  TikTokSceneAsset,
  TrendCluster,
  TrendInterpretation,
  VoiceoverAsset
} from "./types";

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

class InMemoryNewsroomStore implements NewsroomStore {
  readonly sources = DEFAULT_SOURCES;

  private rawItems = new Map<string, RawItem>();
  private drafts = new Map<string, ArticleDraft>();
  private revisions = new Map<string, ArticleRevision[]>();
  private published = new Map<string, PublishedArticle>();
  private trendSignals = new Map<string, NormalizedTrend>();
  private trendClusters = new Map<string, TrendCluster>();
  private channelPosts = new Map<string, ChannelPost>();
  private sceneAssets = new Map<string, TikTokSceneAsset[]>();
  private voiceovers = new Map<string, VoiceoverAsset>();
  private packs = new Map<string, TikTokAssetPack>();
  private decisions = new Map<string, EditorialDecision>();
  private jobRuns = new Map<string, JobRun>();
  private storyPackets = new Map<string, StoryPacket>();
  private engagementMetrics = new Map<string, EngagementMetrics>();
  private performanceInsights = new Map<string, PerformanceInsight>();
  private trendInterpretations = new Map<string, TrendInterpretation>();

  async addRawItem(item: RawItem): Promise<RawItem | null> {
    const duplicate = [...this.rawItems.values()].find((existing) => existing.contentHash === item.contentHash);
    if (duplicate) {
      return null;
    }
    this.rawItems.set(item.id, item);
    return item;
  }

  async listRawItems(): Promise<RawItem[]> {
    return [...this.rawItems.values()].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  async getRawItem(id: string): Promise<RawItem | undefined> {
    return this.rawItems.get(id);
  }

  async saveDraft(draft: ArticleDraft): Promise<ArticleDraft> {
    this.drafts.set(draft.id, draft);
    return draft;
  }

  async getDraft(id: string): Promise<ArticleDraft | undefined> {
    return this.drafts.get(id);
  }

  async listDrafts(): Promise<ArticleDraft[]> {
    return [...this.drafts.values()].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  }

  async saveRevision(revision: ArticleRevision): Promise<ArticleRevision> {
    const existing = this.revisions.get(revision.articleId) ?? [];
    existing.push(revision);
    this.revisions.set(revision.articleId, existing);
    return revision;
  }

  async publishArticle(entry: PublishedArticle): Promise<PublishedArticle> {
    this.published.set(entry.articleId, entry);
    return entry;
  }

  async listPublishedArticles(): Promise<PublicArticleSummary[]> {
    return [...this.published.values()]
      .map((entry) => {
        const draft = this.drafts.get(entry.articleId);
        if (!draft) {
          return null;
        }
        const summary: PublicArticleSummary = {
          id: entry.id,
          articleId: entry.articleId,
          slug: entry.slug,
          headline: draft.headline,
          excerpt: draft.excerpt,
          dek: draft.dek,
          category: draft.category ?? "general",
          publishedAt: entry.publishedAt,
          featured: entry.featured
        };
        if (draft.imageUrl) summary.imageUrl = draft.imageUrl;
        return summary;
      })
      .filter((item): item is PublicArticleSummary => item !== null)
      .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
  }

  async getPublishedBySlug(slug: string): Promise<(PublishedArticle & { draft: ArticleDraft }) | undefined> {
    const published = [...this.published.values()].find((entry) => entry.slug === slug);
    if (!published) {
      return undefined;
    }
    const draft = this.drafts.get(published.articleId);
    if (!draft) {
      return undefined;
    }
    return {
      ...published,
      draft
    };
  }

  async saveTrendSignals(signals: NormalizedTrend[]): Promise<NormalizedTrend[]> {
    for (const signal of signals) {
      this.trendSignals.set(signal.id, signal);
    }
    return signals;
  }

  async clusterTrends(clusters: TrendCluster[]): Promise<TrendCluster[]> {
    this.trendClusters.clear();
    for (const cluster of clusters) {
      this.trendClusters.set(cluster.id, cluster);
    }
    return clusters;
  }

  async listTrendClusters(): Promise<TrendCluster[]> {
    return [...this.trendClusters.values()].sort((left, right) => right.score - left.score);
  }

  async saveChannelPost(post: ChannelPost): Promise<ChannelPost> {
    this.channelPosts.set(post.id, post);
    return post;
  }

  async listChannelPosts(): Promise<ChannelPost[]> {
    return [...this.channelPosts.values()];
  }

  async saveTikTokSceneAssets(assets: TikTokSceneAsset[]): Promise<TikTokSceneAsset[]> {
    if (assets.length === 0) {
      return assets;
    }
    this.sceneAssets.set(assets[0].articleId, assets);
    return assets;
  }

  async saveVoiceoverAsset(asset: VoiceoverAsset): Promise<VoiceoverAsset> {
    this.voiceovers.set(asset.articleId, asset);
    return asset;
  }

  async saveTikTokAssetPack(pack: TikTokAssetPack): Promise<TikTokAssetPack> {
    this.packs.set(pack.articleId, pack);
    return pack;
  }

  async getTikTokAssetPack(articleId: string): Promise<{
    pack?: TikTokAssetPack;
    scenes: TikTokSceneAsset[];
    voiceover?: VoiceoverAsset;
  }> {
    return {
      pack: this.packs.get(articleId),
      scenes: this.sceneAssets.get(articleId) ?? [],
      voiceover: this.voiceovers.get(articleId)
    };
  }

  async saveDecision(decision: EditorialDecision): Promise<EditorialDecision> {
    this.decisions.set(decision.articleId, decision);
    return decision;
  }

  async listDecisions(): Promise<EditorialDecision[]> {
    return [...this.decisions.values()];
  }

  async logJobRun(run: JobRun): Promise<JobRun> {
    this.jobRuns.set(run.id, run);
    return run;
  }

  async listJobRuns(): Promise<JobRun[]> {
    return [...this.jobRuns.values()].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  // ─── Story Packet Pipeline (Phase 1) ───────────────────────────

  async saveStoryPacket(packet: StoryPacket): Promise<StoryPacket> {
    this.storyPackets.set(packet.id, packet);
    return packet;
  }

  async getStoryPacket(id: string): Promise<StoryPacket | undefined> {
    return this.storyPackets.get(id);
  }

  async listStoryPackets(): Promise<StoryPacket[]> {
    return [...this.storyPackets.values()].sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt)
    );
  }

  async findRawItemsByTitle(keywords: string[]): Promise<RawItem[]> {
    const lowerKeywords = keywords.map((k) => k.toLowerCase());
    return [...this.rawItems.values()].filter((item) => {
      const lower = `${item.title} ${item.bodyText}`.toLowerCase();
      return lowerKeywords.some((kw) => lower.includes(kw));
    });
  }

  // ─── Engagement & Learning (Phase 6) ─────────────────────────

  async saveEngagementMetrics(metrics: EngagementMetrics): Promise<EngagementMetrics> {
    this.engagementMetrics.set(metrics.id, metrics);
    return metrics;
  }

  async listEngagementMetrics(articleId?: string): Promise<EngagementMetrics[]> {
    const all = [...this.engagementMetrics.values()];
    if (articleId) return all.filter((m) => m.articleId === articleId);
    return all;
  }

  async savePerformanceInsight(insight: PerformanceInsight): Promise<PerformanceInsight> {
    this.performanceInsights.set(insight.id, insight);
    return insight;
  }

  async listPerformanceInsights(category?: ArticleCategory): Promise<PerformanceInsight[]> {
    const all = [...this.performanceInsights.values()];
    if (category) return all.filter((i) => i.category === category);
    return all;
  }

  // ─── Trend Intelligence (Phase 5) ────────────────────────────

  async saveTrendInterpretation(interpretation: TrendInterpretation): Promise<TrendInterpretation> {
    this.trendInterpretations.set(interpretation.clusterId, interpretation);
    return interpretation;
  }

  async listTrendInterpretations(): Promise<TrendInterpretation[]> {
    return [...this.trendInterpretations.values()].sort((a, b) => b.score - a.score);
  }

  async snapshot(): Promise<AdminSnapshot> {
    return {
      rawItems: await this.listRawItems(),
      articleDrafts: await this.listDrafts(),
      publishedArticles: await this.listPublishedArticles(),
      trends: await this.listTrendClusters()
    };
  }
}

let store: InMemoryNewsroomStore | undefined;

export function getNewsroomStore(): InMemoryNewsroomStore {
  if (!store) {
    store = new InMemoryNewsroomStore();
    void store.logJobRun({
      id: createId("jobrun"),
      jobType: "boot",
      status: "completed",
      detail: "In-memory store initialized.",
      createdAt: new Date().toISOString()
    });
  }
  return store;
}
