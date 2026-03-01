import test from "node:test";
import assert from "node:assert/strict";

import { buildTimingMap, clusterTrendSignals, createContentHash, splitIntoScenes, validateDraft } from "../packages/core/src/index";

test("content hashes are stable", () => {
  const first = createContentHash({
    source: "demo",
    canonicalUrl: "https://example.com/story",
    title: "Hello Nigeria"
  });

  const second = createContentHash({
    source: "demo",
    canonicalUrl: "https://example.com/story",
    title: "Hello Nigeria"
  });

  assert.equal(first, second);
});

test("scene splitter pads to minimum scenes", () => {
  const scenes = splitIntoScenes("One short sentence.");
  assert.equal(scenes.length, 4);
});

test("trend clustering prefers cross-source overlap", () => {
  const clusters = clusterTrendSignals(
    [
      { id: "1", source: "google", keyword: "fuel prices", volume: 100, region: "NG", observedAt: "2026-02-28T00:00:00.000Z" },
      { id: "2", source: "x", keyword: "fuel prices", volume: 100, region: "NG", observedAt: "2026-02-28T00:00:00.000Z" }
    ],
    "2026-02-28T00:00:00.000Z"
  );

  assert.equal(clusters[0]?.label, "fuel prices");
  assert.ok((clusters[0]?.score ?? 0) > 200);
});

test("timing map accumulates durations", () => {
  const timingMap = buildTimingMap(["a", "b"], [1000, 2000]);
  assert.deepEqual(timingMap, [
    { sceneAssetId: "a", startsAtMs: 0, durationMs: 1000 },
    { sceneAssetId: "b", startsAtMs: 1000, durationMs: 2000 }
  ]);
});

test("validation flags weak editorial output for review", () => {
  const result = validateDraft({
    headline: "Short",
    body: "This is vague. This is vague. This is vague.",
    tiktokScript: "Too short"
  });

  assert.equal(result.ok, false);
  assert.equal(result.needsHumanReview, true);
  assert.ok(result.issues.length > 0);
});
