import { z } from "zod";

import { publicProcedure, router } from "../../lib/trpc/server";

export const articlesRouter = router({
  list: publicProcedure
    .input(
      z
        .object({
          category: z.string().optional(),
          search: z.string().optional(),
          limit: z.number().min(1).max(50).default(20),
          cursor: z.number().default(0),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const { category, search, limit = 20, cursor = 0 } = input ?? {};
      let articles = await ctx.store.listPublishedArticles();

      // Structured category filter
      if (category) {
        articles = articles.filter((a) => a.category === category);
      }

      // Search filter
      if (search && search.trim().length > 0) {
        const q = search.toLowerCase();
        articles = articles.filter(
          (a) =>
            a.headline.toLowerCase().includes(q) ||
            a.excerpt.toLowerCase().includes(q) ||
            a.dek.toLowerCase().includes(q)
        );
      }

      const total = articles.length;
      const items = articles.slice(cursor, cursor + limit);
      const nextCursor = cursor + limit < total ? cursor + limit : null;

      return { items, total, nextCursor };
    }),

  bySlug: publicProcedure.input(z.string()).query(async ({ ctx, input }) => {
    const article = await ctx.store.getPublishedBySlug(input);
    return article ?? null;
  }),

  related: publicProcedure
    .input(z.object({ articleId: z.string(), limit: z.number().default(3) }))
    .query(async ({ ctx, input }) => {
      const all = await ctx.store.listPublishedArticles();
      return all.filter((a) => a.articleId !== input.articleId).slice(0, input.limit);
    }),
});
