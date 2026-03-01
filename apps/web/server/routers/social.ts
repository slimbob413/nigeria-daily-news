import { z } from "zod";

import { publicProcedure, router } from "../../lib/trpc/server";
import { formatForAllPlatforms, type ArticleInput } from "../publishing/formatters";

export const socialRouter = router({
  preview: publicProcedure
    .input(z.object({ articleId: z.string() }))
    .query(async ({ ctx, input }) => {
      const draft = await ctx.store.getDraft(input.articleId);
      if (!draft) return { error: "Draft not found", posts: [] };

      const published = (await ctx.store.listPublishedArticles()).find(
        (a) => a.articleId === input.articleId
      );

      const articleInput: ArticleInput = {
        headline: draft.headline,
        excerpt: draft.excerpt,
        dek: draft.dek,
        body: draft.body,
        url: published ? `${ctx.env.APP_BASE_URL}/articles/${published.slug}` : ctx.env.APP_BASE_URL,
        xThread: draft.xThread,
        tiktokScript: draft.tiktokScript,
        tiktokCaption: draft.tiktokCaption,
      };

      return { error: null, posts: formatForAllPlatforms(articleInput) };
    }),
});
