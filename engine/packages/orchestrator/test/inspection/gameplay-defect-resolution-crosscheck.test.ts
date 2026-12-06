// Bounded same-directory feature family; preserve original lexical bodies.
import { describe, expect, it } from "vitest";
import { assessGameplayDefectResolutionGate, automaticCounterProofSearch, blockingCounterProofFor, requiredCounterProofDimensions } from "../../src/inspection/gameplay-defect-resolution.js";
import type { GameplayScenarioGraph } from "../../src/inspection/gameplay-scenario-model.js";
import type { GameplayIntentModel } from "../../../gameplay-intent/src/index.js";
import { assessGameplayDiscoveryClosure } from "../../src/inspection/gameplay-discovery-closure.js";
import { assessGameplayScenarioClosure } from "../../src/inspection/gameplay-scenario-closure.js";
import { prepareGameplayCausalLinkScope, uniqueGameplayCausalLinkScope } from "../../src/inspection/gameplay-scenario-model.js";

// Original engine/packages/orchestrator/test/inspection/gameplay-defect-resolution-crosscheck.test.ts, source blob ca57766c594f0fdd81603681acdfc4b5511ecc01
{
const graph: GameplayScenarioGraph = {
  schemaVersion: 1,
  policy: "scenario-driven-causal-audit",
  scenarios: [{
    id: "preset:arena-capacity",
    label: "arena-capacity-plus-one",
    gameplayStage: "READY_START",
    purpose: "Validate playable multi-arena capacity.",
    sourceSubjectIds: ["policy:arena-capacity"],
    componentIds: [
      "policy:arena-capacity",
      "runtime:arena",
    ],
    causalLinkIds: ["link:arena-capacity"],
    playerCounts: [2],
    requiredKnowledgeIds: [],
    composedScenarioIds: [],
  }],
  components: [],
  causalLinks: [{
    id: "link:arena-capacity",
    scenarioId: "preset:arena-capacity",
    fromComponentId: "runtime:arena",
    toComponentId: "policy:arena-capacity",
    purpose: "Visible arena capacity remains concurrently playable.",
    evidenceIds: [
      "world:arena-count",
      "capacity:safe-concurrency",
    ],
    subjectIds: ["policy:arena-capacity"],
    componentIds: [
      "policy:arena-capacity",
      "runtime:arena",
    ],
    knowledgeRequirementIds: [],
    impactPathComponentIds: [],
    impactPathEvidenceIds: [],
    dimensionEvidence: {},
    status: "CONTRADICTED",
    reason: "Six arenas are visible but only two are concurrently playable.",
  }],
  knowledgeRequirements: [],
  knowledgeReceipts: [],
  requiredInspectionGraph: {
    policy: "required-inspection-graph",
    nodes: [],
    receipts: [],
  },
};

function resolution(
  searchedDimensions: readonly (
    | "owner"
    | "guard"
    | "generation"
    | "scope"
    | "cleanup"
    | "exclusion"
    | "geometry"
    | "capability"
    | "world-rule"
    | "activation"
    | "representation"
  )[],
) {
  return {
    causalLinkId: "link:arena-capacity",
    disposition: "CONFIRMED_DEFECT_READY" as const,
    gameplayTrigger: "Start independent parties in visible arenas.",
    gameplayConsequence: "Visible arena capacity is not actually available concurrently.",
    expectedOutcome: "All visible arena capacity is playable or design exposes the real limit.",
    actualOutcome: "Only two of six arenas can run concurrently.",
    affectedScope: "multi-arena admission",
    counterProofSearch: {
      schemaVersion: 1 as const,
      policy: "bounded-counterproof-search" as const,
      searchedDimensions,
      dimensionReceipts: searchedDimensions.map((dimension) => ({
        dimension,
        scopeIds: ["runtime:arena", "policy:arena-capacity"],
        evidenceIds: [
          "world:arena-count",
          "capacity:safe-concurrency",
        ],
        exhaustiveWithinScope: true,
      })),
      scopeIds: ["runtime:arena", "policy:arena-capacity"],
      evidenceIds: [
        "world:arena-count",
        "capacity:safe-concurrency",
      ],
      exhaustiveWithinScope: true,
      conclusion: "NO_BLOCKING_PROOF" as const,
    },
  };
}

describe("gameplay defect resolution crosscheck depth", () => {
  it("keeps scenario closure aligned with causal scope for every asserted component", () => {
    const owner = graph.scenarios[0]!;
    const link = { ...graph.causalLinks[0]!, status: "PROVEN" as const };
    const sharedId = "objective:shared";
    const component = (id: string): GameplayScenarioGraph["components"][number] => ({
      id, label: id, kind: "objective", technicalRole: "source",
      gameplayPurpose: "Validate source dependency", evidenceIds: ["source:component"],
      usedByScenarioIds: [owner.id], orphan: false,
    });
    const valid: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...owner, componentIds: [...owner.componentIds, sharedId] }],
      components: [...owner.componentIds, sharedId].map(component),
      causalLinks: [{ ...link, componentIds: [...link.componentIds, sharedId] }],
    };
    expect(assessGameplayScenarioClosure(valid).status).toBe("CLOSED");
    expect(uniqueGameplayCausalLinkScope(valid, link.id)?.link).toBe(valid.causalLinks[0]);
    expect(prepareGameplayCausalLinkScope(valid)(link.id)?.link).toBe(valid.causalLinks[0]);

    // Both endpoints remain valid. The extra component is defined globally
    // but is not declared by this scenario; a missing definition is also invalid.
    for (const components of [valid.components, valid.components.filter(c => c.id !== sharedId)]) {
      const foreign: GameplayScenarioGraph = {
        ...valid, scenarios: [owner], components,
      };
      const closure = assessGameplayScenarioClosure(foreign);
      expect(closure.status).toBe("OPEN");
      expect(closure.reasons).toContain(
        "Causal links reference components or link IDs outside their owning scenario: " + link.id,
      );
      expect(uniqueGameplayCausalLinkScope(foreign, link.id)).toBeUndefined();
      expect(prepareGameplayCausalLinkScope(foreign)(link.id)).toBeUndefined();
    }
    // Correcting the binding preserves the original source proof and endpoint IDs.
    expect(valid.causalLinks[0]?.evidenceIds).toEqual(link.evidenceIds);
  });

  it("requires reverse causal-link ownership without rejecting shared components", () => {
    const owner = graph.scenarios[0]!;
    const siblingId = "scenario:sibling";
    const owned = { ...graph.causalLinks[0]!, status: "PROVEN" as const };
    const siblingLink = { ...owned, id: "link:sibling", scenarioId: siblingId };
    const sibling = { ...owner, id: siblingId, causalLinkIds: [siblingLink.id] };
    const valid: GameplayScenarioGraph = {
      ...graph,
      scenarios: [owner, sibling],
      components: owner.componentIds.map(id => ({
        id, label: id, kind: "objective", technicalRole: "source",
        gameplayPurpose: "Validate source dependency", evidenceIds: ["source:component"],
        usedByScenarioIds: [owner.id, sibling.id], orphan: false,
      })),
      causalLinks: [owned, siblingLink],
    };
    expect(assessGameplayScenarioClosure(valid).status).toBe("CLOSED");
    const borrowed: GameplayScenarioGraph = {
      ...valid,
      scenarios: [owner, { ...sibling, causalLinkIds: [owned.id] }],
      causalLinks: [owned],
    };
    const check = (candidate: GameplayScenarioGraph) => {
      const closure = assessGameplayScenarioClosure(candidate);
      expect(closure.status).toBe("OPEN");
      expect(closure.reasons).toContain("Missing scenario bindings: " + sibling.id);
      expect(prepareGameplayCausalLinkScope(candidate)(owned.id)?.link).toBe(owned);
    };
    // The borrowing leaf has a real link ID and all its components, but
    // lacks its own causal evidence. The original owner remains valid.
    check(borrowed);
    check({ ...borrowed, scenarios: [...borrowed.scenarios].reverse() });
    // Additional foreign links must also be rejected when local coverage exists.
    check({ ...valid, scenarios: [owner, {
      ...sibling, causalLinkIds: [siblingLink.id, owned.id],
    }] });
    const ambiguous = { ...valid, causalLinks: [...valid.causalLinks, {
      ...owned, scenarioId: sibling.id,
    }] };
    for (const causalLinks of [ambiguous.causalLinks, [...ambiguous.causalLinks].reverse()]) {
      const closure = assessGameplayScenarioClosure({ ...ambiguous, causalLinks });
      expect(closure.status).toBe("OPEN");
      expect(closure.reasons).toContain("Missing scenario bindings: " + owner.id);
    }
  });

  it("requires composition to terminate at concrete leaves without rejecting shared children", () => {
    const leaf = graph.scenarios[0]!;
    const compose = (id: string, children: readonly string[]) => ({
      ...leaf, id, causalLinkIds: [], composedScenarioIds: children,
    });
    const left = compose("scenario:left", [leaf.id]);
    const right = compose("scenario:right", [leaf.id]);
    const root = compose("scenario:root", [left.id, right.id]);
    const valid: GameplayScenarioGraph = {
      ...graph,
      scenarios: [root, left, right, leaf],
      components: leaf.componentIds.map(id => ({
        id, label: id, kind: "objective", technicalRole: "source",
        gameplayPurpose: "Validate dependency", evidenceIds: ["source:component"],
        usedByScenarioIds: [root.id, left.id, right.id, leaf.id], orphan: false,
      })),
      causalLinks: [{ ...graph.causalLinks[0]!, status: "PROVEN" }],
    };
    expect(assessGameplayScenarioClosure(valid).status).toBe("CLOSED");
    expect(assessGameplayScenarioClosure(valid).incompleteCompositionScenarioIds).toEqual([]);
    const cases = [
      { child: compose(left.id, [left.id]), ids: [left.id, root.id] },
      { child: compose(left.id, [root.id]), ids: [left.id, root.id] },
      { child: compose(left.id, ["scenario:missing"]), ids: [left.id, root.id] },
    ];
    for (const { child, ids } of cases) {
      const scenarios = [root, child, right, leaf];
      for (const ordered of [scenarios, [...scenarios].reverse()]) {
        const candidate = { ...valid, scenarios: ordered };
        const closure = assessGameplayScenarioClosure(candidate);
        expect(closure.status).toBe("OPEN");
        expect(closure.incompleteCompositionScenarioIds).toEqual([...ids].sort());
        expect(prepareGameplayCausalLinkScope(candidate)(valid.causalLinks[0]!.id)?.link)
          .toBe(valid.causalLinks[0]);
      }
    }
    const ambiguous = { ...valid, scenarios: [...valid.scenarios, { ...leaf }] };
    expect(assessGameplayScenarioClosure(ambiguous).incompleteCompositionScenarioIds)
      .toEqual([left.id, right.id, root.id].sort());
    // A deep valid composition must not require recursive stack traversal.
    const chain = Array.from({ length: 1200 }, (_, index) =>
      compose("scenario:chain:" + index, [
        index === 0 ? leaf.id : "scenario:chain:" + (index - 1),
      ]));
    expect(assessGameplayScenarioClosure({
      ...valid, scenarios: [...chain].reverse().concat(leaf),
    }).status).toBe("CLOSED");
  });

  it("preserves distinct Knowledge ownership and receipt gaps in scenario closure", () => {
    const owner = graph.scenarios[0]!;
    const required = {
      id: "knowledge:state", scenarioId: owner.id, domain: "state-flow" as const,
      reason: "State", capabilityIds: [], dependsOnRequirementIds: [],
      subjectIds: owner.sourceSubjectIds, componentIds: owner.componentIds,
    };
    const dependent = { ...required, id: "knowledge:arena", domain: "arena-lifecycle" as const,
      dependsOnRequirementIds: [required.id] };
    const receipt = (item: typeof required | typeof dependent): GameplayScenarioGraph["knowledgeReceipts"][number] => ({
      requirementId: item.id, scenarioId: item.scenarioId, domain: item.domain,
      status: "SATISFIED", evidenceIds: ["source:" + item.id], knowledgeIds: [],
      capabilityIdsUsed: [], subjectIds: item.subjectIds, componentIds: item.componentIds,
      reason: "Source witness",
    });
    const valid: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...owner, requiredKnowledgeIds: [required.id, dependent.id] }],
      components: owner.componentIds.map(id => ({
        id, label: id, kind: "objective", technicalRole: "source",
        gameplayPurpose: "Validate dependency", evidenceIds: ["source:component"],
        usedByScenarioIds: [owner.id], orphan: false,
      })),
      causalLinks: [{ ...graph.causalLinks[0]!, status: "PROVEN",
        knowledgeRequirementIds: [dependent.id] }],
      knowledgeRequirements: [required, dependent],
      knowledgeReceipts: [receipt(required), receipt(dependent)],
    };
    expect(assessGameplayScenarioClosure(valid).status).toBe("CLOSED");
    expect(assessGameplayScenarioClosure(valid).missingRequiredKnowledgeIds).toEqual([]);
    const undeclared = assessGameplayScenarioClosure({
      ...valid, scenarios: [{ ...valid.scenarios[0]!, requiredKnowledgeIds: [required.id] }],
    });
    expect(undeclared.status).toBe("OPEN");
    expect(undeclared.reasons).toContain("Invalid knowledge dependencies: " + dependent.id);

    // A missing, empty, or ambiguous receipt does not erase structural ownership.
    for (const receipts of [
      [receipt(dependent)],
      [{ ...receipt(required), evidenceIds: [] }, receipt(dependent)],
      [...valid.knowledgeReceipts, { ...receipt(required), scenarioId: "foreign" }],
    ]) {
      const closure = assessGameplayScenarioClosure({ ...valid, knowledgeReceipts: receipts });
      expect(closure.status).toBe("OPEN");
      expect(closure.missingRequiredKnowledgeIds).toEqual([required.id]);
      expect(closure.reasons.some(reason => /^(Missing scenario bindings|Invalid causal links|Invalid knowledge dependencies):/.test(reason)))
        .toBe(false);
    }
    // A duplicate requirement ID invalidates ownership, even across scenarios.
    const duplicate = assessGameplayScenarioClosure({
      ...valid, knowledgeRequirements: [...valid.knowledgeRequirements, { ...required, scenarioId: "foreign" }],
    });
    expect(duplicate.status).toBe("OPEN");
    expect(duplicate.missingRequiredKnowledgeIds).toEqual([required.id]);
    expect(duplicate.reasons).toContain("Missing scenario bindings: " + owner.id);
    expect(duplicate.reasons.some(reason => reason.startsWith("Invalid knowledge dependencies: ") &&
      reason.includes(dependent.id))).toBe(true);
    const detached = assessGameplayScenarioClosure({
      ...valid, knowledgeReceipts: [...valid.knowledgeReceipts,
        { ...receipt(required), requirementId: "knowledge:detached" }],
    });
    expect(detached.missingRequiredKnowledgeIds).toEqual(["knowledge:detached"]);
    expect(detached.status).toBe("OPEN");
  });

  it("keeps ownership-sensitive contradiction in targeted counterproof continuation after safe automatic search", () => {
    const result = assessGameplayDefectResolutionGate(graph);

    expect(result.status).toBe("BLOCKED");
    expect(result.confirmedDefectReadyIds).toEqual([]);
    expect(
      result.counterProofSearchRequiredIds,
    ).toEqual(["link:arena-capacity"]);
    // No dimension is automatically covered by the raw contradiction IDs.
    expect(
      result.resolutions[0]?.counterProofSearch?.searchedDimensions,
    ).toEqual([]);
    expect(result.resolutions[0]?.counterProofSearch?.exhaustiveWithinScope)
      .toBe(false);
  });

  it("never drops a counter-proof dimension by selecting the first ambiguous Knowledge ID", () => {
    const linked = graph.causalLinks[0]!;
    const state = {
      id: "knowledge:shared-id",
      scenarioId: linked.scenarioId,
      domain: "state-flow" as const,
      reason: "State ownership",
      capabilityIds: [], dependsOnRequirementIds: [],
      subjectIds: [], componentIds: [],
    };
    const spatial = {
      ...state,
      scenarioId: "scenario:other",
      domain: "spatial-authority" as const,
    };
    const withKnowledge: GameplayScenarioGraph = {
      ...graph,
      knowledgeRequirements: [state, spatial],
      causalLinks: [{
        ...linked,
        knowledgeRequirementIds: [state.id],
      }],
    };
    const linkedScenario = withKnowledge.scenarios[0]!;
    const dimensions = requiredCounterProofDimensions(
      withKnowledge, withKnowledge.causalLinks[0]!, linkedScenario,
    );
    expect(dimensions).toContain("geometry");
    expect(dimensions).toContain("guard");
    expect(dimensions).toContain("scope");
    // This broadens search pressure, not evidence authority: the global
    // uniqueness/receipt gate remains responsible for rejecting PROVEN.
  });

  it("rejects shallow one-dimension counter-proof search for ownership-sensitive defects", () => {
    const result = assessGameplayDefectResolutionGate(
      graph,
      [resolution(["guard"])],
    );

    expect(result.status).toBe("BLOCKED");
    expect(result.issues.join(" ")).toMatch(
      /missing relevant dimensions/i,
    );
  });

  it("does not treat an overlapping exclusion on a different commit target as blocking counter-proof", () => {
    const withUnrelatedGuard: GameplayScenarioGraph = {
      ...graph,
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:unrelated-guard",
          scenarioId: "preset:arena-capacity",
          fromComponentId: "runtime:arena",
          toComponentId: "policy:other",
          purpose: "Guard unrelated policy state.",
          evidenceIds: ["source:other-guard"],
          subjectIds: ["policy:arena-capacity"],
          componentIds: ["runtime:arena"],
          intentEdgeKind: "excludes",
          status: "PROVEN",
          reason: "An unrelated guard exists.",
        },
      ],
    };

    const result =
      assessGameplayDefectResolutionGate(
        withUnrelatedGuard,
      );

    expect(result.blockingCounterProofIds).toEqual([]);
    expect(result.counterProofSearchRequiredIds).toEqual([
      "link:arena-capacity",
    ]);
  });

  it("accepts blocking counter-proof only when exclusion applies at the contradicted commit target", () => {
    const withExactGuard: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [
        ...graph.scenarios[0]!.causalLinkIds, "link:exact-guard",
      ] }],
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:exact-guard",
          dimensionEvidence: { exclusion: ["source:exact-guard"], scope: ["source:exact-scope"] },
          scenarioId: "preset:arena-capacity",
          fromComponentId: "runtime:arena",
          toComponentId: "policy:arena-capacity",
          purpose: "Exclude unavailable arena admission.",
          evidenceIds: ["source:exact-guard", "source:exact-scope"],
          subjectIds: ["policy:arena-capacity"],
          componentIds: ["runtime:arena", "policy:arena-capacity"],
          intentEdgeKind: "excludes",
          status: "PROVEN",
          reason:
            "Exact admission guard blocks the contradicted target.",
        },
      ],
    };

    const result =
      assessGameplayDefectResolutionGate(
        withExactGuard,
      );

    expect(result.blockingCounterProofIds).toEqual([
      "link:arena-capacity",
    ]);
    expect(result.confirmedDefectReadyIds).toEqual([]);
    expect(result.resolutions[0]?.counterProofEvidenceIds).toEqual(["source:exact-guard"]);
    expect(result.resolutions[0]?.counterProofSearch).toEqual(
      automaticCounterProofSearch(withExactGuard, withExactGuard.causalLinks[0]!, withExactGuard.scenarios[0]),
    );
    expect(result.resolutions[0]?.counterProofSearch?.conclusion).toBe("BLOCKING_PROOF_FOUND");
  });

  it("denies detached or ambiguous exact exclusions without discarding valid target witnesses", () => {
    const base = graph.causalLinks[0]!;
    const target = { ...base, evidenceIds: [...base.evidenceIds, "source:target-scope"],
      dimensionEvidence: { scope: ["source:target-scope"] } };
    const blocker: GameplayScenarioGraph["causalLinks"][number] = {
      ...base, id: "link:blocker", status: "PROVEN", intentEdgeKind: "excludes",
      evidenceIds: ["source:blocker-scope", "source:blocker-exclusion"],
      dimensionEvidence: { scope: ["source:blocker-scope"], exclusion: ["source:blocker-exclusion"] },
    };
    const valid: GameplayScenarioGraph = { ...graph, causalLinks: [target, blocker],
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [target.id, blocker.id] }],
    };
    const validSearch = automaticCounterProofSearch(valid, target, valid.scenarios[0]);
    expect(validSearch.conclusion).toBe("BLOCKING_PROOF_FOUND");
    expect(assessGameplayDefectResolutionGate(valid).blockingCounterProofIds).toEqual([target.id]);
    const detached = { ...valid, scenarios: [{ ...valid.scenarios[0]!, causalLinkIds: [target.id] }] };
    const ambiguous = { ...valid, causalLinks: [...valid.causalLinks, { ...blocker }] };
    for (const invalid of [detached, ambiguous]) {
      const search = automaticCounterProofSearch(invalid, target, invalid.scenarios[0]);
      expect(search.conclusion).toBe("NO_BLOCKING_PROOF");
      expect(search.exhaustiveWithinScope).toBe(false);
      expect(search.evidenceIds).not.toContain("source:blocker-exclusion");
      expect(search.evidenceIds).not.toContain("source:blocker-scope");
      expect(search.dimensionReceipts.find(item => item.dimension === "scope"))
        .toMatchObject({ evidenceIds: ["source:target-scope"], exhaustiveWithinScope: false });
      const gate = assessGameplayDefectResolutionGate(invalid, [{
        causalLinkId: target.id, scenarioId: target.scenarioId,
        disposition: "BLOCKING_COUNTERPROOF", counterProofEvidenceIds: ["source:blocker-exclusion"],
      }]);
      expect(gate.status).toBe("BLOCKED");
      expect(gate.blockingCounterProofIds).toEqual([]);
      expect(gate.confirmedDefectReadyIds).toEqual([]);
      expect(gate.counterProofSearchRequiredIds).toContain(target.id);
    }
  });

  it("reuses graph ownership across independent searches without retaining stale counterproof", () => {
    const base = graph.causalLinks[0]!;
    const first = { ...base, evidenceIds: ["source:first-scope"],
      dimensionEvidence: { scope: ["source:first-scope"] } };
    const second = { ...first, id: "link:second", scenarioId: "scenario:second",
      evidenceIds: ["source:second-scope"], dimensionEvidence: { scope: ["source:second-scope"] } };
    const exclusion = (target: typeof first, id: string): GameplayScenarioGraph["causalLinks"][number] => ({
      ...target, id, status: "PROVEN", intentEdgeKind: "excludes",
      evidenceIds: [id + ":scope", id + ":exclusion"],
      dimensionEvidence: { scope: [id + ":scope"], exclusion: [id + ":exclusion"] },
    });
    const firstGuard = exclusion(first, "guard:first");
    const secondGuard = exclusion(second, "guard:second");
    const valid: GameplayScenarioGraph = {
      ...graph, scenarios: [
        { ...graph.scenarios[0]!, causalLinkIds: [first.id, firstGuard.id] },
        { ...graph.scenarios[0]!, id: second.scenarioId, causalLinkIds: [second.id, secondGuard.id] },
      ],
      causalLinks: [first, firstGuard, second, secondGuard],
    };
    const initial = assessGameplayDefectResolutionGate(valid);
    expect(initial.blockingCounterProofIds).toEqual([first.id, second.id].sort());
    for (const target of [first, second]) {
      const scenario = valid.scenarios.find(item => item.id === target.scenarioId);
      expect(initial.resolutions.find(item => item.causalLinkId === target.id)?.counterProofSearch)
        .toEqual(automaticCounterProofSearch(valid, target, scenario));
    }

    // Source order and unrelated same-subject scenarios cannot alter the
    // candidate inventory. Standalone and gate searches must still agree.
    expect(assessGameplayDefectResolutionGate({
      ...valid, causalLinks: [...valid.causalLinks].reverse(),
    })).toEqual(initial);
    expect(assessGameplayDefectResolutionGate(valid, initial.resolutions)).toEqual(initial);
    for (const target of [first, second]) {
      const search = initial.resolutions.find(item => item.causalLinkId === target.id)?.counterProofSearch;
      const foreign = target === first ? secondGuard : firstGuard;
      expect(search?.evidenceIds).not.toContain(foreign.id + ":exclusion");
    }
    // A duplicate from a DIFFERENT scenario still invalidates the global
    // owner. A local candidate bucket must not hide that collision.
    const crossScenarioDuplicate: GameplayScenarioGraph = {
      ...valid,
      causalLinks: [...valid.causalLinks, { ...firstGuard, scenarioId: second.scenarioId }],
      scenarios: valid.scenarios.map(item => item.id === second.scenarioId
        ? { ...item, causalLinkIds: [...item.causalLinkIds, firstGuard.id] } : item),
    };
    const crossReplay = assessGameplayDefectResolutionGate(crossScenarioDuplicate, initial.resolutions);
    expect(crossReplay.status).toBe("BLOCKED");
    expect(crossReplay.blockingCounterProofIds).toEqual([second.id]);
    expect(crossReplay.counterProofSearchRequiredIds).toContain(first.id);
    expect(blockingCounterProofFor(crossScenarioDuplicate, first)).toEqual([]);
    expect(blockingCounterProofFor(crossScenarioDuplicate, second)).toEqual(["guard:second:exclusion"]);

    const changed: GameplayScenarioGraph = {
      ...valid, causalLinks: [...valid.causalLinks, { ...firstGuard }],
    };
    const replay = assessGameplayDefectResolutionGate(changed, initial.resolutions);
    expect(replay.status).toBe("BLOCKED");
    expect(replay.blockingCounterProofIds).toEqual([second.id]);
    expect(replay.counterProofSearchRequiredIds).toContain(first.id);
    expect(blockingCounterProofFor(changed, first)).toEqual([]);
    expect(blockingCounterProofFor(changed, second)).toEqual(["guard:second:exclusion"]);
    for (const target of [first, second]) {
      const scenario = changed.scenarios.find(item => item.id === target.scenarioId);
      expect(replay.resolutions.find(item => item.causalLinkId === target.id)?.counterProofSearch)
        .toEqual(automaticCounterProofSearch(changed, target, scenario));
    }
  });

  it("does not suppress a defect without complete subject scope and an explicit scope witness", () => {
    const base = graph.causalLinks[0]!;
    const exact = {
      ...base,
      id: "link:source-exclusion",
      status: "PROVEN" as const,
      intentEdgeKind: "excludes" as const,
      evidenceIds: ["source:guard", "source:scope"],
      dimensionEvidence: { exclusion: ["source:guard"], scope: ["source:scope"] },
    };
    const withoutScopeEvidence: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [
        ...graph.scenarios[0]!.causalLinkIds, "link:source-exclusion",
      ] }],
      causalLinks: [base, { ...exact, dimensionEvidence: { exclusion: ["source:guard"] } }],
    };
    const broaderSubject: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [
        ...graph.scenarios[0]!.causalLinkIds, "link:source-exclusion",
      ] }],
      causalLinks: [base, { ...exact, subjectIds: [...base.subjectIds, "arena:foreign"] }],
    };
    const partialComponents: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [
        ...graph.scenarios[0]!.causalLinkIds, "link:source-exclusion",
      ] }],
      causalLinks: [base, { ...exact, componentIds: ["runtime:arena"] }],
    };
    const exactMatch: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [
        ...graph.scenarios[0]!.causalLinkIds, "link:source-exclusion",
      ] }],
      causalLinks: [base, exact],
    };
    for (const candidate of [withoutScopeEvidence, broaderSubject, partialComponents]) {
      const result = assessGameplayDefectResolutionGate(candidate);
      expect(result.blockingCounterProofIds).toEqual([]);
      expect(result.counterProofSearchRequiredIds).toContain(base.id);
    }
    expect(assessGameplayDefectResolutionGate(exactMatch).blockingCounterProofIds)
      .toEqual([base.id]);
  });

  it("does not confuse an authored return guard witness with completed blocking-guard search", () => {
    const base = graph.causalLinks[0]!;
    const guarded: GameplayScenarioGraph = {
      ...graph,
      causalLinks: [{
        ...base,
        intentEdgeKind: "requires",
        evidenceIds: [...base.evidenceIds, "source:observed-return", "source:modeled-scope"],
        dimensionEvidence: { guard: ["source:observed-return"], scope: ["source:modeled-scope"] },
      }],
    };
    const result = assessGameplayDefectResolutionGate(guarded);
    const guardReceipt = result.resolutions[0]?.counterProofSearch?.dimensionReceipts
      .find((receipt) => receipt.dimension === "guard");
    expect(guardReceipt?.evidenceIds).toEqual(["source:observed-return"]);
    expect(guardReceipt?.exhaustiveWithinScope).toBe(false);
    expect(result.confirmedDefectReadyIds).toEqual([]);
    expect(result.counterProofSearchRequiredIds).toEqual([base.id]);
  });

  it("rejects a supplied blocking counter-proof without a graph-backed exclusion", () => {
    const result = assessGameplayDefectResolutionGate(graph, [{
      causalLinkId: "link:arena-capacity",
      scenarioId: "preset:arena-capacity",
      disposition: "BLOCKING_COUNTERPROOF",
      counterProofEvidenceIds: ["source:unrelated-or-invented"],
    }]);

    expect(result.status).toBe("BLOCKED");
    expect(result.blockingCounterProofIds).toEqual([]);
    expect(result.counterProofSearchRequiredIds).toEqual(["link:arena-capacity"]);
    expect(result.issues.join(" ")).toMatch(/exact PROVEN exclusion/i);
    expect(result.resolutions[0]?.disposition).toBe("COUNTERPROOF_SEARCH_REQUIRED");
  });

  it("rejects foreign proof evidence despite a real unrelated guard", () => {
    const withUnrelatedGuard: GameplayScenarioGraph = {
      ...graph,
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:unrelated-counterproof",
          intentEdgeKind: "excludes",
          status: "PROVEN",
          toComponentId: "policy:other",
          evidenceIds: ["source:other-guard"],
        },
      ],
    };
    const result = assessGameplayDefectResolutionGate(withUnrelatedGuard, [{
      causalLinkId: "link:arena-capacity",
      disposition: "BLOCKING_COUNTERPROOF",
      counterProofEvidenceIds: ["source:other-guard"],
    }]);
    expect(result.blockingCounterProofIds).toEqual([]);
    expect(result.status).toBe("BLOCKED");
    expect(result.issues.join(" ")).toMatch(/exact PROVEN exclusion/i);
  });

  it("accepts a supplied blocker only when the same target has a real exclusion", () => {
    const withExactGuard: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [
        ...graph.scenarios[0]!.causalLinkIds, "link:real-exclusion",
      ] }],
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:real-exclusion",
          dimensionEvidence: { exclusion: ["source:exact-guard"], scope: ["source:exact-scope"] },
          intentEdgeKind: "excludes",
          status: "PROVEN",
          evidenceIds: ["source:exact-guard", "source:exact-scope"],
        },
      ],
    };
    const supported = assessGameplayDefectResolutionGate(withExactGuard, [{
      causalLinkId: "link:arena-capacity",
      disposition: "BLOCKING_COUNTERPROOF",
      counterProofEvidenceIds: ["source:exact-guard"],
    }]);
    expect(supported.status).toBe("READY_FOR_PROPOSED_BUG_SET");
    expect(supported.blockingCounterProofIds).toEqual(["link:arena-capacity"]);
    expect(supported.confirmedDefectReadyIds).toEqual([]);

    // Different authored causal links (or scenarios) may share a generated
    // ID. A valid exclusion cannot make that ambiguous source graph READY.
    const sameIdLink: GameplayScenarioGraph = {
      ...withExactGuard,
      causalLinks: [
        ...withExactGuard.causalLinks,
        { ...withExactGuard.causalLinks[0]!,
          purpose: "A different mode has a conflicting capacity rule." },
      ],
    };
    const ambiguousLink = assessGameplayDefectResolutionGate(sameIdLink, [{
      causalLinkId: "link:arena-capacity",
      disposition: "BLOCKING_COUNTERPROOF",
      counterProofEvidenceIds: ["source:exact-guard"],
    }]);
    expect(ambiguousLink.status).toBe("BLOCKED");
    expect(ambiguousLink.issues.join(" ")).toMatch(/Ambiguous causal-link ID/);
    const sameIdScenario: GameplayScenarioGraph = {
      ...withExactGuard,
      scenarios: [
        ...withExactGuard.scenarios,
        { ...withExactGuard.scenarios[0]!,
          label: "unrelated second mode" },
      ],
    };
    const ambiguousScenario = assessGameplayDefectResolutionGate(
      sameIdScenario, [{
        causalLinkId: "link:arena-capacity",
        disposition: "BLOCKING_COUNTERPROOF",
        counterProofEvidenceIds: ["source:exact-guard"],
      }],
    );
    expect(ambiguousScenario.status).toBe("BLOCKED");
    expect(ambiguousScenario.issues.join(" ")).toMatch(/Ambiguous scenario ID/);

    const component = {
      id: "runtime:arena", label: "Current arena owner",
      kind: "runtime-domain" as const, technicalRole: "Source arena",
      gameplayPurpose: "Arena admission", evidenceIds: ["source:current-arena"],
      usedByScenarioIds: ["preset:arena-capacity"], orphan: false,
    };
    const duplicateComponent: GameplayScenarioGraph = {
      ...withExactGuard,
      components: [component, { ...component, label: "Foreign arena owner" }],
    };
    const ambiguousComponentGate = assessGameplayDefectResolutionGate(
      duplicateComponent, [{
        causalLinkId: "link:arena-capacity",
        disposition: "BLOCKING_COUNTERPROOF",
        counterProofEvidenceIds: ["source:exact-guard"],
      }],
    );
    expect(ambiguousComponentGate.status).toBe("BLOCKED");
    expect(ambiguousComponentGate.issues.join(" "))
      .toMatch(/Ambiguous component ID runtime:arena/);
    expect(ambiguousComponentGate.confirmedDefectReadyIds).toEqual([]);

    const forged = assessGameplayDefectResolutionGate(withExactGuard, [{
      causalLinkId: "link:arena-capacity",
      disposition: "BLOCKING_COUNTERPROOF",
      counterProofEvidenceIds: ["source:exact-guard", "source:invented"],
    }]);
    expect(forged.status).toBe("BLOCKED");
    expect(forged.issues.join(" ")).toMatch(/foreign or unsupported evidence/i);
    expect(forged.resolutions[0]?.counterProofEvidenceIds).toEqual(["source:exact-guard"]);
  });

  it("does not allow incidental evidence on a proven exclusion to dismiss the same target", () => {
    const exact: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [
        ...graph.scenarios[0]!.causalLinkIds, "link:exact-exclusion-with-context",
      ] }],
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:exact-exclusion-with-context",
          intentEdgeKind: "excludes",
          status: "PROVEN",
          evidenceIds: ["source:exclusion-proof", "source:incidental-context", "source:exact-scope"],
          dimensionEvidence: { exclusion: ["source:exclusion-proof"], scope: ["source:exact-scope"] },
        },
      ],
    };
    const result = assessGameplayDefectResolutionGate(exact, [{
      causalLinkId: "link:arena-capacity",
      disposition: "BLOCKING_COUNTERPROOF",
      counterProofEvidenceIds: ["source:incidental-context"],
    }]);
    expect(result.status).toBe("BLOCKED");
    expect(result.issues.join(" ")).toMatch(/foreign or unsupported evidence/i);
    expect(result.resolutions[0]?.counterProofEvidenceIds)
      .toEqual(["source:exclusion-proof"]);
  });

  it("does not accept supplied defect confirmation when source-proven exclusion blocks it", () => {
    const withGuard: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [
        ...graph.scenarios[0]!.causalLinkIds, "link:source-guard",
      ] }],
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:source-guard",
          dimensionEvidence: { exclusion: ["source:exact-guard"], scope: ["source:exact-scope"] },
          intentEdgeKind: "excludes",
          status: "PROVEN",
          evidenceIds: ["source:exact-guard", "source:exact-scope"],
        },
      ],
    };
    const result = assessGameplayDefectResolutionGate(withGuard, [resolution([
      "owner", "guard", "generation", "scope", "cleanup", "exclusion",
    ])]);
    expect(result.status).toBe("BLOCKED");
    expect(result.issues.join(" ")).toMatch(/cannot override source-proven blocking counter-proof/i);
    expect(result.confirmedDefectReadyIds).toEqual([]);
    expect(result.blockingCounterProofIds).toEqual(["link:arena-capacity"]);
  });

  it("rejects supplied exhaustive receipts that only repeat generic causal evidence", () => {
    const result = assessGameplayDefectResolutionGate(
      graph,
      [resolution([
        "owner", "guard", "generation", "scope", "cleanup", "exclusion",
      ])],
    );

    expect(result.status).toBe("BLOCKED");
    expect(result.confirmedDefectReadyIds).toEqual([]);
    expect(result.counterProofSearchRequiredIds).toEqual(["link:arena-capacity"]);
    expect(result.issues.join(" ")).toMatch(
      /canonical dimension witnesses|source-bound scope\/evidence/i,
    );
  });

  it("retains confirmed disposition when the canonical target has distinct witnessed dimensions", () => {
    // A model-level fixture representing a bounded upstream source analysis,
    // not a claim that this suite executed an actual Minecraft artifact.
    const dimensionEvidence = {
      cleanup: ["source:cleanup"],
      exclusion: ["source:exclusion"],
      generation: ["source:generation"],
      guard: ["source:guard"],
      owner: ["source:owner"],
      scope: ["source:scope"],
    };
    const witnessed: GameplayScenarioGraph = {
      ...graph,
      causalLinks: [{
        ...graph.causalLinks[0]!,
        evidenceIds: [
          ...graph.causalLinks[0]!.evidenceIds,
          ...Object.values(dimensionEvidence).flat(),
        ],
        dimensionEvidence,
      }],
    };
    const result = assessGameplayDefectResolutionGate(witnessed);
    expect(result.status).toBe("READY_FOR_PROPOSED_BUG_SET");
    expect(result.confirmedDefectReadyIds).toEqual(["link:arena-capacity"]);
    expect(result.resolutions[0]?.counterProofSearch?.exhaustiveWithinScope)
      .toBe(true);
    expect(assessGameplayDefectResolutionGate(witnessed, result.resolutions))
      .toEqual(result);
    expect(result.resolutions[0]?.counterProofSearch).toEqual(
      automaticCounterProofSearch(witnessed, witnessed.causalLinks[0]!, witnessed.scenarios[0]),
    );
    // Two individually admissible but conflicting responses must not
    // select the report disposition by arrival order. Preserve the
    // independent canonical finding rather than suppressing it as a gap.
    const gap = {
      causalLinkId: witnessed.causalLinks[0]!.id,
      disposition: "DETECTION_GAP" as const,
      detectionGapReason: "Revisit the selected source.",
      missingCapability: "Additional causal analysis.",
    };
    expect(assessGameplayDefectResolutionGate(witnessed, [gap]).detectionGapIds)
      .toEqual([gap.causalLinkId]);
    const confirmed = result.resolutions[0]!;

    const qaIntent: GameplayIntentModel = {
      schemaVersion: 1, id: "intent:qa-capacity", artifactId: "selected",
      evidence: [{
        id: "world:arena-count", scope: "selected-artifact",
        origin: "source-code", locator: "scripts/arena.ts:1", summary: "Arena capacity.",
      }],
      nodes: [{
        id: "policy:arena-capacity", kind: "state", status: "authored",
        label: "Arena capacity", evidenceIds: ["world:arena-count"],
      }],
      edges: [], unknowns: [],
      invariants: [{
        id: "qa:P01", statement: "Visible capacity must be available.",
        strength: "must", status: "authored",
        subjectIds: ["policy:arena-capacity"], evidenceIds: ["world:arena-count"],
      }],
    };
    const qaResolution = { ...confirmed, qaInvariantId: "qa:P01", evidenceIds: ["world:arena-count"] };
    const validQa = assessGameplayDefectResolutionGate(witnessed, [qaResolution], qaIntent);
    expect(validQa.issues).toEqual([]);
    expect(validQa.resolutions[0]?.qaInvariantId).toBe("qa:P01");
    const evidence = qaIntent.evidence[0]!;
    const node = qaIntent.nodes[0]!;
    const foreign = { ...evidence, scope: "external-reference" as const };
    const hypothesis = { ...node, status: "hypothesis" as const };
    for (const ambiguousIntent of [
      { ...qaIntent, evidence: [evidence, foreign] },
      { ...qaIntent, evidence: [foreign, evidence] },
      { ...qaIntent, nodes: [node, hypothesis] },
      { ...qaIntent, nodes: [hypothesis, node] },
    ]) {
      const rejectedQa = assessGameplayDefectResolutionGate(witnessed, [qaResolution], ambiguousIntent);
      expect(rejectedQa.issues.join(" ")).toContain("QA binding lacks");
      expect(rejectedQa.resolutions[0]?.qaInvariantId).toBeUndefined();
      // Invalid QA binding must not erase the independently grounded finding.
      expect(rejectedQa.confirmedDefectReadyIds).toEqual(result.confirmedDefectReadyIds);
    }

    for (const supplied of [[gap, confirmed], [confirmed, gap], [gap, gap]]) {
      const duplicate = assessGameplayDefectResolutionGate(witnessed, supplied);
      expect(duplicate.status).toBe("BLOCKED");
      expect(duplicate.resolutions).toEqual(result.resolutions);
      expect(duplicate.confirmedDefectReadyIds).toEqual(result.confirmedDefectReadyIds);
      expect(duplicate.detectionGapIds).toEqual([]);
      expect(duplicate.issues).toContain("Duplicate defect resolution for causal link: " + gap.causalLinkId + ".");
    }
    // The previously accepted receipt must not survive loss of a current witness.
    const changed: GameplayScenarioGraph = {
      ...witnessed,
      causalLinks: [{ ...witnessed.causalLinks[0]!,
        dimensionEvidence: { ...dimensionEvidence, scope: [] },
      }],
    };
    const rejected = assessGameplayDefectResolutionGate(changed, result.resolutions);
    expect(rejected.status).toBe("BLOCKED");
    expect(rejected.confirmedDefectReadyIds).toEqual([]);
    expect(rejected.counterProofSearchRequiredIds).toEqual(["link:arena-capacity"]);
  });

  it("retains witnessed dimensions while refusing closure for an unresolved exact target", () => {
    const base = graph.causalLinks[0]!;
    const witnessed = {
      ...base,
      evidenceIds: [...base.evidenceIds, "source:scope"],
      dimensionEvidence: { scope: ["source:scope"] },
    };
    const complete = { ...graph, causalLinks: [witnessed] };
    const closed = automaticCounterProofSearch(complete, witnessed, graph.scenarios[0]);
    expect(closed.searchedDimensions).toContain("scope");
    expect(closed.dimensionReceipts.find(item => item.dimension === "scope"))
      .toMatchObject({ evidenceIds: ["source:scope"], exhaustiveWithinScope: true });
    expect(closed.exhaustiveWithinScope).toBe(false); // Other required dimensions are missing.

    const unresolved: GameplayScenarioGraph = {
      ...complete,
      causalLinks: [witnessed, {
        ...witnessed,
        id: "link:unresolved-same-target",
        status: "DETECTION_GAP",
        evidenceIds: [],
        dimensionEvidence: {},
      }],
    };
    const open = automaticCounterProofSearch(unresolved, witnessed, graph.scenarios[0]);
    expect(open.searchedDimensions).toContain("scope");
    expect(open.dimensionReceipts.find(item => item.dimension === "scope"))
      .toMatchObject({ evidenceIds: ["source:scope"], exhaustiveWithinScope: false });
    expect(open.exhaustiveWithinScope).toBe(false);
  });

  it("preserves exact versus related witness scope and closure when dimensions share candidates", () => {
    const base = graph.causalLinks[0]!;
    const target = {
      ...base, evidenceIds: ["source:scope", "source:owner"],
      dimensionEvidence: { scope: ["source:scope"], owner: ["source:owner"] },
    };
    const related = {
      ...target, id: "link:related", toComponentId: "policy:other",
      evidenceIds: ["source:related-owner", "source:foreign-scope"],
      dimensionEvidence: { owner: ["source:related-owner"], scope: ["source:foreign-scope"] },
      status: "PROVEN" as const,
    };
    const hiddenClosure = {
      ...related, id: "link:unresolved-no-owner-hint", componentIds: ["policy:other"],
      evidenceIds: ["source:unresolved-owner"],
      dimensionEvidence: { owner: ["source:unresolved-owner"] },
      status: "DETECTION_GAP" as const,
    };
    const foreign = {
      ...related, id: "link:foreign", scenarioId: "scenario:foreign",
      evidenceIds: ["source:foreign-owner"],
      dimensionEvidence: { owner: ["source:foreign-owner"] },
    };
    const current = { ...graph, causalLinks: [target, related, hiddenClosure, foreign],
      scenarios: [{ ...graph.scenarios[0]!,
        componentIds: [...graph.scenarios[0]!.componentIds, "policy:other"],
        causalLinkIds: [target.id, related.id, hiddenClosure.id],
      }],
    };
    const search = automaticCounterProofSearch(current, target, current.scenarios[0]);
    expect(search.dimensionReceipts.find(item => item.dimension === "scope"))
      .toMatchObject({ evidenceIds: ["source:scope"], exhaustiveWithinScope: true });
    expect(search.dimensionReceipts.find(item => item.dimension === "owner"))
      .toMatchObject({ evidenceIds: ["source:owner", "source:related-owner"],
        exhaustiveWithinScope: false });
    expect(search.evidenceIds).not.toContain("source:foreign-owner");
    expect(search.evidenceIds).not.toContain("source:foreign-scope");
    expect(search.evidenceIds).not.toContain("source:unresolved-owner");
    const resolved = automaticCounterProofSearch({
      ...current, causalLinks: [target, related, foreign],
    }, target, current.scenarios[0]);
    expect(resolved.dimensionReceipts.find(item => item.dimension === "owner"))
      .toMatchObject({ evidenceIds: ["source:owner", "source:related-owner"],
        exhaustiveWithinScope: true });
  });

  it("does not accept an authored exclusion without an exact exclusion witness", () => {
    const authored: GameplayScenarioGraph = {
      ...graph,
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:declaration-only-exclusion",
          status: "PROVEN",
          intentEdgeKind: "excludes",
          evidenceIds: ["source:declared-exclusion"],
        },
      ],
    };
    const result = assessGameplayDefectResolutionGate(authored);
    expect(result.blockingCounterProofIds).toEqual([]);
    expect(result.counterProofSearchRequiredIds).toEqual(["link:arena-capacity"]);
  });

  it("does not borrow a same-subject exclusion or scope witness from another target", () => {
    const differentTarget: GameplayScenarioGraph = {
      ...graph,
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:different-commit-target",
          status: "PROVEN",
          toComponentId: "policy:other",
          intentEdgeKind: "excludes",
          evidenceIds: ["source:other-exclusion"],
          dimensionEvidence: {
            scope: ["source:other-exclusion"],
            exclusion: ["source:other-exclusion"],
          },
        },
      ],
    };
    const result = assessGameplayDefectResolutionGate(differentTarget);
    expect(result.blockingCounterProofIds).toEqual([]);
    expect(result.resolutions[0]?.counterProofSearch?.searchedDimensions)
      .not.toContain("scope");
    expect(result.resolutions[0]?.counterProofSearch?.searchedDimensions)
      .not.toContain("exclusion");
  });

  it("requires geometry counter-proof for physical escape claims", () => {
    const spatialGraph: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{
        ...graph.scenarios[0]!,
        id: "preset:physical-escape",
        label: "arena-physical-escape",
        purpose: "Validate whether a flying player can cross the arena barrier boundary.",
        causalLinkIds: ["link:physical-escape"],
      }],
      causalLinks: [{
        ...graph.causalLinks[0]!,
        id: "link:physical-escape",
        scenarioId: "preset:physical-escape",
        purpose: "Player remains physically contained by arena collision geometry.",
        reason: "mayfly is enabled and no script position clamp was found.",
      }],
    };

    const result = assessGameplayDefectResolutionGate(spatialGraph);

    expect(result.status).toBe("BLOCKED");
    expect(result.counterProofSearchRequiredIds).toEqual([
      "link:physical-escape",
    ]);
    expect(
      result.resolutions[0]?.counterProofSearch?.searchedDimensions,
    ).not.toContain("geometry");
  });

  it("requires capability, activation and world-rule counter-proof for privileged spawn claims", () => {
    const capabilityGraph: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{
        ...graph.scenarios[0]!,
        id: "preset:roommaster-spawn",
        label: "roommaster-manual-spawn",
        purpose: "Validate Roommaster/admin manual entity spawning under world gamerules.",
        causalLinkIds: ["link:roommaster-spawn"],
      }],
      causalLinks: [{
        ...graph.causalLinks[0]!,
        id: "link:roommaster-spawn",
        scenarioId: "preset:roommaster-spawn",
        purpose: "Protected live arena rejects unauthorized entity spawning.",
        reason: "Admin permission bypass may allow manual spawn while doMobSpawning is false.",
      }],
    };

    const result = assessGameplayDefectResolutionGate(capabilityGraph);

    expect(result.status).toBe("BLOCKED");
    expect(result.counterProofSearchRequiredIds).toEqual([
      "link:roommaster-spawn",
    ]);
  });

  it("requires representation counter-proof for client-only visual mutation claims", () => {
    const representationGraph: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{
        ...graph.scenarios[0]!,
        id: "preset:waterlog-desync",
        label: "client-waterlog-desync",
        purpose: "Validate client/server reconciliation after cancelled water placement.",
        causalLinkIds: ["link:waterlog-desync"],
      }],
      causalLinks: [{
        ...graph.causalLinks[0]!,
        id: "link:waterlog-desync",
        scenarioId: "preset:waterlog-desync",
        purpose: "Cancelled world mutation reconciles to the authoritative server state.",
        reason: "Acting client may retain a waterlogged ghost visual.",
      }],
    };

    const result = assessGameplayDefectResolutionGate(representationGraph);

    expect(result.status).toBe("BLOCKED");
    expect(result.counterProofSearchRequiredIds).toEqual([
      "link:waterlog-desync",
    ]);
  });
});

describe("non-finding PROVE resolution conservation", () => {
  const gapGraph: GameplayScenarioGraph = {
    ...graph,
    causalLinks: graph.causalLinks.map((link) => ({
      ...link,
      status: "DETECTION_GAP" as const,
    })),
  };

  it("does not borrow a foreign same-ID Knowledge receipt as defect evidence", () => {
    const requirement = {
      id: "knowledge:arena:state",
      scenarioId: "preset:arena-capacity",
      domain: "state-flow" as const,
      reason: "Arena admission state ownership",
      capabilityIds: ["state-flow"],
      dependsOnRequirementIds: [],
      subjectIds: ["policy:arena-capacity"],
      componentIds: ["runtime:arena"],
    };
    const receipt = {
      requirementId: requirement.id,
      scenarioId: requirement.scenarioId,
      domain: requirement.domain,
      status: "SATISFIED" as const,
      evidenceIds: ["e:knowledge-owner"],
      knowledgeIds: ["knowledge:arena:state"],
      capabilityIdsUsed: ["state-flow"],
      subjectIds: requirement.subjectIds,
      componentIds: requirement.componentIds,
      reason: "Selected source proves arena ownership.",
    };
    const withKnowledge: GameplayScenarioGraph = {
      ...graph,
      knowledgeRequirements: [requirement],
      knowledgeReceipts: [receipt],
      causalLinks: graph.causalLinks.map((link) => ({
        ...link, knowledgeRequirementIds: [requirement.id],
      })),
    };
    const admitted = assessGameplayDefectResolutionGate(withKnowledge);
    expect(admitted.resolutions[0]?.evidenceIds)
      .toContain("e:knowledge-owner");

    for (const foreign of [
      { scenarioId: "scenario:elsewhere" },
      { domain: "chunk-simulation" as const },
    ]) {
      const conflicted: GameplayScenarioGraph = {
        ...withKnowledge,
        knowledgeReceipts: [receipt, { ...receipt, ...foreign }],
      };
      const resolution = assessGameplayDefectResolutionGate(conflicted);
      expect(resolution.resolutions[0]?.evidenceIds)
        .not.toContain("e:knowledge-owner");
      expect(resolution.resolutions[0]?.knowledgeRequirementIds)
        .toContain(requirement.id);
    }
  });

  it("keeps source detection gaps as valid non-finding obligations without fabricating a defect", () => {
    const result = assessGameplayDefectResolutionGate(gapGraph);
    expect(result.status).toBe("READY_FOR_PROPOSED_BUG_SET");
    expect(result.detectionGapIds).toEqual(["link:arena-capacity"]);
    expect(result.confirmedDefectReadyIds).toEqual([]);
    expect(result.issues).toEqual([]);
    expect(assessGameplayDefectResolutionGate(gapGraph, result.resolutions))
      .toEqual(result);
  });

  it("keeps a typed runtime question as an unresolved non-finding resolution", () => {
    const runtimeGraph: GameplayScenarioGraph = {
      ...graph,
      causalLinks: graph.causalLinks.map((link) => ({
        ...link,
        status: "RUNTIME_BLOCKED" as const,
        runtimeNativeReason: "engine-scheduling" as const,
      })),
    };
    const result = assessGameplayDefectResolutionGate(runtimeGraph);
    expect(result.status).toBe("READY_FOR_PROPOSED_BUG_SET");
    expect(result.runtimeProofRequiredIds).toEqual(["link:arena-capacity"]);
    expect(result.confirmedDefectReadyIds).toEqual([]);
    expect(result.resolutions[0]?.narrowRuntimeQuestion).toBeTruthy();
    expect(assessGameplayDefectResolutionGate(runtimeGraph, result.resolutions))
      .toEqual(result);
  });

  it("preserves the canonical runtime question on duplicate responses without rejecting other targets", () => {
    const link = { ...graph.causalLinks[0]!, status: "RUNTIME_BLOCKED" as const,
      runtimeNativeReason: "engine-scheduling" as const };
    const independent = { ...link, id: "link:independent", status: "DETECTION_GAP" as const };
    const runtimeGraph: GameplayScenarioGraph = {
      ...graph,
      scenarios: [{ ...graph.scenarios[0]!, causalLinkIds: [link.id, independent.id] }],
      causalLinks: [link, independent],
    };
    const baseline = assessGameplayDefectResolutionGate(runtimeGraph);
    const runtime = baseline.resolutions.find(item => item.causalLinkId === link.id)!;
    const gap = { causalLinkId: link.id, disposition: "DETECTION_GAP" as const,
      detectionGapReason: "Alternative source question.", missingCapability: "Source analysis." };
    const validIndependent = { ...baseline.resolutions.find(item => item.causalLinkId === independent.id)!,
      detectionGapReason: "Independent source investigation." };
    expect(assessGameplayDefectResolutionGate(runtimeGraph, [gap]).detectionGapIds).toContain(link.id);
    for (const duplicates of [[gap, runtime], [runtime, gap],
      [{ ...runtime, narrowRuntimeQuestion: "" }, runtime]]) {
      const result = assessGameplayDefectResolutionGate(runtimeGraph, [...duplicates, validIndependent]);
      expect(result.status).toBe("BLOCKED");
      expect(result.runtimeProofRequiredIds).toEqual([link.id]);
      expect(result.detectionGapIds).toEqual([independent.id]);
      expect(result.confirmedDefectReadyIds).toEqual([]);
      expect(result.resolutions.find(item => item.causalLinkId === link.id)).toEqual(runtime);
      expect(result.resolutions.find(item => item.causalLinkId === independent.id)).toEqual(validIndependent);
      expect(result.issues).toContain("Duplicate defect resolution for causal link: " + link.id + ".");
    }
  });

  it("rejects attempts to turn an unproven causal gap into a gameplay finding", () => {
    const result = assessGameplayDefectResolutionGate(gapGraph, [{
      causalLinkId: "link:arena-capacity",
      scenarioId: "preset:arena-capacity",
      disposition: "CONFIRMED_DEFECT_READY",
    }]);
    expect(result.status).toBe("BLOCKED");
    expect(result.confirmedDefectReadyIds).toEqual([]);
    expect(result.detectionGapIds).toEqual(["link:arena-capacity"]);
    expect(result.issues.join(" ")).toMatch(/DETECTION_GAP cannot be promoted/);
  });

  it("rejects a supplied resolution assigned to another scenario", () => {
    const result = assessGameplayDefectResolutionGate(gapGraph, [{
      causalLinkId: "link:arena-capacity",
      scenarioId: "preset:other",
      disposition: "DETECTION_GAP",
      detectionGapReason: "Unresolved source causality.",
      missingCapability: "Selected-artifact causal evidence.",
    }]);
    expect(result.status).toBe("BLOCKED");
    expect(result.issues.join(" ")).toMatch(/scenarioId does not match/);
  });
});
}

// Original engine/packages/orchestrator/test/inspection/gameplay-discovery-closure.test.ts, source blob 1fc325d6a223e9e76ed01b42502922c5b6f4f8b8
{
describe("gameplay discovery closure", () => {
  it("recognizes physical inventory even before a mechanic can be interpreted", () => {
    const result = assessGameplayDiscoveryClosure({
      inventoriedFileCount: 3,
      sourceFileAccountingComplete: true,
      discoveredSurfaceIds: [],
      sourceRelevantFiles: 1, sourceIndexedFiles: 1,
      sourceCoverageComplete: true, sourceParseFailures: 0,
      unsupportedRelevantSourcePaths: [], semanticUnderstandingGapPaths: [],
      unresolvedReferences: 0,
    });
    expect(result.status).toBe("COMPLETE");
    expect(result.inventoriedFileCount).toBe(3);
    expect(result.discoveredSurfaceIds).toEqual([]);
    expect(result.reasons.join(" ")).toContain("A7 UNDERSTAND");
  });

  it("cannot use interpreted mechanics to conceal missing physical sources", () => {
    const result = assessGameplayDiscoveryClosure({
      inventoriedFileCount: 2,
      sourceFileAccountingComplete: false,
      discoveredSurfaceIds: ["mechanic:join"],
      sourceRelevantFiles: 1, sourceIndexedFiles: 1,
      sourceCoverageComplete: true, sourceParseFailures: 0,
      unsupportedRelevantSourcePaths: [], semanticUnderstandingGapPaths: [],
      unresolvedReferences: 0,
    });
    expect(result.status).toBe("OPEN");
    expect(result.sourceFileAccountingComplete).toBe(false);
  });

  it("retains unlisted source-bearing packs as Discovery uncertainty", () => {
    const result = assessGameplayDiscoveryClosure({
      discoveredSurfaceIds: ["runtime:state"], sourceRelevantFiles: 1,
      sourceIndexedFiles: 1, sourceCoverageComplete: true,
      sourceParseFailures: 0, unsupportedRelevantSourcePaths: [],
      semanticUnderstandingGapPaths: [], unresolvedReferences: 0,
      unlistedPackRoots: ["behavior_packs/b", "behavior_packs/b"],
    });
    expect(result.status).toBe("PARTIAL");
    expect(result.unlistedPackRoots).toEqual(["behavior_packs/b"]);
  });

  it("keeps native world truncation visible even if indexed sources are complete", () => {
    const result = assessGameplayDiscoveryClosure({
      discoveredSurfaceIds: ["runtime:state"],
      sourceRelevantFiles: 1,
      sourceIndexedFiles: 1,
      sourceCoverageComplete: true,
      sourceParseFailures: 0,
      unsupportedRelevantSourcePaths: [],
      semanticUnderstandingGapPaths: [],
      unresolvedReferences: 0,
      nativeWorldScanIncomplete: true,
    });
    expect(result.status).toBe("PARTIAL");
    expect(result.nativeWorldScanIncomplete).toBe(true);
    expect(result.reasons.some(reason => reason.includes("native world scan"))).toBe(true);
  });

  it("opens when relevant source coverage is incomplete", () => {
    const result =
      assessGameplayDiscoveryClosure({
        discoveredSurfaceIds: [
          "phase:lobby",
        ],
        sourceRelevantFiles: 1,
        sourceIndexedFiles: 0,
        sourceCoverageComplete: false,
        sourceParseFailures: 1,
        unsupportedRelevantSourcePaths: [],
        semanticUnderstandingGapPaths: [],
        unresolvedReferences: 0,
      });

    expect(result.status).toBe("OPEN");
  });

  it("keeps unresolved references partial without losing discovered surfaces", () => {
    const result =
      assessGameplayDiscoveryClosure({
        discoveredSurfaceIds: [
          "phase:lobby",
          "runtime:state",
        ],
        sourceRelevantFiles: 1,
        sourceIndexedFiles: 1,
        sourceCoverageComplete: true,
        sourceParseFailures: 0,
        unsupportedRelevantSourcePaths: [],
        semanticUnderstandingGapPaths: [],
        unresolvedReferences: 1,
      });

    expect(result.status).toBe("PARTIAL");
    expect(
      result.discoveredSurfaceIds,
    ).toEqual([
      "phase:lobby",
      "runtime:state",
    ]);
  });

  it("opens when raw relevant source inventory is not balanced", () => {
    const result =
      assessGameplayDiscoveryClosure({
        discoveredSurfaceIds: [
          "runtime:state",
        ],
        sourceRelevantFiles: 3,
        sourceIndexedFiles: 1,
        sourceCoverageComplete: true,
        sourceParseFailures: 0,
        unsupportedRelevantSourcePaths: [],
        semanticUnderstandingGapPaths: [],
        unresolvedReferences: 0,
      });

    expect(result.status).toBe("OPEN");
    expect(
      result.sourceInventoryBalanced,
    ).toBe(false);
  });

  it("keeps accounted unsupported sources PARTIAL without claiming semantic coverage", () => {
    const result =
      assessGameplayDiscoveryClosure({
        discoveredSurfaceIds: [
          "runtime:state",
        ],
        sourceRelevantFiles: 2,
        sourceIndexedFiles: 1,
        sourceCoverageComplete: false,
        sourceParseFailures: 0,
        unsupportedRelevantSourcePaths: [
          "feature_rules/ore.json",
        ],
        semanticUnderstandingGapPaths: [],
        unresolvedReferences: 0,
      });

    expect(result.status).toBe("PARTIAL");
    expect(result.sourceInventoryBalanced).toBe(true);
    expect(result.sourceCoverageComplete).toBe(false);
    expect(result.unsupportedRelevantSources).toBe(1);
  });

  it("does not mask truly missing inventory behind an unsupported-file entry", () => {
    const result = assessGameplayDiscoveryClosure({
      discoveredSurfaceIds: ["runtime:state"],
      sourceRelevantFiles: 3,
      sourceIndexedFiles: 1,
      sourceCoverageComplete: false,
      sourceParseFailures: 0,
      unsupportedRelevantSourcePaths: ["feature_rules/ore.json"],
      semanticUnderstandingGapPaths: [],
      unresolvedReferences: 0,
    });

    expect(result.status).toBe("OPEN");
    expect(result.sourceInventoryBalanced).toBe(false);
    expect(result.unsupportedRelevantSourcePaths).toEqual(["feature_rules/ore.json"]);
  });

  it("keeps source-accounted A2 closed while retaining indexed semantic gaps for A7", () => {
    const result =
      assessGameplayDiscoveryClosure({
        discoveredSurfaceIds: [
          "runtime:state",
        ],
        sourceRelevantFiles: 1,
        sourceIndexedFiles: 1,
        sourceCoverageComplete: true,
        sourceParseFailures: 0,
        unsupportedRelevantSourcePaths: [],
        semanticUnderstandingGapPaths: [
          "loot_tables/reward.json",
        ],
        unresolvedReferences: 0,
      });

    expect(result.status).toBe("COMPLETE");
    expect(result.semanticUnderstandingGaps).toBe(1);
    expect(result.semanticUnderstandingGapPaths)
      .toEqual(["loot_tables/reward.json"]);
    expect(result.reasons.join(" ")).toContain("remain A7 UNDERSTAND obligations");
  });

  it("keeps A2 source completeness independent from A7 gameplay-intent unknowns", () => {
    const result = assessGameplayDiscoveryClosure({
      discoveredSurfaceIds: ["runtime:state"],
      sourceRelevantFiles: 1, sourceIndexedFiles: 1,
      sourceCoverageComplete: true, sourceParseFailures: 0,
      unsupportedRelevantSourcePaths: [], semanticUnderstandingGapPaths: [],
      unresolvedReferences: 0, gameplayIntentUnknownIds: ["unknown:outcome-guard"],
    });
    expect(result.status).toBe("COMPLETE");
    expect(result.gameplayIntentUnknownIds).toEqual(["unknown:outcome-guard"]);
  });

  it("closes discovery when relevant sources are indexed and references resolve", () => {
    const result =
      assessGameplayDiscoveryClosure({
        discoveredSurfaceIds: [
          "runtime:state",
        ],
        sourceRelevantFiles: 1,
        sourceIndexedFiles: 1,
        sourceCoverageComplete: true,
        sourceParseFailures: 0,
        unsupportedRelevantSourcePaths: [],
        semanticUnderstandingGapPaths: [],
        unresolvedReferences: 0,
      });

    expect(result.status).toBe("COMPLETE");
  });

  it("applies the combined Discovery acceptance contract without overstating runtime proof", () => {
    const complete = {
      discoveredSurfaceIds: ["phase:lobby", "state:round"],
      sourceRelevantFiles: 2, sourceIndexedFiles: 2,
      sourceCoverageComplete: true, sourceParseFailures: 0,
      unsupportedRelevantSourcePaths: [], semanticUnderstandingGapPaths: [],
      unresolvedReferences: 0,
    };
    const accepted = assessGameplayDiscoveryClosure(complete);
    expect(accepted.status).toBe("COMPLETE");
    expect(accepted.reasons.join(" ")).toContain("not gameplay/runtime proof");
    const partiallyResolved = assessGameplayDiscoveryClosure({
      ...complete, unresolvedReferences: 1,
    });
    expect(partiallyResolved.status).toBe("PARTIAL");
    expect(partiallyResolved.reasons.join(" ")).toContain("remain unresolved");
    const blocked = assessGameplayDiscoveryClosure({
      ...complete, unresolvedReferences: 1,
      semanticUnderstandingGapPaths: ["behavior_packs/a/loot_tables/reward.json"],
      gameplayIntentUnknownIds: ["unknown:outcome"],
      discoveryChallengeIds: ["discovery-challenge:region:one"],
      nativeWorldScanIncomplete: true,
    });
    expect(blocked.status).toBe("PARTIAL");
    expect(blocked.semanticUnderstandingGaps).toBe(1);
    expect(blocked.gameplayIntentUnknownIds).toHaveLength(1);
    expect(blocked.discoveryChallengeIds).toHaveLength(1);
    expect(blocked.nativeWorldScanIncomplete).toBe(true);
  });

  it("retains unowned raw operations as A7 challenges without corrupting A2", () => {
    const input = {
      discoveredSurfaceIds: ["runtime:state"],
      sourceRelevantFiles: 1,
      sourceIndexedFiles: 1,
      sourceCoverageComplete: true,
      sourceParseFailures: 0,
      unsupportedRelevantSourcePaths: [],
      semanticUnderstandingGapPaths: [],
      unresolvedReferences: 0,
    };
    expect(assessGameplayDiscoveryClosure(input).status).toBe("COMPLETE");
    const challenged = assessGameplayDiscoveryClosure({
      ...input,
      discoveryChallengeIds: ["discovery-challenge:state:unknown-mutation"],
    });
    expect(challenged.status).toBe("COMPLETE");
    expect(challenged.discoveryChallengeIds).toEqual([
      "discovery-challenge:state:unknown-mutation",
    ]);
  });
});
}
