import { initTRPC } from "@trpc/server";
import superjson from "superjson";

import { getPlatformRuntime } from "../server";

export function createTRPCContext() {
  const { store, workflow, env } = getPlatformRuntime();
  return { store, workflow, env };
}

export type TRPCContext = ReturnType<typeof createTRPCContext>;

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;
