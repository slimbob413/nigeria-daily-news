import { getNewsroomStore as getInMemoryNewsroomStore } from "@newsroom/core";

import { getSharedNewsroomStore } from "./store";

export { getSharedNewsroomStore } from "./store";

export const prismaSchemaPath = "packages/db/prisma/schema.prisma";

export const databaseNotes = {
  runtime: "V1 can now use a shared Prisma-backed store when a generated Prisma client and database are available.",
  fallback: "Until migrations are applied, the runtime can still fall back to the in-memory store for local scaffolding.",
  nextStep: "Run prisma generate, apply migrations, and point DATABASE_URL at Postgres before production rollout."
};

export function getConfiguredNewsroomStore() {
  if (process.env.NEWSROOM_STORE_MODE === "prisma") {
    return getSharedNewsroomStore();
  }
  return getInMemoryNewsroomStore();
}
