export type SourceType = "api" | "rss" | "html" | "trend";
export type DraftStatus = "draft" | "needs_review" | "approved" | "scheduled" | "published" | "failed";
export type PublishStatus = "pending" | "published" | "failed";
export type AssetStatus = "pending" | "ready" | "partial" | "failed";
export type Channel = "x" | "tiktok" | "instagram";

export interface SourceConfig {
  id: string;
  label: string;
  type: SourceType;
  url: string;
  credibilityScore: number;
}

export interface RawItemInput {
  source: string;
  sourceType: SourceType;
  canonicalUrl: string;
  title: string;
  summary: string;
  bodyText: string;
  publishedAt: string;
  author?: string;
  language?: string;
  rawPayload: Record<string, unknown>;
}

export interface RawItem extends RawItemInput {
  id: string;
  contentHash: string;
  createdAt: string;
}

export interface SourcePacket {
  title: string;
  summary: string;
  bodyText: string;
  source: string;
  publishedAt: string;
  canonicalUrl: string;
}

export type ArticleCategory = "politics" | "business" | "technology" | "sports" | "entertainment" | "general";

export interface ArticleDraft {
  id: string;
  rawItemId: string;
  headline: string;
  dek: string;
  excerpt: string;
  body: string;
  category: ArticleCategory;
  imageUrl?: string;
  tone: string;
  readingLevel: string;
  factualityScore: number;
  humanityScore: number;
  status: DraftStatus;
  seoTitle: string;
  seoDescription: string;
  xThread: string[];
  tiktokScript: string;
  tiktokCaption: string;
  tiktokScenePrompts: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ArticleRevision {
  id: string;
  articleId: string;
  body: string;
  notes: string;
  createdAt: string;
}

export interface PublishedArticle {
  id: string;
  articleId: string;
  slug: string;
  canonicalUrl: string;
  publishedAt: string;
  featured: boolean;
}

export interface NormalizedTrend {
  id: string;
  source: string;
  keyword: string;
  volume: number;
  region: string;
  observedAt: string;
}

export interface TrendCluster {
  id: string;
  label: string;
  keywords: string[];
  score: number;
  reasons: string[];
  observedAt: string;
}

export interface ChannelPost {
  id: string;
  articleId: string;
  channel: Channel;
  variant: string;
  payload: Record<string, unknown>;
  publishStatus: PublishStatus;
  externalId?: string;
  publishedAt?: string;
  error?: string;
}

export interface TikTokSceneAsset {
  id: string;
  articleId: string;
  sceneIndex: number;
  prompt: string;
  provider: string;
  assetUrl?: string;
  durationMs?: number;
  status: AssetStatus;
  error?: string;
}

export interface VoiceoverAsset {
  id: string;
  articleId: string;
  provider: string;
  script: string;
  voiceId: string;
  audioUrl?: string;
  durationMs?: number;
  status: AssetStatus;
  error?: string;
}

export interface TikTokAssetPack {
  id: string;
  articleId: string;
  script: string;
  caption: string;
  hookLine: string;
  status: AssetStatus;
  sceneAssetIds: string[];
  voiceoverAssetId?: string;
  timingMap: Array<{ sceneAssetId: string; startsAtMs: number; durationMs: number }>;
  error?: string;
}

export interface EditorialDecision {
  articleId: string;
  approved: boolean;
  reason: string;
  reviewer: string;
  decidedAt: string;
}

export interface PublishJob {
  id: string;
  type: string;
  targetId: string;
  status: "queued" | "running" | "completed" | "failed";
  createdAt: string;
  updatedAt: string;
}

export interface JobRun {
  id: string;
  jobType: string;
  status: "started" | "completed" | "failed";
  detail: string;
  createdAt: string;
}

export interface EditorialOutput {
  headline: string;
  dek: string;
  excerpt: string;
  body: string;
  category: ArticleCategory;
  seoTitle: string;
  seoDescription: string;
  xThread: string[];
  tiktokScript: string;
  tiktokCaption: string;
  tiktokScenePrompts: string[];
}

export interface ValidationResult {
  ok: boolean;
  issues: string[];
  humanityScore: number;
  clarityScore: number;
  needsHumanReview: boolean;
}

export interface TrendSignalInput {
  source: string;
  keyword: string;
  volume: number;
  region?: string;
  observedAt?: string;
}

export interface SourceAdapter {
  config: SourceConfig;
  fetchItems: () => Promise<RawItemInput[]>;
}

export interface TrendAdapter {
  id: string;
  fetchTrends: () => Promise<TrendSignalInput[]>;
}

export interface EditorialAdapter {
  rewrite: (packet: SourcePacket) => Promise<EditorialOutput>;
}

export interface XPublisher {
  publishThread: (article: ArticleDraft, articleUrl: string) => Promise<{ externalId: string; payload: Record<string, unknown> }>;
}

export interface TikTokMediaAdapter {
  generateScenes: (articleId: string, scenePrompts: string[]) => Promise<TikTokSceneAsset[]>;
  generateVoiceover: (articleId: string, script: string) => Promise<VoiceoverAsset>;
}

export interface InstagramPublisher {
  publishPost: (
    imageUrl: string,
    caption: string,
    articleUrl: string
  ) => Promise<{ externalId: string; payload: Record<string, unknown> }>;
}

export interface TikTokPublisher {
  publishVideo: (
    videoUrl: string,
    caption: string,
    articleUrl: string
  ) => Promise<{ externalId: string; payload: Record<string, unknown> }>;
}

export interface ImageGenerator {
  generateArticleImage: (headline: string, category: string) => Promise<string | undefined>;
}

export interface WorkflowDependencies {
  store: NewsroomStore;
  sourceAdapters: SourceAdapter[];
  trendAdapters: TrendAdapter[];
  editorial: EditorialAdapter;
  intelligence?: IntelligenceAdapter;
  xPublisher: XPublisher;
  tiktok: TikTokMediaAdapter;
  instagram?: InstagramPublisher;
  tiktokPublisher?: TikTokPublisher;
  imageGenerator?: ImageGenerator;
  now?: () => Date;
}

export interface PublicArticleSummary {
  id: string;
  articleId: string;
  slug: string;
  headline: string;
  excerpt: string;
  dek: string;
  category: ArticleCategory;
  imageUrl?: string;
  publishedAt: string;
  featured: boolean;
}

export interface AdminSnapshot {
  rawItems: RawItem[];
  articleDrafts: ArticleDraft[];
  publishedArticles: PublicArticleSummary[];
  trends: TrendCluster[];
}

// ─── Phase 1: Story Packet Pipeline ───────────────────────────────

export interface ExtractedClaim {
  text: string;
  type: "factual" | "quote" | "statistic" | "opinion" | "prediction";
  confidence: number;
  sourceId: string;
  entities: ClaimEntity[];
}

export interface ClaimEntity {
  name: string;
  type: "person" | "organization" | "location" | "date" | "amount" | "policy";
  normalized: string;
}

export interface StoryPacket {
  id: string;
  canonicalTitle: string;
  rawItemIds: string[];
  claims: ExtractedClaim[];
  entities: ClaimEntity[];
  sourceCount: number;
  consensusClaims: ExtractedClaim[];
  conflictingClaims: Array<{ claimA: ExtractedClaim; claimB: ExtractedClaim; explanation: string }>;
  coverageScore: number;
  createdAt: string;
}

export interface SemanticGroup {
  key: string;
  rawItemIds: string[];
  similarity: number;
  representativeTitle: string;
}

// ─── Phase 2: Editorial Pipeline Stages ───────────────────────────

export type RewriteMode = "grounded" | "faithful";

export interface OmittedEntity {
  name: string;
  type: ClaimEntity["type"];
  reason: string;
}

export interface FaithfulRewriteOutput extends EditorialOutput {
  omittedEntities: OmittedEntity[];
  preservedEntities: string[];
}

export interface ClassifiedEntity {
  name: string;
  type: "person" | "organization" | "location" | "other";
}

export interface EntityValidationResult {
  originalEntities: ClassifiedEntity[];
  rewrittenEntities: string[];
  missingEntities: ClassifiedEntity[];
  missingPersons: string[];
  missingOrgs: string[];
  missingLocations: string[];
  omittedEntities: OmittedEntity[];
  passedValidation: boolean;
  repromptNeeded: boolean;
}

export type EditorialStage =
  | "claim_extraction"
  | "contradiction_detection"
  | "grounded_rewrite"
  | "faithful_rewrite"
  | "entity_validation"
  | "fact_check"
  | "risk_assessment"
  | "channel_optimization"
  | "completed";

export interface EditorialPipelineResult {
  storyPacketId: string;
  stages: EditorialStageResult[];
  finalOutput: EditorialOutput;
  riskAssessment: RiskAssessment;
  channelVariants: ChannelVariants;
  overallConfidence: number;
  rewriteMode?: RewriteMode;
  entityValidation?: EntityValidationResult;
  fabricatedUncertainty?: string[];
}

export interface EditorialStageResult {
  stage: EditorialStage;
  status: "passed" | "flagged" | "failed";
  confidence: number;
  notes: string[];
  durationMs: number;
}

// ─── Phase 3: Risk Assessment ─────────────────────────────────────

export interface RiskAssessment {
  overallRisk: "low" | "medium" | "high" | "critical";
  overallScore: number;
  categories: {
    legal: RiskCategory;
    defamation: RiskCategory;
    unverified: RiskCategory;
    sensitive: RiskCategory;
    misinformation: RiskCategory;
  };
  flags: string[];
  requiresHumanReview: boolean;
  suggestedActions: string[];
}

export interface RiskCategory {
  level: "low" | "medium" | "high" | "critical";
  score: number;
  reasons: string[];
}

// ─── Phase 4: Channel-Native Optimization ─────────────────────────

export type ChannelType = "x" | "tiktok" | "blog" | "instagram";

export interface ChannelVariants {
  x: XChannelVariant;
  tiktok: TikTokChannelVariant;
  blog: BlogChannelVariant;
  instagram: InstagramChannelVariant;
}

export interface XChannelVariant {
  hook: string;
  thread: string[];
  hashtags: string[];
  engagementCta: string;
}

export interface TikTokChannelVariant {
  hook: string;
  script: string;
  caption: string;
  scenePrompts: string[];
  soundSuggestion: string;
  hashtags: string[];
}

export interface BlogChannelVariant {
  headline: string;
  dek: string;
  body: string;
  seoTitle: string;
  seoDescription: string;
  readingTimeMinutes: number;
}

export interface InstagramChannelVariant {
  caption: string;
  imagePrompt: string;
  hashtags: string[];
  altText: string;
}

// ─── Phase 5: Trend Intelligence ──────────────────────────────────

export interface TrendInterpretation {
  clusterId: string;
  label: string;
  significance: "breaking" | "developing" | "emerging" | "noise";
  explanation: string;
  affectedAudience: string;
  newsworthy: boolean;
  newsworthyReason: string;
  relatedStoryPacketIds: string[];
  suggestedAngles: string[];
  score: number;
}

// ─── Phase 6: Performance Learning Loop ───────────────────────────

export interface EngagementMetrics {
  id: string;
  articleId: string;
  channel: ChannelType;
  impressions: number;
  clicks: number;
  shares: number;
  comments: number;
  readTimeSeconds: number;
  scrollDepth: number;
  ctr: number;
  observedAt: string;
}

export interface PerformanceInsight {
  id: string;
  category: ArticleCategory;
  channel: ChannelType;
  pattern: string;
  impact: "positive" | "negative" | "neutral";
  confidence: number;
  sampleSize: number;
  recommendation: string;
  createdAt: string;
}

// ─── AI Intelligence Adapters ─────────────────────────────────────

export interface IntelligenceAdapter {
  extractClaims: (rawItems: RawItem[]) => Promise<ExtractedClaim[]>;
  detectContradictions: (claims: ExtractedClaim[]) => Promise<StoryPacket["conflictingClaims"]>;
  assessRisk: (content: string, headline: string) => Promise<RiskAssessment>;
  interpretTrend: (cluster: TrendCluster, recentArticles: string[]) => Promise<TrendInterpretation>;
  optimizeForChannel: (content: EditorialOutput, channel: ChannelType) => Promise<ChannelVariants>;
  groundedRewrite: (packet: StoryPacket) => Promise<EditorialOutput>;
  extractClaimsExhaustive?: (rawItems: RawItem[]) => Promise<ExtractedClaim[]>;
  faithfulRewrite: (rawItems: RawItem[], claims: ExtractedClaim[], entities: ClaimEntity[]) => Promise<FaithfulRewriteOutput>;
  repromptForEntities?: (previousOutput: FaithfulRewriteOutput, missingEntities: string[], originalText: string) => Promise<{ body: string; omittedEntities: OmittedEntity[]; preservedEntities: string[] }>;
}

export interface NewsroomStore {
  readonly sources: SourceConfig[];
  addRawItem: (item: RawItem) => Promise<RawItem | null>;
  listRawItems: () => Promise<RawItem[]>;
  getRawItem: (id: string) => Promise<RawItem | undefined>;
  saveDraft: (draft: ArticleDraft) => Promise<ArticleDraft>;
  getDraft: (id: string) => Promise<ArticleDraft | undefined>;
  listDrafts: () => Promise<ArticleDraft[]>;
  saveRevision: (revision: ArticleRevision) => Promise<ArticleRevision>;
  publishArticle: (entry: PublishedArticle) => Promise<PublishedArticle>;
  listPublishedArticles: () => Promise<PublicArticleSummary[]>;
  getPublishedBySlug: (slug: string) => Promise<(PublishedArticle & { draft: ArticleDraft }) | undefined>;
  saveTrendSignals: (signals: NormalizedTrend[]) => Promise<NormalizedTrend[]>;
  clusterTrends: (clusters: TrendCluster[]) => Promise<TrendCluster[]>;
  listTrendClusters: () => Promise<TrendCluster[]>;
  saveChannelPost: (post: ChannelPost) => Promise<ChannelPost>;
  listChannelPosts: () => Promise<ChannelPost[]>;
  saveTikTokSceneAssets: (assets: TikTokSceneAsset[]) => Promise<TikTokSceneAsset[]>;
  saveVoiceoverAsset: (asset: VoiceoverAsset) => Promise<VoiceoverAsset>;
  saveTikTokAssetPack: (pack: TikTokAssetPack) => Promise<TikTokAssetPack>;
  getTikTokAssetPack: (articleId: string) => Promise<{
    pack?: TikTokAssetPack;
    scenes: TikTokSceneAsset[];
    voiceover?: VoiceoverAsset;
  }>;
  saveDecision: (decision: EditorialDecision) => Promise<EditorialDecision>;
  listDecisions: () => Promise<EditorialDecision[]>;
  logJobRun: (run: JobRun) => Promise<JobRun>;
  listJobRuns: () => Promise<JobRun[]>;

  // Story Packet Pipeline (Phase 1)
  saveStoryPacket: (packet: StoryPacket) => Promise<StoryPacket>;
  getStoryPacket: (id: string) => Promise<StoryPacket | undefined>;
  listStoryPackets: () => Promise<StoryPacket[]>;
  findRawItemsByTitle: (keywords: string[]) => Promise<RawItem[]>;

  // Engagement & Learning (Phase 6)
  saveEngagementMetrics: (metrics: EngagementMetrics) => Promise<EngagementMetrics>;
  listEngagementMetrics: (articleId?: string) => Promise<EngagementMetrics[]>;
  savePerformanceInsight: (insight: PerformanceInsight) => Promise<PerformanceInsight>;
  listPerformanceInsights: (category?: ArticleCategory) => Promise<PerformanceInsight[]>;

  // Trend Intelligence (Phase 5)
  saveTrendInterpretation: (interpretation: TrendInterpretation) => Promise<TrendInterpretation>;
  listTrendInterpretations: () => Promise<TrendInterpretation[]>;
}
