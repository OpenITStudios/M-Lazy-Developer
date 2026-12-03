import { describe, expect, it } from "vitest";
import { buildGameplayAuditScenarioPreset } from "../src/gameplay-audit-scenario-preset.js";

describe("cross-check audit scenario routing", () => {
  it("keeps capacity challenges within the finite arena domain, including zero safe concurrency", () => {
    const preset = buildGameplayAuditScenarioPreset({
      maxPartySize: 5, arenaCount: 6, concurrentArenaLimit: 0,
    });
    const byId = (id: string) => preset.scenarios.find(scenario => scenario.id === id);
    expect(byId("players:max")?.playerCount).toBe(5);
    expect(byId("players:max")?.questions.join(" ")).toContain("4 and 5");
    expect(byId("players:max-plus-one")?.playerCount).toBe(6);
    expect(byId("arena:parallel")?.concurrentArenas).toBe(6);
    expect(byId("arena:capacity-plus-one")?.concurrentArenas).toBe(1);
    expect(buildGameplayAuditScenarioPreset({
      arenaCount: 6, concurrentArenaLimit: 6,
    }).scenarios.some(scenario => scenario.kind === "arena-capacity-plus-one")).toBe(false);
  });

  it("does not round invalid counts or fabricate concurrency from a hint", () => {
    for (const invalid of [0.5, 2.5, Infinity, NaN, -1]) {
      const preset = buildGameplayAuditScenarioPreset({
        maxPartySize: invalid, arenaCount: invalid, concurrentArenaLimit: invalid,
        hasMultiArena: true,
      });
      expect(preset.scenarios.some(scenario => scenario.kind === "max-party")).toBe(false);
      expect(preset.scenarios.some(scenario => scenario.kind === "arena-capacity-plus-one")).toBe(false);
      expect(preset.scenarios.find(scenario => scenario.kind === "multi-arena-parallel")
        ?.concurrentArenas).toBeUndefined();
    }
    const solo = buildGameplayAuditScenarioPreset({
      arenaCount: Infinity,
      maxPartySize: 1,
      classification: {
        mapType: "STORY_QUEST", playerMode: "SOLO",
        mechanicTags: [], classificationStatus: "RESOLVED",
        evidenceRefs: ["source:solo"],
      },
    });
    expect(solo.scenarios.some(scenario => scenario.kind === "two-player")).toBe(false);
    const extreme = buildGameplayAuditScenarioPreset({ maxPartySize: Number.MAX_SAFE_INTEGER });
    expect(extreme.scenarios.some(scenario => scenario.kind === "max-party")).toBe(true);
    expect(extreme.scenarios.some(scenario => scenario.kind === "party-capacity-plus-one")).toBe(false);
  });

  it("routes privileged, world-rule, representation and containment surfaces", () => {
    const preset = buildGameplayAuditScenarioPreset({
      hasPrivilegedCapabilitySurface: true,
      hasWorldRuleSurface: true,
      hasCancelledWorldMutationSurface: true,
      hasSpatialContainmentSurface: true,
    });

    const kinds = new Set(preset.scenarios.map((scenario) => scenario.kind));

    expect(kinds.has("player-capability-integrity")).toBe(true);
    expect(kinds.has("world-rule-authority")).toBe(true);
    expect(kinds.has("client-server-reconciliation")).toBe(true);
    expect(kinds.has("spatial-containment")).toBe(true);
  });

  it("does not add those scenario families when their surfaces are absent", () => {
    const preset = buildGameplayAuditScenarioPreset({});

    const kinds = new Set(preset.scenarios.map((scenario) => scenario.kind));

    expect(kinds.has("player-capability-integrity")).toBe(false);
    expect(kinds.has("world-rule-authority")).toBe(false);
    expect(kinds.has("client-server-reconciliation")).toBe(false);
    expect(kinds.has("spatial-containment")).toBe(false);
  });
  it("routes containment when the caller marks a flight-capable arena surface", () => {
    const preset = buildGameplayAuditScenarioPreset({
      hasSpatialContainmentSurface: true,
      hasMultiArena: true,
      arenaCount: 4,
    });

    expect(
      preset.scenarios.some(
        (scenario) => scenario.kind === "spatial-containment",
      ),
    ).toBe(true);
  });
});
