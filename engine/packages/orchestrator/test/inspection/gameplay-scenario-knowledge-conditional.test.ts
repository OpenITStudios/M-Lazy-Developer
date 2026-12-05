import { describe, expect, it } from "vitest";
import {
  requiredKnowledgeDomainsForPreset,
  requiredKnowledgeDomainsForIntentScenario,
  assessIntentScenarioScope,
  prepareIntentScenarioScope,
  uniqueScenarioKnowledgeRequirement,
  satisfiedScenarioKnowledgeReceipt,
  gameplayScenarioNeighborhoodNodeIds,
  isAuthoredSourceContentNode,
} from "../../src/inspection/gameplay-scenario-knowledge.js";
import type {
  GameplayWorldModel,
} from "../../src/inspection/gameplay-world-model.js";
import type { GameplayIntentModel } from
  "../../../../packages/gameplay-intent/src/index.js";
import {
  derivePreflightKnowledgeDemand,
} from "../../src/inspection/preflight-knowledge-demand.js";

function world(): GameplayWorldModel {
  return {
    arenas: {
      detected: true,
    },
    inventory: {
      regions: 1,
      grantRegions: 1,
      dropRegions: 0,
    },
    economy: {
      sourceKinds: ["script-inventory-grant"],
    },
    persistence: {
      properties: 2,
    },
    chunks: {
      tickingAreaAcquires: 1,
      tickingAreaReadinessStates: 0,
      readinessProbes: 0,
      entityResidencyObservability: "partial",
    },
    entities: {
      definitions: 4,
    },
    combat: {
      hurtHandlers: 0,
      deathHandlers: 0,
      damageApplications: 0,
    },
    structures: {
      definitions: 0,
      loads: 0,
      runtimeLogicLoads: 0,
    },
    spatial: {
      resolvedScriptEffects: 0,
      structurePlacements: 0,
      authority: {
        configured: false,
      },
    },
    platformKnowledge: {
      profileResolved: true,
    },
  } as unknown as GameplayWorldModel;
}

describe("graph-scoped Knowledge proof identity", () => {
  const requirement = {
    id: "knowledge:wave:state",
    scenarioId: "scenario:wave",
    domain: "state-flow" as const,
    reason: "Wave ownership",
    capabilityIds: ["state-flow"],
    dependsOnRequirementIds: [],
    subjectIds: ["objective:wave"],
    componentIds: ["state:wave"],
  };
  const receipt = {
    requirementId: requirement.id,
    scenarioId: requirement.scenarioId,
    domain: requirement.domain,
    status: "SATISFIED" as const,
    evidenceIds: ["source:wave"],
    knowledgeIds: ["knowledge:wave"],
    capabilityIdsUsed: ["state-flow"],
    subjectIds: requirement.subjectIds,
    componentIds: requirement.componentIds,
    reason: "Grounded.",
  };

  it("rejects duplicate receipt ID even when only one matches scenario/domain", () => {
    const base = {
      knowledgeRequirements: [requirement],
      knowledgeReceipts: [receipt],
    };
    expect(uniqueScenarioKnowledgeRequirement(
      base, requirement.id, requirement.scenarioId,
    )).toEqual(requirement);
    expect(satisfiedScenarioKnowledgeReceipt(base, requirement)).toEqual(receipt);

    for (const extra of [
      { ...receipt, scenarioId: "scenario:foreign" },
      { ...receipt, domain: "chunk-simulation" as const },
      { ...receipt },
    ]) {
      const withDuplicate = {
        ...base,
        knowledgeReceipts: [receipt, extra],
      };
      expect(satisfiedScenarioKnowledgeReceipt(
        withDuplicate, requirement,
      )).toBeUndefined();
    }
  });
});

describe("conditional gameplay knowledge dependencies", () => {
  it("retains a reset-only arena lifecycle without inventing multiplayer authority", () => {
    type Script = Parameters<typeof derivePreflightKnowledgeDemand>[0]["scripts"][number];
    const script = {
      arenaAuthorityPaths: [],
      arenaResetCompletionEvidence: [{
        kind: "world-baseline-reset-request-candidate",
        executionRegion: "function:GameManager.resetArenaPlacedBlocks@2:3",
        source: {
          artifactId: "fixture",
          relativePath: "scripts/game.js",
        },
        detail: "Source-only reset request",
      }],
    } as unknown as Script;
    const demand = (selected: Script) => derivePreflightKnowledgeDemand({
      scripts: [selected],
      entityCount: 0,
      target: {},
    });
    const resetOnly = demand(script);
    expect(resetOnly).toContain("arena-lifecycle");
    expect(resetOnly).not.toContain("multiplayer-interleaving");

    // A generic catch or non-reset callback must not promote unrelated
    // source into arena lifecycle or multiplayer interleaving analysis.
    const unrelated = {
      ...script,
      arenaResetCompletionEvidence: [{
        kind: "reset-error-swallowed-candidate",
      }],
    } as unknown as Script;
    expect(demand(unrelated)).not.toContain("arena-lifecycle");
    expect(demand(unrelated)).not.toContain("multiplayer-interleaving");

    // Authored arena authority must keep both existing domain routes.
    const authority = {
      ...script,
      arenaAuthorityPaths: [{ arenaExpression: "arena" }],
      arenaResetCompletionEvidence: [],
    } as unknown as Script;
    expect(demand(authority)).toEqual(expect.arrayContaining([
      "arena-lifecycle", "multiplayer-interleaving",
    ]));
  });

  it("expands reconnect inventory proof into persistence, arena, and temporal ownership when those surfaces coexist", () => {
    const domains =
      requiredKnowledgeDomainsForPreset(
        "disconnect-reconnect",
        world(),
      );

    expect(domains).toEqual(
      expect.arrayContaining([
        "inventory-state",
        "persistence-recovery",
        "arena-lifecycle",
        "multiplayer-interleaving",
        "temporal-ownership",
        "chunk-simulation",
        "platform-constraints",
        "entity-behavior",
      ]),
    );
  });

  it("keeps chunk-simulation mandatory for simulation-distance even when no ticking mechanism exists", () => {
    const input = world();
    const noChunkMechanism = {
      ...input,
      chunks: {
        ...input.chunks,
        tickingAreaAcquires: 0,
        tickingAreaReadinessStates: 0,
        readinessProbes: 0,
        entityResidencyObservability: "absent",
      },
    } as GameplayWorldModel;

    const domains =
      requiredKnowledgeDomainsForPreset(
        "simulation-distance",
        noChunkMechanism,
      );

    expect(domains).toContain(
      "chunk-simulation",
    );
    expect(domains).toContain(
      "platform-constraints",
    );
  });

  it("routes transaction atomicity into inventory/economy/temporal proof instead of state-flow only", () => {
    const domains =
      requiredKnowledgeDomainsForPreset(
        "transaction-atomicity",
        world(),
      );

    expect(domains).toEqual(
      expect.arrayContaining([
        "inventory-state",
        "economy-reward",
        "temporal-ownership",
      ]),
    );
  });

  it("keeps chunk and temporal proof mandatory for entity-backed progression even when removal accounting is absent", () => {
    const input = world();
    const noAccounting = {
      ...input,
      chunks: {
        ...input.chunks,
        entityRemoveObservers: 0,
      },
    } as GameplayWorldModel;

    const domains =
      requiredKnowledgeDomainsForPreset(
        "progression-wave-integrity",
        noAccounting,
      );

    expect(domains).toEqual(
      expect.arrayContaining([
        "chunk-simulation",
        "entity-behavior",
        "platform-constraints",
        "temporal-ownership",
      ]),
    );
  });

  it("does not require economy knowledge when no economy surface exists", () => {
    const input = world();
    const withoutEconomy = {
      ...input,
      economy: {
        ...input.economy,
        sourceKinds: [],
      },
    } as GameplayWorldModel;

    const domains =
      requiredKnowledgeDomainsForPreset(
        "disconnect-reconnect",
        withoutEconomy,
      );

    expect(domains).not.toContain(
      "economy-reward",
    );
  });
  it("reuses one directional traversal across anchors without bridging shared boundaries", () => {
    const nodes: GameplayIntentModel["nodes"] = [
      { id: "mechanic:a", kind: "mechanic", label: "A", status: "authored", evidenceIds: [] },
      { id: "mechanic:b", kind: "mechanic", label: "B", status: "authored", evidenceIds: [] },
      { id: "phase:shared", kind: "phase", label: "Shared", status: "authored", evidenceIds: [] },
      { id: "resource:a", kind: "resource", label: "A resource", status: "authored", evidenceIds: [] },
      { id: "resource:authored-content:pool", kind: "resource", label: "Content", status: "authored", evidenceIds: [] },
      { id: "actor:unrelated", kind: "actor", label: "Other", status: "authored", evidenceIds: [] },
    ];
    const edges: GameplayIntentModel["edges"] = [
      { id: "a-phase", from: "mechanic:a", to: "phase:shared", kind: "produces", status: "authored", evidenceIds: [] },
      { id: "b-phase", from: "mechanic:b", to: "phase:shared", kind: "produces", status: "authored", evidenceIds: [] },
      { id: "a-resource", from: "mechanic:a", to: "resource:a", kind: "requires", status: "inferred", evidenceIds: [] },
      { id: "cycle", from: "resource:a", to: "mechanic:a", kind: "owns", status: "authored", evidenceIds: [] },
      { id: "content", from: "mechanic:a", to: "resource:authored-content:pool", kind: "owns", status: "authored", evidenceIds: [] },
      { id: "hypothesis", from: "mechanic:a", to: "actor:unrelated", kind: "owns", status: "hypothesis", evidenceIds: [] },
      { id: "missing", from: "mechanic:a", to: "actor:missing", kind: "owns", status: "authored", evidenceIds: [] },
      { id: "reverse-requires", from: "actor:unrelated", to: "phase:shared", kind: "requires", status: "authored", evidenceIds: [] },
    ];
    const model: GameplayIntentModel = {
      schemaVersion: 1, id: "graph:direction", nodes, edges,
      evidence: [], unknowns: [], invariants: [],
    };
    const selectedWorld = world();
    const assess = prepareIntentScenarioScope(model, selectedWorld);
    expect(assess(nodes[0]!).componentIds).toEqual([
      "mechanic:a", "phase:shared", "resource:a",
    ]);
    expect(assess(nodes[1]!).componentIds).toEqual(["mechanic:b", "phase:shared"]);
    expect(assess(nodes[2]!).componentIds).toEqual([
      "mechanic:a", "mechanic:b", "phase:shared", "resource:a",
    ]);
    expect(assess(nodes[0]!).requiredDomains).toContain("inventory-state");
    expect(assess(nodes[1]!).requiredDomains).not.toContain("inventory-state");
    expect(assess(nodes[4]!).componentIds).toEqual([]);
    for (const node of nodes) {
      expect(assess(node)).toEqual(assessIntentScenarioScope(node, model, selectedWorld));
      expect(assess(node).componentIds).toEqual(gameplayScenarioNeighborhoodNodeIds(model, node.id));
    }
    expect(assess(nodes[0]!).componentIds).toEqual([
      "mechanic:a", "phase:shared", "resource:a",
    ]);
  });
  it("limits Knowledge relation demand to both endpoints in the same scenario", () => {
    const nodes: GameplayIntentModel["nodes"] = [
      { id: "mechanic:entry", kind: "mechanic", label: "Entry", status: "authored", evidenceIds: [] },
      { id: "phase:boundary", kind: "phase", label: "Boundary", status: "authored", evidenceIds: [] },
      { id: "state:outside", kind: "state", label: "Outside", status: "authored", evidenceIds: [] },
    ];
    const edges: GameplayIntentModel["edges"] = [
      { id: "entry", from: nodes[0]!.id, to: nodes[1]!.id,
        kind: "produces", status: "authored", evidenceIds: [] },
      { id: "foreign-persistence", from: nodes[1]!.id, to: nodes[2]!.id,
        kind: "persists", status: "authored", evidenceIds: [] },
      { id: "hypothetical-persistence", from: nodes[0]!.id, to: nodes[1]!.id,
        kind: "persists", status: "hypothesis", evidenceIds: [] },
    ];
    const model: GameplayIntentModel = { schemaVersion: 1, id: "graph:knowledge-scope",
      nodes, edges, evidence: [], invariants: [], unknowns: [] };
    const selectedWorld = world();
    const assess = prepareIntentScenarioScope(model, selectedWorld);
    expect(assess(nodes[0]!)).toEqual({
      componentIds: ["mechanic:entry", "phase:boundary"], requiredDomains: ["state-flow"],
    });
    expect(assess(nodes[1]!).requiredDomains).toContain("persistence-recovery");
    expect(assess(nodes[0]!).requiredDomains).toEqual(["state-flow"]);
    const inferred: GameplayIntentModel = { ...model, edges: edges.map(edge =>
      edge.id === "hypothetical-persistence" ? { ...edge, status: "inferred" } : edge) };
    expect(assessIntentScenarioScope(nodes[0]!, inferred, selectedWorld).requiredDomains)
      .toContain("persistence-recovery");
    const reversed = { ...model, nodes: [...nodes].reverse(), edges: [...edges].reverse() };
    expect(prepareIntentScenarioScope(reversed, selectedWorld)(nodes[0]!))
      .toEqual(assess(nodes[0]!));
  });
  it("keeps source-only stage/wave/choice ownership outside causal scenarios while preserving real resources", () => {
    const evidence = {id:"e:source",origin:"source-code" as const,
      locator:"behavior_packs/example/scripts/game.js:20:2",
      summary:"Authored selected source",scope:"selected-artifact" as const};
    const nodes: GameplayIntentModel["nodes"] = [{
      id:"mechanic:selectRound",kind:"mechanic",label:"Select round",
      status:"inferred",evidenceIds:[evidence.id],
    },{
      id:"resource:team-score",kind:"resource",label:"Team score",
      status:"authored",evidenceIds:[evidence.id],
    },{
      id:"resource:authored-source:stage-one",kind:"resource",
      label:"Stage 1",status:"inferred",evidenceIds:[evidence.id],
    },{
      id:"resource:authored-source:wave-one",kind:"resource",
      label:"Wave 1",status:"inferred",evidenceIds:[evidence.id],
    },{
      id:"resource:authored-content:guess-pool",kind:"resource",
      label:"GuessText",status:"inferred",evidenceIds:[evidence.id],
    }];
    const model:GameplayIntentModel = {
      schemaVersion:1,id:"graph:content-not-scenario",
      evidence:[evidence],nodes,unknowns:[],invariants:[],
      edges:[{
        id:"edge:score",from:"mechanic:selectRound",
        to:"resource:team-score",kind:"requires",
        status:"inferred",evidenceIds:[evidence.id],
      },{
        id:"edge:pool",from:"mechanic:selectRound",
        to:"resource:authored-content:guess-pool",kind:"requires",
        status:"inferred",evidenceIds:[evidence.id],
      },{
        id:"authored-content-owns:one",
        from:"resource:authored-source:stage-one",
        to:"resource:authored-source:wave-one",kind:"owns",
        status:"inferred",evidenceIds:[evidence.id],
      }],
    };
    expect(isAuthoredSourceContentNode(nodes[2]!)).toBe(true);
    expect(isAuthoredSourceContentNode(nodes[3]!)).toBe(true);
    expect(isAuthoredSourceContentNode(nodes[4]!)).toBe(true);
    expect(isAuthoredSourceContentNode(nodes[1]!)).toBe(false);
    expect(gameplayScenarioNeighborhoodNodeIds(model,"mechanic:selectRound"))
      .toEqual(["mechanic:selectRound","resource:team-score"]);
    expect(gameplayScenarioNeighborhoodNodeIds(
      model,"resource:authored-source:stage-one")).toEqual([]);
    // Membership and knowledge demand must describe the same source scope.
    const scope = assessIntentScenarioScope(nodes[0]!, model, world());
    expect(scope.componentIds).toEqual(["mechanic:selectRound", "resource:team-score"]);
    expect(scope.requiredDomains).toContain("inventory-state");
    expect(scope.requiredDomains).toContain("economy-reward");
    expect(scope.requiredDomains).toEqual(
      requiredKnowledgeDomainsForIntentScenario(nodes[0]!, model, world()));
    const authoredOnly = assessIntentScenarioScope(nodes[2]!, model, world());
    expect(authoredOnly.componentIds).toEqual([]);
    expect(authoredOnly.requiredDomains).toEqual(["state-flow"]);
    // Source catalogue and wave tree are NOT deleted from the canonical Intent.
    expect(model.nodes).toHaveLength(5);
    expect(model.edges).toHaveLength(3);

    // Preflight is the real runtime-analysis consumer. Content-only sources
    // must not trigger inventory/economy without gameplay-source evidence.
    const contentOnly: GameplayIntentModel = {
      ...model,
      nodes: nodes.filter(isAuthoredSourceContentNode),
      edges: model.edges.filter(edge =>
        edge.id.startsWith("authored-content-owns:")),
    };
    const demand = (
      intent: GameplayIntentModel,
      required: readonly ("inventory-state" | "economy-reward")[] = [],
    ) => derivePreflightKnowledgeDemand({
      intent,
      scripts: [],
      entityCount: 0,
      target: { requiredKnowledgeDomains: required },
    });
    const contentDemand = demand(contentOnly);
    expect(contentDemand).toContain("state-flow");
    expect(contentDemand).not.toContain("inventory-state");
    expect(contentDemand).not.toContain("economy-reward");

    // Real gameplay resources and caller-demanded domains remain included.
    expect(demand(model)).toContain("inventory-state");
    expect(demand(model)).toContain("economy-reward");
    expect(demand(contentOnly, ["inventory-state", "economy-reward"]))
      .toEqual(["economy-reward", "inventory-state", "state-flow"]);
  });

});
