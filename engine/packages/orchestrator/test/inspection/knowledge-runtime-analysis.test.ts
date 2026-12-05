import { describe, expect, it } from "vitest";
import type { KnowledgeCatalog } from "../../../knowledge/src/index.js";
import type { RuntimeEvidenceRecord } from "../../../project-model/src/index.js";
import { analyzeManifest } from "../../../../analyzers/manifest/src/index.js";
import { parseMcFunction } from "../../../../analyzers/functions/src/index.js";
import { analyzeKnowledgeRuntime, resolveInspectionKnowledgeProfile } from "../../src/inspection/knowledge-runtime-analysis.js";
import { knowledgeIdsForRequirement } from "../../src/inspection/gameplay-scenario-knowledge.js";
import type { GameplayWorldModel } from "../../src/inspection/gameplay-world-model.js";

const catalog: KnowledgeCatalog = {
  schemaVersion: 1,
  sources: [{
    id: "official",
    title: "Official",
    url: "https://learn.microsoft.com/example",
    authority: "official",
    confidence: "documented",
    retrievedDate: "2026-09-24",
  }],
  facts: [],
  relations: [{
    id: "structure-needs-readiness",
    domain: "world-mutation",
    subject: "structure-placement-request",
    kind: "requires",
    object: "post-placement-readiness-verification",
    classification: "derived-rule",
    applicability: { editions: ["bedrock"] },
    sourceIds: ["official"],
  }, {
    id: "block-write-needs-loaded-chunk",
    domain: "world-mutation",
    subject: "block-write",
    kind: "requires",
    object: "loaded-target-chunk",
    classification: "engine-fact",
    applicability: { editions: ["bedrock"] },
    sourceIds: ["official"],
  }],
};

const manifest = analyzeManifest({
  format_version: 2,
  header: {
    uuid: "00000000-0000-0000-0000-000000000001",
    version: [1, 0, 0],
    min_engine_version: [1, 20, 0],
  },
  modules: [],
  dependencies: [],
}, { artifactId: "a", relativePath: "manifest.json" });

const fn = parseMcFunction(
  "test:arena",
  "structure load test:arena 0 64 0\nfill 0 0 0 1 1 1 stone",
  { artifactId: "a", relativePath: "functions/arena.mcfunction" },
);

describe("orchestrator knowledge runtime analysis", () => {
  it("resolves an explicit target profile and emits scoped evidence gaps", () => {
    const result = analyzeKnowledgeRuntime(
      catalog,
      { edition: "bedrock", version: "1.21.130" },
      [manifest],
      [fn],
    );

    expect(result.profileResolved).toBe(true);
    expect(result.profileSource).toBe("target");
    expect(result.violations).toBe(0);
    expect(result.evidenceGaps).toBe(2);
    expect(result.validationCases.length).toBeGreaterThan(0);
    expect(result.diagnostics.every((finding) => finding.source?.relativePath === "functions/arena.mcfunction")).toBe(true);
  });

  it("projects the same scoped knowledge assessments without merging arena evidence", () => {
    const record = (
      arenaId: string,
      predicate: string,
      state: RuntimeEvidenceRecord["state"],
    ): RuntimeEvidenceRecord => ({
      predicate,
      state,
      confidence: "observed",
      scope: { arenaId },
      sourceRefs: [{ artifactId: "world", relativePath: arenaId + ".json" }],
    });
    const result = analyzeKnowledgeRuntime(catalog, { edition: "bedrock" }, [], [], [
      record("a", "block-write", "present"),
      record("a", "loaded-target-chunk", "absent"),
      record("b", "block-write", "present"),
      record("c", "block-write", "present"),
      record("c", "loaded-target-chunk", "present"),
    ]);

    expect(result.violations).toBe(1);
    expect(result.evidenceGaps).toBe(1);
    expect(result.platformClaims.map((claim) => [claim.status, claim.evidenceSourceIds])).toEqual([
      ["violation", ["world:a.json"]],
      ["unknown", ["world:b.json"]],
      ["satisfied", ["world:c.json"]],
    ]);
    expect(result.validationCases.map((item) => [item.priority, item.evidenceSourceIds])).toEqual([
      ["high", ["world:a.json"]],
      ["medium", ["world:b.json"]],
    ]);
    expect(result.diagnostics.map((finding) => [finding.data?.status, finding.data?.evidenceSourceIds])).toEqual([
      ["unknown", ["world:b.json"]],
      ["violation", ["world:a.json"]],
    ]);
  });

  it("preserves decisive scenario Knowledge behind unrelated high-priority claims", () => {
    const chunkRelation = {
      ...catalog.relations![1]!,
      id: "chunks:exact", domain: "chunks" as const,
      subject: "chunk-check", object: "chunk-ready",
      applicability: { editions: ["bedrock" as const],
        versions: { minMinecraftVersion: "1.21.0" } },
    };
    const selectedCatalog: KnowledgeCatalog = {
      ...catalog,
      relations: [...catalog.relations!, chunkRelation, {
        ...chunkRelation, id: "chunks:future",
        applicability: { editions: ["bedrock"], versions: { minMinecraftVersion: "1.26.0" } },
      }, {
        ...chunkRelation, id: "chunks:education",
        applicability: { editions: ["education"] },
      }],
    };
    const evidence = (arenaId: string, predicate: string,
      state: RuntimeEvidenceRecord["state"]): RuntimeEvidenceRecord => ({
      predicate, state, confidence: "observed", scope: { arenaId },
      sourceRefs: [{ artifactId: "world", relativePath: arenaId + ".json" }],
    });
    const records = [
      ...Array.from({ length: 33 }, (_, index) => [
        evidence("unrelated-" + index, "block-write", "present"),
        evidence("unrelated-" + index, "loaded-target-chunk", "absent"),
      ]).flat(),
      evidence("chunk-a", "chunk-check", "present"),
      evidence("chunk-a", "chunk-ready", "present"),
      evidence("chunk-b", "chunk-check", "present"),
    ];
    const requirement = {
      id: "knowledge:chunk:platform", scenarioId: "scenario:chunk",
      domain: "platform-constraints" as const, reason: "Platform",
      capabilityIds: ["platform-knowledge-applicability"],
      dependsOnRequirementIds: [], subjectIds: [], componentIds: [],
    };
    const requirements = [requirement, {
      ...requirement, id: "knowledge:chunk:simulation",
      domain: "chunk-simulation" as const,
    }];
    for (const input of [records, [...records].reverse()]) {
      const result = analyzeKnowledgeRuntime(selectedCatalog,
        { edition: "bedrock", version: "1.21.130" }, [], [], input);
      expect(result.violations).toBe(33);
      expect(result.evidenceGaps).toBe(1);
      expect(result.platformClaims).toHaveLength(35);
      expect(result.platformClaims.filter(item => item.domain === "chunks")
        .map(item => [item.relationId, item.status, item.evidenceSourceIds]))
        .toEqual([
          ["chunks:exact", "unknown", ["world:chunk-b.json"]],
          ["chunks:exact", "satisfied", ["world:chunk-a.json"]],
        ]);
      const world = { platformKnowledge: {
        profileResolved: result.profileResolved,
        profileSource: result.profileSource,
        claims: result.platformClaims,
      } } as unknown as GameplayWorldModel;
      expect(knowledgeIdsForRequirement(world, requirement, requirements))
        .toEqual(["chunks:exact"]);
    }
  });

  it("keeps the profile unresolved when edition is genuinely unknown", () => {
    const resolution = resolveInspectionKnowledgeProfile({}, [manifest]);
    expect(resolution.profile).toBeUndefined();
    expect(resolution.source).toBe("unresolved");

    const result = analyzeKnowledgeRuntime(catalog, {}, [manifest], [fn]);
    expect(result.profileResolved).toBe(false);
    expect(result.diagnostics).toEqual([]);
    expect(result.evidenceRecords).toBeGreaterThan(0);
  });
});