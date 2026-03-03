import { buildTimingMap, clusterTrendSignals, createContentHash, createId, normalizeUrl, slugify, splitIntoScenes } from "./content";
import { buildStoryPacket, groupRawItemsBySimilarity, runEditorialPipeline, runFaithfulPipeline } from "./intelligence";
import { buildAggregationPrompt, buildArticleUrl, buildVoiceoverScript } from "./prompts";
import { validateDraft } from "./validation";
import type {
  ArticleCategory,
  ArticleDraft,
  ChannelPost,
  EditorialDecision,
  EditorialPipelineResult,
  NormalizedTrend,
  RawItem,
  RawItemInput,
  RewriteMode,
  StoryPacket,
  TrendCluster,
  TrendInterpretation,
  WorkflowDependencies
} from "./types";

export function createNewsroomWorkflow(deps: WorkflowDependencies) {
  const getNow = deps.now ?? (() => new Date());
  const getRequiredDraft = async (articleId: string) => getRequiredDraftFromStore(articleId, deps);

  function nowIso(): string {
    return getNow().toISOString();
  }

  async function log(jobType: string, status: "started" | "completed" | "failed", detail: string): Promise<void> {
    await deps.store.logJobRun({
      id: createId("jobrun"),
      jobType,
      status,
      detail,
      createdAt: nowIso()
    });
  }

  async function ingestNews(): Promise<{ inserted: number; duplicates: number; totalFetched: number }> {
    await log("ingest-news", "started", "News ingestion started.");
    let inserted = 0;
    let duplicates = 0;
    let totalFetched = 0;
    const sourceFailures: string[] = [];

    for (const adapter of deps.sourceAdapters) {
      try {
        const items = await adapter.fetchItems();
        totalFetched += items.length;
        for (const item of items) {
          const candidate = rawItemFromInput(item, nowIso());
          const saved = await deps.store.addRawItem(candidate);
          if (saved) {
            inserted += 1;
          } else {
            duplicates += 1;
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        sourceFailures.push(`${adapter.config.id}: ${message}`);
        console.error(`[ingest-news] Source ${adapter.config.id} failed:`, err);
      }
    }

    const failureNote =
      sourceFailures.length > 0 ? ` Source failures: ${sourceFailures.join(" | ")}.` : "";
    await log(
      "ingest-news",
      "completed",
      `Fetched ${totalFetched}, inserted ${inserted}, duplicates ${duplicates}.${failureNote}`
    );
    return { inserted, duplicates, totalFetched };
  }

  async function ingestTrends(): Promise<{ signals: number; clusters: number }> {
    await log("ingest-trends", "started", "Trend ingestion started.");
    const observedAt = nowIso();
    const signals: NormalizedTrend[] = [];

    for (const adapter of deps.trendAdapters) {
      const results = await adapter.fetchTrends();
      for (const result of results) {
        signals.push({
          id: createId("trend"),
          source: result.source,
          keyword: result.keyword,
          volume: result.volume,
          region: result.region ?? "NG",
          observedAt: result.observedAt ?? observedAt
        });
      }
    }

    await deps.store.saveTrendSignals(signals);
    const clusters = clusterTrendSignals(signals, observedAt);
    await deps.store.clusterTrends(clusters);
    await log("ingest-trends", "completed", `Stored ${signals.length} signals and ${clusters.length} clusters.`);
    return { signals: signals.length, clusters: clusters.length };
  }

  async function rewriteRawItem(rawItemId: string): Promise<ArticleDraft> {
    const rawItem = await deps.store.getRawItem(rawItemId);
    if (!rawItem) {
      throw new Error(`Raw item ${rawItemId} was not found.`);
    }

    const packet = {
      title: rawItem.title,
      summary: rawItem.summary,
      bodyText: rawItem.bodyText,
      source: rawItem.source,
      publishedAt: rawItem.publishedAt,
      canonicalUrl: rawItem.canonicalUrl
    };

    let imageUrl = extractImageUrl(rawItem);
    const firstPass = await deps.editorial.rewrite(packet);

    // If no source image, try AI generation via Nanobananana
    if (!imageUrl && deps.imageGenerator) {
      try {
        imageUrl = await deps.imageGenerator.generateArticleImage(
          firstPass.headline,
          firstPass.category ?? "general"
        );
      } catch (err) {
        console.error("[rewrite] AI image generation failed:", err);
      }
    }

    const firstDraft = materializeDraft(rawItemId, firstPass, nowIso(), undefined, imageUrl);
    const validation = validateDraft(firstDraft);
    const initialIssues = validation.issues;

    let finalDraft = {
      ...firstDraft,
      humanityScore: Number(validation.humanityScore.toFixed(2)),
      factualityScore: Number(Math.max(0.55, 0.96 - initialIssues.length * 0.06).toFixed(2)),
      status: validation.ok ? "draft" : "needs_review"
    } as ArticleDraft;
    let revisionNote = validation.ok
      ? "Initial AI rewrite passed editorial validation."
      : `Initial AI rewrite needs review: ${validation.issues.join(" | ")}`;

    if (!validation.ok) {
      const secondPass = await deps.editorial.rewrite({
        ...packet,
        summary: `${packet.summary}\nEditorial feedback: ${validation.issues.join(" ")}`
      });
      const secondDraft = materializeDraft(rawItemId, secondPass, nowIso(), firstDraft.id, imageUrl);
      const secondValidation = validateDraft(secondDraft);
      finalDraft = {
        ...secondDraft,
        humanityScore: Number(secondValidation.humanityScore.toFixed(2)),
        factualityScore: Number(Math.max(0.5, 0.94 - secondValidation.issues.length * 0.06).toFixed(2)),
        status: secondValidation.ok ? "draft" : "needs_review"
      };
      revisionNote = secondValidation.ok
        ? `Recovered after editorial retry. First-pass issues: ${initialIssues.join(" | ")}`
        : `Needs human review after retry. Remaining issues: ${secondValidation.issues.join(" | ")}`;
    }

    await deps.store.saveDraft(finalDraft);
    await deps.store.saveRevision({
      id: createId("revision"),
      articleId: finalDraft.id,
      body: finalDraft.body,
      notes: revisionNote,
      createdAt: nowIso()
    });
    await log(
      "rewrite",
      finalDraft.status === "needs_review" ? "failed" : "completed",
      `Draft ${finalDraft.id} generated for raw item ${rawItemId} with status ${finalDraft.status}.`
    );
    return finalDraft;
  }

  async function approveArticle(articleId: string, reviewer = "system"): Promise<EditorialDecision> {
    const draft = await getRequiredDraft(articleId);
    const updated = {
      ...draft,
      status: "approved",
      updatedAt: nowIso()
    } satisfies ArticleDraft;
    await deps.store.saveDraft(updated);

    const decision = {
      articleId,
      approved: true,
      reason: "Approved for publication",
      reviewer,
      decidedAt: nowIso()
    };
    await deps.store.saveDecision(decision);
    await log("approve", "completed", `Draft ${articleId} approved by ${reviewer}.`);
    return decision;
  }

  async function publishArticle(articleId: string, baseUrl: string): Promise<{ slug: string; articleUrl: string }> {
    const draft = await getRequiredDraft(articleId);
    const slug = slugify(draft.headline);
    const articleUrl = buildArticleUrl(baseUrl, slug);
    await deps.store.saveDraft({
      ...draft,
      status: "published",
      updatedAt: nowIso()
    });
    const publishedArticles = await deps.store.listPublishedArticles();
    await deps.store.publishArticle({
      id: createId("published"),
      articleId,
      slug,
      canonicalUrl: articleUrl,
      publishedAt: nowIso(),
      featured: publishedArticles.length === 0
    });
    await log("publish-article", "completed", `Draft ${articleId} published to ${articleUrl}.`);
    return { slug, articleUrl };
  }

  async function publishToX(articleId: string, baseUrl: string): Promise<ChannelPost> {
    const draft = await getRequiredDraft(articleId);
    const published = (await deps.store.listPublishedArticles()).find((entry) => entry.articleId === articleId);
    const articleUrl = published ? buildArticleUrl(baseUrl, published.slug) : buildArticleUrl(baseUrl, slugify(draft.headline));
    const result = await deps.xPublisher.publishThread(draft, articleUrl);
    const payloadError =
      typeof result.payload.error === "string" ? result.payload.error : undefined;
    const publishFailed = result.externalId.startsWith("error_") || Boolean(payloadError);
    const post = await deps.store.saveChannelPost({
      id: createId("channel"),
      articleId,
      channel: "x",
      variant: "default",
      payload: result.payload,
      publishStatus: publishFailed ? "failed" : "published",
      externalId: result.externalId,
      publishedAt: publishFailed ? undefined : nowIso(),
      error: payloadError
    });
    await log(
      "publish-x",
      publishFailed ? "failed" : "completed",
      publishFailed
        ? `Draft ${articleId} failed to publish to X: ${payloadError ?? result.externalId}.`
        : `Draft ${articleId} published to X as ${result.externalId}.`
    );
    return post;
  }

  async function publishToInstagram(articleId: string, baseUrl: string): Promise<ChannelPost | undefined> {
    if (!deps.instagram) return undefined;
    const draft = await getRequiredDraft(articleId);
    const published = (await deps.store.listPublishedArticles()).find((entry) => entry.articleId === articleId);
    const articleUrl = published ? buildArticleUrl(baseUrl, published.slug) : buildArticleUrl(baseUrl, slugify(draft.headline));
    const caption = draft.excerpt || draft.dek || draft.headline;
    const imageUrl = draft.imageUrl || `${baseUrl}/og?title=${encodeURIComponent(draft.headline)}`;

    try {
      const result = await deps.instagram.publishPost(imageUrl, caption, articleUrl);
      const post = await deps.store.saveChannelPost({
        id: createId("channel"),
        articleId,
        channel: "instagram",
        variant: "default",
        payload: result.payload,
        publishStatus: "published",
        externalId: result.externalId,
        publishedAt: nowIso(),
      });
      await log("publish-instagram", "completed", `Draft ${articleId} published to Instagram as ${result.externalId}.`);
      return post;
    } catch (err) {
      console.error("[instagram] Publish failed:", err);
      return undefined;
    }
  }

  async function publishToTikTok(articleId: string, baseUrl: string): Promise<ChannelPost | undefined> {
    if (!deps.tiktokPublisher) return undefined;
    const draft = await getRequiredDraft(articleId);
    const published = (await deps.store.listPublishedArticles()).find((entry) => entry.articleId === articleId);
    const articleUrl = published ? buildArticleUrl(baseUrl, published.slug) : buildArticleUrl(baseUrl, slugify(draft.headline));

    const assetResult = await generateTikTokAssets(articleId);
    const pack = assetResult?.pack;
    const note = !pack
      ? "TikTok asset pack is not available yet."
      : "Direct TikTok publishing is not implemented in this app. Export the generated assets manually.";
    const post = await deps.store.saveChannelPost({
      id: createId("channel"),
      articleId,
      channel: "tiktok",
      variant: "default",
      payload: {
        articleUrl,
        assetPackId: pack?.id,
        assetStatus: pack?.status ?? "pending"
      },
      publishStatus: "pending",
      error: note
    });
    await log("publish-tiktok", "completed", `Draft ${articleId} prepared for manual TikTok publishing.`);
    return post;
  }

  async function generateTikTokAssets(articleId: string): Promise<Awaited<ReturnType<typeof deps.store.getTikTokAssetPack>>> {
    const draft = await getRequiredDraft(articleId);
    const prompts = draft.tiktokScenePrompts.length > 0 ? draft.tiktokScenePrompts : splitIntoScenes(draft.tiktokScript);
    const scenes = await deps.tiktok.generateScenes(articleId, prompts);
    const voiceover = await deps.tiktok.generateVoiceover(articleId, buildVoiceoverScript(draft));
    const timingMap = buildTimingMap(
      scenes.map((scene) => scene.id),
      scenes.map((scene) => scene.durationMs ?? 8000)
    );

    await deps.store.saveTikTokSceneAssets(scenes);
    await deps.store.saveVoiceoverAsset(voiceover);
    await deps.store.saveTikTokAssetPack({
      id: createId("tt_pack"),
      articleId,
      script: draft.tiktokScript,
      caption: draft.tiktokCaption,
      hookLine: prompts[0] ?? draft.headline,
      status: scenes.every((scene) => scene.status === "ready") && voiceover.status === "ready" ? "ready" : "partial",
      sceneAssetIds: scenes.map((scene) => scene.id),
      voiceoverAssetId: voiceover.id,
      timingMap
    });
    await log("generate-tiktok", "completed", `TikTok assets generated for draft ${articleId}.`);
    return deps.store.getTikTokAssetPack(articleId);
  }

  async function runDailyAggregation(baseUrl: string): Promise<{ draft: ArticleDraft; cluster: TrendCluster }> {
    const [topCluster] = await deps.store.listTrendClusters();
    if (!topCluster) {
      throw new Error("No trend clusters available. Run trend ingestion first.");
    }

    const body = [
      `${topCluster.label} is driving online conversation in Nigeria today.`,
      `Signals from ${topCluster.reasons.join(", ")} show why this trend keeps surfacing across platforms.`,
      "For readers, the key is understanding the context behind the noise and what it could mean next."
    ].join(" ");

    const aggregationSource = rawItemFromInput(
      {
        source: "daily-pulse",
        sourceType: "trend",
        canonicalUrl: `${baseUrl.replace(/\/$/, "")}/daily-pulse/${slugify(topCluster.label)}`,
        title: `What Nigerians are talking about: ${topCluster.label}`,
        summary: buildAggregationPrompt(topCluster.label, topCluster.keywords),
        bodyText: body,
        publishedAt: nowIso(),
        rawPayload: {
          cluster: topCluster
        }
      },
      nowIso()
    );

    const saved =
      (await deps.store.addRawItem(aggregationSource)) ??
      (await deps.store.listRawItems()).find((item) => item.contentHash === aggregationSource.contentHash) ??
      aggregationSource;
    const draft = await rewriteRawItem(saved.id);
    await approveArticle(draft.id, "daily-aggregator");
    await publishArticle(draft.id, baseUrl);
    await publishToX(draft.id, baseUrl);
    await generateTikTokAssets(draft.id);
    await log("daily-aggregation", "completed", `Daily aggregation generated for cluster ${topCluster.label}.`);
    return { draft, cluster: topCluster };
  }

  async function autoPublishBatch(baseUrl: string, limit = 5): Promise<{ published: number; failed: number; skipped: number }> {
    await log("auto-publish", "started", `Auto-publish batch starting (limit=${limit}).`);
    const allRaw = await deps.store.listRawItems();
    const allDrafts = await deps.store.listDrafts();
    const processedRawIds = new Set(allDrafts.map((d) => d.rawItemId));
    const unprocessed = allRaw.filter((item) => !processedRawIds.has(item.id));

    let published = 0;
    let failed = 0;
    const skipped = Math.max(0, unprocessed.length - limit);

    for (const rawItem of unprocessed.slice(0, limit)) {
      try {
        const draft = await rewriteRawItem(rawItem.id);
        await approveArticle(draft.id, "auto-publisher");
        await publishArticle(draft.id, baseUrl);
        published += 1;
        console.log(`[auto-publish] Published: ${draft.headline.slice(0, 60)}`);
      } catch (err) {
        failed += 1;
        console.error(`[auto-publish] Failed for raw item ${rawItem.id}:`, err);
      }
    }

    await log("auto-publish", "completed", `Published ${published}, failed ${failed}, skipped ${skipped}.`);
    return { published, failed, skipped };
  }

  // ─── AI-Native Pipeline (Phases 1-6) ─────────────────────────

  async function buildStoryPackets(): Promise<{
    groups: number;
    packets: StoryPacket[];
    singleItems: number;
  }> {
    if (!deps.intelligence) {
      return { groups: 0, packets: [], singleItems: 0 };
    }

    await log("story-packets", "started", "Building story packets from raw items.");
    const allRaw = await deps.store.listRawItems();
    const groups = groupRawItemsBySimilarity(allRaw);

    const packets: StoryPacket[] = [];
    let singleItems = 0;

    for (const group of groups) {
      if (group.rawItemIds.length < 2) {
        singleItems++;
        continue;
      }

      const items = (
        await Promise.all(group.rawItemIds.map((id) => deps.store.getRawItem(id)))
      ).filter((item): item is RawItem => item !== undefined);

      if (items.length < 2) {
        singleItems++;
        continue;
      }

      try {
        const packet = await buildStoryPacket(items, deps.intelligence!);
        await deps.store.saveStoryPacket(packet);
        packets.push(packet);
      } catch (err) {
        console.error(`[story-packets] Failed to build packet for group ${group.key}:`, err);
      }
    }

    await log(
      "story-packets",
      "completed",
      `Built ${packets.length} story packets from ${groups.length} groups. ${singleItems} single-source items.`
    );
    return { groups: groups.length, packets, singleItems };
  }

  async function rewriteWithPipeline(
    rawItemId: string,
    mode: RewriteMode = "grounded"
  ): Promise<{ draft: ArticleDraft; pipeline?: EditorialPipelineResult }> {
    if (!deps.intelligence) {
      // Fallback to legacy rewrite
      const draft = await rewriteRawItem(rawItemId);
      return { draft };
    }

    const rawItem = await deps.store.getRawItem(rawItemId);
    if (!rawItem) {
      throw new Error(`Raw item ${rawItemId} was not found.`);
    }

    // Find related items for multi-source coverage
    const titleWords = rawItem.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3).slice(0, 5);
    const relatedItems = titleWords.length > 0
      ? await deps.store.findRawItemsByTitle(titleWords)
      : [rawItem];

    // Deduplicate and include the original
    const itemMap = new Map<string, RawItem>();
    itemMap.set(rawItem.id, rawItem);
    for (const item of relatedItems) {
      if (!itemMap.has(item.id)) {
        itemMap.set(item.id, item);
      }
    }
    const items = [...itemMap.values()].slice(0, 5);

    // Run editorial pipeline based on mode
    const pipelineResult = mode === "faithful"
      ? await runFaithfulPipeline(items, deps.intelligence!)
      : await runEditorialPipeline(items, deps.intelligence!);

    let imageUrl = extractImageUrl(rawItem);
    if (!imageUrl && deps.imageGenerator) {
      try {
        imageUrl = await deps.imageGenerator.generateArticleImage(
          pipelineResult.finalOutput.headline,
          pipelineResult.finalOutput.category ?? "general"
        );
      } catch (err) {
        console.error("[pipeline] AI image generation failed:", err);
      }
    }

    // Build output based on mode
    const output = mode === "faithful"
      ? {
          // Faithful mode: preserve the faithful body, only take social variants
          ...pipelineResult.finalOutput,
          xThread: pipelineResult.channelVariants.x.thread,
          tiktokScript: pipelineResult.channelVariants.tiktok.script,
          tiktokCaption: pipelineResult.channelVariants.tiktok.caption,
          tiktokScenePrompts: pipelineResult.channelVariants.tiktok.scenePrompts,
        }
      : (() => {
          // Grounded mode: use channel-optimized blog content (existing behavior)
          const channelBlog = pipelineResult.channelVariants.blog;
          return {
            ...pipelineResult.finalOutput,
            headline: channelBlog.headline || pipelineResult.finalOutput.headline,
            body: channelBlog.body || pipelineResult.finalOutput.body,
            seoTitle: channelBlog.seoTitle || pipelineResult.finalOutput.seoTitle,
            seoDescription: channelBlog.seoDescription || pipelineResult.finalOutput.seoDescription,
            xThread: pipelineResult.channelVariants.x.thread,
            tiktokScript: pipelineResult.channelVariants.tiktok.script,
            tiktokCaption: pipelineResult.channelVariants.tiktok.caption,
            tiktokScenePrompts: pipelineResult.channelVariants.tiktok.scenePrompts,
          };
        })();

    const draft = materializeDraft(rawItemId, output, nowIso(), undefined, imageUrl);
    const validation = validateDraft(draft);

    // Determine status based on validation, risk assessment, and entity validation
    let status: ArticleDraft["status"] = "draft";
    if (!validation.ok || pipelineResult.riskAssessment.requiresHumanReview) {
      status = "needs_review";
    }
    if (pipelineResult.riskAssessment.overallRisk === "critical") {
      status = "needs_review";
    }
    // Faithful mode: escalate to needs_review if entities are still missing after reprompt
    if (mode === "faithful" && pipelineResult.entityValidation && !pipelineResult.entityValidation.passedValidation) {
      status = "needs_review";
    }
    // Faithful mode: escalate to needs_review if fabricated uncertainty phrases were detected
    if (mode === "faithful" && pipelineResult.fabricatedUncertainty && pipelineResult.fabricatedUncertainty.length > 0) {
      status = "needs_review";
    }

    const finalDraft = {
      ...draft,
      humanityScore: Number(validation.humanityScore.toFixed(2)),
      factualityScore: Number(Math.max(0.5, pipelineResult.overallConfidence).toFixed(2)),
      status,
    } as ArticleDraft;

    await deps.store.saveDraft(finalDraft);

    // Story-packet persistence is useful but should not block article creation.
    try {
      await deps.store.saveStoryPacket({
        ...(await buildStoryPacket(items, deps.intelligence!)),
      });
    } catch (err) {
      console.error(`[pipeline] Story packet persistence failed for ${rawItemId}:`, err);
    }

    const stageNotes = pipelineResult.stages
      .map((s) => `${s.stage}: ${s.status} (${(s.confidence * 100).toFixed(0)}%)`)
      .join(" | ");

    // Build entity validation metadata for revision notes
    let entityNote = "";
    if (mode === "faithful" && pipelineResult.entityValidation) {
      const ev = pipelineResult.entityValidation;
      if (!ev.passedValidation) {
        const parts: string[] = [];
        if (ev.missingPersons.length > 0) parts.push(`persons=[${ev.missingPersons.join(", ")}]`);
        if (ev.missingOrgs.length > 0) parts.push(`orgs=[${ev.missingOrgs.join(", ")}]`);
        if (ev.missingLocations.length > 0) parts.push(`locations=[${ev.missingLocations.join(", ")}]`);
        entityNote = ` MISSING_ENTITIES: ${parts.join("; ")}.`;
      } else {
        entityNote = ` Entity validation: passed (${ev.rewrittenEntities.length}/${ev.originalEntities.length}).`;
      }
    }

    // Build fabricated uncertainty metadata for revision notes
    const uncertaintyNote =
      pipelineResult.fabricatedUncertainty && pipelineResult.fabricatedUncertainty.length > 0
        ? ` FABRICATED_UNCERTAINTY: [${pipelineResult.fabricatedUncertainty.map((p) => `"${p}"`).join(", ")}].`
        : "";

    await deps.store.saveRevision({
      id: createId("revision"),
      articleId: finalDraft.id,
      body: finalDraft.body,
      notes: `AI pipeline (${mode}): ${stageNotes}. Risk: ${pipelineResult.riskAssessment.overallRisk}. Sources: ${items.length}.${entityNote}${uncertaintyNote}`,
      createdAt: nowIso(),
    });

    await log(
      "pipeline-rewrite",
      finalDraft.status === "needs_review" ? "failed" : "completed",
      `Draft ${finalDraft.id} via AI pipeline. Confidence: ${pipelineResult.overallConfidence}. Risk: ${pipelineResult.riskAssessment.overallRisk}. Sources: ${items.length}.`
    );

    return { draft: finalDraft, pipeline: pipelineResult };
  }

  async function interpretTrends(): Promise<TrendInterpretation[]> {
    if (!deps.intelligence) return [];

    await log("trend-interpretation", "started", "Interpreting trend clusters.");
    const clusters = await deps.store.listTrendClusters();
    const recentDrafts = await deps.store.listDrafts();
    const recentHeadlines = recentDrafts.slice(0, 20).map((d) => d.headline);

    const interpretations: TrendInterpretation[] = [];
    for (const cluster of clusters.slice(0, 10)) {
      try {
        const interpretation = await deps.intelligence!.interpretTrend(cluster, recentHeadlines);
        await deps.store.saveTrendInterpretation(interpretation);
        interpretations.push(interpretation);
      } catch (err) {
        console.error(`[trends] Failed to interpret cluster ${cluster.label}:`, err);
      }
    }

    await log("trend-interpretation", "completed", `Interpreted ${interpretations.length} trend clusters.`);
    return interpretations;
  }

  async function autoPublishBatchWithPipeline(
    baseUrl: string,
    limit = 5
  ): Promise<{ published: number; failed: number; skipped: number; pipelineResults: EditorialPipelineResult[] }> {
    await log("auto-publish-pipeline", "started", `AI pipeline auto-publish batch (limit=${limit}).`);
    const allRaw = await deps.store.listRawItems();
    const allDrafts = await deps.store.listDrafts();
    const processedRawIds = new Set(allDrafts.map((d) => d.rawItemId));
    const unprocessed = allRaw.filter((item) => !processedRawIds.has(item.id));

    let published = 0;
    let failed = 0;
    const skipped = Math.max(0, unprocessed.length - limit);
    const pipelineResults: EditorialPipelineResult[] = [];

    for (const rawItem of unprocessed.slice(0, limit)) {
      try {
        const { draft, pipeline } = await rewriteWithPipeline(rawItem.id);
        if (pipeline) pipelineResults.push(pipeline);

        // Only auto-approve if risk is low and pipeline passed
        if (
          draft.status === "draft" &&
          (!pipeline || pipeline.riskAssessment.overallRisk === "low")
        ) {
          await approveArticle(draft.id, "ai-pipeline");
          await publishArticle(draft.id, baseUrl);
          // Distribute to all social channels
          await publishToX(draft.id, baseUrl).catch((e) => console.error("[auto-publish] X failed:", e));
          await publishToInstagram(draft.id, baseUrl).catch((e) => console.error("[auto-publish] Instagram failed:", e));
          await publishToTikTok(draft.id, baseUrl).catch((e) => console.error("[auto-publish] TikTok failed:", e));
          published += 1;
          console.log(`[auto-publish-pipeline] Published: ${draft.headline.slice(0, 60)}`);
        } else {
          console.log(
            `[auto-publish-pipeline] Needs review: ${draft.headline.slice(0, 60)} (risk: ${pipeline?.riskAssessment.overallRisk ?? "unknown"})`
          );
        }
      } catch (err) {
        failed += 1;
        console.error(`[auto-publish-pipeline] Failed for raw item ${rawItem.id}:`, err);
      }
    }

    await log(
      "auto-publish-pipeline",
      "completed",
      `Published ${published}, failed ${failed}, skipped ${skipped}. Pipeline results: ${pipelineResults.length}.`
    );
    return { published, failed, skipped, pipelineResults };
  }

  async function snapshot() {
    return {
      rawItems: await deps.store.listRawItems(),
      articleDrafts: await deps.store.listDrafts(),
      publishedArticles: await deps.store.listPublishedArticles(),
      trends: await deps.store.listTrendClusters(),
      channelPosts: await deps.store.listChannelPosts(),
      decisions: await deps.store.listDecisions(),
      jobRuns: await deps.store.listJobRuns()
    };
  }

  return {
    ingestNews,
    ingestTrends,
    rewriteRawItem,
    approveArticle,
    publishArticle,
    publishToX,
    publishToInstagram,
    publishToTikTok,
    generateTikTokAssets,
    runDailyAggregation,
    autoPublishBatch,
    // AI-Native Pipeline (Phases 1-6)
    buildStoryPackets,
    rewriteWithPipeline,
    interpretTrends,
    autoPublishBatchWithPipeline,
    snapshot
  };
}

function rawItemFromInput(input: RawItemInput, createdAt: string): RawItem {
  const canonicalUrl = normalizeUrl(input.canonicalUrl);
  return {
    ...input,
    canonicalUrl,
    id: createId("raw"),
    contentHash: createContentHash({
      ...input,
      canonicalUrl
    }),
    createdAt,
    language: input.language ?? "en"
  };
}

function extractImageUrl(rawItem: RawItem): string | undefined {
  const payload = rawItem.rawPayload as Record<string, unknown>;
  const url = (payload.imageUrl ?? payload.image) as string | undefined;
  if (!url || !url.startsWith("http")) return undefined;
  // Reject non-image URLs (YouTube embeds, video pages, tracking pixels)
  if (/youtube\.com\/embed|youtu\.be|vimeo\.com|dailymotion/i.test(url)) return undefined;
  if (/1x1|pixel|tracking|beacon/i.test(url)) return undefined;
  return url;
}

function materializeDraft(
  rawItemId: string,
  output: {
    headline: string;
    dek: string;
    excerpt: string;
    body: string;
    category?: ArticleCategory;
    seoTitle: string;
    seoDescription: string;
    xThread: string[];
    tiktokScript: string;
    tiktokCaption: string;
    tiktokScenePrompts: string[];
  },
  timestamp: string,
  existingId?: string,
  imageUrl?: string
): ArticleDraft {
  return {
    id: existingId ?? createId("article"),
    rawItemId,
    headline: output.headline,
    dek: output.dek,
    excerpt: output.excerpt,
    body: output.body,
    category: output.category ?? "general",
    imageUrl,
    tone: "plain-human",
    readingLevel: "simple",
    factualityScore: 0.9,
    humanityScore: 0.9,
    status: "draft",
    seoTitle: output.seoTitle,
    seoDescription: output.seoDescription,
    xThread: output.xThread,
    tiktokScript: output.tiktokScript,
    tiktokCaption: output.tiktokCaption,
    tiktokScenePrompts: output.tiktokScenePrompts,
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

async function getRequiredDraftFromStore(articleId: string, deps: WorkflowDependencies): Promise<ArticleDraft> {
  const draft = await deps.store.getDraft(articleId);
  if (!draft) {
    throw new Error(`Article draft ${articleId} was not found.`);
  }
  return draft;
}
