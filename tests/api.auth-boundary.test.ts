import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

function readRoute(relativePath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
}

const protectedRoutes = [
  "apps/web/app/api/admin/actions/route.ts",
  "apps/web/app/api/admin/articles/route.ts",
  "apps/web/app/api/admin/auth/logout/route.ts",
  "apps/web/app/api/admin/raw-items/route.ts",
  "apps/web/app/api/admin/tiktok/[articleId]/route.ts",
  "apps/web/app/api/admin/trends/today/route.ts",
  "apps/web/app/api/articles/[articleId]/approve/route.ts",
  "apps/web/app/api/articles/[articleId]/publish/route.ts",
  "apps/web/app/api/channels/tiktok/[articleId]/generate/route.ts",
  "apps/web/app/api/channels/x/[articleId]/publish/route.ts",
  "apps/web/app/api/ingest/run/route.ts",
  "apps/web/app/api/pipeline/[rawItemId]/route.ts",
  "apps/web/app/api/pipeline/story-packets/route.ts",
  "apps/web/app/api/pipeline/trends/interpret/route.ts",
  "apps/web/app/api/rewrite/[rawItemId]/route.ts",
  "apps/web/app/api/trends/run/route.ts",
];

const mutatingRoutes = [
  "apps/web/app/api/articles/[articleId]/approve/route.ts",
  "apps/web/app/api/articles/[articleId]/publish/route.ts",
  "apps/web/app/api/channels/tiktok/[articleId]/generate/route.ts",
  "apps/web/app/api/channels/x/[articleId]/publish/route.ts",
  "apps/web/app/api/ingest/run/route.ts",
  "apps/web/app/api/pipeline/[rawItemId]/route.ts",
  "apps/web/app/api/rewrite/[rawItemId]/route.ts",
  "apps/web/app/api/trends/run/route.ts",
];

test("non-public API routes enforce requireApiSession", () => {
  for (const route of protectedRoutes) {
    const source = readRoute(route);
    assert.match(
      source,
      /requireApiSession|getSession/,
      `${route} should enforce an authenticated session`
    );
  }
});

test("mutating API routes do not expose GET handlers", () => {
  for (const route of mutatingRoutes) {
    const source = readRoute(route);
    assert.doesNotMatch(source, /export\s+(const\s+GET|async function GET)\b/, `${route} should not expose GET`);
  }
});
