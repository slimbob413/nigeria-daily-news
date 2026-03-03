import test from "node:test";
import assert from "node:assert/strict";

import { buildTimingMap, clusterTrendSignals, createContentHash, detectFabricatedUncertainty, extractEntitiesFromText, splitIntoScenes, validateDraft, validateEntities } from "../packages/core/src/index";
import type { ClaimEntity, OmittedEntity } from "../packages/core/src/index";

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

// ─── Entity Preservation Tests ──────────────────────────────────

const CHAIRMAN_ARTICLE = `The federal government has approved a new road project in the South-West region.
The project will cost N50 billion and is expected to be completed by December 2027.
Multiple contractors have submitted bids for the project.
The Federal Ministry of Works confirmed the allocation during a budget review session.
Chairman Adebayo Ogunlesi of Ijebu North Local Government Area confirmed the
project during a press briefing on Tuesday. He stated: 'This project will transform
our community and create over 5,000 jobs for local residents.'
Senator Olufemi Lanlehin representing Oyo South Senatorial District praised the initiative.
The EFCC is investigating contractor eligibility.`;

test("extractEntitiesFromText detects chairman name as person", () => {
  const entities = extractEntitiesFromText(CHAIRMAN_ARTICLE);
  const names = entities.map((e) => e.name.toLowerCase());

  // Chairman Adebayo Ogunlesi should be detected as a person
  const chairman = entities.find((e) => e.name.toLowerCase().includes("adebayo ogunlesi"));
  assert.ok(chairman, `Expected to find "Adebayo Ogunlesi" in entities, got: ${names.join(", ")}`);
  assert.equal(chairman.type, "person");
});

test("extractEntitiesFromText detects LGA as location", () => {
  const entities = extractEntitiesFromText(CHAIRMAN_ARTICLE);

  const lga = entities.find((e) => e.name.toLowerCase().includes("ijebu north"));
  assert.ok(lga, `Expected to find Ijebu North LGA in entities`);
  assert.equal(lga.type, "location");
});

test("extractEntitiesFromText detects senator as person", () => {
  const entities = extractEntitiesFromText(CHAIRMAN_ARTICLE);

  const senator = entities.find((e) => e.name.toLowerCase().includes("olufemi lanlehin"));
  assert.ok(senator, `Expected to find Senator Olufemi Lanlehin`);
  assert.equal(senator.type, "person");
});

test("extractEntitiesFromText detects organizations", () => {
  const entities = extractEntitiesFromText(CHAIRMAN_ARTICLE);

  // Federal Ministry of Works
  const ministry = entities.find((e) => e.name.toLowerCase().includes("federal ministry"));
  assert.ok(ministry, `Expected to find Federal Ministry of Works`);
  assert.equal(ministry.type, "organization");

  // EFCC (acronym)
  const efcc = entities.find((e) => e.name === "EFCC");
  assert.ok(efcc, `Expected to find EFCC`);
  assert.equal(efcc.type, "organization");
});

test("validateEntities flags missing entities when chairman name is dropped", () => {
  // Simulated rewrite that drops the chairman and LGA
  const rewrite = `The federal government has approved a N50 billion road project in the South-West.
The project is expected to be completed by December 2027. A senior official confirmed
the project during a press briefing. The initiative has been praised by lawmakers.`;

  const knownEntities: ClaimEntity[] = [
    { name: "Adebayo Ogunlesi", type: "person", normalized: "adebayo ogunlesi" },
    { name: "Ijebu North", type: "location", normalized: "ijebu north" },
  ];
  const omissions: OmittedEntity[] = [];

  const result = validateEntities(CHAIRMAN_ARTICLE, rewrite, knownEntities, omissions);

  assert.equal(result.passedValidation, false);
  assert.ok(result.missingPersons.length > 0, "Should flag missing persons");
  assert.ok(
    result.missingPersons.some((p) => p.toLowerCase().includes("ogunlesi")),
    `Missing persons should include Ogunlesi, got: ${result.missingPersons.join(", ")}`
  );
  assert.ok(result.missingLocations.length > 0, "Should flag missing locations");
  assert.ok(result.repromptNeeded, "Should request reprompt");
});

test("validateEntities passes when chairman name is preserved", () => {
  // Simulated faithful rewrite that keeps all entities
  const rewrite = `The federal government has approved a N50 billion road project in the South-West.
Chairman Adebayo Ogunlesi of Ijebu North Local Government Area confirmed the project.
Senator Olufemi Lanlehin representing Oyo South Senatorial District praised the initiative.
The EFCC is probing contractor eligibility.
The Federal Ministry of Works confirmed the allocation.`;

  const knownEntities: ClaimEntity[] = [
    { name: "Adebayo Ogunlesi", type: "person", normalized: "adebayo ogunlesi" },
    { name: "Ijebu North", type: "location", normalized: "ijebu north" },
  ];
  const omissions: OmittedEntity[] = [];

  const result = validateEntities(CHAIRMAN_ARTICLE, rewrite, knownEntities, omissions);

  assert.equal(result.passedValidation, true, `Expected pass but got missing: persons=[${result.missingPersons}], orgs=[${result.missingOrgs}], locations=[${result.missingLocations}]`);
  assert.equal(result.missingPersons.length, 0);
  assert.equal(result.missingLocations.length, 0);
  assert.equal(result.repromptNeeded, false);
});

// ─── Fabricated Uncertainty Tests ────────────────────────────────

const ROAD_PROJECT_SOURCE = `The federal government has approved a N50 billion road project in the South-West region.
The project will cost N50 billion and is expected to be completed by December 2027.
Chairman Adebayo Ogunlesi of Ijebu North Local Government Area confirmed the
project during a press briefing on Tuesday. He stated: 'This project will transform
our community and create over 5,000 jobs for local residents.'
Senator Olufemi Lanlehin representing Oyo South Senatorial District praised the initiative.`;

test("detectFabricatedUncertainty flags 'no further details' when source does not say that", () => {
  const rewrite = `The federal government has approved a N50 billion road project in the South-West.
Chairman Adebayo Ogunlesi of Ijebu North LGA confirmed the project.
No further details were provided about the timeline.`;

  const fabricated = detectFabricatedUncertainty(ROAD_PROJECT_SOURCE, rewrite);
  assert.ok(fabricated.length > 0, `Expected fabricated phrases, got none`);
  assert.ok(
    fabricated.some((p) => /no.*details.*provided/i.test(p)),
    `Expected 'no further details' to be flagged, got: ${fabricated.join("; ")}`
  );
});

test("detectFabricatedUncertainty flags 'it is unclear' when source is not unclear", () => {
  const rewrite = `The federal government approved a road project costing N50 billion.
It is unclear when construction will begin.`;

  const fabricated = detectFabricatedUncertainty(ROAD_PROJECT_SOURCE, rewrite);
  assert.ok(fabricated.length > 0, `Expected fabricated phrases, got none`);
  assert.ok(
    fabricated.some((p) => /unclear/i.test(p)),
    `Expected 'it is unclear' to be flagged`
  );
});

test("detectFabricatedUncertainty flags 'could not be verified' when source does not say that", () => {
  const rewrite = `The federal government approved a N50 billion road project.
The claims could not be independently verified.`;

  const fabricated = detectFabricatedUncertainty(ROAD_PROJECT_SOURCE, rewrite);
  assert.ok(fabricated.length > 0, `Expected fabricated phrases, got none`);
  assert.ok(
    fabricated.some((p) => /could not be.*verified/i.test(p)),
    `Expected 'could not be verified' to be flagged`
  );
});

test("detectFabricatedUncertainty allows 'unclear' when source itself says unclear", () => {
  const sourceWithUnclear = `The government approved a road project. It is unclear how the funds will be disbursed.
Chairman Ogunlesi confirmed the project.`;
  const rewrite = `The government approved a road project. It is unclear how the funds will be disbursed.`;

  const fabricated = detectFabricatedUncertainty(sourceWithUnclear, rewrite);
  assert.equal(fabricated.length, 0, `Expected no fabricated phrases when source itself says unclear, got: ${fabricated.join("; ")}`);
});

test("detectFabricatedUncertainty allows 'no details provided' when source says so", () => {
  const sourceWithNoDetails = `The government approved a road project. No further details were given by the spokesman.`;
  const rewrite = `The government approved a road project. No further details were provided.`;

  const fabricated = detectFabricatedUncertainty(sourceWithNoDetails, rewrite);
  assert.equal(fabricated.length, 0, `Expected no fabricated phrases when source says no details, got: ${fabricated.join("; ")}`);
});

test("detectFabricatedUncertainty returns empty array for clean rewrite", () => {
  const rewrite = `The federal government has approved a N50 billion road project in the South-West.
Chairman Adebayo Ogunlesi of Ijebu North LGA confirmed the project during a press briefing.
He stated that the project will create over 5,000 jobs for local residents.
Senator Olufemi Lanlehin praised the initiative.`;

  const fabricated = detectFabricatedUncertainty(ROAD_PROJECT_SOURCE, rewrite);
  assert.equal(fabricated.length, 0, `Expected no fabricated phrases, got: ${fabricated.join("; ")}`);
});
