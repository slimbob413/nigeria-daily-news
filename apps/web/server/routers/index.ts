import { router } from "../../lib/trpc/server";

import { articlesRouter } from "./articles";
import { socialRouter } from "./social";
import { trendingRouter } from "./trending";

export const appRouter = router({
  articles: articlesRouter,
  trending: trendingRouter,
  social: socialRouter,
});

export type AppRouter = typeof appRouter;
