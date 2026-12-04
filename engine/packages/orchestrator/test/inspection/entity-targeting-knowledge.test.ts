import { describe, expect, it } from "vitest";
import { parseEntityDefinition } from "../../../../analyzers/entities/src/index.js";
import { fileURLToPath } from "node:url";
import { loadKnowledgeDirectory, type KnowledgeCatalog } from "../../../knowledge/src/index.js";
import { entityKnowledgeDiagnostics } from "../../../../analyzers/diagnostics/src/index.js";
import { analyzeEntityWithKnowledge } from "../../src/inspection/entity-knowledge-analysis.js";

const catalog: KnowledgeCatalog = {
  schemaVersion: 1,
  sources: [{
    id: "official",
    title: "Official",
    url: "https://learn.microsoft.com/example",
    authority: "official",
    confidence: "documented",
    retrievedDate: "2026-09-23",
  }],
  facts: [],
  relations: [{
    id: "target-needs-types",
    domain: "entity-ai",
    subject: "minecraft:behavior.nearest_attackable_target",
    kind: "requires",
    object: "targeting:configured-entity-types",
    applicability: { editions: ["bedrock", "education"] },
    sourceIds: ["official"],
  }],
};

describe("targeting knowledge orchestration", () => {
  it("does not borrow targeting or sensor configuration from a sibling component", async () => {
    const knowledge = await loadKnowledgeDirectory(
      fileURLToPath(new URL("../../../../knowledge", import.meta.url)),
    );
    const entity = parseEntityDefinition({
      "minecraft:entity": {
        description: { identifier: "demo:mixed_configuration" },
        components: {
          "minecraft:behavior.nearest_attackable_target": {},
          "minecraft:behavior.nearest_prioritized_attackable_target": {
            entity_types: [{ filters: { test: "is_family", value: "player" } }],
          },
          "minecraft:behavior.move_towards_target": {},
          "minecraft:environment_sensor": {},
          "minecraft:entity_sensor": { subsensors: [{ event: "demo:detected", range: 4 }] },
        },
        events: { "demo:detected": {} },
      },
    }, { artifactId: "fixture", relativePath: "entities/mixed.json" });

    const result = analyzeEntityWithKnowledge(entity, knowledge, { edition: "bedrock" });
    const ids = result.findings.map((finding) => finding.relationId);
    expect(ids).toContain("rel.nearest-target.configured-types");
    expect(ids).toContain("rel.environment-sensor.configured-event");
    expect(ids).not.toContain("rel.nearest-prioritized-target.configured-types");
    expect(ids).not.toContain("rel.entity-sensor.configured-event");
    expect(ids).not.toContain("rel.move-target.target-provider");
  });

  it("reports missing recognized target-provider evidence as informational", async () => {
    const knowledge = await loadKnowledgeDirectory(
      fileURLToPath(new URL("../../../../knowledge", import.meta.url)),
    );
    const entity = parseEntityDefinition({
      "minecraft:entity": {
        description: { identifier: "demo:unproven_target" },
        components: { "minecraft:behavior.move_towards_target": {} },
      },
    }, { artifactId: "fixture", relativePath: "entities/unproven.json" });
    const result = analyzeEntityWithKnowledge(entity, knowledge, { edition: "bedrock" });
    expect(result.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({ relationId: "rel.move-target.target-provider", severity: "info" }),
    ]));
    expect(entityKnowledgeDiagnostics(result, entity.source)).toEqual(expect.arrayContaining([
      expect.objectContaining({
        severity: "info",
        data: expect.objectContaining({ relationId: "rel.move-target.target-provider" }),
      }),
    ]));
  });

  it("flags an active target behavior with no configured valid target types", () => {
    const entity = parseEntityDefinition({
      "minecraft:entity": {
        description: { identifier: "demo:empty_target" },
        components: {
          "minecraft:behavior.nearest_attackable_target": {},
        },
      },
    }, { artifactId: "fixture", relativePath: "entities/empty.json" });

    const result = analyzeEntityWithKnowledge(entity, catalog, { edition: "bedrock" });

    expect(result.targetingProviders).toBe(1);
    expect(result.configuredTargetProviders).toBe(0);
    expect(result.findings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        relationId: "target-needs-types",
        stateId: "base",
      }),
    ]));
  });
});
