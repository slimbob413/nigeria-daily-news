import { publicProcedure, router } from "../../lib/trpc/server";

export const trendingRouter = router({
  clusters: publicProcedure.query(async ({ ctx }) => {
    return ctx.store.listTrendClusters();
  }),

  topKeywords: publicProcedure.query(async ({ ctx }) => {
    const clusters = await ctx.store.listTrendClusters();
    const keywords = new Map<string, number>();
    for (const cluster of clusters) {
      for (const kw of cluster.keywords) {
        keywords.set(kw, (keywords.get(kw) ?? 0) + cluster.score);
      }
    }
    return [...keywords.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([keyword, score]) => ({ keyword, score }));
  }),
});
