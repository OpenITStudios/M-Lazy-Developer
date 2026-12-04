import { describe, expect, it } from "vitest";
import { assessTerminalCollisionSourceCoverage, prepareScenarioSourceCoverage } from "../../src/inspection/mandatory-audit-procedure.js";
import {
  prepareGameplayCausalLinkScope,
  uniqueGameplayCausalLinkScope,
} from "../../src/inspection/gameplay-scenario-model.js";
import type {
  GameplayCausalLink,
  GameplayScenario,
  GameplayScenarioGraph,
} from "../../src/inspection/gameplay-scenario-model.js";

const scenario: GameplayScenario = {
  id: "preset:terminal-collision",
  label: "terminal-collision",
  gameplayStage: "TERMINAL",
  purpose: "Inspect competing terminal decisions",
  sourceSubjectIds: ["outcome:win"],
  componentIds: ["outcome:win", "state:terminal"],
  causalLinkIds: ["edge:terminal"],
  playerCounts: [1],
  requiredKnowledgeIds: ["knowledge:terminal-ownership"],
  composedScenarioIds: [],
};

const baseLink: GameplayCausalLink = {
  id: "edge:terminal",
  scenarioId: scenario.id,
  fromComponentId: "state:terminal",
  toComponentId: "outcome:win",
  purpose: "Authored transition to terminal outcome",
  evidenceIds: ["selected:causal"],
  subjectIds: ["outcome:win"],
  componentIds: ["state:terminal", "outcome:win"],
  knowledgeRequirementIds: ["knowledge:terminal-ownership"],
  impactPathComponentIds: ["outcome:win"],
  impactPathEvidenceIds: ["selected:causal"],
  dimensionEvidence: {},
  status: "PROVEN",
  reason: "Authoritatively evidenced source transition",
};

const lifecycle: Parameters<typeof assessTerminalCollisionSourceCoverage>[0]["lifecycle"] = {
  unresolvedTerminalRaces: 0,
  terminalPrecedenceUnresolved: 0,
  multiIngressTerminalTargets: 0,
  terminalRaces: [],
};
const selected = new Set(["selected:causal", "selected:terminal-state"]);

function graph(options: {
  link?: Partial<GameplayCausalLink>;
  receipts?: readonly {
    scenarioId: string; requirementId: string; status: string;
    domain?: string; evidenceIds?: readonly string[];
  }[];
  componentSource?: readonly string[];
} = {}): GameplayScenarioGraph {
  const receipt = options.receipts ?? [{
    scenarioId: scenario.id,
    requirementId: "knowledge:terminal-ownership",
    status: "SATISFIED",
    domain: "state-flow",
    evidenceIds: ["selected:causal"],
  }];
  return {
    scenarios: [scenario],
    knowledgeRequirements: [{
      id: "knowledge:terminal-ownership",
      scenarioId: scenario.id,
      domain: "state-flow",
      reason: "Terminal ownership requires source evidence.",
      capabilityIds: ["state-flow"],
      dependsOnRequirementIds: [],
      subjectIds: ["outcome:win"],
      componentIds: ["state:terminal"],
    }],
    components: [
      { id: "state:terminal", kind: "state", evidenceIds: options.componentSource ?? ["selected:terminal-state"] },
      { id: "outcome:win", kind: "outcome", evidenceIds: ["selected:causal"] },
    ],
    causalLinks: [{ ...baseLink, ...options.link }],
    knowledgeReceipts: receipt,
  } as unknown as GameplayScenarioGraph;
}
function assess(options: {
  scenario?: GameplayScenario;
  graph?: GameplayScenarioGraph;
  lifecycle?: typeof lifecycle;
} = {}) {
  return assessTerminalCollisionSourceCoverage({
    scenario: options.scenario ?? scenario,
    graph: options.graph ?? graph(),
    selectedSourceEvidenceIds: selected,
    lifecycle: options.lifecycle ?? lifecycle,
  });
}

describe("A4 dynamic-property clear source identity", () => {
  it("does not treat one unknown-key deletion as proof that other keys were reset", async () => {
    const { deriveMandatoryStateRegistry, unboundedMandatoryWritableStates } = await import(
      "../../src/inspection/mandatory-audit-support.js");
    const surfaces = [
      { id: "state:dynamic:*", ref: { kind: "dynamic-property", key: "*" } },
      { id: "state:dynamic:exact", ref: { kind: "dynamic-property", key: "round" } },
    ];
    const operations = surfaces.flatMap(surface => [
      { surfaceId: surface.id, operation: "write", executionRegionId: "function:set" },
      { surfaceId: surface.id, operation: "delete", executionRegionId: "function:delete" },
    ]);
    const states = deriveMandatoryStateRegistry({
      state: { surfaces, operations, authorityBindings: [] },
    } as any);
    expect(states.map(item => [item.key, item.staleRisk, item.clearRegions.length]))
      .toEqual([["*", "possible", 1], ["round", "bounded", 1]]);
    expect(unboundedMandatoryWritableStates(states).map(item => item.surfaceId))
      .toEqual(["state:dynamic:*"]);
    expect(unboundedMandatoryWritableStates(states.map(item => ({
      ...item, authorityContractIds: ["explicit:owner"],
    })))).toEqual([]);
  });
});

describe("A5 shared-resource mutation ownership", () => {
  it("counts destructive mutations as writers without treating them as value producers", async () => {
    const { deriveMandatoryStateRegistry, deriveMandatoryOwnershipRegistry, mandatoryAuditReceipt,
      mandatoryAuditObligation } = await import("../../src/inspection/mandatory-audit-support.js");
    const { analyzeSharedResourceOwnership } = await import("../../src/inspection/shared-resource-ownership.js");
    const surfaces = ["mixed", "cleanup-only", "single", "read-only", "other"]
      .map(id => ({ id, ref: { kind: "dynamic-property", key: id } }));
    const op = (surfaceId: string, executionRegionId: string, operation: string) =>
      ({ id: surfaceId + ":" + executionRegionId + ":" + operation, surfaceId, executionRegionId, operation });
    const ir = {
      state: { surfaces, authorityBindings: [], operations: [
        op("mixed", "start", "write"), op("mixed", "reset", "clear"),
        op("mixed", "reader", "read"),
        op("cleanup-only", "reset", "clear"), op("cleanup-only", "leave", "delete"),
        op("single", "start", "write"), op("single", "start", "delete"),
        op("read-only", "reader", "read"), op("read-only", "reader2", "enumerate"),
        op("other", "start", "write"),
      ] },
      execution: { regions: [], edges: [] }, temporal: { relations: [] },
    } as any;
    const registry = deriveMandatoryOwnershipRegistry(ir);
    expect(registry.map(item => [item.stateSurfaceId, item.authorityStatus, item.observedWriterRegionIds]))
      .toEqual([
        ["mixed", "multi-writer-unresolved", ["reset", "start"]],
        ["cleanup-only", "multi-writer-unresolved", ["leave", "reset"]],
        ["single", "single-writer-observed", ["start"]],
        ["read-only", "no-writer", []],
        ["other", "single-writer-observed", ["start"]],
      ]);
    expect(deriveMandatoryStateRegistry(ir).find(item => item.surfaceId === "cleanup-only")?.writeRegions)
      .toEqual([]);
    const shared = analyzeSharedResourceOwnership(ir).signals.filter(item => item.kind === "multi-writer-without-authority");
    expect(shared.map(item => item.surfaceId).sort()).toEqual(["cleanup-only", "mixed"]);
    for (const item of shared) {
      expect(registry.find(row => row.stateSurfaceId === item.surfaceId)?.observedWriterRegionIds)
        .toEqual(item.regionIds);
    }
    const open = registry.filter(item => item.authorityStatus === "multi-writer-unresolved");
    expect(mandatoryAuditReceipt("A5", "UNDERSTAND", "Ownership Registry",
      "CLOSED", "Ownership", [], [], { obligations: [
        mandatoryAuditObligation("state-multi-writer-authority-resolved", true, open.length === 0, "Ownership"),
      ] }).blocksPublication).toBe(true);
    const bound = deriveMandatoryOwnershipRegistry({
      ...ir, state: { ...ir.state, authorityBindings: [
        { authoritySurfaceId: "mixed", mirrorSurfaceIds: [],
          contract: { id: "authority:round", scope: "round", purpose: "Round owner" } },
      ] },
    });
    expect(bound.find(item => item.stateSurfaceId === "mixed")?.authorityStatus).toBe("explicit-contract");
    expect(bound.find(item => item.stateSurfaceId === "mixed")?.observedWriterRegionIds)
      .toEqual(["reset", "start"]);
  });
});

describe("A3/A6 source-grounded progression distinction", () => {
  it("keeps lexical helper objective/phase candidates outside progression contracts", async () => {
    const { deriveMandatoryProgressionContracts } = await import(
      "../../src/inspection/mandatory-audit-support.js");
    const intent = {
      evidence: ["source:name", "source:objective", "source:outcome"].map(id => ({
        id, scope: "selected-artifact", origin: "source-code",
        locator: "scripts/game.ts:1:1", summary: id,
      })),
      nodes: [
        { id: "objective:format-helper", kind: "objective", status: "inferred", evidenceIds: ["source:name"] },
        { id: "phase:stage-helper", kind: "phase", status: "hypothesis", evidenceIds: ["source:name"] },
        { id: "objective:real", kind: "objective", status: "authored", evidenceIds: ["source:objective"] },
        { id: "outcome:win", kind: "outcome", status: "authored", evidenceIds: ["source:outcome"] },
      ],
      edges: [
        { id: "call:helper", from: "objective:real", to: "objective:format-helper", kind: "requires", status: "inferred", evidenceIds: ["source:name"] },
        { id: "call:result", from: "objective:real", to: "outcome:win", kind: "requires", status: "inferred", evidenceIds: ["source:objective"] },
        { id: "flow:win", from: "objective:real", to: "outcome:win", kind: "transitions-to", status: "authored", evidenceIds: ["source:outcome"] },
      ],
    } as any;
    const progress = deriveMandatoryProgressionContracts(intent);
    expect(progress.map(item => item.subjectId)).toEqual(["objective:real", "outcome:win"]);
    expect(progress.find(item => item.kind === "objective")?.outboundEdgeIds).toEqual(["flow:win"]);
    expect(progress.find(item => item.kind === "objective")?.dependencyEdgeIds).toEqual(["call:helper", "call:result"]);
    expect(progress.find(item => item.kind === "outcome")?.inboundEdgeIds).toEqual(["flow:win"]);
  });
});

describe("A6 current-source progression coverage", () => {
  it("requires grounded endpoints and edge evidence; preserves authored unresolved subjects", async () => {
    const { deriveMandatoryProgressionContracts, incompleteMandatoryProgressionContracts } = await import(
      "../../src/inspection/mandatory-audit-support.js");
    const evidence = [
      { id: "ev:phase", origin: "source-code", scope: "selected-artifact" },
      { id: "ev:objective", origin: "source-code", scope: "selected-artifact" },
      { id: "ev:outcome", origin: "source-code", scope: "selected-artifact" },
      { id: "ev:edge", origin: "source-code", scope: "selected-artifact" },
      { id: "ev:old", origin: "historical-diff", scope: "external-reference" },
      { id: "ev:runtime", origin: "runtime-observation", scope: "selected-artifact" },
    ];
    const nodes = [
      { id: "phase:start", kind: "phase", status: "authored", evidenceIds: ["ev:phase"] },
      { id: "objective:round", kind: "objective", status: "authored", evidenceIds: ["ev:objective"] },
      { id: "outcome:win", kind: "outcome", status: "authored", evidenceIds: ["ev:outcome"] },
    ];
    const enter = { id: "edge:entry", from: "phase:start", to: "objective:round",
      kind: "transitions-to", status: "authored", evidenceIds: ["ev:edge"] };
    const finish = { id: "edge:finish", from: "objective:round", to: "outcome:win",
      kind: "wins-by", status: "authored", evidenceIds: ["ev:edge"] };
    const project = (edges: unknown[], sources = evidence, subjects = nodes) =>
      deriveMandatoryProgressionContracts({ nodes: subjects, edges, evidence: sources } as any);
    const valid = project([enter, finish]);
    expect(incompleteMandatoryProgressionContracts(valid)).toEqual([]);
    for (const evidenceIds of [[], ["ev:old"], ["ev:runtime"], ["ev:missing"]]) {
      const contracts = project([enter, { ...finish, evidenceIds }]);
      expect(contracts.map(item => item.subjectId)).toEqual(nodes.map(node => node.id));
      expect(incompleteMandatoryProgressionContracts(contracts).map(item => item.subjectId))
        .toEqual(["objective:round", "outcome:win"]);
    }
    const reversed = project([enter, { ...finish, from: finish.to, to: finish.from }]);
    expect(incompleteMandatoryProgressionContracts(reversed).map(item => item.subjectId))
      .toEqual(["objective:round", "outcome:win"]);
    const unsupported = project([enter, finish], evidence,
      nodes.map(node => node.id === "outcome:win" ? { ...node, evidenceIds: ["ev:old"] } : node));
    expect(incompleteMandatoryProgressionContracts(unsupported).map(item => item.subjectId))
      .toEqual(["objective:round", "outcome:win"]);
    const duplicate = project([enter, finish], [...evidence,
      { id: "ev:edge", origin: "historical-diff", scope: "external-reference" }]);
    expect(incompleteMandatoryProgressionContracts(duplicate)).toHaveLength(3);
    const detached = project([enter, { ...finish, to: "outcome:missing" }]);
    expect(incompleteMandatoryProgressionContracts(detached).map(item => item.subjectId))
      .toEqual(["objective:round", "outcome:win"]);
    const hypothetical = project([enter, { ...finish, status: "hypothesis" }]);
    expect(incompleteMandatoryProgressionContracts(hypothetical).map(item => item.subjectId))
      .toEqual(["objective:round", "outcome:win"]);
    // A source-backed inferred relation retains structural context; it does
    // not become an authored transition or a native gameplay receipt.
    expect(project([enter, { ...finish, status: "inferred" }])[1]?.outboundEdgeIds)
      .toEqual(["edge:finish"]);
  });
});

describe("C1–C5 conditional domain applicability", () => {
  it("distinguishes source absence, demand without coverage, and detected source", async () => {
    const { mandatoryAuditDomainCoverage, mandatoryAuditReceipt } = await import(
      "../../src/inspection/mandatory-audit-support.js");
    const domains = ["combat-lifecycle", "inventory-state", "economy-reward",
      "persistence-recovery", "temporal-ownership"];
    for (const domain of domains) {
      const base = {
        domain, label: domain, sourceDetected: false, semanticDemand: false,
        discoverySupportsAbsence: true, requirementIds: [],
        detectedReason: "Detected source",
      };
      const absent = mandatoryAuditDomainCoverage(base);
      expect(absent.status).toBe("NOT_APPLICABLE");
      expect(absent.obligations).toEqual([]);
      const unknown = mandatoryAuditDomainCoverage({
        ...base, discoverySupportsAbsence: false,
      });
      expect(unknown.status).toBe("OPEN");
      expect(unknown.reason).toContain("incomplete");
      for (const requested of [
        { semanticDemand: true, requirementIds: [] },
        { semanticDemand: false, requirementIds: ["requirement:scenario"] },
        { semanticDemand: true, requirementIds: ["requirement:scenario"] },
      ]) {
        const missing = mandatoryAuditDomainCoverage({ ...base, ...requested });
        expect(missing.status).toBe("OPEN");
        expect(missing.reason).toContain("matching source coverage is missing");
        expect(missing.obligations).toEqual([expect.objectContaining({
          id: domain + "-source-coverage", required: true, satisfied: false,
          evidenceIds: ["analysis:" + domain, ...requested.requirementIds],
        })]);
        expect(mandatoryAuditReceipt("C1", "EVALUATE", domain,
          missing.status, missing.reason, [], [], { obligations: missing.obligations })
          .blocksPublication).toBe(true);
      }
      const detected = mandatoryAuditDomainCoverage({
        ...base, sourceDetected: true, semanticDemand: true,
        requirementIds: ["requirement:scenario"],
      });
      expect(detected).toEqual({
        status: "CLOSED", reason: "Detected source", obligations: [],
      });
      expect(mandatoryAuditDomainCoverage({
        ...base, sourceDetected: true, detectedStatus: "PARTIAL",
      }).status).toBe("PARTIAL");
    }
  });
});

describe("terminal collision C6 source evaluation", () => {
  it("closes bounded source evaluation with one exact link and scenario-scoped knowledge", () => {
    expect(assess()).toEqual({
      complete: true,
      evidenceIds: ["selected:causal"],
      missing: [],
    });
  });

  it("rejects generated, foreign, ungrounded and DETECTION_GAP links", () => {
    const invalid: Partial<GameplayCausalLink>[] = [
      { scenarioId: "preset:other" },
      { status: "DETECTION_GAP" },
      { evidenceIds: ["analysis:domain-only"] },
      { toComponentId: "outcome:unlisted" },
      { fromComponentId: "outcome:win", toComponentId: "outcome:win" },
    ];
    for (const changed of invalid) {
      const result = assess({ graph: graph({ link: changed }) });
      expect(result.complete).toBe(false);
      expect(result.missing).toContain(
        "no exact selected-source causal link supports the terminal scenario",
      );
    }
  });

  it("rejects a source-linked but non-terminal dependency in a terminal preset", () => {
    const unrelated = {
      ...scenario,
      componentIds: ["state:terminal", "state:other"],
    };
    const candidate: GameplayScenarioGraph = {
      ...graph(),
      scenarios: [unrelated],
      components: [
        { id: "state:terminal", kind: "state", evidenceIds: ["selected:terminal-state"] },
        { id: "state:other", kind: "state", evidenceIds: ["selected:causal"] },
      ] as unknown as GameplayScenarioGraph["components"],
      causalLinks: [{
        ...baseLink,
        toComponentId: "state:other",
        componentIds: ["state:terminal", "state:other"],
        impactPathComponentIds: [],
        impactPathEvidenceIds: [],
      }],
    };
    const result = assess({ scenario: unrelated, graph: candidate });
    expect(result.complete).toBe(false);
    expect(result.missing).toContain(
      "source-bound scenario links do not establish an authored terminal outcome or classified multi-ingress path",
    );
  });

  it("shares exact causal ownership and link Knowledge checks with C9", () => {
    const valid = graph();
    const covered = prepareScenarioSourceCoverage(valid, selected)(scenario);
    expect(covered.links).toEqual(valid.causalLinks);
    expect(covered.knowledgeReady).toBe(true);
    expect(covered.evidenceIds).toEqual(["selected:causal"]);
    expect(covered.knowledgeEvidenceIds).toEqual(["selected:causal"]);
    for (const invalid of [
      { ...valid, causalLinks: [...valid.causalLinks, { ...baseLink, scenarioId: "foreign" }] },
      { ...valid, scenarios: [...valid.scenarios, { ...scenario }] },
      { ...valid, components: [...valid.components, { ...valid.components[0]! }] },
      { ...valid, components: valid.components.filter(item => item.id !== baseLink.toComponentId) },
      graph({ link: { componentIds: [...baseLink.componentIds, "state:foreign"] } }),
      graph({ link: { impactPathComponentIds: ["outcome:foreign"] } }),
    ]) {
      expect(prepareScenarioSourceCoverage(invalid, selected)(scenario).links).toEqual([]);
      expect(assess({ graph: invalid }).complete).toBe(false);
    }
    const missing = graph({ link: {
      knowledgeRequirementIds: [...baseLink.knowledgeRequirementIds, "knowledge:foreign"],
    } });
    const result = prepareScenarioSourceCoverage(missing, selected)(scenario);
    expect(result.links).toHaveLength(1);
    expect(result.knowledgeReady).toBe(false);
    expect(result.missingKnowledgeIds).toEqual(["knowledge:foreign"]);
    expect(assess({ graph: missing }).complete).toBe(false);
    // Even a locally satisfied row must be explicitly declared by this scenario.
    const detached = {
      ...missing,
      knowledgeRequirements: [...missing.knowledgeRequirements,
        { ...missing.knowledgeRequirements[0]!, id: "knowledge:foreign" }],
      knowledgeReceipts: [...missing.knowledgeReceipts,
        { ...missing.knowledgeReceipts[0]!, requirementId: "knowledge:foreign" }],
    };
    expect(prepareScenarioSourceCoverage(detached, selected)(scenario).knowledgeReady).toBe(false);
    // Unrelated duplicates outside this exact scope do not block it.
    const foreign = { ...valid.components[0]!, id: "state:unrelated" };
    const independent = { ...valid, components: [...valid.components, foreign, { ...foreign }] };
    expect(prepareScenarioSourceCoverage(independent, selected)(scenario).links).toHaveLength(1);
    expect(prepareScenarioSourceCoverage(valid, selected)({ ...scenario }).links).toEqual([]);
  });

  it("shares batch causal ownership with the standalone gate without borrowing sibling scope", () => {
    const valid = graph();
    const sibling: GameplayScenario = {
      ...scenario, id: "preset:sibling", causalLinkIds: ["edge:sibling"],
      componentIds: ["state:sibling", "outcome:sibling"],
      sourceSubjectIds: ["outcome:sibling"], requiredKnowledgeIds: [],
    };
    const siblingLink: GameplayCausalLink = {
      ...baseLink, id: "edge:sibling", scenarioId: sibling.id,
      fromComponentId: "state:sibling", toComponentId: "outcome:sibling",
      componentIds: sibling.componentIds, impactPathComponentIds: [],
      impactPathEvidenceIds: [], knowledgeRequirementIds: [],
    };
    const combined: GameplayScenarioGraph = {
      ...valid, scenarios: [...valid.scenarios, sibling],
      causalLinks: [...valid.causalLinks, siblingLink],
      components: [...valid.components, ...valid.components.map((component, index) => ({
        ...component, id: index === 0 ? "state:sibling" : "outcome:sibling",
      }))],
    };
    const cases = [
      combined,
      { ...combined, causalLinks: [...combined.causalLinks, { ...baseLink }] },
      { ...combined, scenarios: [...combined.scenarios, { ...scenario }] },
      { ...combined, components: [...combined.components, { ...combined.components[0]! }] },
      { ...combined, causalLinks: [{ ...baseLink, componentIds: ["foreign"] }, siblingLink] },
      { ...combined, scenarios: [{ ...scenario, causalLinkIds: [] }, sibling] },
    ];
    for (const candidate of cases) {
      const resolve = prepareGameplayCausalLinkScope(candidate);
      for (const id of [baseLink.id, siblingLink.id, "missing", baseLink.id]) {
        expect(resolve(id)).toEqual(uniqueGameplayCausalLinkScope(candidate, id));
      }
      expect(resolve(siblingLink.id)?.scenario).toBe(sibling);
      expect(resolve(siblingLink.id)?.link).toBe(siblingLink);
    }
    const assess = prepareScenarioSourceCoverage(combined, selected);
    expect(assess(scenario)).toEqual(prepareScenarioSourceCoverage(valid, selected)(scenario));
    expect(assess(sibling).links).toEqual([siblingLink]);
    expect(assess(scenario).links).toEqual(valid.causalLinks);
  });

  it("does not close C6/C9 from membership or location links alone", () => {
    for (const intentEdgeKind of ["participates-in", "located-in"] as const) {
      const structural = graph({ link: { intentEdgeKind } });
      const coverage = prepareScenarioSourceCoverage(structural, selected)(scenario);
      expect(coverage.links).toEqual([]);
      expect(coverage.evidenceIds).toEqual([]);
      expect(assess({ graph: structural }).complete).toBe(false);
    }
    const material = graph({ link: { intentEdgeKind: "produces" } });
    expect(prepareScenarioSourceCoverage(material, selected)(scenario).links)
      .toEqual(material.causalLinks);
    expect(assess({ graph: material }).complete).toBe(true);
    // The existing runtime-domain/unspecified-kind admission and knowledge
    // contracts are not globally tightened by this structural exclusion.
    expect(prepareScenarioSourceCoverage(graph(), selected)(scenario).links).toHaveLength(1);
  });

  it("does not use unrelated or missing knowledge receipts", () => {
    for (const receipts of [
      [],
      [{ scenarioId: "preset:other", requirementId: "knowledge:terminal-ownership", status: "SATISFIED" }],
      [{ scenarioId: scenario.id, requirementId: "knowledge:terminal-ownership", status: "BLOCKED" }],
    ]) {
      const result = assess({ graph: graph({ receipts }) });
      expect(result.complete).toBe(false);
      expect(result.missing).toContain(
        "terminal scenario knowledge requirements are not all satisfied",
      );
    }
  });

  it("does not close EVALUATE on detached, duplicated or unevidenced SATISFIED Knowledge", () => {
    const valid = graph();
    const validReceipt = valid.knowledgeReceipts[0]!;
    const unrelatedCases: GameplayScenarioGraph[] = [
      { ...valid, knowledgeRequirements: [] },
      { ...valid, knowledgeReceipts: [{ ...validReceipt, evidenceIds: [] }] },
      { ...valid, knowledgeReceipts: [{ ...validReceipt, domain: "arena-lifecycle" }] },
      { ...valid, knowledgeReceipts: [validReceipt, { ...validReceipt }] },
      { ...valid, knowledgeReceipts: [{ ...validReceipt, scenarioId: "preset:other" }] },
    ];
    for (const candidate of unrelatedCases) {
      const result = assess({ graph: candidate });
      expect(result.complete).toBe(false);
      expect(result.missing).toContain(
        "terminal scenario knowledge requirements are not all satisfied",
      );
    }
  });

  it("does not treat duplicate Knowledge requirement owners as an evidenced terminal contract", () => {
    const valid = graph();
    const invalid: GameplayScenarioGraph = {
      ...valid,
      knowledgeRequirements: [
        ...valid.knowledgeRequirements,
        { ...valid.knowledgeRequirements[0]! },
      ],
    };
    const result = assess({ graph: invalid });
    expect(result.complete).toBe(false);
    expect(result.missing).toContain(
      "terminal scenario knowledge requirements are not all satisfied",
    );
  });

  it("retains unresolved terminal races and precedence as EVALUATE obligations", () => {
    for (const changed of [
      { unresolvedTerminalRaces: 1 },
      { terminalPrecedenceUnresolved: 1 },
      { multiIngressTerminalTargets: 1 },
    ]) {
      const result = assess({ lifecycle: { ...lifecycle, ...changed } });
      expect(result.complete).toBe(false);
      expect(result.missing).toContain(
        "terminal ingress, precedence or race ownership remains unresolved",
      );
    }
  });

  it("recognizes a bounded RUNTIME_BLOCKED source link without claiming live delivery", () => {
    const result = assess({ graph: graph({ link: { status: "RUNTIME_BLOCKED" } }) });
    expect(result.complete).toBe(true);
    // Runtime proof remains a separate PROVE responsibility.
    expect(result.evidenceIds).toEqual(["selected:causal"]);
  });

  it("cannot close without the exact compiled scenario", () => {
    const result = assessTerminalCollisionSourceCoverage({
      scenario: undefined,
      graph: graph(),
      selectedSourceEvidenceIds: selected,
      lifecycle,
    });
    expect(result.complete).toBe(false);
    expect(result.evidenceIds).toEqual([]);
    expect(result.missing).toContain("exact compiled terminal-collision preset is absent");
  });
});
