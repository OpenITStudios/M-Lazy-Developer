import { describe, expect, it } from "vitest";
import { analyzeSharedResourceOwnership } from "../src/inspection/shared-resource-ownership.js";
import { assessGameplayScenarioClosure } from "../src/inspection/gameplay-scenario-closure.js";
import { assessAuditHonesty } from "../src/map-audit-honesty.js";
import {
  deriveAuditObligations,
  deriveApprovedDesignObligations,
} from "../src/map-audit-obligations.js";
import {
  projectNeedValidationAuditIssues,
} from "../src/map-audit-issue-projection.js";

function baseGraph(status: string) {
  return {
    schemaVersion: 1,
    policy: "scenario-driven-causal-audit",
    scenarios: [{
      id: "scenario:wave",
      label: "wave",
      gameplayStage: "PROGRESSION",
      purpose: "Complete the wave.",
      sourceSubjectIds: ["objective:wave"],
      componentIds: ["runtime:entities"],
      causalLinkIds: ["link:wave"],
      playerCounts: [1],
      requiredKnowledgeIds: [],
      composedScenarioIds: [],
    }],
    components: [{
      id: "runtime:entities",
      label: "Entities",
      kind: "runtime-domain",
      technicalRole: "entity runtime",
      gameplayPurpose: "Drive wave progression.",
      evidenceIds: ["e:entity"],
      usedByScenarioIds: ["scenario:wave"],
      orphan: false,
    }],
    causalLinks: [{
      id: "link:wave",
      scenarioId: "scenario:wave",
      fromComponentId: "runtime:entities",
      toComponentId: "objective:wave",
      purpose: "Enemy remains accounted until completion.",
      evidenceIds: ["e:entity"],
      subjectIds: ["objective:wave"],
      componentIds: ["runtime:entities"],
      status,
      knowledgeRequirementIds: [],
      impactPathComponentIds: [],
      impactPathEvidenceIds: [],
      dimensionEvidence: {},
      reason:
        status === "CONTRADICTED"
          ? "Wave accounting can complete while required enemy work remains."
          : "Runtime residency is unresolved.",
    }],
    knowledgeRequirements: [],
    knowledgeReceipts: [],
    requiredInspectionGraph: {
      policy: "required-inspection-graph",
      nodes: [],
      receipts: [],
    },
  } as any;
}

const closed = {
  status: "CLOSED",
  surfaces: [],
  unaccountedSurfaceIds: [],
  blockingSurfaceIds: [],
  unknownSurfaceIds: [],
  stateModelComplete: true,
  boundariesExtracted: true,
  reasons: [],
} as any;

describe("approved design source comparison routing", () => {
  const rule = (id: string, subjectIds: string[]) => ({
    locator: "/intentRules/" + id,
    rule: { id, subjectIds, outcome: "required" as const,
      statement: "Complete this objective.",
      appliesWhen: { modes: ["offense"], phases: ["active"] },
      exceptions: [{ id: "cancel", statement: "Cancel is allowed.", stateTags: ["cancelled"] }] },
  });
  const design = {
    mapFingerprint: "a".repeat(64), designFingerprint: "b".repeat(64), designId: "design",
    sourceReference: "approved.json", coverage: "NOT_EVALUATED" as const,
    rules: [rule("0", ["objective:wave"]), rule("1", ["objective:wave", "missing"]),
      rule("2", []), rule("3", ["foreign"]), rule("4", ["objective:wave"])],
  };
  const intent: NonNullable<Parameters<typeof deriveApprovedDesignObligations>[0]["intent"]> = {
    schemaVersion: 1, id: "intent", artifactId: "map", edges: [], invariants: [], unknowns: [],
    nodes: [
      { id: "objective:wave", kind: "objective", label: "Wave", status: "authored",
        evidenceIds: ["e:source", "e:duplicate", "e:design", "e:external"] },
      { id: "foreign", kind: "objective", label: "Foreign", status: "authored",
        evidenceIds: ["e:external"] },
    ],
    evidence: [
      { id: "e:source", origin: "source-code", scope: "selected-artifact",
        locator: "scripts/wave.js:12:1", summary: "Authored source" },
      { id: "e:duplicate", origin: "source-code", scope: "selected-artifact",
        locator: "scripts/wave.js:13:1", summary: "Duplicate identity A" },
      { id: "e:duplicate", origin: "source-code", scope: "selected-artifact",
        locator: "scripts/wave.js:14:1", summary: "Duplicate identity B" },
      { id: "e:design", origin: "game-design-spec", scope: "selected-artifact",
        locator: "design.json", summary: "Not implementation proof" },
      { id: "e:external", origin: "source-code", scope: "external-reference",
        locator: "old/wave.js:12", summary: "Old source" },
    ],
  };
  it("preserves every rule and routes only complete unique selected-source subject scope", () => {
    const graph = baseGraph("PROVEN");
    graph.components.push({
      id: "objective:wave", kind: "objective", evidenceIds: ["e:source"],
    });
    const rows = deriveApprovedDesignObligations({ design, intent, graph });
    expect(rows).toHaveLength(design.rules.length);
    expect(new Set(rows.map(row => row.id)).size).toBe(design.rules.length);
    expect(rows[0]).toMatchObject({
      source: "scenario-coverage", stage: "EVALUATE",
      subjectIds: ["objective:wave"], componentIds: ["objective:wave"], evidenceIds: ["e:source"],
    });
    expect(rows[0]?.reason).toContain("applicability and behavior remain unproved");
    expect(rows[0]?.reason).toContain("cancelled");
    expect(rows[0]?.reason).toContain("/intentRules/0");
    expect(rows.slice(1, 4).every(row => row.stage === "UNDERSTAND" &&
      row.subjectIds.length === 0 && row.evidenceIds.length === 0)).toBe(true);
    expect(rows[4]?.validationGroupKey).not.toBe(rows[0]?.validationGroupKey);
    expect(deriveApprovedDesignObligations({ design }).every(row =>
      row.stage === "UNDERSTAND" && row.evidenceIds.length === 0)).toBe(true);
    expect(deriveApprovedDesignObligations({})).toEqual([]);
    expect(deriveApprovedDesignObligations({
      design, intent: { ...intent, nodes: [...intent.nodes, intent.nodes[0]!] }, graph,
    })[0]?.stage).toBe("UNDERSTAND");
  });
});

describe("audit obligations versus gameplay findings", () => {
  it("conserves incomplete scenario composition through closure, obligations and honesty", () => {
    const graph = baseGraph("PROVEN");
    const leaf = {
      ...graph.scenarios[0], componentIds: ["runtime:entities", "objective:wave"],
    };
    const branch = {
      ...leaf, id: "scenario:branch", causalLinkIds: [],
      composedScenarioIds: [leaf.id],
    };
    const root = {
      ...branch, id: "scenario:root", composedScenarioIds: [branch.id],
    };
    const independent = {
      ...branch, id: "scenario:independent", composedScenarioIds: [leaf.id],
    };
    graph.components.push({
      ...graph.components[0], id: "objective:wave", kind: "objective",
      label: "Wave objective", usedByScenarioIds: [leaf.id],
    });
    const gate = {
      status: "READY_FOR_PROPOSED_BUG_SET", contradictedCausalLinkIds: [],
      resolutions: [], confirmedDefectReadyIds: [], blockingCounterProofIds: [],
      runtimeProofRequiredIds: [], detectionGapIds: [],
      gameplayTranslationRequiredIds: [], counterProofSearchRequiredIds: [], issues: [],
    } as const;
    const input = {
      defectResolution: gate,
      gameplayWorld: { arenas: { detected: false, isolation: { observations: [] },
        replicaProof: [] }, platformKnowledge: { claims: [] },
        surfaceDiscovery: { surfaceIds: [] } },
      gameplayClosure: closed, capabilityDelivery: [], negativeSpace: [],
      temporalRisks: [], discoveryChallenges: [], sharedResourceSignals: [],
      compoundBoundaries: [], accumulationGrowth: [],
    };
    const valid = { ...graph, scenarios: [root, branch, independent, leaf] };
    const verify = (current: typeof graph, expected: readonly string[]) => {
      const structural = assessGameplayScenarioClosure(current);
      expect(structural.incompleteCompositionScenarioIds).toEqual(expected);
      expect(structural.status).toBe(expected.length > 0 ? "OPEN" : "CLOSED");
      const obligations = deriveAuditObligations({
        ...input, graph: current,
      } as unknown as Parameters<typeof deriveAuditObligations>[0]);
      const composition = obligations.filter(item => item.id.startsWith("incomplete-composition:"));
      const ids = expected.map(id => "incomplete-composition:" + id);
      expect(composition.map(item => item.id).sort()).toEqual(ids);
      expect(composition.every(item => item.source === "graph-structure" &&
        item.stage === "UNDERSTAND" && item.evidenceIds.length === 0)).toBe(true);
      const assess = (visibleObligationIds: readonly string[]) => assessAuditHonesty({
        ...input, graph: current, gate, visibleIssues: [], visibleObligationIds,
      });
      const nonComposition = obligations.filter(item => !item.id.startsWith("incomplete-composition:"))
        .map(item => item.id);
      const hidden = assess(nonComposition);
      expect(hidden.missingVisibleResidueIds).toEqual(ids);
      expect(hidden.status).toBe(ids.length > 0 ? "VIOLATION" : "PASS");
      expect(assess(obligations.map(item => item.id)).status).toBe("PASS");
    };
    verify(valid, []);
    for (const children of [[branch.id], [root.id], ["scenario:missing"]]) {
      const scenarios = [root, { ...branch, composedScenarioIds: children }, independent, leaf];
      verify({ ...valid, scenarios }, [branch.id, root.id]);
      verify({ ...valid, scenarios: [...scenarios].reverse() }, [branch.id, root.id]);
    }
    verify({ ...valid, scenarios: [...valid.scenarios, { ...leaf }] },
      [branch.id, independent.id, root.id]);
  });

  it("keeps partial result persistence as one source-backed proof obligation, not a BUG", () => {
    const source = (lineStart: number) => ({
      artifactId: "fixture:history", relativePath: "scripts/history.js",
      range: { lineStart, lineEnd: lineStart, columnStart: 4, columnEnd: 18 },
    });
    const input = {
      graph: baseGraph("PROVEN"),
      defectResolution: { resolutions: [], confirmedDefectReadyIds: [] },
      gameplayWorld: { arenas: { detected: false, isolation: { observations: [] },
        replicaProof: [] }, platformKnowledge: { claims: [] },
        surfaceDiscovery: { surfaceIds: [] } },
      gameplayClosure: closed, capabilityDelivery: [], negativeSpace: [],
      temporalRisks: [], discoveryChallenges: [], sharedResourceSignals: [],
      compoundBoundaries: [], accumulationGrowth: [],
      sequentialCounterBeforePayload: [{
        scriptId: "test", callerRegion: "function:DB.record",
        counterKey: "history_sequence",
        firstWriteSource: source(5), payloadWriteSource: source(7),
        storageSetSource: source(2),
        proof: "SOURCE_ORDERED_COUNTER_PAYLOAD_NOT_ATOMICITY_PROOF",
      }],
    } as unknown as Parameters<typeof deriveAuditObligations>[0];
    const obligations = deriveAuditObligations(input);
    const selected = obligations.filter(row =>
      row.id === "persistence:counter-before-payload-write");
    expect(selected).toHaveLength(1);
    expect(selected[0]).toMatchObject({
      source: "detection-gap", stage: "EVALUATE",
      evidenceIds: [], validationGroupKey: "persistence:counter-payload-atomicity",
    });
    expect(selected[0]?.subjectIds).toEqual([
      "scripts/history.js:2:4", "scripts/history.js:5:4",
      "scripts/history.js:7:4",
    ]);
    expect(selected[0]?.missingProof).toContain("rollback/retry");
    expect(selected[0]?.validationTest).toContain("Do not promote BUG");
    expect(deriveAuditObligations({
      ...input, sequentialCounterBeforePayload: [],
    }).some(row => row.id === "persistence:counter-before-payload-write")).toBe(false);
  });

  it("routes session cleanup source sites into one bounded deciding-proof obligation", () => {
    const src = (lineStart: number) => ({
      artifactId: "fixture:session", relativePath: "scripts/main.js",
      range: { lineStart, lineEnd: lineStart, columnStart: 5, columnEnd: 15 },
    });
    const base = {
      graph: baseGraph("PROVEN"),
      defectResolution: { resolutions: [], confirmedDefectReadyIds: [] },
      gameplayWorld: { arenas: { detected: false, isolation: { observations: [] },
        replicaProof: [] }, platformKnowledge: { claims: [] },
        surfaceDiscovery: { surfaceIds: [] } },
      gameplayClosure: closed, capabilityDelivery: [], negativeSpace: [],
      temporalRisks: [], discoveryChallenges: [], sharedResourceSignals: [],
      compoundBoundaries: [], accumulationGrowth: [],
    } as unknown as Parameters<typeof deriveAuditObligations>[0];
    const result = deriveAuditObligations({
      ...base,
      playerSessionLifecycle: {
        playerLeaveSubscriptions: 1,
        leaveIdArgumentSites: 2, directLeaveCacheDeleteSites: 1,
        resolvedLeaveHelperSites: 0, omittedPlayerSessionSourceSites: 3,
        playerSessionSourceSites: [
          { kind: "leave-id-argument", source: src(19) },
          { kind: "leave-direct-cache-delete", source: src(20) },
          { kind: "spawn-initial-flag-read", source: src(31) },
        ],
      } as NonNullable<Parameters<typeof deriveAuditObligations>[0]["playerSessionLifecycle"]>,
    });
    const selected = result.filter(row =>
      row.id === "player-session:leave-cleanup-reconnect");
    expect(selected).toHaveLength(1);
    expect(selected[0]).toMatchObject({
      source: "scenario-coverage", stage: "EVALUATE", evidenceIds: [],
      validationGroupKey: "player-session:leave-reconnect",
    });
    expect(selected[0]?.subjectIds).toEqual([
      "scripts/main.js:19:5", "scripts/main.js:20:5",
    ]);
    expect(selected[0]?.subjectIds).not.toContain("scripts/main.js:31:5");
    expect(selected[0]?.reason).toContain("3 additional session source site(s)");
    expect(selected[0]?.missingProof).toContain("last member disconnect");
    expect(selected[0]?.validationTest).toContain("never auto-admit BUG");
    expect(deriveAuditObligations(base).some(row =>
      row.id === "player-session:leave-cleanup-reconnect")).toBe(false);
    expect(deriveAuditObligations({
      ...base,
      playerSessionLifecycle: {
        playerLeaveSubscriptions: 1,
        leaveIdArgumentSites: 0, directLeaveCacheDeleteSites: 0,
        resolvedLeaveHelperSites: 0, omittedPlayerSessionSourceSites: 0,
        playerSessionSourceSites: [
          { kind: "spawn-initial-flag-read", source: src(31) },
        ],
      } as NonNullable<Parameters<typeof deriveAuditObligations>[0]["playerSessionLifecycle"]>,
    }).some(row => row.id === "player-session:leave-cleanup-reconnect"))
      .toBe(false);
    // A leave subscription with player-owned persistence still needs one
    // source-scoped investigation when the parser cannot link an ID cleanup.
    const unlinked = deriveAuditObligations({
      ...base,
      playerSessionLifecycle: {
        playerLeaveSubscriptions: 1,
        persistentPlayerStateAccesses: 2,
        leaveIdArgumentSites: 0, directLeaveCacheDeleteSites: 0,
        resolvedLeaveHelperSites: 0, omittedPlayerSessionSourceSites: 0,
        playerLeaveSubscriptionSources: [src(8)],
        omittedPlayerLeaveSubscriptionSources: 0,
        playerSessionSourceSites: [
          { kind: "spawn-initial-flag-read", source: src(31) },
        ],
      } as NonNullable<Parameters<typeof deriveAuditObligations>[0]["playerSessionLifecycle"]>,
    }).filter(row => row.id === "player-session:leave-cleanup-reconnect");
    expect(unlinked).toHaveLength(1);
    expect(unlinked[0]?.subjectIds).toEqual(["scripts/main.js:8:5"]);
    expect(unlinked[0]).toMatchObject({
      source: "scenario-coverage", stage: "EVALUATE", evidenceIds: [],
    });
    expect(unlinked[0]?.reason).toContain("No recognized playerId-bearing");
    expect(unlinked[0]?.validationTest).toContain("not a BUG");
    // The same risk applies to an authored arena even when direct Player
    // dynamic properties are absent; no unsupported BUG is admitted.
    const arenaOnly = deriveAuditObligations({
      ...base,
      gameplayWorld: {
        ...base.gameplayWorld, arenas: { ...base.gameplayWorld.arenas, detected: true },
      },
      playerSessionLifecycle: {
        playerLeaveSubscriptions: 1, persistentPlayerStateAccesses: 0,
        leaveIdArgumentSites: 0, directLeaveCacheDeleteSites: 0,
        resolvedLeaveHelperSites: 0, omittedPlayerSessionSourceSites: 0,
        playerLeaveSubscriptionSources: [src(8)], playerSessionSourceSites: [],
      } as NonNullable<Parameters<typeof deriveAuditObligations>[0]["playerSessionLifecycle"]>,
    }).filter(row => row.id === "player-session:leave-cleanup-reconnect");
    expect(arenaOnly).toHaveLength(1);
  });

  it("keeps discarded-commit source candidates as deciding-proof obligations, not bug verdicts", () => {
    const src = (lineStart: number) => ({
      artifactId: "fixture:persistence", relativePath: "scripts/transactions.ts",
      range: { lineStart, lineEnd: lineStart, columnStart: 3, columnEnd: 15 },
    });
    const input = {
      graph: baseGraph("PROVEN"),
      defectResolution: { resolutions: [], confirmedDefectReadyIds: [] },
      gameplayWorld: { arenas: { detected: false, isolation: { observations: [] },
        replicaProof: [] }, platformKnowledge: { claims: [] },
        surfaceDiscovery: { surfaceIds: [] } },
      gameplayClosure: closed, capabilityDelivery: [], negativeSpace: [],
      temporalRisks: [], discoveryChallenges: [], sharedResourceSignals: [],
      compoundBoundaries: [], accumulationGrowth: [],
      ignoredCommitBeforeFeedback: [{
        scriptId: "test", callerRegion: "function:publish", calleeName: "commitResult",
        callSource: src(6), failedReturnSource: src(2),
        laterWriteSource: src(8), laterFeedbackSource: src(7),
        proof: "SOURCE_FAILURE_PATH_AND_SUCCESS_CANDIDATE_NOT_PROVEN_BUG",
      }],
    } as unknown as Parameters<typeof deriveAuditObligations>[0];
    const obligations = deriveAuditObligations(input);
    const found = obligations.filter(row =>
      row.id.startsWith("unchecked-commit-before-feedback:"));
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      source: "detection-gap", stage: "EVALUATE", evidenceIds: [],
      componentIds: [], title: expect.stringContaining("discarded fallible commit"),
      reason: expect.stringContaining("scripts/transactions.ts:6:3"),
      missingProof: expect.stringContaining("rollback"),
    });
    expect(deriveAuditObligations({ ...input, ignoredCommitBeforeFeedback: [] })
      .some(row => row.id.startsWith("unchecked-commit-before-feedback:")))
      .toBe(false);
    const preceding = deriveAuditObligations({
      ...input,
      ignoredCommitBeforeFeedback: [{
        scriptId: "test", callerRegion: "function:finishAscent",
        calleeName: "completeGameplayObjective",
        callSource: src(9), failedReturnSource: src(2),
        precedingWriteSource: src(8), laterFeedbackSource: src(11),
        proof: "SOURCE_FAILURE_PATH_AND_SUCCESS_CANDIDATE_NOT_PROVEN_BUG",
      }],
    });
    const prior = preceding.find(row =>
      row.id.startsWith("unchecked-commit-before-feedback:"));
    expect(prior).toMatchObject({
      source: "detection-gap", stage: "EVALUATE",
      reason: expect.stringContaining("preceding state write"),
      missingProof: expect.stringContaining("rollback"),
    });
    expect(prior?.subjectIds).toContain("scripts/transactions.ts:8");
    expect(prior?.subjectIds).toContain("scripts/transactions.ts:11");
    const forwarded = deriveAuditObligations({
      ...input,
      ignoredCommitBeforeFeedback: [{
        scriptId: "test", callerRegion: "function:publish",
        calleeName: "twoHop",
        callSource: src(12),
        failedReturnSource: src(2),
        forwardingReturnSources: [src(6), src(5)],
        failurePropagationPath: ["twoHop", "oneHop", "leafCommit"],
        laterWriteSource: src(14),
        laterFeedbackSource: src(13),
        proof: "SOURCE_FAILURE_PATH_AND_SUCCESS_CANDIDATE_NOT_PROVEN_BUG",
      }],
    });
    const forwardedProof = forwarded.find(row =>
      row.id.startsWith("unchecked-commit-before-feedback:"));
    expect(forwardedProof).toMatchObject({
      source: "detection-gap", stage: "EVALUATE",
      reason: expect.stringContaining(
        "unique same-file return chain (twoHop -> oneHop -> leafCommit)"),
    });
    expect(forwardedProof?.subjectIds).toContain("scripts/transactions.ts:6");
    expect(forwardedProof?.subjectIds).toContain("scripts/transactions.ts:5");
    const grounded = deriveAuditObligations({
      ...input,
      ignoredCommitBeforeFeedback: [{
        scriptId: "test", callerRegion: "class:Round.finish",
        calleeName: "this.store.write",
        callSource: src(10), failedReturnSource: src(3),
        receiverBindingSources: [src(8)],
        laterWriteSource: src(12), laterFeedbackSource: src(11),
        proof: "SOURCE_FAILURE_PATH_AND_SUCCESS_CANDIDATE_NOT_PROVEN_BUG",
      }],
    });
    const field = grounded.find(row =>
      row.id.startsWith("unchecked-commit-before-feedback:"));
    expect(field).toMatchObject({
      source: "detection-gap", stage: "EVALUATE",
      reason: expect.stringContaining("source ownership only"),
      missingProof: expect.stringContaining("rollback"),
    });
    expect(field?.subjectIds).toContain("scripts/transactions.ts:8:3");
    expect(field?.evidenceIds).toEqual([]);

    const caught = deriveAuditObligations({
      ...input,
      ignoredCommitBeforeFeedback: [{
        scriptId: "test", callerRegion: "function:publish",
        calleeName: "commitResult", callSource: src(16),
        caughtStorageExceptionWriteSource: src(2),
        failedReturnSource: src(3),
        laterFeedbackSource: src(17), laterWriteSource: src(18),
        proof: "SOURCE_FAILURE_PATH_AND_SUCCESS_CANDIDATE_NOT_PROVEN_BUG",
      }],
    });
    const caughtProof = caught.find(row =>
      row.id.startsWith("unchecked-commit-before-feedback:"));
    expect(caughtProof).toMatchObject({
      source: "detection-gap", stage: "EVALUATE",
      evidenceIds: [],
      reason: expect.stringContaining("authored catch returning false/null"),
      missingProof: expect.stringContaining("setter can throw"),
      validationTest: expect.stringContaining("Do not promote BUG"),
    });
    expect(caughtProof?.subjectIds).toContain("scripts/transactions.ts:2");
    expect(caughtProof?.subjectIds).toContain("scripts/transactions.ts:3");

    const imported = deriveAuditObligations({
      ...input,
      ignoredCommitBeforeFeedback: [{
        scriptId: "buyer", callerRegion: "class:Buyer.purchase",
        calleeName: "this.scoreboard.setScore",
        callSource: src(19), failedReturnSource: src(3),
        directFallibleWriteSource: src(19),
        receiverBindingKind: "direct-named-esm-class",
        receiverBindingSources: [src(1), src(6)],
        laterFeedbackSource: src(20),
        proof: "SOURCE_FAILURE_PATH_AND_SUCCESS_CANDIDATE_NOT_PROVEN_BUG",
      }],
    });
    const pending = imported.find(row =>
      row.id.startsWith("unchecked-commit-before-feedback:"));
    expect(pending).toMatchObject({
      source: "detection-gap", stage: "EVALUATE", evidenceIds: [],
      validationTest: expect.stringContaining("First seek counterproof"),
      missingProof: expect.stringContaining("rollback"),
    });
    expect(pending?.validationTest).toContain("never promote source-only BUG");
    expect(pending?.subjectIds).toContain("scripts/transactions.ts:19:3");
    expect(pending?.subjectIds).toContain("scripts/transactions.ts:3");

  });

  it("derives map-specific unknown proof requirements from reviewed source facts", () => {
    const selected = "map:current";
    const intent = {
      artifactId: selected,
      evidence: [
        { id: "state:write", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/logic.js:9:1" },
        { id: "world:effect", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/logic.js:11:1" },
      ],
      unknowns: [{
        id: "unknown:mechanic", question: "What is the player's objective?",
        sourceEntryRegionId: "entry:mechanic",
        evidenceIds: ["state:write", "world:effect"],
        sourceRelations: [{
          sourceClaim: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE",
          fromStepId: "state:write", toStepId: "world:effect",
        }],
      }],
    } as any;
    const graph = {
      ...baseGraph("PROVEN"),
      reviewedSourceRelationships: [{
        unknownId: "unknown:mechanic",
        sourceEntryRegionId: "entry:mechanic",
        sourceClaim: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE",
        fromStepId: "state:write", toStepId: "world:effect",
        evidenceIds: ["state:write", "world:effect"],
      }],
      sourceFlowCandidates: [{
        id: "flow:mechanic", entryRegionId: "entry:mechanic",
        sourceTraceStatus: "SOURCE_ROOT_TRACE",
        unresolvedExecutionEdgeIds: [],
        sourceSteps: [
          { id: "state:write", kind: "state", operation: "write",
            source: { artifactId: selected } },
          { id: "world:effect", kind: "world-effect",
            source: { artifactId: selected } },
        ],
      }],
    } as any;
    const input: Parameters<typeof deriveAuditObligations>[0] = {
      graph, intent,
      sourceEffectContext: [{
        unknownId: "unknown:mechanic",
        entryRegionId: "entry:mechanic",
        effectPaths: [{
          effectId: "world:effect", evidenceStatus: "CANDIDATE_INGRESS",
          matchingIngress: [{ executionEdgeIds: [] }],
          guardStateReadIds: ["read:guard"],
          sourceLocalStateValueHandoffs: [{
            guardReadOperationId: "read:guard",
            writeOperationId: "state:write",
            origin: "SOURCE_LOCAL",
            sourceReachingProof:
              "DOMINATING_SOURCE_CFG_WRITE_NOT_RUNTIME_COMMIT",
          }],
        }],
      }] as any,
      discovery: {
        gameplayIntentUnknownIds: ["unknown:mechanic"],
        semanticUnderstandingGapPaths: [], semanticUnderstandingGaps: 0,
      } as any,
      defectResolution: {
        status: "READY_FOR_PROPOSED_BUG_SET",
        resolutions: [], confirmedDefectReadyIds: [],
        counterProofSearchRequiredIds: [],
      } as any,
      gameplayWorld: {
        arenas: { detected: false, isolation: { observations: [] }, replicaProof: [] },
        platformKnowledge: { claims: [] }, surfaceDiscovery: { surfaceIds: [] },
      } as any,
      gameplayClosure: closed, capabilityDelivery: [], negativeSpace: [],
      temporalRisks: [], discoveryChallenges: [], sharedResourceSignals: [],
      compoundBoundaries: [], accumulationGrowth: [],
    };
    const obligations = deriveAuditObligations(input);
    const obligation = obligations.find(item =>
      item.id === "uninterpreted-gameplay-intent");
    expect(obligation?.sourceProofRequirements?.[0]?.missingClaims)
      .toEqual(expect.arrayContaining([
        expect.stringContaining("state:write"),
        expect.stringContaining("world:effect"),
        expect.stringContaining("sesi pemain yang sama"),
      ]));
    expect(obligation?.sourceProofRequirements?.[0]?.sourceResolvedClaims)
      .toEqual([expect.stringContaining("read:guard")]);
    expect(obligation?.reason).toContain("Source-CFG proof already established");
    expect(obligation?.evidenceIds).toEqual(["state:write", "world:effect"]);
    expect(obligation?.subjectIds).toContain("unknown:mechanic");
    expect(obligation?.missingProof).toContain("tujuan");
    expect(obligation?.reason).toContain("remain unresolved");
    expect(obligations.some(item => item.id === "unknown:mechanic")).toBe(false);

    // Two same-unknown/same-entry source-effect slices must NOT become one
    // proven CFG handoff merely because their content is identical.
    const duplicatedEffects = deriveAuditObligations({
      ...input,
      sourceEffectContext: [
        ...input.sourceEffectContext!, ...input.sourceEffectContext!,
      ],
    }).find(item => item.id === "uninterpreted-gameplay-intent");
    expect(duplicatedEffects?.sourceProofRequirements?.[0]
      ?.sourceResolvedClaims).toBeUndefined();
    expect(duplicatedEffects?.subjectIds).toContain("unknown:mechanic");
    expect(duplicatedEffects?.missingProof).toContain("tujuan");

    // Other unknowns and other entries may share source labels but cannot
    // add to or shadow the exact current unknown's reviewed relations/effects.
    const foreignGraph = {
      ...graph,
      reviewedSourceRelationships: [
        ...graph.reviewedSourceRelationships,
        { ...graph.reviewedSourceRelationships[0]!,
          unknownId: "unknown:other" },
        { ...graph.reviewedSourceRelationships[0]!,
          sourceEntryRegionId: "entry:foreign" },
      ],
    };
    const foreign = deriveAuditObligations({
      ...input, graph: foreignGraph,
      sourceEffectContext: [
        ...input.sourceEffectContext!,
        { ...input.sourceEffectContext![0]!,
          unknownId: "unknown:other" },
        { ...input.sourceEffectContext![0]!,
          entryRegionId: "entry:foreign" },
      ],
    }).find(item => item.id === "uninterpreted-gameplay-intent");
    expect(foreign?.sourceProofRequirements?.[0]?.sourceResolvedClaims)
      .toEqual(obligation?.sourceProofRequirements?.[0]?.sourceResolvedClaims);
    expect(foreign?.sourceProofRequirements?.[0]?.sourceEvidenceIds)
      .toEqual(obligation?.sourceProofRequirements?.[0]?.sourceEvidenceIds);
    expect(foreign?.subjectIds).toEqual(obligation?.subjectIds);

    const unrooted = deriveAuditObligations({
      graph: { ...graph, sourceFlowCandidates: [{
        ...graph.sourceFlowCandidates[0],
        sourceTraceStatus: "DISCONNECTED_SOURCE_REGION",
      }] }, intent,
      discovery: { gameplayIntentUnknownIds: ["unknown:mechanic"],
        semanticUnderstandingGapPaths: [], semanticUnderstandingGaps: 0 } as any,
      defectResolution: { status: "READY_FOR_PROPOSED_BUG_SET", resolutions: [] } as any,
      gameplayWorld: {
        arenas: { detected: false, isolation: { observations: [] }, replicaProof: [] },
        platformKnowledge: { claims: [] }, surfaceDiscovery: { surfaceIds: [] },
      } as any,
      gameplayClosure: closed, capabilityDelivery: [], negativeSpace: [],
      temporalRisks: [], discoveryChallenges: [], sharedResourceSignals: [],
      compoundBoundaries: [], accumulationGrowth: [],
    }).find(item => item.id === "uninterpreted-gameplay-intent");
    expect(unrooted?.sourceProofRequirements?.[0]?.sourceEvidenceIds).toEqual([]);
    expect(unrooted?.missingProof).toContain("Buktikan satu entry source");
  });

  it("keeps first source ownership and both proof edges with ambiguous duplicate IDs", () => {
    const graph = baseGraph("DETECTION_GAP");
    graph.causalLinks.push({
      ...graph.causalLinks[0],
      status: "SUPPORTED",
      reason: "Duplicate link must never shadow the first owner.",
      evidenceIds: ["e:wrong-shadow"],
    });
    graph.scenarios.push({
      ...graph.scenarios[0], label: "wrong-shadow-label",
    });
    const gate = {
      resolutions: [{
        causalLinkId: "link:wave",
        disposition: "RUNTIME_PROOF_REQUIRED",
        runtimeReason: "One runtime value still needs proof.",
        evidenceIds: ["e:resolution"],
      }],
    } as any;
    const obligations = deriveAuditObligations({
      graph, defectResolution: gate,
      gameplayWorld: {
        surfaceDiscovery: { surfaceIds: ["runtime:entities"] },
        arenas: { detected: false, isolation: { observations: [] }, replicaProof: [] },
        platformKnowledge: { claims: [] },
      } as any,
      gameplayClosure: closed, capabilityDelivery: [], negativeSpace: [],
      temporalRisks: [], discoveryChallenges: [], sharedResourceSignals: [],
      compoundBoundaries: [], accumulationGrowth: [],
    });
    const link = obligations.find(item => item.id === "link:wave");
    expect(link?.stage).toBe("UNDERSTAND");
    expect(link?.evidenceIds).toEqual(["e:entity", "e:resolution"]);
    expect(link?.validationTest).toContain("scenario 'wave'");
    expect(link?.validationTest).not.toContain("wrong-shadow-label");
    expect(obligations.filter(item => item.id === "link:wave")).toHaveLength(1);
  });

  it("keeps runtime-blocked evidence as a non-finding obligation", () => {
    const graph = baseGraph("RUNTIME_BLOCKED");
    const gate = {
      status: "READY_FOR_PROPOSED_BUG_SET",
      contradictedCausalLinkIds: [],
      resolutions: [],
      confirmedDefectReadyIds: [],
      blockingCounterProofIds: [],
      runtimeProofRequiredIds: [],
      detectionGapIds: [],
      gameplayTranslationRequiredIds: [],
      counterProofSearchRequiredIds: [],
      issues: [],
    } as any;

    const findings =
      projectNeedValidationAuditIssues(
        graph,
        gate,
      );
    const obligations =
      deriveAuditObligations({
        graph,
        defectResolution: gate,
        gameplayWorld: {
          surfaceDiscovery: {
            surfaceIds: ["runtime:entities"],
          },
          arenas: {
            detected: false,
            isolation: {
              isolated: 0, partitionProofRequired: 0,
              sharedGlobal: 0, unknown: 0, observations: [],
            },
            replicaProof: [],
          },
          platformKnowledge: {
            claims: [],
          },
        } as any,
        gameplayClosure: closed,
        capabilityDelivery: [],
        negativeSpace: [],
        temporalRisks: [],
        discoveryChallenges: [],
        sharedResourceSignals: [],
        compoundBoundaries: [],
        accumulationGrowth: [],
      });

    expect(findings).toEqual([]);
    expect(
      obligations.some(
        (item) =>
          item.id === "link:wave" &&
          item.source === "runtime-proof",
      ),
    ).toBe(true);
  });

  it("allows NEED_VALIDATION only after defect confirmation readiness", () => {
    const graph = baseGraph("CONTRADICTED");
    // This positive fixture must own the destination as well as the runtime source.
    graph.scenarios[0].componentIds.push("objective:wave");
    graph.components.push({
      id: "objective:wave", label: "Wave objective", kind: "objective",
      technicalRole: "source objective", gameplayPurpose: "Complete the wave.",
      evidenceIds: [], usedByScenarioIds: ["scenario:wave"], orphan: false,
    });
    const gate = {
      status: "READY_FOR_PROPOSED_BUG_SET",
      contradictedCausalLinkIds: ["link:wave"],
      resolutions: [{
        causalLinkId: "link:wave",
        scenarioId: "scenario:wave",
        disposition: "CONFIRMED_DEFECT_READY",
        gameplayTrigger: "Complete the wave.",
        gameplayConsequence:
          "Wave progression can complete incorrectly.",
        expectedOutcome:
          "Enemy remains accounted until completion.",
        actualOutcome:
          "Wave accounting can complete while required enemy work remains.",
        affectedScope: "objective:wave",
        evidenceIds: ["e:entity"],
        counterProofSearch: {
          schemaVersion: 1,
          policy: "bounded-counterproof-search",
          searchedDimensions: [
            "guard",
            "scope",
            "exclusion",
          ],
          dimensionReceipts: [{
            dimension: "guard",
            scopeIds: ["objective:wave"],
            evidenceIds: ["e:entity"],
          }, {
            dimension: "scope",
            scopeIds: ["objective:wave"],
            evidenceIds: ["e:entity"],
          }, {
            dimension: "exclusion",
            scopeIds: ["objective:wave"],
            evidenceIds: ["e:entity"],
          }],
          scopeIds: ["objective:wave"],
          evidenceIds: ["e:entity"],
          exhaustiveWithinScope: true,
          conclusion: "NO_BLOCKING_PROOF",
        },
      }],
      confirmedDefectReadyIds: ["link:wave"],
      blockingCounterProofIds: [],
      runtimeProofRequiredIds: [],
      detectionGapIds: [],
      gameplayTranslationRequiredIds: [],
      counterProofSearchRequiredIds: [],
      issues: [],
    } as any;

    const findings =
      projectNeedValidationAuditIssues(
        graph,
        gate,
      );

    expect(findings).toHaveLength(1);
    expect(findings[0]?.status)
      .toBe("NEED_VALIDATION");
    expect(findings[0]?.issueType)
      .toBe("BUG");
    // Keep the resolution unchanged; removing only the target membership
    // must prevent the previously admitted NEED_VALIDATION projection.
    expect(projectNeedValidationAuditIssues({
      ...graph, scenarios: [{ ...graph.scenarios[0],
        componentIds: ["runtime:entities"] }],
    }, gate)).toEqual([]);
  });
});


describe("reusable blind-spot obligations", () => {
  const gate = {
    status: "READY_FOR_PROPOSED_BUG_SET",
    contradictedCausalLinkIds: [],
    resolutions: [],
    confirmedDefectReadyIds: [],
    blockingCounterProofIds: [],
    runtimeProofRequiredIds: [],
    detectionGapIds: [],
    gameplayTranslationRequiredIds: [],
    counterProofSearchRequiredIds: [],
    issues: [],
  } as any;

  const graph = {
    schemaVersion: 1,
    policy: "scenario-driven-causal-audit",
    scenarios: [],
    components: [],
    causalLinks: [],
    knowledgeRequirements: [],
    knowledgeReceipts: [],
    requiredInspectionGraph: {
      policy: "required-inspection-graph",
      nodes: [],
      receipts: [],
    },
  } as any;

  const baseWorld = {
    surfaceDiscovery: { surfaceIds: [] },
    arenas: {
      detected: true,
      isolation: {
        isolated: 0,
        partitionProofRequired: 0,
        sharedGlobal: 0,
        unknown: 0,
        observations: [],
      },
      replicaProof: [],
    },
    platformKnowledge: { claims: [] },
  } as any;

  const derive = (extra: any) =>
    deriveAuditObligations({
      graph: extra.graph ?? graph,
      ...(extra.intent === undefined ? {} : { intent: extra.intent }),
      defectResolution: extra.gate ?? gate,
      gameplayWorld: {
        ...baseWorld,
        ...(extra.gameplayWorld ?? {}),
      },
      gameplayClosure: extra.gameplayClosure ?? closed,
      capabilityDelivery: [],
      negativeSpace: extra.negativeSpace ?? [],
      temporalRisks: extra.temporalRisks ?? [],
      discoveryChallenges: [],
      sharedResourceSignals: extra.sharedResourceSignals ?? [],
      compoundBoundaries: [],
      accumulationGrowth: [],
      ...(extra.capabilityExposure === undefined ? {} : { capabilityExposure: extra.capabilityExposure }),
      ...(extra.replicaDivergenceIds === undefined ? {} : { replicaDivergenceIds: extra.replicaDivergenceIds }),
    });

  it("keeps exact shared-resource mutation routes and investigation questions distinct", () => {
    const operation = (id: string, surfaceId: string, executionRegionId: string, kind: string) =>
      ({ id, surfaceId, executionRegionId, operation: kind });
    const operations = [
      operation("op:write", "state:round", "writer", "write"),
      operation("op:clear", "state:round", "cleanup", "clear"),
      operation("op:read", "state:round", "reader", "read"),
      operation("op:cleanup-read", "state:round", "cleanup", "read"),
      operation("op:foreign", "state:other", "foreign", "write"),
    ];
    const ir = {
      state: { operations, authorityBindings: [] },
      execution: {
        regions: ["writer", "cleanup", "reader", "foreign", "schedule", "callback"]
          .map(id => ({ id })),
        edges: [{ id: "call:cleanup", from: "callback", to: "cleanup",
          kind: "synchronous-call", resolution: "resolved" }],
      },
      temporal: { relations: [{ id: "schedule:cleanup", from: "schedule", to: "callback",
        kind: "deferred", resolution: "resolved" }] },
    } as unknown as Parameters<typeof analyzeSharedResourceOwnership>[0];
    const result = analyzeSharedResourceOwnership(ir);
    const ids = (kind: string) => result.signals.find(signal => signal.kind === kind)?.evidenceIds;
    expect(ids("multi-writer-without-authority")).toEqual(["op:clear", "op:write"]);
    expect(ids("deferred-writer-without-generation-proof")).toEqual([
      "call:cleanup", "op:clear", "schedule:cleanup",
    ]);
    expect(ids("higher-order-shared-resource")).toEqual([
      "op:cleanup-read", "op:clear", "op:read", "op:write",
    ].sort());
    expect(result.records.find(row => row.surfaceId === "state:round")?.evidenceIds)
      .toContain("op:read");
    const obligations = derive({ sharedResourceSignals: result.signals })
      .filter(item => item.source === "shared-resource");
    expect(obligations).toHaveLength(3);
    expect(obligations.every(item => item.stage === "EVALUATE" &&
      item.validationGroupKey === "shared-resource:state:round")).toBe(true);
    expect(obligations.find(item => item.id.includes(":multi-writer:"))?.missingProof)
      .toContain("competing mutation");
    expect(obligations.find(item => item.id.includes(":deferred-writer:"))?.validationTest)
      .toContain("stale work");
    expect(obligations.find(item => item.id.includes(":higher-order:"))?.validationTest)
      .toContain("pairwise safety");
    const unrelated = analyzeSharedResourceOwnership({
      ...ir, state: { ...ir.state, operations: [
        operation("op:write", "state:round", "writer", "write"),
        operation("op:foreign", "state:other", "foreign", "write"),
      ] } as unknown as typeof ir.state,
    });
    expect(unrelated.signals).toEqual([]);
  });

  it("conserves alternate deferred routes to the same mutation without path enumeration", () => {
    type Ir = Parameters<typeof analyzeSharedResourceOwnership>[0];
    const regions = ["scheduler", "a", "b", "guarded", "writer", "dead", "foreign"];
    const call = (id: string, from: string, to: string, resolution = "resolved") =>
      ({ id, from, to, kind: "synchronous-call", resolution });
    const schedule = (id: string, to: string, guardEvidence?: string) =>
      ({ id, from: "scheduler", to, kind: "deferred", resolution: "resolved", guardEvidence });
    const edges = [
      call("call:a", "a", "writer"), call("call:b", "b", "writer"),
      call("call:cycle", "writer", "a"),
      call("call:dead", "a", "dead"),
      call("call:guarded", "guarded", "writer"),
      call("call:unresolved", "a", "foreign", "unresolved"),
    ];
    const relations = [
      schedule("schedule:a", "a"), schedule("schedule:second-a", "a"),
      schedule("schedule:b", "b"),
      schedule("schedule:guarded", "guarded", "explicit-generation-check"),
    ];
    const operations = [
      { id: "op:write", surfaceId: "state:round", executionRegionId: "writer", operation: "write" },
      { id: "op:foreign", surfaceId: "state:foreign", executionRegionId: "foreign", operation: "write" },
    ];
    const ir = {
      execution: { regions: regions.map(id => ({ id })), edges },
      temporal: { relations },
      state: { operations, authorityBindings: [] },
    } as unknown as Ir;
    const result = analyzeSharedResourceOwnership(ir);
    const signal = result.signals.find(item => item.id === "shared-resource:deferred-writer:state:round");
    expect(signal?.regionIds).toEqual(["writer"]);
    expect(signal?.evidenceIds).toEqual([
      "call:a", "call:b", "call:cycle", "op:write",
      "schedule:a", "schedule:b", "schedule:second-a",
    ]);
    expect(result.signals.some(item => item.surfaceId === "state:foreign")).toBe(false);
    expect(result.records.find(item => item.surfaceId === "state:round")?.deferredWriterRegionIds)
      .toEqual(["writer"]);
    expect(analyzeSharedResourceOwnership({
      ...ir, execution: { ...ir.execution, edges: [...ir.execution.edges].reverse() },
      temporal: { relations: [...ir.temporal.relations].reverse() },
    }).signals).toEqual(result.signals);
    const guardedOnly = analyzeSharedResourceOwnership({
      ...ir, temporal: { relations: ir.temporal.relations.filter(item =>
        item.guardEvidence === "explicit-generation-check") },
    });
    expect(guardedOnly.signals.some(item => item.kind === "deferred-writer-without-generation-proof")).toBe(false);
    const obligations = derive({ sharedResourceSignals: result.signals }).filter(item =>
      item.id === signal?.id);
    expect(obligations).toHaveLength(1);
    expect(obligations[0]?.evidenceIds).toEqual(signal?.evidenceIds);
    expect(obligations[0]?.stage).toBe("EVALUATE");
  });

  it("routes shared-resource witnesses to exact current gameplay associations without closing proof", () => {
    const resource = { id: "resource:round", kind: "resource", status: "authored", evidenceIds: ["op:write"] };
    const objective = { id: "objective:round", kind: "objective", status: "authored", evidenceIds: ["source:goal"] };
    const intent = {
      artifactId: "selected-map", nodes: [resource, objective],
      evidence: ["op:write", "source:goal"].map(id => ({
        id, origin: "source-code", scope: "selected-artifact", locator: "scripts/round.ts:2:1",
      })),
      edges: [], invariants: [], unknowns: [],
    };
    const link = {
      id: "link:resource-round", scenarioId: "scenario:round",
      fromComponentId: objective.id, toComponentId: resource.id,
      componentIds: [objective.id, resource.id], subjectIds: [objective.id, resource.id],
      evidenceIds: ["op:write"], intentEdgeKind: "participates-in",
      status: "DETECTION_GAP", knowledgeRequirementIds: [],
      impactPathComponentIds: [], impactPathEvidenceIds: [], dimensionEvidence: {},
      reason: "Source association only",
    };
    const scenario = {
      id: link.scenarioId, label: "round", componentIds: link.componentIds, causalLinkIds: [link.id],
      sourceSubjectIds: [objective.id], requiredKnowledgeIds: [], composedScenarioIds: [],
    };
    const candidate = { ...graph, scenarios: [scenario],
      components: [resource, objective], causalLinks: [link] };
    const signal = { id: "shared-resource:multi-writer:state:round",
      kind: "multi-writer-without-authority", surfaceId: "state:round",
      regionIds: ["writer", "cleanup"], evidenceIds: ["op:write", "op:clear"],
      reason: "Competing source mutations" };
    const obligation = (g = candidate, i = intent, s = signal) =>
      derive({ graph: g, intent: i, sharedResourceSignals: [s] })
        .find(item => item.id === signal.id);
    const matched = obligation();
    expect(matched?.subjectIds).toEqual(["objective:round", "resource:round", "state:round"]);
    expect(matched?.componentIds).toEqual(["cleanup", "objective:round", "resource:round", "writer"]);
    expect(matched?.stage).toBe("EVALUATE");
    expect(matched?.evidenceIds).toEqual(["op:clear", "op:write"]);
    expect(matched?.missingProof).toContain("player consequence");
    for (const [g, i, s] of [
      [candidate, intent, { ...signal, evidenceIds: ["op:other"] }],
      [{ ...candidate, causalLinks: [{ ...link, evidenceIds: ["source:goal"] }] }, intent, signal],
      [{ ...candidate, causalLinks: [{ ...link, intentEdgeKind: undefined }] }, intent, signal],
      [{ ...candidate, components: [{ ...resource, evidenceIds: ["source:goal"] }, objective] }, intent, signal],
      [{ ...candidate, scenarios: [{ ...scenario, causalLinkIds: [] }] }, intent, signal],
      [{ ...candidate, causalLinks: [link, { ...link }] }, intent, signal],
      [{ ...candidate, components: [...candidate.components, { ...objective }] }, intent, signal],
      [candidate, { ...intent, evidence: [...intent.evidence,
        { ...intent.evidence[0]!, scope: "external-reference" }] }, signal],
      [candidate, { ...intent, evidence: intent.evidence.map(item =>
        item.id === "op:write" ? { ...item, origin: "game-design-spec" } : item) }, signal],
    ] as const) {
      const pending = obligation(g as typeof candidate, i as typeof intent, s as typeof signal);
      expect(pending?.subjectIds).toEqual(["state:round"]);
      expect(pending?.missingProof).toContain("Resolve the resource-to-gameplay association");
      expect(pending?.stage).toBe("EVALUATE");
    }
  });

  it("reuses a resource-starting impact path as an outcome investigation anchor only", () => {
    const resource = { id: "resource:round", kind: "resource", status: "authored", evidenceIds: ["op:write"] };
    const mechanic = { id: "mechanic:round", kind: "mechanic", status: "authored", evidenceIds: ["source:mechanic"] };
    const outcome = { id: "outcome:round", kind: "outcome", status: "authored", evidenceIds: ["design:goal"] };
    const intent = {
      artifactId: "selected-map", nodes: [resource, mechanic, outcome],
      evidence: [
        ...["op:write", "source:mechanic"].map(id => ({
          id, origin: "source-code", scope: "selected-artifact", locator: "scripts/round.ts:2:1",
        })),
        { id: "design:goal", origin: "game-design-spec", scope: "selected-artifact",
          designStatus: "approved", locator: "design/gameplay.json#/outcomes/round" },
      ], edges: [], invariants: [], unknowns: [],
    };
    const link = {
      id: "link:resource-round", scenarioId: "scenario:round",
      fromComponentId: resource.id, toComponentId: mechanic.id,
      componentIds: [resource.id, mechanic.id], subjectIds: [resource.id, mechanic.id],
      evidenceIds: ["op:write"], intentEdgeKind: "produces", status: "PROVEN",
      knowledgeRequirementIds: [], dimensionEvidence: {},
      impactPathComponentIds: [resource.id, mechanic.id, outcome.id],
      impactPathEvidenceIds: ["op:write", "source:mechanic", "design:goal"],
      reason: "Source path to approved outcome, not execution",
    };
    const scenario = {
      id: link.scenarioId, label: "round",
      componentIds: [resource.id, mechanic.id, outcome.id], causalLinkIds: [link.id],
      sourceSubjectIds: [mechanic.id], requiredKnowledgeIds: [], composedScenarioIds: [],
    };
    const candidate = { ...graph, scenarios: [scenario],
      components: [resource, mechanic, outcome], causalLinks: [link] };
    const signal = { id: "shared-resource:multi-writer:state:round",
      kind: "multi-writer-without-authority", surfaceId: "state:round",
      regionIds: ["writer", "cleanup"], evidenceIds: ["op:write", "op:clear"],
      reason: "Competing source mutations" };
    const obligation = (g = candidate, i = intent) => derive({
      graph: g, intent: i, sharedResourceSignals: [signal],
    }).find(item => item.id === signal.id);
    const result = obligation();
    expect(result?.subjectIds).toEqual([mechanic.id, outcome.id, resource.id, signal.surfaceId].sort());
    expect(result?.stage).toBe("EVALUATE");
    expect(result?.evidenceIds).toEqual(["op:clear", "op:write"]);
    expect(result?.missingProof).toContain("player consequence");

    // A direct source edge can lead to an independently approved terminal
    // whose own evidence is design-only, without an intermediate mechanic.
    const direct = { ...link, toComponentId: outcome.id,
      componentIds: [resource.id, outcome.id], subjectIds: [resource.id, outcome.id],
      impactPathComponentIds: [resource.id, outcome.id],
      impactPathEvidenceIds: ["op:write", "design:goal"] };
    const directGraph = { ...candidate, causalLinks: [direct],
      scenarios: [{ ...scenario, componentIds: direct.componentIds, sourceSubjectIds: [outcome.id] }],
      components: [resource, outcome] };
    const directIntent = { ...intent, nodes: [resource, outcome] };
    const directResult = obligation(directGraph, directIntent);
    expect(directResult?.subjectIds).toEqual([outcome.id, resource.id, signal.surfaceId].sort());
    expect(directResult?.stage).toBe("EVALUATE");
    expect(directResult?.evidenceIds).toEqual(["op:clear", "op:write"]);
    expect(directResult?.missingProof).toContain("player consequence");
    for (const invalid of [
      { ...direct, status: "DETECTION_GAP" },
      { ...direct, fromComponentId: outcome.id, toComponentId: resource.id },
      { ...direct, intentEdgeKind: "participates-in" },
      { ...direct, intentEdgeKind: "located-in" },
      { ...direct, intentEdgeKind: "excludes" },
      { ...direct, impactPathComponentIds: [], impactPathEvidenceIds: [] },
      { ...direct, impactPathEvidenceIds: ["source:mechanic", "design:goal"] },
    ]) {
      const pending = obligation({ ...directGraph, causalLinks: [invalid] }, directIntent);
      expect(pending?.subjectIds).toEqual([signal.surfaceId]);
      expect(pending?.stage).toBe("EVALUATE");
    }
    // A second exact resource witness may share the same causal link but
    // must not borrow the first witness's terminal path. Keep the ordinary
    // source association and preserve both independent EVALUATE obligations.
    const otherWitness = "op:other-write";
    const multiResource = { ...resource, evidenceIds: ["op:write", otherWitness] };
    const multiLink = { ...link, evidenceIds: [otherWitness, "op:write"] };
    const multiIntent = { ...intent, nodes: [multiResource, mechanic, outcome],
      evidence: [...intent.evidence, { ...intent.evidence[0]!, id: otherWitness }] };
    const multiGraph = { ...candidate, components: [multiResource, mechanic, outcome],
      causalLinks: [multiLink] };
    const otherSignal = { ...signal, id: "shared-resource:deferred-writer:state:round",
      kind: "deferred-writer-without-generation-proof", evidenceIds: [otherWitness] };
    const multi = derive({ graph: multiGraph, intent: multiIntent,
      sharedResourceSignals: [signal, otherSignal] });
    expect(multi.find(item => item.id === signal.id)?.subjectIds)
      .toEqual([mechanic.id, outcome.id, resource.id, signal.surfaceId].sort());
    const other = multi.find(item => item.id === otherSignal.id);
    expect(other?.subjectIds).toEqual([mechanic.id, resource.id, signal.surfaceId].sort());
    expect(other?.evidenceIds).toEqual([otherWitness]);
    expect(other?.stage).toBe("EVALUATE");
    expect(derive({ graph: multiGraph, intent: multiIntent, sharedResourceSignals: [otherSignal] })
      .find(item => item.id === otherSignal.id)?.subjectIds)
      .toEqual([mechanic.id, resource.id, signal.surfaceId].sort());

    const draft = { ...directIntent, evidence: directIntent.evidence.map(item =>
      item.id === "design:goal" ? { ...item, designStatus: "draft" } : item) };
    expect(obligation(directGraph, draft)?.subjectIds).toEqual([signal.surfaceId]);

    const invalidLinks = [
      { ...link, status: "DETECTION_GAP" },
      { ...link, intentEdgeKind: "excludes" },
      { ...link, impactPathComponentIds: [mechanic.id, resource.id, outcome.id] },
      { ...link, impactPathEvidenceIds: ["source:mechanic", "design:goal"] },
      { ...link, impactPathComponentIds: [resource.id, mechanic.id, "state:foreign", outcome.id] },
    ];
    for (const invalid of invalidLinks) {
      const pending = obligation({ ...candidate, causalLinks: [invalid] });
      expect(pending?.subjectIds).toEqual([mechanic.id, resource.id, signal.surfaceId].sort());
      expect(pending?.stage).toBe("EVALUATE");
    }
    for (const changed of [
      { ...intent, evidence: intent.evidence.map(item =>
        item.id === "design:goal" ? { ...item, designStatus: "draft" } : item) },
      { ...intent, evidence: intent.evidence.map(item =>
        item.id === "design:goal" ? { ...item, locator: "scripts/round.ts:2:1" } : item) },
      { ...intent, evidence: [...intent.evidence, { ...intent.evidence[2]! }] },
    ]) {
      expect(obligation(candidate, changed)?.subjectIds)
        .toEqual([mechanic.id, resource.id, signal.surfaceId].sort());
    }
  });

  it("preserves the earliest causal blocker when graph and resolution share an ID", () => {
    const linkGraph = baseGraph("DETECTION_GAP");
    const obligations = derive({
      graph: linkGraph,
      gate: {
        ...gate,
        resolutions: [{
          causalLinkId: "link:wave",
          disposition: "DETECTION_GAP",
          detectionGapReason: "Parser cannot yet resolve the scoped transition.",
          missingCapability: "exact-source-transition",
          evidenceIds: ["e:extra-resolution"],
        }],
      },
    });
    const matching = obligations.filter((item) => item.id === "link:wave");
    expect(matching).toHaveLength(1);
    expect(matching[0]?.stage).toBe("UNDERSTAND");
    expect(matching[0]?.source).toBe("detection-gap");
    expect(matching[0]?.evidenceIds).toEqual(["e:entity", "e:extra-resolution"]);
    expect(matching[0]?.missingProof).toContain("Analysis capability: exact-source-transition");
    expect(matching[0]?.missingProof).toContain("Selected-artifact semantic evidence");
    expect(matching[0]?.reason).toContain("Parser cannot yet resolve");
  });

  it("surfaces incomplete replica proof instead of inheriting baseline safety", () => {
    const obligations = derive({
      gameplayWorld: {
        ...baseWorld,
        arenas: {
          ...baseWorld.arenas,
          replicaProof: [{
            arenaId: "arena:6",
            status: "no-proof",
            mismatchCount: 0,
            unresolvedBlocks: 1,
            evidenceIds: ["world:a6"],
          }],
        },
      },
    });

    expect(
      obligations.some(
        (item) =>
          item.id ===
          "replica-proof-incomplete:arena:6" &&
          item.source === "detection-gap",
      ),
    ).toBe(true);
  });

  it("preserves unclassified replica divergence as FORMALIZE evidence debt", () => {
    const id = "replica-delta:arena:4";
    const replica = derive({
      gate: { ...gate, status: "BLOCKED" },
      gameplayWorld: {
        ...baseWorld,
        arenas: { ...baseWorld.arenas, detected: false },
      },
      replicaDivergenceIds: [id],
    }).filter((item: any) => item.id === id);

    expect(replica).toHaveLength(1);
    expect(replica[0]).toMatchObject({
      source: "replica-divergence",
      stage: "FORMALIZE",
      validationGroupKey: "full-map-replica:" + id,
      evidenceIds: [id],
    });
    expect(replica[0]?.missingProof).toContain("Grounded evidence");
    expect(replica[0]?.validationTest).toContain(
      "Promote only a grounded gameplay consequence",
    );
  });

  it("forces proof for non-isolated arena resources", () => {
    const obligations = derive({
      gameplayWorld: {
        ...baseWorld,
        arenas: {
          ...baseWorld.arenas,
          isolation: {
            isolated: 0,
            partitionProofRequired: 1,
            sharedGlobal: 0,
            unknown: 0,
            observations: [{
              scriptId: "game",
              region: "arena:start",
              key: "shared_cinematic",
              status:
                "partition-proof-required",
            }],
          },
        },
      },
    });

    expect(
      obligations.some(
        (item) =>
          item.source === "shared-resource" &&
          item.id.includes("shared_cinematic"),
      ),
    ).toBe(true);
  });

  it("keeps unauthorized developer capability open until player reachability is proven", () => {
    const obligations = derive({
      capabilityExposure: {
        exposures: [{
          capabilityId:
            "developer-tool:skip",
          capabilityLabel:
            "Developer level skip",
          status: "potentially-exposed",
          prerequisiteReachability: "unknown",
          impact: "progression",
          reasons: [
            "Authorization is missing.",
          ],
          evidenceIds: ["scripts/dev.ts"],
        }],
        exposed: 0,
        potentiallyExposed: 1,
        releaseBlocking: 1,
        unresolved: 0,
      },
    });

    expect(
      obligations.some(
        (item) =>
          item.id ===
          "capability-reachability:developer-tool:skip" &&
          item.source === "detection-gap",
      ),
    ).toBe(true);
  });

  it("does not hide missing, duplicate or unevidenced Knowledge receipts", () => {
    const required = {
      id: "knowledge:wave:state",
      scenarioId: "scenario:wave", domain: "state-flow",
      reason: "Wave state ownership must be proven",
      capabilityIds: ["state-flow"], dependsOnRequirementIds: [],
      subjectIds: ["objective:wave"], componentIds: ["runtime:entities"],
    };
    const receipt = {
      requirementId: required.id,
      scenarioId: required.scenarioId,
      domain: required.domain,
      status: "SATISFIED",
      evidenceIds: ["e:knowledge"],
      knowledgeIds: ["fact:state-flow"],
      capabilityIdsUsed: ["state-flow"],
      subjectIds: required.subjectIds,
      componentIds: required.componentIds,
      reason: "Source grounded.",
    };
    for (const { requirements, receipts } of [
      { requirements: [required], receipts: [] },
      { requirements: [required], receipts: [{ ...receipt, evidenceIds: [] }] },
      { requirements: [required], receipts: [receipt, { ...receipt }] },
      { requirements: [required], receipts: [receipt, { ...receipt, scenarioId: "scenario:foreign" }] },
      { requirements: [required], receipts: [receipt, { ...receipt, domain: "chunk-simulation" }] },
      { requirements: [required, { ...required }], receipts: [receipt] },
      { requirements: [required, { ...required, scenarioId: "scenario:other" }],
        receipts: [receipt] },
    ]) {
      const changedGraph = {
        ...baseGraph("PROVEN"),
        knowledgeRequirements: requirements,
        knowledgeReceipts: receipts,
      };
      const obligations = deriveAuditObligations({
        graph: changedGraph,
        defectResolution: {
          status: "READY_FOR_PROPOSED_BUG_SET",
          resolutions: [], confirmedDefectReadyIds: [],
          runtimeProofRequiredIds: [], detectionGapIds: [],
          gameplayTranslationRequiredIds: [], counterProofSearchRequiredIds: [],
        } as any,
        gameplayWorld: {
          arenas: { detected: false, isolation: { observations: [] }, replicaProof: [] },
          platformKnowledge: { claims: [] }, surfaceDiscovery: { surfaceIds: [] },
        } as any,
        gameplayClosure: closed,
        capabilityDelivery: [], negativeSpace: [], temporalRisks: [],
        discoveryChallenges: [], sharedResourceSignals: [], compoundBoundaries: [],
        accumulationGrowth: [],
      });
      const pending = obligations.filter(o =>
        o.id === "knowledge-gap:" + required.id);
      expect(pending).toHaveLength(1);
      if (requirements.length > 1 || receipts.length > 1) {
        // Ambiguous owner or receipt IDs may not supply proof evidence.
        expect(pending[0]?.evidenceIds).toEqual([]);
      }
    }
  });

  it("keeps orphaned Knowledge receipts visible without promoting detached evidence", () => {
    const orphan = {
      requirementId: "knowledge:unowned:state",
      scenarioId: "scenario:other",
      domain: "state-flow",
      status: "SATISFIED",
      evidenceIds: ["e:detached"],
      knowledgeIds: ["knowledge:unowned"],
      capabilityIdsUsed: ["state-flow"],
      subjectIds: ["objective:unowned"],
      componentIds: ["runtime:entities"],
      reason: "Detached evidence must not prove another scenario.",
    };
    for (const status of ["SATISFIED", "MISSING_REQUIRED_KNOWLEDGE"] as const) {
      const obligations = derive({
        graph: {
          ...graph,
          knowledgeReceipts: [{ ...orphan, status }],
        },
      });
      const orphanObligations = obligations.filter((item) =>
        item.id === "knowledge-gap:" + orphan.requirementId);
      expect(orphanObligations).toHaveLength(1);
      expect(orphanObligations[0]?.stage).toBe("FORMALIZE");
      expect(orphanObligations[0]?.evidenceIds).toEqual([]);
      expect(orphanObligations[0]?.reason).toContain(
        "no matching requirement owner",
      );
    }
  });

  it("keeps missing scenario knowledge as an audit obligation, not a bug", () => {
    const unresolvedGraph = {
      ...graph,
      scenarios: [{
        id: "scenario:wave", label: "wave", gameplayStage: "PROGRESSION",
        purpose: "Complete the wave.", sourceSubjectIds: ["objective:wave"],
        componentIds: ["runtime:entities"], causalLinkIds: [],
        playerCounts: [1], requiredKnowledgeIds: ["knowledge:wave:chunk"],
        composedScenarioIds: [],
      }],
      knowledgeRequirements: [{
        id: "knowledge:wave:chunk", scenarioId: "scenario:wave",
        domain: "chunk-simulation", reason: "Chunk evidence is required.",
        capabilityIds: ["chunk-lifecycle-integrity"],
        dependsOnRequirementIds: [], subjectIds: ["objective:wave"],
        componentIds: ["runtime:entities"],
      }],
      knowledgeReceipts: [{
        requirementId: "knowledge:wave:chunk", scenarioId: "scenario:wave",
        domain: "chunk-simulation", status: "MISSING_REQUIRED_KNOWLEDGE",
        evidenceIds: [], knowledgeIds: [],
        capabilityIdsUsed: ["chunk-lifecycle-integrity"],
        subjectIds: ["objective:wave"], componentIds: ["runtime:entities"],
        reason: "No decisive chunk simulation evidence.",
      }],
    };
    const obligations = derive({ graph: unresolvedGraph });
    expect(obligations).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "knowledge-gap:knowledge:wave:chunk",
        source: "knowledge-gap",
        stage: "PROVE",
      }),
    ]));
    expect(projectNeedValidationAuditIssues(unresolvedGraph, gate)).toEqual([]);
  });

  it("preserves lifecycle asymmetry and high temporal risk as distinct obligations", () => {
    const obligations = derive({
      negativeSpace: [{
        id: "negative-space:entry-without-exit:state:round",
        kind: "entry-without-exit",
        subjectId: "state:round",
        evidenceIds: ["state:enter"],
        reason: "Reachable state lacks a grounded exit.",
      }],
      temporalRisks: [{
        leftSystem: "callback:reward", rightSystem: "arena:cleanup",
        factors: ["async", "cleanup"], priority: "high",
        windows: ["before", "overlap", "after"],
      }],
    });
    expect(obligations).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "negative-space:entry-without-exit:state:round",
        source: "negative-space", stage: "EVALUATE",
      }),
      expect.objectContaining({
        id: "temporal-risk:callback:reward:arena:cleanup",
        source: "temporal-risk", stage: "EVALUATE",
      }),
    ]));
    expect(projectNeedValidationAuditIssues(graph, gate)).toEqual([]);
  });

  it("orders model-facing obligations by canonical audit stage, not alphabetic stage names", () => {
    const obligations = derive({
      negativeSpace: [{
        id: "negative-space:round-without-exit",
        kind: "entry-without-exit",
        subjectId: "state:round",
        evidenceIds: ["state:enter"],
        reason: "Missing confirmed exit path.",
      }],
      gameplayClosure: {
        ...closed,
        status: "PARTIAL",
        stateModelComplete: false,
      },
      gameplayWorld: {
        ...baseWorld,
        arenas: {
          ...baseWorld.arenas,
          replicaProof: [{
            arenaId: "arena:second",
            status: "no-proof",
            mismatchCount: 0,
            evidenceIds: ["world:arena-second"],
          }],
        },
      },
    });
    const stageOrder = obligations.map(item => item.stage);
    const distinctStages = [...new Set(stageOrder)];
    expect(distinctStages).toEqual([
      "UNDERSTAND", "FORMALIZE", "EVALUATE",
    ]);
    expect(stageOrder).not.toEqual(
      [...stageOrder].sort((a, b) => a.localeCompare(b)),
    );
  });

  it("retains unaccounted surfaces and incomplete closure as obligations", () => {
    const obligations = derive({
      gameplayClosure: {
        ...closed,
        status: "OPEN",
        surfaces: [{
          id: "runtime:arena-capacity", label: "Arena capacity",
          kind: "runtime-domain", status: "unknown", material: true,
          reason: "Concurrent capacity is unresolved.",
          evidenceIds: ["capacity:source"], boundaries: [],
        }],
        unaccountedSurfaceIds: ["mechanic:teleport"],
        unknownSurfaceIds: ["runtime:arena-capacity"],
        stateModelComplete: false, boundariesExtracted: false,
      },
    });
    const ids = obligations.map(item => item.id);
    expect(ids).toEqual(expect.arrayContaining([
      "closure-surface:runtime:arena-capacity",
      "unaccounted-surface:mechanic:teleport",
      "closure-gap:state-model",
      "closure-gap:boundaries",
    ]));
    expect(projectNeedValidationAuditIssues(graph, gate)).toEqual([]);
  });

});
