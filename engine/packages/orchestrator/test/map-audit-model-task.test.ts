import { describe, expect, it } from "vitest";
import { buildGameplayAuditScenarioPreset } from
  "../../diagnostic-reasoning/src/gameplay-audit-scenario-preset.js";
import {
  admitReviewedUnknownSourceRelations,
  type GameplayIntentModel,
} from "../../../packages/gameplay-intent/src/index.js";
import {
  projectReviewedSourceRelationships,
} from "../src/inspection/gameplay-scenario-compiler.js";
import type { MandatoryAuditCheckpointReceipt } from "../src/inspection/mandatory-audit-procedure.js";
import {
  deriveAuditModelKnowledgeLookup,
  deriveAuditModelTaskPackets,
  planAuditModelInvestigationBatches,
  planAuditIssueFirstFocus,
  type AuditModelTaskPacket,
  reviewAuditModelSourceInterpretation,
  selectCheckpointIntentSubjects,
} from "../src/map-audit-model-task.js";
import type { AuditObligation } from "../src/map-audit-obligations.js";
import { summarizeAuditSourceFailurePaths } from "../src/reporting/map-audit-model-handoff.js";
import {
  applySelectedMapAuditModelResponses,
  type SelectedMapAuditRun,
} from "../src/map-audit-pipeline.js";
import {
  prepareSourceBoundAuditEvidence,
  sourceBoundAuditEvidence,
  sourceBoundAuditEvidenceIds,
} from "../src/map-audit-proof-saturation.js";
import type {
  GameplayScenarioGraph,
} from "../src/inspection/gameplay-scenario-model.js";
import {
  automaticCounterProofSearch,
  type GameplayDefectResolutionGate,
} from "../src/inspection/gameplay-defect-resolution.js";
import {
  compileDeveloperPracticeReferenceContext,
  type DeveloperPracticeReferenceData,
} from "../src/workflow/resource-context.js";

describe("source-scoped UNDERSTAND checkpoint navigation", () => {
  const path = "behavior_packs/arena/scripts/round.ts";
  const intent: GameplayIntentModel = {
    schemaVersion: 1,
    id: "intent:selected",
    artifactId: "selected",
    evidence: [{
      id: "ev:phase", origin: "source-code", scope: "selected-artifact",
      locator: path + ":13:3", summary: "Authored round phase",
    }, {
      id: "ev:state", origin: "source-code", scope: "selected-artifact",
      locator: path + ":14:3", summary: "Dynamic property state",
    }, {
      id: "ev:actor", origin: "source-code", scope: "selected-artifact",
      locator: "behavior_packs/arena/scripts/actor.ts:6:2",
      summary: "Authored arena actor",
    }, {
      id: "ev:external", origin: "historical-diff", scope: "external-reference",
      locator: "previous-map/round.ts:1", summary: "Older map",
    }],
    nodes: [{
      id: "phase:ready", kind: "phase", label: "Active round",
      status: "authored", evidenceIds: ["ev:phase"],
    }, {
      id: "state:round", kind: "state", label: "Round persistent state",
      status: "authored", evidenceIds: ["ev:state"],
    }, {
      id: "actor:keeper", kind: "actor", label: "Arena keeper",
      status: "inferred", evidenceIds: ["ev:actor"],
    }, {
      id: "phase:old", kind: "phase", label: "Old round state",
      status: "authored", evidenceIds: ["ev:external"],
    }, {
      id: "phase:guess", kind: "phase", label: "Imagined round",
      status: "hypothesis", evidenceIds: ["ev:phase"],
    }],
    edges: [], invariants: [],
    unknowns: [{
      id: "unknown:state-owner", question: "Who owns round state?",
      blockedSubjectIds: ["state:round"], evidenceIds: ["ev:state"],
    }],
  };
  const checkpoint = (
    id: string,
    evidenceIds: readonly string[] = [],
    block: MandatoryAuditCheckpointReceipt["block"] = "UNDERSTAND",
    blocksPublication = true,
  ): MandatoryAuditCheckpointReceipt => ({
    id, block, label: "Scoped blocker", status: "OPEN",
    reasonCode: "OBLIGATION_INCOMPLETE", blocksPublication,
    evidenceIds, outputIds: [], obligations: [],
    reason: "Missing source-grounded interpretation",
  });

  it("routes A3-A6 only through selected-source subject kinds, with explicit provenance", () => {
    expect(selectCheckpointIntentSubjects(checkpoint("A3"), intent)).toEqual({
      subjectIds: ["phase:ready"],
      basis: "SOURCE_ROLE_CANDIDATE",
      omittedCandidates: 0,
    });
    const a4 = selectCheckpointIntentSubjects(checkpoint("A4"), intent);
    expect(a4.subjectIds).toEqual(["state:round"]);
    expect(a4.basis).toBe("SOURCE_ROLE_CANDIDATE");
    expect(selectCheckpointIntentSubjects(checkpoint("A5"), intent)
      .subjectIds).toEqual(["state:round", "actor:keeper"]);
    expect(selectCheckpointIntentSubjects(
      checkpoint("A4", ["ev:state"]), intent,
    ).basis).toBe("CHECKPOINT_EVIDENCE_LINK");
  });

  it("prioritizes open obligations over completed siblings and retains exact selected-source context", () => {
    const completed = Array.from({ length: 5 }, (_, i) => ({
      id: "state:completed:" + i, kind: "state" as const,
      label: "Completed state " + i, status: "authored" as const,
      evidenceIds: ["ev:phase"],
    }));
    const model: GameplayIntentModel = { ...intent, nodes: [...completed, ...intent.nodes] };
    const open = {
      ...checkpoint("A4", ["ev:phase", "ev:state"]),
      obligations: [{
        id: "completed", required: true, satisfied: true,
        evidenceIds: ["ev:phase"], reason: "Completed sibling",
      }, {
        id: "open", required: true, satisfied: false,
        evidenceIds: ["state:round"], reason: "Unresolved state owner",
      }],
    };
    expect(selectCheckpointIntentSubjects(open, model)).toEqual({
      subjectIds: ["state:round"], basis: "CHECKPOINT_EVIDENCE_LINK", omittedCandidates: 0,
    });
    const packets = deriveAuditModelTaskPackets({
      admission: { firstBlockingStage: "UNDERSTAND" } as any,
      procedure: { checkpoints: [open] } as any,
      graph: { causalLinks: [], knowledgeRequirements: [] } as any,
      defectResolution: {} as any, world: {} as any,
      auditRevision: "revision:understand", intent: model,
    });
    expect(packets).toHaveLength(1);
    expect(packets[0]).toMatchObject({
      subjectIds: ["state:round"],
      evidenceIds: ["ev:state", "state:round"],
      evidenceContext: [expect.objectContaining({ id: "ev:state", locator: path + ":14:3" })],
      unresolvedEvidenceIds: ["state:round"],
      unresolvedObligationIds: ["open"],
    });
    expect(open.evidenceIds).toEqual(["ev:phase", "ev:state"]);
    expect(open.obligations[0]?.satisfied).toBe(true);
  });

  it("routes exact progression edge identities only when source-grounded", () => {
    const model: GameplayIntentModel = {
      ...intent,
      edges: [{
        id: "edge:progression", from: "phase:ready", to: "state:round",
        kind: "transitions-to", status: "authored", evidenceIds: ["ev:phase"],
      }, {
        id: "edge:old", from: "phase:ready", to: "state:round",
        kind: "transitions-to", status: "authored", evidenceIds: ["ev:external"],
      }],
    };
    expect(selectCheckpointIntentSubjects(checkpoint("A6", ["edge:progression"]), model))
      .toMatchObject({ subjectIds: ["phase:ready"], basis: "CHECKPOINT_EVIDENCE_LINK" });
    expect(selectCheckpointIntentSubjects(checkpoint("A7", ["edge:old"]), model).subjectIds)
      .toEqual([]);
  });

  it("routes A7 only through exact source/unknown proof, never the full map", () => {
    expect(selectCheckpointIntentSubjects(checkpoint("A7"), intent)
      .subjectIds).toEqual([]);
    expect(selectCheckpointIntentSubjects(
      checkpoint("A7", ["unknown:state-owner"]), intent,
    )).toMatchObject({
      subjectIds: ["state:round"],
      basis: "CHECKPOINT_EVIDENCE_LINK",
    });
    expect(selectCheckpointIntentSubjects(
      checkpoint("A4", [], "DISCOVERY"), intent,
    ).subjectIds).toEqual([]);
    expect(selectCheckpointIntentSubjects(
      checkpoint("A4", [], "UNDERSTAND", false), intent,
    ).subjectIds).toEqual([]);
  });

  it("does not route a checkpoint through an ambiguous source or subject ID", () => {
    const state = intent.nodes.find(node => node.id === "state:round")!;
    const evidence = intent.evidence.find(item => item.id === "ev:state")!;
    for (const ambiguous of [
      { ...intent, nodes: [...intent.nodes, { ...state }] },
      { ...intent, evidence: [...intent.evidence, { ...evidence }] },
    ]) {
      expect(selectCheckpointIntentSubjects(
        checkpoint("A7", ["ev:state", "state:round"]), ambiguous,
      ).subjectIds).toEqual([]);
      expect(deriveAuditModelKnowledgeLookup(
        ambiguous, "Resolve persistent round state ownership", ["state:round"],
      )?.grounding).toBe("GOAL_ONLY");
    }
  });

  it("passes a checkpoint source candidate to typed IR-based developer retrieval", () => {
    const selection = selectCheckpointIntentSubjects(
      checkpoint("A4"), intent,
    );
    const lookup = deriveAuditModelKnowledgeLookup(
      intent, "Resolve persistent round state ownership", selection.subjectIds,
    );
    expect(lookup?.grounding).toBe("SELECTED_ARTIFACT");
    expect(lookup?.sourceEvidenceIds).toContain("ev:state");
    const data = {
      authority: "REFERENCE" as const,
      usagePolicy: "CONTEXT_HINT_ONLY_NOT_GAME_DESIGN_OR_DEFECT_PROOF" as const,
      sourceSnapshot: { archiveSha256: "a".repeat(64) },
      sourceFiles: [{
        id: "src.bedrock-data-persistence",
        path: "skills/bedrock-data-persistence/SKILL.md",
        sha256: "b".repeat(64),
        auditUsage: "INTERPRETATION_CANDIDATE",
        methodology: {
          applicability: "MAP_SOURCE_INTERPRETATION" as const,
          sourceSections: ["1. Source meaning", "2. Counterexample"],
          objective: "Identify the actual selected-map state owner.",
          investigationSteps: [
            "Inspect the exact selected source.",
            "Compare its intended behavior with an alternative explanation.",
          ],
          disconfirmingCase: "An intentional world-scope state key may be valid.",
          proofBoundary: "EXTERNAL_DEVELOPER_METHOD_NOT_SELECTED_MAP_BEHAVIOR_PROOF" as const,
        },
      }],
      patterns: [{
        id: "developer.hint.persistence.state-ownership",
        sourceId: "src.bedrock-data-persistence",
        kind: "IMPLEMENTATION_PATTERN", status: "SOURCE_REVIEWED",
        domains: ["state", "persistence"],
        sourceSignals: ["getDynamicProperty"],
        question: "Who owns the selected-map state?",
        candidateRelations: ["read/state-owner"],
        negativeControl: "An intentional world-scope key may be correct.",
        versionApplicability: "NOT_EVALUATED",
        prohibits: "Do not infer broken persistence from a read call.",
      }],
    };
    const ir = {
      schemaVersion: 1 as const,
      execution: { regions: [], edges: [] },
      state: {
        surfaces: [{
          id: "surface:round",
          ref: { kind: "dynamic-property" as const, key: "round" },
        }],
        operations: [{
          id: "state-op:round",
          executionRegionId: "exec:read",
          surfaceId: "surface:round",
          operation: "read" as const,
          source: { artifactId: "selected", relativePath: path,
            range: { lineStart: 14, lineEnd: 14,
              columnStart: 3, columnEnd: 16 } },
        }],
        authorityBindings: [],
      },
      temporal: { relations: [] },
    };
    const guidance = compileDeveloperPracticeReferenceContext({
      data, selectedArtifactId: "selected",
      semanticIr: ir,
      domains: ["state", "persistence"],
      ...(lookup?.sourceLocators === undefined ? {} : { sourceLocators: lookup.sourceLocators }),
    });
    expect(guidance?.items.map(item => item.patternId)).toEqual([
      "developer.hint.persistence.state-ownership",
    ]);
    expect(guidance?.items[0]?.matchingEvidenceIds).toContain("state-op:round");
    // A one-line bundle can contain different methods at different columns.
    // Do not attach the persistence hint to another position in that file.
    for (const sourceLocators of [
      [path + ":13:3"], [path + ":14:45"], [path + "#L15"],
      [path + "@otherMethod"],
    ]) {
      expect(compileDeveloperPracticeReferenceContext({
        data, selectedArtifactId: "selected", semanticIr: ir,
        domains: ["state", "persistence"], sourceLocators,
      })?.items ?? []).toHaveLength(0);
    }
    expect(compileDeveloperPracticeReferenceContext({
      data, selectedArtifactId: "selected", semanticIr: ir,
      domains: ["state"], sourceLocators: [path],
    })?.items).toHaveLength(1);
    expect(compileDeveloperPracticeReferenceContext({
      data, selectedArtifactId: "another-artifact",
      semanticIr: ir, domains: ["state"],
      ...(lookup?.sourceLocators === undefined ? {} : { sourceLocators: lookup.sourceLocators }),
    })?.items ?? []).toHaveLength(0);
    expect(compileDeveloperPracticeReferenceContext({
      data, selectedArtifactId: "selected",
      semanticIr: ir, domains: ["state"],
      sourceLocators: ["behavior_packs/other/scripts/main.ts:1"],
    })?.items ?? []).toHaveLength(0);
  });
});


describe("reviewed unknown source relations in the canonical scenario projection", () => {
  it("preserves exact selected-source relation but never manufactures a causal link", () => {
    const selected = "map:selected";
    const intent = {
      artifactId: selected,
      evidence: [
        { id: "op:write", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/alpha.js:4:2" },
        { id: "effect:open", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/alpha.js:6:2" },
      ],
      unknowns: [{
        id: "unknown:alpha",
        sourceEntryRegionId: "exec:alpha",
        evidenceIds: ["op:write", "effect:open"],
        sourceRelations: [{
          sourceClaim: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE",
          fromStepId: "op:write", toStepId: "effect:open",
          evidenceIds: ["effect:open", "op:write"],
          proofBoundary: "REVIEWED_TYPED_SOURCE_RELATION_NOT_GAMEPLAY_OR_RUNTIME_PROOF",
        }],
      }],
    } as unknown as GameplayIntentModel;
    const rooted = {
      entryRegionId: "exec:alpha", sourceTraceStatus: "SOURCE_ROOT_TRACE",
      sourceSteps: [
        { id: "op:write", source: { artifactId: selected } },
        { id: "effect:open", source: { artifactId: selected } },
      ],
    } as any;
    expect(projectReviewedSourceRelationships(intent, [rooted])).toMatchObject([{
      unknownId: "unknown:alpha",
      sourceEntryRegionId: "exec:alpha",
      sourceClaim: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE",
      evidenceIds: ["effect:open", "op:write"],
    }]);
    expect(projectReviewedSourceRelationships(intent, [{
      ...rooted, sourceTraceStatus: "DISCONNECTED_SOURCE_REGION",
    }])).toEqual([]);
    expect(projectReviewedSourceRelationships(intent, [{
      ...rooted,
      sourceSteps: rooted.sourceSteps.map((step: any) =>
        ({ ...step, source: { artifactId: "previous-map" } })),
    }])).toEqual([]);
    expect(projectReviewedSourceRelationships(intent, [rooted, rooted])).toEqual([]);
    expect(projectReviewedSourceRelationships({
      ...intent, artifactId: "another-map",
    }, [rooted])).toEqual([]);
  });
});

describe("multiple independently reviewed source relations", () => {
  it("can preserve distinct source pairs for one unknown without inventing gameplay proof", () => {
    const selected = "map:multiple-relations";
    const evidenceIds = ["site:write", "site:effect", "site:return"];
    const intent = {
      schemaVersion: 1, id: "intent:multiple", artifactId: selected,
      evidence: evidenceIds.map((id, index) => ({
        id, origin: "source-code", scope: "selected-artifact",
        locator: "scripts/flow.js:" + (index + 1) + ":1",
      })),
      nodes: [], edges: [], invariants: [],
      unknowns: [{
        id: "unknown:flow", question: "Unclassified source flow",
        blockedSubjectIds: [], sourceEntryRegionId: "entry:flow",
        evidenceIds,
      }],
    } as GameplayIntentModel;
    const withSources = admitReviewedUnknownSourceRelations(intent, [{
      unknownId: "unknown:flow", fromStepId: "site:write",
      toStepId: "site:effect",
      sourceClaim: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE",
      sourceRelationEvidenceIds: ["site:write", "site:effect"],
    }, {
      unknownId: "unknown:flow", fromStepId: "site:effect",
      toStepId: "site:return",
      sourceClaim: "SOURCE_EFFECT_RETURN_CANDIDATE",
      sourceRelationEvidenceIds: ["site:effect", "site:return"],
    }]);
    expect(withSources.unknowns).toHaveLength(1);
    expect(withSources.nodes).toEqual([]);
    expect(withSources.edges).toEqual([]);
    expect(withSources.unknowns[0]?.sourceRelations).toHaveLength(2);
    const flow = {
      entryRegionId: "entry:flow", sourceTraceStatus: "SOURCE_ROOT_TRACE",
      sourceSteps: evidenceIds.map(id => ({
        id, source: { artifactId: selected },
      })),
    } as any;
    const projected = projectReviewedSourceRelationships(withSources, [flow]);
    expect(projected).toHaveLength(2);
    expect(projected.every(item =>
      item.proofBoundary ===
        "REVIEWED_TYPED_SOURCE_RELATION_NOT_GAMEPLAY_OR_RUNTIME_PROOF"))
      .toBe(true);
    expect(projectReviewedSourceRelationships(withSources, [flow, flow]))
      .toEqual([]);
  });
});

describe("map-adaptive proof handoff", () => {
  it("forwards source-specific pending questions to the existing UNDERSTAND task", () => {
    const intent = {
      artifactId: "map:current",
      evidence: [
        { id: "state:write", origin: "source-code",
          scope: "selected-artifact", locator: "scripts/logic.js:9:1",
          summary: "current state change" },
        { id: "world:effect", origin: "source-code",
          scope: "selected-artifact", locator: "scripts/logic.js:11:1",
          summary: "current world effect" },
      ],
      nodes: [], edges: [], invariants: [],
      unknowns: [{ id: "unknown:mechanic", question: "Unknown mechanism",
        blockedSubjectIds: [], sourceEntryRegionId: "entry:mechanic",
        evidenceIds: ["state:write", "world:effect"] }],
    } as any;
    const sourceFlow = {
      id: "flow:mechanic", entryRegionId: "entry:mechanic",
      sourceTraceStatus: "SOURCE_ROOT_TRACE",
      entryKind: "script-function",
      sourceSteps: [
        { id: "state:write", kind: "state", operation: "write",
          source: { artifactId: "map:current" } },
        { id: "world:effect", kind: "world-effect",
          source: { artifactId: "map:current" } },
      ],
      branchPoints: [], sourceHandoffs: [],
      unresolvedExecutionEdgeIds: [],
    };
    const tasks = deriveAuditModelTaskPackets({
      admission: { firstBlockingStage: "UNDERSTAND" },
      procedure: { checkpoints: [] },
      graph: { sourceFlowCandidates: [sourceFlow],
        reviewedSourceRelationships: [], causalLinks: [] },
      defectResolution: {}, auditRevision: "revision:selected",
      intent, world: {},
      auditObligations: [{
        id: "uninterpreted-gameplay-intent", source: "gameplay-closure",
        stage: "UNDERSTAND", title: "Understand selected source",
        reason: "One source mechanism unresolved",
        missingProof: "Generic fallback", validationTest: "Inspect source",
        validationGroupKey: "understand:gameplay-intent-unknowns",
        subjectIds: ["unknown:mechanic"], componentIds: [],
        evidenceIds: ["state:write", "world:effect"],
        sourceProofRequirements: [{
          unknownId: "unknown:mechanic",
          sourceEvidenceIds: ["state:write", "world:effect"],
          sourceResolvedClaims: [
            "CFG source membuktikan state:write mencapai pembacaan guard read:guard pada world:effect, bukan hasil runtime.",
          ],
          missingClaims: [
            "Buktikan actor/sesi untuk state:write.",
            "Verifikasi target world:effect.",
          ],
        }],
      }],
    } as any);
    const task = tasks.find(item =>
      item.id === "task:audit-obligation:uninterpreted-gameplay-intent");
    expect(task?.missingClaims).toEqual([
      "unknown:mechanic: Buktikan actor/sesi untuk state:write.",
      "unknown:mechanic: Verifikasi target world:effect.",
    ]);
    expect(task?.provenClaims).toEqual([
      expect.stringContaining("read:guard"),
    ]);
    expect(task?.missingClaims).not.toContain("Generic fallback");
    expect(task?.evidenceIds).toEqual(["state:write", "world:effect"]);
    expect(task?.kind).toBe("AUDIT_OBLIGATION");
  });
});

describe("unfamiliar source gameplay evidence handoff", () => {
  it("attaches only exact selected-world operations to an existing UNDERSTAND unknown obligation", () => {
    const intent: GameplayIntentModel = {
      schemaVersion: 1, id: "unknown-operator", artifactId: "selected",
      evidence: [{
        id: "op:clear", origin: "source-code", scope: "selected-artifact",
        locator: "scripts/minified.js:152:8", summary: "Unknown state clear.",
      }, {
        id: "op:other", origin: "source-code", scope: "external-reference",
        locator: "old/scripts/minified.js:152", summary: "Foreign version.",
      }],
      nodes: [], edges: [], invariants: [],
      unknowns: [{
        id: "unknown:uninterpreted-execution:entry",
        question: "Which source state and player outcome does this affect?",
        blockedSubjectIds: [], sourceEntryRegionId: "entry",
        evidenceIds: ["op:clear", "op:other"],
      }],
    };
    const tasks = deriveAuditModelTaskPackets({
      admission: {
        policy: "selected-map-audit-ordered-admission",
        status: "BLOCKED", firstBlockingStage: "UNDERSTAND", issues: [],
      } as any,
      procedure: { checkpoints: [] } as any,
      graph: {
        causalLinks: [],
        reviewedSourceRelationships: [
          { fromStepId: "step:first", toStepId: "result:first",
            unknownId: "unknown:uninterpreted-execution:entry",
            sourceEntryRegionId: "entry" },
          { fromStepId: "step:foreign-entry", toStepId: "result:foreign-entry",
            unknownId: "unknown:uninterpreted-execution:entry",
            sourceEntryRegionId: "entry:foreign" },
          { fromStepId: "step:second", toStepId: "result:second",
            unknownId: "unknown:uninterpreted-execution:entry",
            sourceEntryRegionId: "entry" },
          { fromStepId: "step:foreign-unknown", toStepId: "result:foreign-unknown",
            unknownId: "unknown:other", sourceEntryRegionId: "entry" },
        ],
        sourceFlowCandidates: [{
          id: "source-flow:entry", entryRegionId: "entry",
          sourceTraceStatus: "SOURCE_ROOT_TRACE",
          sourceSteps: [{
            id: "op:clear", kind: "state", operation: "clear",
            executionRegionId: "handler",
            source: { artifactId: "selected", relativePath: "scripts/minified.js" },
          }, {
            id: "op:other", kind: "state", operation: "clear",
            executionRegionId: "handler",
            source: { artifactId: "older", relativePath: "scripts/minified.js" },
          }],
          branchPoints: [{
            expression: "canReset()", source: {
              artifactId: "selected", relativePath: "scripts/minified.js",
            },
            branches: [{
              branch: "true", stateWriteOperationIds: ["op:clear"],
              returnOutcomeIds: [], resourceActionIds: [], worldEffectIds: [],
            }],
          }],
          sourceHandoffs: [{
            edgeId: "edge:entry-handler",
            fromRegionId: "entry", toRegionId: "handler",
            source: { artifactId: "selected", relativePath: "scripts/minified.js" },
            directTargetStepIds: ["op:clear"],
          }],
          unresolvedExecutionEdgeIds: ["edge:dynamic"],
        }, {
          // Same entry and material ID from an older artifact cannot become
          // selected-world proof or override the current source path.
          id: "source-flow:historical", entryRegionId: "entry",
          sourceTraceStatus: "SOURCE_ROOT_TRACE",
          sourceSteps: [{
            id: "op:clear", kind: "state", operation: "clear",
            executionRegionId: "handler",
            source: { artifactId: "older", relativePath: "scripts/minified.js" },
          }],
        }],
      } as any,
      defectResolution: {} as any,
      intent, auditRevision: "revision:1", world: {} as any,
      auditObligations: [{
        id: "uninterpreted-gameplay-intent", source: "gameplay-closure",
        stage: "UNDERSTAND", title: "Investigate unnamed source behavior",
        reason: "Unknown mechanic", missingProof: "Exact source trigger and effect.",
        validationTest: "Trace selected source.", validationGroupKey: "source:unknown",
        subjectIds: ["unknown:uninterpreted-execution:entry"],
        componentIds: [], evidenceIds: [],
      }],
    });
    const task = tasks.find(item =>
      item.id === "task:audit-obligation:uninterpreted-gameplay-intent");
    expect(task?.kind).toBe("AUDIT_OBLIGATION");
    expect(task?.evidenceIds).toEqual(["op:clear"]);
    expect(task?.evidenceContext).toContainEqual({
      id: "op:clear", kind: "selected-artifact-evidence",
      origin: "source-code", locator: "scripts/minified.js:152:8",
      summary: "Unknown state clear.",
    });
    expect(task?.evidenceIds).not.toContain("op:other");
    const investigation = task?.sourceInvestigation;
    expect(investigation?.authority).toBe(
      "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF");
    expect(investigation?.entries).toHaveLength(1);
    expect(investigation?.entries[0]?.steps.map(step => step.id)).toEqual(["op:clear"]);
    expect(investigation?.entries[0]?.sourceTraceStatus).toBe("SOURCE_ROOT_TRACE");
    expect(investigation?.entries[0]?.branchContexts[0]?.arms[0]?.matchedStepIds)
      .toEqual(["op:clear"]);
    expect(investigation?.entries[0]?.handoffs.map(item => item.edgeId))
      .toEqual(["edge:entry-handler"]);
    expect(investigation?.entries[0]?.unresolvedExecutionEdgeIds)
      .toEqual(["edge:dynamic"]);
    // Only the same unknown AND entry may contribute reviewed source
    // relationships. Preserve original order and duplicate records.
    expect(investigation?.entries[0]?.reviewedSourceRelationships?.map(
      relation => relation.fromStepId)).toEqual(["step:first", "step:second"]);
    expect(investigation?.entries[0]?.unmatchedEvidenceIds).toEqual([]);
    expect(task?.allowedOutputs).not.toContain("confirmed gameplay bug");
  });
});


describe("source interpretation admission is a read-only model-task review", () => {
  const path = "scripts/unnamed.js";
  const from = {
    id: "op:a", kind: "state" as const, operation: "write",
    executionRegionId: "entry",
    source: { artifactId: "selected", relativePath: path },
  };
  const to = {
    ...from, id: "op:b", operation: "clear",
  };
  const condition = {
    artifactId: "selected", relativePath: path,
    range: { lineStart: 14, columnStart: 2, lineEnd: 14, columnEnd: 18 },
  };
  const task = {
    id: "task:audit-obligation:uninterpreted-gameplay-intent",
    auditRevision: "revision:selected",
    kind: "AUDIT_OBLIGATION" as const,
    stage: "UNDERSTAND" as const,
    evidenceIds: ["op:a", "op:b"],
    sourceInvestigation: {
      authority: "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF",
      entries: [{
        unknownId: "unknown:entry", question: "What does this source do?",
        entryRegionId: "entry", sourceTraceStatus: "SOURCE_ROOT_TRACE",
        steps: [from, to], omittedSteps: 0,
        branchContexts: [{
          expression: "phaseReady", source: condition,
          arms: [
            { branch: "true", matchedStepIds: ["op:a"] },
            { branch: "false", matchedStepIds: ["op:b"] },
          ],
        }],
        omittedBranchContexts: 0, handoffs: [], omittedHandoffs: 0,
        unresolvedExecutionEdgeIds: [], omittedUnresolvedExecutionEdges: 0,
        unmatchedEvidenceIds: [], omittedUnmatchedEvidence: 0,
      }],
      omittedEntries: 0,
    },
  };
  const report = { bugs: [], designMismatches: [] };
  const audit = {
    identity: { artifactId: "selected", artifactFingerprint: "x".repeat(64) },
    auditRevision: "revision:selected",
    modelTaskPackets: [task],
    // Source-interpretation reviews require the selected audit's
    // canonical Intent model even when no relation is admitted.
    inspection: {
      gameplayIntent: { model: {
        schemaVersion: 1, id: "intent:selected", artifactId: "selected",
        evidence: [], nodes: [], edges: [], invariants: [], unknowns: [],
      } },
    },
    mapAuditReport: report,
    status: "BLOCKED",
    admission: { status: "BLOCKED" },
  } as unknown as SelectedMapAuditRun;
  const proposal = {
    taskId: task.id, unknownId: "unknown:entry",
    fromStepId: "op:a", toStepId: "op:b",
    sourceClaim: "SAME_AUTHORED_BRANCH_CANDIDATE" as const,
    proposedGameplayMeaning: "These effects represent one gameplay action.",
    disconfirmingQuestion: "Are these operations on mutually exclusive branches?",
  };
  const responses = {
    schemaVersion: 1 as const,
    policy: "selected-map-audit-model-responses" as const,
    artifactId: "selected", artifactFingerprint: "x".repeat(64),
    auditRevision: "revision:selected",
    resolutions: [],
    sourceInterpretations: [proposal],
  };

  it("refutes exclusive authored arms without promoting audit or game design", () => {
    const result = applySelectedMapAuditModelResponses({ audit, responses });
    const review = result.modelTaskPackets[0]?.sourceInterpretationReviews?.[0];
    expect(review?.disposition).toBe("AUTHORED_BRANCH_COUNTEREXAMPLE");
    expect(review?.counterexample).toMatchObject({
      leftArm: "true", rightArm: "false",
    });
    expect(review?.proofBoundary).toBe(
      "AI_INTERPRETATION_NOT_GAMEPLAY_DESIGN_DEFECT_OR_RUNTIME_PROOF");
    expect(result.mapAuditReport).toBe(audit.mapAuditReport);
    expect(result.admission).toBe(audit.admission);
    expect(result.auditRevision).toBe(audit.auditRevision);
    expect(audit.modelTaskPackets[0]).not.toHaveProperty("sourceInterpretationReviews");
  });

  it("compares two competing source readings without inventing proof", () => {
    const result = applySelectedMapAuditModelResponses({
      audit,
      responses: {
        ...responses,
        sourceComparisonMode: "CONTRASTIVE_SOURCE_HYPOTHESES",
        sourceInterpretations: [
          proposal,
          {
            ...proposal, fromStepId: "op:b", toStepId: "op:a",
            proposedGameplayMeaning: "The reverse order may explain this action.",
            disconfirmingQuestion: "Does authored branch exclusivity refute this alternative?",
          },
        ],
      },
    });
    expect(result.modelTaskPackets[0]?.sourceInterpretationReviews).toHaveLength(2);
    expect(result.modelTaskPackets[0]?.sourceComparisons).toMatchObject([{
      unknownId: "unknown:entry", candidateCount: 2,
      admissibleSourceCandidateCount: 0,
      disposition: "NO_ROOTED_SOURCE_RELATION",
      proofBoundary: "SOURCE_COMPARISON_NOT_GAMEPLAY_OR_DEFECT_PROOF",
    }]);
    expect(result.modelTaskPackets[0]?.sourceInterpretationReviews?.[0]
      ?.sourceProjectionEligibility).toBe("AUTHORED_BRANCH_COUNTEREXAMPLE");
    expect(result.modelTaskPackets[0]?.sourceComparisons?.[0]
      ?.nextEvidenceQuestion).toContain("op:a");
    expect(result.mapAuditReport).toBe(audit.mapAuditReport);
    expect(result.admission).toBe(audit.admission);
    expect(result.auditRevision).toBe(audit.auditRevision);
    expect(audit.modelTaskPackets[0]).not.toHaveProperty("sourceComparisons");
  });

  it("rejects unpaired, repeated and oversized source contrasts", () => {
    expect(() => applySelectedMapAuditModelResponses({
      audit, responses: {
        ...responses,
        sourceComparisonMode: "CONTRASTIVE_SOURCE_HYPOTHESES",
      },
    })).toThrow(/at least two source hypotheses/);
    expect(() => applySelectedMapAuditModelResponses({
      audit, responses: {
        ...responses,
        sourceComparisonMode: "CONTRASTIVE_SOURCE_HYPOTHESES",
        sourceInterpretations: [proposal, { ...proposal }],
      },
    })).toThrow(/Duplicate source hypothesis/);
    expect(() => applySelectedMapAuditModelResponses({
      audit, responses: {
        ...responses,
        sourceComparisonMode: "CONTRASTIVE_SOURCE_HYPOTHESES",
        sourceInterpretations: [
          proposal, { ...proposal, fromStepId: "op:b", toStepId: "op:a" },
          { ...proposal, sourceClaim: "SOURCE_EFFECT_RETURN_CANDIDATE" },
          { ...proposal, sourceClaim: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE" },
        ],
      },
    })).toThrow(/at most three hypotheses/);
  });

  it("does not promote two rooted source facts when current graph cannot re-project them", () => {
    const evidenceAudit = {
      ...audit,
      // Model review is advisory; source-only candidates must pass current
      // Gameplay Intent ownership AND an independent canonical source graph.
      inspection: {
        ...audit.inspection,
        gameplayIntent: { model: {
          ...audit.inspection.gameplayIntent.model,
          evidence: [
            { id: "op:a", origin: "source-code", scope: "selected-artifact",
              locator: "scripts/unnamed.js:10:1" },
            { id: "op:b", origin: "source-code", scope: "selected-artifact",
              locator: "scripts/unnamed.js:11:1" },
          ],
          unknowns: [{
            id: "unknown:entry", question: "What does this flow do?",
            blockedSubjectIds: [], sourceEntryRegionId: "entry",
            evidenceIds: ["op:a", "op:b"],
          }],
        } },
        hiddenGameplayDefects: { scenarioAudit: {
          graph: { sourceFlowCandidates: [] },
        } },
      },
      modelTaskPackets: [{
        ...task,
        sourceInvestigation: {
          ...task.sourceInvestigation,
          entries: [{
            ...task.sourceInvestigation.entries[0]!,
            effectPaths: [{
              effectId: "op:b", evidenceStatus: "CANDIDATE_INGRESS",
              guardStateReadIds: ["op:a"],
              sourceLocalStateValueHandoffs: [{
                writeOperationId: "op:a", guardReadOperationId: "op:a",
              }],
              candidateOutcomeIds: [],
            }, {
              effectId: "op:a", evidenceStatus: "CANDIDATE_INGRESS",
              guardStateReadIds: [], sourceLocalStateValueHandoffs: [],
              candidateOutcomeIds: ["op:b"],
            }],
          }],
        },
      }],
    } as unknown as SelectedMapAuditRun;
    const result = applySelectedMapAuditModelResponses({
      audit: evidenceAudit,
      responses: {
        ...responses,
        sourceComparisonMode: "CONTRASTIVE_SOURCE_HYPOTHESES",
        sourceInterpretations: [
          { ...proposal, sourceClaim: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE" },
          { ...proposal, sourceClaim: "SOURCE_EFFECT_RETURN_CANDIDATE" },
        ],
      },
    });
    expect(result.modelTaskPackets[0]?.sourceInterpretationReviews
      ?.map(review => review.disposition)).toEqual([
        "SOURCE_RELATION_CANDIDATE", "SOURCE_RELATION_CANDIDATE",
      ]);
    expect(result.modelTaskPackets[0]?.sourceComparisons).toMatchObject([{
      disposition: "AMBIGUOUS_ROOTED_SOURCE_RELATIONS",
      candidateCount: 2, admissibleSourceCandidateCount: 2,
    }]);
    expect(result.modelTaskPackets[0]?.sourceInterpretationReviews
      ?.every(item => item.sourceProjectionEligibility ===
        "ROOTED_TYPED_SOURCE_CANDIDATE")).toBe(true);
    expect(result.modelTaskPackets[0]?.sourceComparisons?.[0]
      ?.nextEvidenceQuestion).toContain("independent coexisting SOURCE facts");
    expect(result.inspection).toBe(evidenceAudit.inspection);
    expect(result.mapAuditReport).toBe(evidenceAudit.mapAuditReport);
    expect(result.admission).toBe(evidenceAudit.admission);
    expect(result.auditRevision).toBe(evidenceAudit.auditRevision);
  });

  it("keeps a shared-arm proposal unresolved and rejects foreign or stale source", () => {
    const sameArmAudit = {
      ...audit,
      modelTaskPackets: [{
        ...task,
        sourceInvestigation: {
          ...task.sourceInvestigation,
          entries: [{
            ...task.sourceInvestigation.entries[0]!,
            branchContexts: [{
              expression: "phaseReady", source: condition,
              arms: [
                { branch: "true", matchedStepIds: ["op:a", "op:b"] },
                { branch: "false", matchedStepIds: [] },
              ],
            }],
          }],
        },
      }],
    } as unknown as SelectedMapAuditRun;
    const reviewed = applySelectedMapAuditModelResponses({
      audit: sameArmAudit, responses,
    });
    expect(reviewed.modelTaskPackets[0]?.sourceInterpretationReviews?.[0]
      ?.disposition).toBe("SOURCE_RELATION_UNRESOLVED");
    const currentTask = sameArmAudit.modelTaskPackets[0]!;
    const staleTask = { ...currentTask, auditRevision: "revision:stale" };
    for (const modelTaskPackets of [
      [currentTask, { ...currentTask }],
      [staleTask, currentTask],
      [currentTask, staleTask],
    ]) {
      expect(() => applySelectedMapAuditModelResponses({
        audit: { ...sameArmAudit, modelTaskPackets }, responses,
      })).toThrow(/no current matching model task/);
    }
    expect(() => applySelectedMapAuditModelResponses({
      audit,
      responses: { ...responses, artifactId: "another-map" },
    })).toThrow(/different selected artifact/);
    expect(() => applySelectedMapAuditModelResponses({
      audit,
      responses: {
        ...responses, sourceInterpretations: [{
          ...proposal, toStepId: "op:foreign",
        }],
      },
    })).toThrow(/foreign operation IDs/);
    expect(() => applySelectedMapAuditModelResponses({
      audit,
      responses: { ...responses, resolutions: [{
        taskId: "other", resolution: { causalLinkId: "link:other" },
      }] as any },
    })).toThrow(/Cannot mix source interpretation/);
  });
});

describe("PROVE model evidence handoff", () => {

  it("reuses only current exact-link canonical source counterproof work", () => {
    const id = "link:counterproof", scenarioId = "scenario:counterproof";
    const guardId = "evidence:guard";
    const intent: GameplayIntentModel = {
      schemaVersion: 1, id: "intent:progress",
      artifactId: "artifact:progress",
      evidence: [{
        id: guardId, origin: "source-code", scope: "selected-artifact",
        locator: "scripts/admission.js:12:3",
        summary: "Authored guard source witness",
      }],
      nodes: [], edges: [], invariants: [], unknowns: [],
    };
    const link: GameplayScenarioGraph["causalLinks"][number] = {
      id, scenarioId,
      fromComponentId: "runtime:player-capability",
      toComponentId: "objective:start",
      status: "CONTRADICTED",
      purpose: "Admission must respect player capability",
      reason: "The authored prerequisite can be bypassed",
      evidenceIds: [guardId], subjectIds: ["objective:start"],
      componentIds: ["runtime:player-capability"],
      knowledgeRequirementIds: [], impactPathComponentIds: [],
      impactPathEvidenceIds: [], dimensionEvidence: { guard: [guardId] },
    };
    const scenario: GameplayScenarioGraph["scenarios"][number] = {
      id: scenarioId, label: "admission", gameplayStage: "READY_START",
      purpose: "Start only when player is ready",
      sourceSubjectIds: ["objective:start"],
      componentIds: ["runtime:player-capability", "objective:start"],
      causalLinkIds: [id], playerCounts: [1],
      requiredKnowledgeIds: [], composedScenarioIds: [],
    };
    const graph: GameplayScenarioGraph = {
      schemaVersion: 1, policy: "scenario-driven-causal-audit",
      scenarios: [scenario], components: [], causalLinks: [link],
      knowledgeRequirements: [], knowledgeReceipts: [],
      requiredInspectionGraph: {
        policy: "required-inspection-graph", nodes: [], receipts: [],
      },
    };
    const canonical = automaticCounterProofSearch(graph, link, scenario);
    expect(canonical.conclusion).toBe("NO_BLOCKING_PROOF");
    expect(canonical.exhaustiveWithinScope).toBe(false);
    expect(canonical.dimensionReceipts.some(receipt =>
      receipt.dimension === "guard" && receipt.exhaustiveWithinScope)).toBe(true);

    const gate: GameplayDefectResolutionGate = {
      status: "BLOCKED",
      contradictedCausalLinkIds: [id],
      resolutions: [{
        causalLinkId: id, scenarioId,
        disposition: "COUNTERPROOF_SEARCH_REQUIRED",
        counterProofSearch: canonical,
      }],
      confirmedDefectReadyIds: [], blockingCounterProofIds: [],
      runtimeProofRequiredIds: [], detectionGapIds: [],
      gameplayTranslationRequiredIds: [],
      counterProofSearchRequiredIds: [id], issues: [],
    };
    const input: Parameters<typeof deriveAuditModelTaskPackets>[0] = {
      admission: {
        policy: "selected-map-audit-ordered-admission",
        status: "BLOCKED", firstBlockingStage: "PROVE", issues: [],
      },
      procedure: {} as any, graph, defectResolution: gate,
      intent, auditRevision: "revision:progress", world: {} as any,
    };
    const get = (overrides: Partial<typeof input> = {}) =>
      deriveAuditModelTaskPackets({ ...input, ...overrides })
        .find(packet => packet.kind === "COUNTERPROOF_SEARCH" &&
          packet.causalLinkId === id);
    const task = get();
    expect(task?.sourceCounterProofProgress).toMatchObject({
      policy: "current-graph-counterproof-progress",
      completedDimensions: [{ dimension: "guard", evidenceIds: [guardId] }],
      proof: "SOURCE_SCOPE_REVIEW_NOT_GAMEPLAY_OR_BUG_PROOF",
    });
    expect(task?.sourceCounterProofProgress?.remainingDimensions)
      .toContain("scope");
    expect(task?.sourceCounterProofProgress?.remainingDimensions)
      .not.toContain("guard");
    expect(task?.missingClaims?.some(claim =>
      claim.includes("scope") && claim.includes("UNKNOWN"))).toBe(true);
    expect(task?.decisionNeeded).toContain("first still-open counterproof");
    expect(task?.evidenceIds).toContain(guardId);
    expect(task?.evidenceIds).toEqual(sourceBoundAuditEvidenceIds(graph, id));
    expect(task?.unresolvedObligationIds).toEqual([]);
    expect(task?.allowedOutputs).toContain("detection gap");
    expect(task?.forbiddenActions).toContain("create final report text");

    // Missing, duplicate, foreign or stale source receipts do not create
    // synthetic progress or remove canonical tasks/obligations.
    const stale = { ...canonical, dimensionReceipts:
      canonical.dimensionReceipts.map(receipt =>
        receipt.dimension === "guard" ? {
          ...receipt, evidenceIds: ["evidence:unrelated"],
        } : receipt) };
    for (const invalid of [
      { ...gate, resolutions: [] },
      { ...gate, resolutions: [gate.resolutions[0]!, gate.resolutions[0]!] },
      { ...gate, resolutions: [{
        ...gate.resolutions[0]!, counterProofSearch: stale,
      }] },
    ]) {
      const candidate = get({ defectResolution: invalid });
      expect(candidate).toBeDefined();
      expect(candidate?.sourceCounterProofProgress).toBeUndefined();
      expect(candidate?.evidenceIds).toEqual(sourceBoundAuditEvidenceIds(graph, id));
      expect(candidate?.evidenceIds).not.toContain("evidence:unrelated");
      expect(candidate?.decisionNeeded).toContain("reachable guard/owner");
    }
    const ambiguous = get({ graph: {
      ...graph, causalLinks: [link, { ...link }],
    } });
    expect(ambiguous).toBeDefined();
    expect(ambiguous?.sourceCounterProofProgress).toBeUndefined();
    expect(ambiguous?.evidenceIds).toEqual([]);

    const secondId = "link:second", secondScenarioId = "scenario:second";
    const second = { ...link, id: secondId, scenarioId: secondScenarioId,
      knowledgeRequirementIds: ["requirement:second"] };
    const requirement: GameplayScenarioGraph["knowledgeRequirements"][number] = {
      id: "requirement:second", scenarioId: secondScenarioId, domain: "state-flow",
      reason: "Independent source scope", capabilityIds: ["cap:second"],
      dependsOnRequirementIds: [], subjectIds: second.subjectIds,
      componentIds: second.componentIds,
    };
    const receipt: GameplayScenarioGraph["knowledgeReceipts"][number] = {
      requirementId: requirement.id, scenarioId: secondScenarioId, domain: requirement.domain,
      status: "SATISFIED", evidenceIds: ["evidence:second"], knowledgeIds: [],
      capabilityIdsUsed: ["cap:second"], subjectIds: second.subjectIds,
      componentIds: second.componentIds, reason: "Exact source receipt",
    };
    const secondScenario = { ...scenario, id: secondScenarioId,
      causalLinkIds: [secondId], requiredKnowledgeIds: [requirement.id] };
    const multiple = { ...graph, causalLinks: [link, second],
      scenarios: [scenario, secondScenario], knowledgeRequirements: [requirement],
      knowledgeReceipts: [receipt] };
    const secondResolution = { ...gate.resolutions[0]!, causalLinkId: secondId,
      scenarioId: secondScenarioId,
      counterProofSearch: automaticCounterProofSearch(multiple, second, secondScenario) };
    const both = { ...gate, counterProofSearchRequiredIds: [id, secondId],
      resolutions: [...gate.resolutions, secondResolution] };
    const validPackets = deriveAuditModelTaskPackets({
      ...input, graph: multiple, defectResolution: both,
    });
    expect(validPackets.find(item => item.causalLinkId === secondId)
      ?.sourceCounterProofProgress).toBeDefined();
    for (const current of [
      multiple,
      { ...multiple, knowledgeReceipts: [receipt, { ...receipt }] },
      { ...multiple, knowledgeRequirements: [requirement, { ...requirement }] },
      { ...multiple, causalLinks: [link, second, { ...second }] },
    ]) {
      const batch = prepareSourceBoundAuditEvidence(current);
      for (const linkId of [id, secondId, "unknown"]) {
        expect(batch.forLink(linkId)).toEqual(sourceBoundAuditEvidence(current, linkId));
      }
      const packets = deriveAuditModelTaskPackets({
        ...input, graph: current, defectResolution: {
          ...both, resolutions: [...both.resolutions, { ...secondResolution }],
        },
      });
      const first = packets.find(item => item.causalLinkId === id);
      const sibling = packets.find(item => item.causalLinkId === secondId);
      expect(first?.sourceCounterProofProgress).toEqual(task?.sourceCounterProofProgress);
      expect(first?.evidenceIds).toEqual(task?.evidenceIds);
      expect(sibling?.sourceCounterProofProgress).toBeUndefined();
      expect(sibling?.evidenceIds).toEqual(sourceBoundAuditEvidenceIds(current, secondId));
      const validKnowledge = current.knowledgeRequirements.length === 1 &&
        current.knowledgeReceipts.length === 1;
      expect(sibling?.knowledgeContext[0]?.status).toBe(
        validKnowledge ? "SATISFIED" : "MISSING_RECEIPT");
      expect(sibling?.knowledgeContext[0]?.evidenceIds).toEqual(
        validKnowledge ? receipt.evidenceIds : []);
    }

    // A mirrored ledger obligation can share a source read with its causal
    // task, without disappearing or becoming eligible for a model response.
    const obligation: AuditObligation = {
      id, source: "counterproof-search", stage: "PROVE",
      title: "Complete blocking counter-proof search",
      reason: "A reachable guard may prevent the wrong state.",
      missingProof: "Bounded exhaustive receipt for this exact dependency.",
      validationTest: "Search the exact contradicted dependency.",
      validationGroupKey: "admission:counterproof",
      subjectIds: link.subjectIds, componentIds: link.componentIds,
      evidenceIds: [guardId],
    };
    const tasks = deriveAuditModelTaskPackets({ ...input, auditObligations: [obligation] });
    const planInput = {
      tasks, obligations: [obligation],
      scenarioContext: { graph, auditRevision: input.auditRevision },
    };
    expect(tasks.map(item => item.id)).toEqual([
      "task:counterproof:" + id, "task:audit-obligation:" + id,
    ]);
    const batches = planAuditModelInvestigationBatches(planInput);
    expect(batches).toHaveLength(1);
    expect(batches[0]?.members.map(member => [
      member.taskOffset, member.taskId, member.obligationId, member.individualReason,
    ])).toEqual(tasks.map((item, index) => [
      index, item.id, index === 0 ? null : id, item.decisionNeeded,
    ]));
    expect(batches[0]?.sharedQuestion).toContain("first still-open counterproof");
    expect(batches[0]?.sharedMissingProof).toBe(obligation.missingProof);
    expect(batches[0]?.proofBoundary).toBe("SHARED_SOURCE_REVIEW_NOT_SHARED_PROOF_OR_MODEL_RESPONSE");
    expect(planAuditModelInvestigationBatches(planInput, 1)).toHaveLength(2);
    expect(planAuditModelInvestigationBatches({ ...planInput,
      scenarioContext: { ...planInput.scenarioContext, auditRevision: "other" },
    })).toHaveLength(2);
    expect(planAuditModelInvestigationBatches({ ...planInput,
      scenarioContext: { ...planInput.scenarioContext,
        graph: { ...graph, causalLinks: [link, { ...link }] } },
    })).toHaveLength(2);
    const independent = { ...obligation, evidenceIds: [guardId, "evidence:other"] };
    expect(planAuditModelInvestigationBatches({
      ...planInput, obligations: [independent],
      tasks: deriveAuditModelTaskPackets({ ...input, auditObligations: [independent] }),
    })).toHaveLength(2);

    const translationGate: GameplayDefectResolutionGate = {
      ...gate, gameplayTranslationRequiredIds: [id], counterProofSearchRequiredIds: [],
      resolutions: [{ causalLinkId: id, scenarioId, disposition: "GAMEPLAY_TRANSLATION_REQUIRED" }],
    };
    const translation: AuditObligation = {
      ...obligation, source: "gameplay-translation",
      validationGroupKey: "admission:gameplay-translation",
      missingProof: "Trigger and player-visible consequence.",
    };
    const translationTasks = deriveAuditModelTaskPackets({
      ...input, defectResolution: translationGate, auditObligations: [translation],
    });
    expect(planAuditModelInvestigationBatches({
      ...planInput, tasks: translationTasks, obligations: [translation],
    })[0]?.members.map(member => member.taskId)).toEqual([
      "task:translate:" + id, "task:audit-obligation:" + id,
    ]);
  });


  it("preserves exact analyzer witnesses while rejecting a neighboring source and duplicate identity", () => {
    const artifactId = "artifact:selected";
    const id = "link:admission";
    const siblingId = "link:sibling";
    const scenarioId = "scenario:admission";
    const ownId = "source:admission";
    const guardId = "source:guard";
    const neighborId = "source:neighbor";
    const fakeId = "source:unbound-claim";

    // Reduced selected-artifact Source -> Intent contract. A sibling in the
    // same scenario shares a subject but not the operation being diagnosed.
    const intent: GameplayIntentModel = {
      schemaVersion: 1,
      id: "intent:selected",
      artifactId,
      evidence: [ownId, guardId, neighborId].map((evidenceId, i) => ({
        id: evidenceId, origin: "source-code" as const,
        scope: "selected-artifact" as const,
        // The Intent subject can name a whole file, while the contradicted
        // causal link retains the exact authored guard operation.
        locator: i === 0 ? "behavior_packs/demo/scripts/admission.js" :
          "behavior_packs/demo/scripts/admission.js:" + (i + 10) + ":2",
        summary: "Selected source witness",
      })),
      nodes: [{
        id: "policy:admission", kind: "policy", label: "Admission",
        status: "authored", evidenceIds: [ownId],
      }],
      edges: [],
      invariants: [],
      unknowns: [],
    };
    const target: GameplayScenarioGraph["causalLinks"][number] = {
      id, scenarioId,
      fromComponentId: "runtime:arena",
      toComponentId: "policy:admission",
      purpose: "Arena admission must stay valid.",
      status: "CONTRADICTED",
      reason: "A required admission state is contradicted.",
      evidenceIds: [ownId, guardId],
      subjectIds: ["policy:admission"],
      componentIds: ["runtime:arena", "policy:admission"],
      knowledgeRequirementIds: [],
      impactPathComponentIds: [],
      impactPathEvidenceIds: [],
      dimensionEvidence: { guard: [guardId], scope: [fakeId] },
    };
    const graph: GameplayScenarioGraph = {
      schemaVersion: 1,
      policy: "scenario-driven-causal-audit",
      scenarios: [{
        id: scenarioId, label: "arena-capacity-plus-one",
        gameplayStage: "READY_START",
        purpose: "Check arena admission.",
        sourceSubjectIds: ["policy:admission"],
        componentIds: ["runtime:arena", "policy:admission"],
        causalLinkIds: [id, siblingId],
        playerCounts: [2], requiredKnowledgeIds: [], composedScenarioIds: [],
      }],
      components: [],
      causalLinks: [target, {
        ...target,
        id: siblingId,
        fromComponentId: "runtime:other",
        toComponentId: "policy:other",
        status: "PROVEN",
        evidenceIds: [neighborId],
        dimensionEvidence: {},
      }],
      knowledgeRequirements: [],
      knowledgeReceipts: [],
      requiredInspectionGraph: {
        policy: "required-inspection-graph",
        nodes: [], receipts: [],
      },
    };
    const authorized = sourceBoundAuditEvidenceIds(graph, id);
    expect(authorized).toContain(ownId);
    expect(authorized).toContain(guardId);
    expect(authorized).not.toContain(neighborId);
    expect(authorized).not.toContain(fakeId);

    const gate: GameplayDefectResolutionGate = {
      status: "BLOCKED",
      contradictedCausalLinkIds: [id],
      resolutions: [],
      confirmedDefectReadyIds: [],
      blockingCounterProofIds: [],
      runtimeProofRequiredIds: [],
      detectionGapIds: [],
      gameplayTranslationRequiredIds: [],
      counterProofSearchRequiredIds: [id],
      issues: [],
    };
    const revision = "revision:selected";
    const input: Parameters<typeof deriveAuditModelTaskPackets>[0] = {
      admission: {
        policy: "selected-map-audit-ordered-admission",
        status: "BLOCKED", firstBlockingStage: "PROVE", issues: [],
      },
      procedure: {} as any,
      graph, defectResolution: gate, intent, auditRevision: revision,
      world: {} as any,
    };
    const tasks = deriveAuditModelTaskPackets(input);
    const task = tasks.find((item) =>
      item.causalLinkId === id && item.kind === "COUNTERPROOF_SEARCH"
    );
    expect(task).toBeDefined();
    expect(task?.evidenceIds).toEqual(authorized);
    expect(task?.evidenceContext.some((item) => item.id === guardId &&
      item.kind === "selected-artifact-evidence")).toBe(true);
    expect(task?.evidenceIds).not.toContain(neighborId);
    expect(task?.evidenceIds).not.toContain(fakeId);
    // A newer untrusted duplicate cannot inherit current-artifact proof
    // from an older same-ID Intent evidence record.
    const changedIntent = {
      ...intent,
      evidence: [...intent.evidence, {
        ...intent.evidence[1]!,
        scope: "external-reference" as const,
        locator: "old/scripts/admission.js:22:1",
      }],
    };
    const changedTask = deriveAuditModelTaskPackets({
      ...input, intent: changedIntent,
    }).find(item => item.causalLinkId === id &&
      item.kind === "COUNTERPROOF_SEARCH");
    expect(changedTask?.evidenceIds).toEqual(authorized);
    expect(changedTask?.evidenceContext.some(item => item.id === guardId))
      .toBe(false);
    expect(changedTask?.unresolvedEvidenceIds).toContain(guardId);

    // Publisher methodology must follow the exact causal link's authored
    // guard, not another operation in the same (possibly bundled) script.
    // This is an authored source-contract fixture, NOT gameplay execution.
    const methodSourceId = "src.bedrock-data-persistence";
    const methodSourcePath = "behavior_packs/demo/scripts/admission.js";
    const developerPractice: DeveloperPracticeReferenceData = {
      authority: "REFERENCE",
      usagePolicy: "CONTEXT_HINT_ONLY_NOT_GAME_DESIGN_OR_DEFECT_PROOF",
      sourceSnapshot: { archiveSha256: "a".repeat(64) },
      sourceFiles: [{
        id: methodSourceId,
        path: "skills/bedrock-data-persistence/SKILL.md",
        sha256: "b".repeat(64),
        auditUsage: "INTERPRETATION_CANDIDATE",
        methodology: {
          applicability: "MAP_SOURCE_INTERPRETATION",
          sourceSections: ["1. State ownership", "2. Disconfirming state"],
          objective: "Trace the current map's dynamic-property owner.",
          investigationSteps: [
            "Inspect the actual authored write and read.",
            "Check a separate valid state owner.",
          ],
          disconfirmingCase: "The write may belong to another game session.",
          proofBoundary: "EXTERNAL_DEVELOPER_METHOD_NOT_SELECTED_MAP_BEHAVIOR_PROOF",
        },
      }],
      patterns: [{
        id: "developer.hint.persistence.read",
        sourceId: methodSourceId,
        kind: "IMPLEMENTATION_PATTERN",
        status: "SOURCE_REVIEWED",
        domains: ["state"],
        sourceSignals: ["getDynamicProperty"],
        question: "Which state reader owns the contradiction?",
        candidateRelations: [],
        negativeControl: "The read may be expected under a guard.",
        versionApplicability: "NOT_INDEPENDENTLY_VERIFIED",
        prohibits: "A read attempt is not a gameplay defect.",
      }, {
        id: "developer.hint.persistence.unrelated-write",
        sourceId: methodSourceId,
        kind: "IMPLEMENTATION_PATTERN",
        status: "SOURCE_REVIEWED",
        domains: ["state"],
        sourceSignals: ["setDynamicProperty"],
        question: "Which state writer caused the contradiction?",
        candidateRelations: [],
        negativeControl: "The neighboring write belongs to another link.",
        versionApplicability: "NOT_INDEPENDENTLY_VERIFIED",
        prohibits: "A same-file write is not this link's proof.",
      }],
    };
    const semanticIr = {
      schemaVersion: 1 as const,
      execution: { regions: [], edges: [] },
      state: {
        surfaces: [{
          id: "surface:round",
          ref: { kind: "dynamic-property" as const, key: "round" },
        }],
        operations: [{
          id: "state-op:guard",
          executionRegionId: "exec:guard",
          surfaceId: "surface:round",
          operation: "read" as const,
          source: {
            artifactId, relativePath: methodSourcePath,
            range: { lineStart: 11, lineEnd: 11,
              columnStart: 2, columnEnd: 21 },
          },
        }, {
          id: "state-op:neighbor",
          executionRegionId: "exec:neighbor",
          surfaceId: "surface:round",
          operation: "write" as const,
          source: {
            artifactId, relativePath: methodSourcePath,
            range: { lineStart: 12, lineEnd: 12,
              columnStart: 2, columnEnd: 21 },
          },
        }],
        authorityBindings: [],
      },
      temporal: { relations: [] },
    } as any;
    const scoped = deriveAuditModelTaskPackets({
      ...input, developerPractice, semanticIr,
    }).find(item => item.causalLinkId === id &&
      item.kind === "COUNTERPROOF_SEARCH");
    expect(scoped?.developerPractice?.items.map(item => item.patternId))
      .toEqual(["developer.hint.persistence.read"]);
    expect(scoped?.developerPractice?.items[0]?.matchingEvidenceIds)
      .toEqual(["state-op:guard"]);
    expect(scoped?.developerPractice?.items[0]?.matchingSignals)
      .toEqual(["getDynamicProperty"]);
    expect(scoped?.developerPractice?.items[0]?.matchingSourceLocators)
      .toEqual([methodSourcePath + ":11:2"]);
    const complete = deriveAuditModelTaskPackets({ ...input, developerPractice, semanticIr });
    const offset = complete.findIndex(task => task.id === scoped?.id);
    const page = deriveAuditModelTaskPackets({ ...input, developerPractice, semanticIr,
      referenceRange: { offset, limit: 1 } });
    expect(page[offset]).toEqual(scoped);
    expect(page.map(task => task.id)).toEqual(complete.map(task => task.id));
    expect(page.filter((_, index) => index !== offset).every(task =>
      task.developerPractice === undefined)).toBe(true);

    // A report-only consumer need not load developer metadata at all.
    // With a zero reference range, the exact same canonical packets remain.
    const referenceRange = { offset: 0, limit: 0 };
    const reportWithReferencesAvailable = deriveAuditModelTaskPackets({
      ...input, developerPractice, semanticIr, referenceRange,
    });
    const reportWithoutReferences = deriveAuditModelTaskPackets({
      ...input, referenceRange,
    });
    expect(reportWithoutReferences).toEqual(reportWithReferencesAvailable);
    const withoutAdvisoryReferences = ({
      knowledgeLookup, retrievedKnowledge, developerPractice: advisory, ...task
    }: AuditModelTaskPacket) => task;
    expect(reportWithoutReferences).toEqual(complete.map(withoutAdvisoryReferences));

    // Some exact selected-source causal tasks have no classified Gameplay
    // Intent node yet. They may receive a REFERENCE from their own evidence
    // while the independent Knowledge lookup stays ungrounded/absent.
    // Neither the packet's subject list nor its proof status may be faked.
    const sourceOnly = deriveAuditModelTaskPackets({
      ...input,
      intent: { ...intent, nodes: [] },
      developerPractice, semanticIr,
    }).find(item => item.causalLinkId === id &&
      item.kind === "COUNTERPROOF_SEARCH");
    expect(sourceOnly?.knowledgeLookup?.grounding).toBe("GOAL_ONLY");
    expect(sourceOnly?.developerPractice?.items.map(item => item.patternId))
      .toEqual(["developer.hint.persistence.read"]);
    expect(sourceOnly?.developerPractice?.items[0]?.matchingSourceLocators)
      .toEqual([methodSourcePath + ":11:2"]);
    const unowned = deriveAuditModelTaskPackets({
      ...input,
      intent: { ...intent, nodes: [], evidence: [] },
      developerPractice, semanticIr,
    }).find(item => item.causalLinkId === id &&
      item.kind === "COUNTERPROOF_SEARCH");
    expect(unowned?.developerPractice).toBeUndefined();

    // A reference-enabled page can still have no grounded locator. It must
    // not scan Semantic IR or prepare manifests solely because metadata exists.
    const unusedIr = {
      ...semanticIr,
      get state() { throw new Error("Unneeded developer IR scan"); },
    };
    const noGrounding = { ...input, intent: { ...intent, nodes: [], evidence: [] } };
    const noGroundingBaseline = deriveAuditModelTaskPackets(noGrounding);
    expect(deriveAuditModelTaskPackets({
      ...noGrounding, developerPractice, semanticIr: unusedIr,
      get selectedPacks() { throw new Error("Unneeded manifest preparation"); },
    })).toEqual(noGroundingBaseline);
    expect(deriveAuditModelTaskPackets({
      ...input, developerPractice, semanticIr: unusedIr,
      referenceRange: { offset: 0, limit: 0 },
    })).toEqual(reportWithoutReferences);

    // A genuine source mention in a model prompt does not authorize that
    // source as proof for a different causal-link target.
    const fingerprint = "a".repeat(64);
    const audit = {
      identity: { artifactId, artifactFingerprint: fingerprint },
      auditRevision: revision,
      modelTaskPackets: tasks,
      inspection: { hiddenGameplayDefects: {
        scenarioAudit: { graph, defectResolution: gate },
      } },
    } as unknown as SelectedMapAuditRun;
    const responses = {
      schemaVersion: 1 as const,
      policy: "selected-map-audit-model-responses" as const,
      artifactId, artifactFingerprint: fingerprint, auditRevision: revision,
      resolutions: [{
        taskId: task!.id,
        resolution: {
          causalLinkId: id,
          scenarioId,
          disposition: "COUNTERPROOF_SEARCH_REQUIRED" as const,
          evidenceIds: [neighborId],
        },
      }],
    };
    expect(() => applySelectedMapAuditModelResponses({
      audit, responses,
    })).toThrow(/unverified or out-of-scope evidence/);

    // An ambiguous task ID cannot choose a current source owner by array order.
    const currentTask = task!;
    const staleTask = { ...currentTask, auditRevision: "revision:stale" };
    for (const extraTasks of [
      [currentTask, { ...currentTask }],
      [staleTask, currentTask],
      [currentTask, staleTask],
    ]) {
      expect(() => applySelectedMapAuditModelResponses({
        audit: { ...audit, modelTaskPackets: extraTasks }, responses,
      })).toThrow(/does not belong to a resolvable causal task/);
    }
    // An unrelated ambiguous task does not change the selected task's own
    // evidence admission; the foreign witness remains rejected.
    const unrelatedTask = { ...currentTask, id: "task:unrelated" };
    expect(() => applySelectedMapAuditModelResponses({
      audit: { ...audit, modelTaskPackets: [currentTask, unrelatedTask, { ...unrelatedTask }] },
      responses,
    })).toThrow(/unverified or out-of-scope evidence/);

    // A legitimate selected-source ID alone must not authorize promotion.
    // The same current source assessment still has incomplete counterproof.
    expect(() => applySelectedMapAuditModelResponses({
      audit,
      responses: {
        ...responses,
        resolutions: [{
          taskId: task!.id,
          resolution: {
            causalLinkId: id, scenarioId,
            disposition: "CONFIRMED_DEFECT_READY" as const,
            evidenceIds: [ownId],
          },
        }],
      },
    })).toThrow(/canonical graph proves source-bounded counterproof exhaustion/);

    const duplicate = {
      ...audit,
      inspection: { hiddenGameplayDefects: {
        scenarioAudit: {
          graph: {
            ...graph, causalLinks: [...graph.causalLinks, { ...target }],
          },
          defectResolution: gate,
        },
      } },
    } as unknown as SelectedMapAuditRun;
    expect(() => applySelectedMapAuditModelResponses({
      audit: duplicate,
      responses: {
        ...responses,
        resolutions: [{
          ...responses.resolutions[0]!,
          resolution: { ...responses.resolutions[0]!.resolution,
            evidenceIds: [ownId] },
        }],
      },
    })).toThrow(/ambiguous causal scope/);

    const detachedScenario = {
      ...audit,
      inspection: { hiddenGameplayDefects: {
        scenarioAudit: {
          graph: { ...graph, scenarios: graph.scenarios.map(scenario => ({
            ...scenario, causalLinkIds: [],
          })) },
          defectResolution: gate,
        },
      } },
    } as unknown as SelectedMapAuditRun;
    // A valid model-task ID and a claimed in-scope witness do not repair
    // the missing scenario -> causal-link source ownership binding.
    expect(() => applySelectedMapAuditModelResponses({
      audit: detachedScenario,
      responses: {
        ...responses,
        resolutions: [{
          taskId: task!.id,
          resolution: {
            causalLinkId: id,
            scenarioId,
            disposition: "COUNTERPROOF_SEARCH_REQUIRED" as const,
            evidenceIds: [ownId],
          },
        }],
      },
    })).toThrow(/ambiguous causal scope/);

    // Model response with ZERO claimed evidence must also fail when the
    // selected causal link shares its component ID with another owner.
    // Earlier code admitted the empty list and tried to continue a blocked
    // graph, rather than rejecting its ambiguous proof subject.
    const arenaOwner = {
      id: "runtime:arena", label: "Arena state owner",
      kind: "state" as const, technicalRole: "arena",
      gameplayPurpose: "Admission", evidenceIds: [ownId],
      usedByScenarioIds: [scenarioId], orphan: false,
    };
    const duplicateComponent = {
      ...audit,
      inspection: { hiddenGameplayDefects: {
        scenarioAudit: {
          graph: {
            ...graph,
            components: [arenaOwner, {
              ...arenaOwner, label: "Another component with this source ID",
            }],
          },
          defectResolution: gate,
        },
      } },
    } as unknown as SelectedMapAuditRun;
    expect(() => applySelectedMapAuditModelResponses({
      audit: duplicateComponent,
      responses: {
        ...responses,
        resolutions: [{
          taskId: task!.id,
          resolution: {
            causalLinkId: id,
            scenarioId,
            disposition: "COUNTERPROOF_SEARCH_REQUIRED" as const,
            evidenceIds: [],
          },
        }],
      },
    })).toThrow(/ambiguous causal scope/);
  });
});


describe("component-linked risk ordering within the existing proof stage", () => {
  it("ranks linked navigation by gameplay impact but keeps earlier obligations first", () => {
    const finding = (id: string, componentId: string) => ({
      causalLinkId: id, scenarioId: "scenario:source",
      componentIds: [componentId], subjectIds: [],
      knowledgeRequirementIds: [], evidenceIds: [],
      validationReason: "Decide selected-source proof",
      proofNavigation: {
        proofGoal: "Resolve the contradiction",
        provenClaims: [], missingClaims: ["Deciding source witness"],
        route: [], evidenceSubstitutions: [], historicalSearchHints: [],
        historyPressure: 0, familyProofCriteria: [],
        proofStopRule: "Stop on deciding proof",
        runtimeRequired: false,
      },
    });
    const input = {
      admission: { firstBlockingStage: undefined },
      procedure: {},
      graph: { causalLinks: [], knowledgeRequirements: [] },
      defectResolution: {}, world: {}, auditRevision: "revision:priority",
      intent: { schemaVersion: 1, id: "intent:priority",
        evidence: [], nodes: [], edges: [], invariants: [], unknowns: [] },
      needValidationFindings: [
        finding("link:medium", "runtime:structures"),
        finding("link:high", "runtime:arena"),
        finding("link:unlinked", "component:unknown"),
      ],
      analysisPriorities: [
        { surfaceId: "runtime:structures", criticality: "medium", score: 4,
          historyPressure: 20, rigDemand: 0 },
        { surfaceId: "runtime:arena", criticality: "high", score: 6,
          historyPressure: 0, rigDemand: 0 },
      ],
    } as any;
    expect(deriveAuditModelTaskPackets(input).map(task => task.causalLinkId))
      .toEqual(["link:high", "link:medium", "link:unlinked"]);
    expect(deriveAuditModelTaskPackets({
      ...input, analysisPriorities: [],
    }).map(task => task.causalLinkId))
      .toEqual(["link:medium", "link:high", "link:unlinked"]);
    const withEarlier = deriveAuditModelTaskPackets({
      ...input,
      auditObligations: [{
        id: "obligation:intent", stage: "UNDERSTAND",
        title: "Resolve source intent", reason: "Intent incomplete",
        missingProof: "Authored flow", validationTest: "Trace source",
        subjectIds: [], componentIds: [], evidenceIds: [],
      }],
    });
    expect(withEarlier[0]?.stage).toBe("UNDERSTAND");
    expect(withEarlier[0]?.kind).toBe("AUDIT_OBLIGATION");
    expect(withEarlier.filter(task => task.kind === "PROOF_NAVIGATION")
      .map(task => task.causalLinkId))
      .toEqual(["link:high", "link:medium", "link:unlinked"]);

    // Priority is only assigned to exact selected-source component IDs.
    const obligations = [
      { id: "low", componentIds: ["runtime:structures"] },
      { id: "high", componentIds: ["runtime:arena"] },
      { id: "unlinked", componentIds: [] },
    ].map(item => ({
      ...item, stage: "UNDERSTAND", source: "detection-gap",
      validationGroupKey: "source:" + item.id,
      title: "Resolve " + item.id, reason: "Missing source proof",
      missingProof: "Deciding source witness", validationTest: "Trace source",
      subjectIds: [], evidenceIds: [],
    }));
    const obligationInput = {
      ...input, needValidationFindings: [], auditObligations: obligations,
    };
    const taskIds = (args: typeof input) => deriveAuditModelTaskPackets(args)
      .map(task => task.id);
    expect(taskIds(obligationInput)).toEqual([
      "task:audit-obligation:high", "task:audit-obligation:low",
      "task:audit-obligation:unlinked",
    ]);
    expect(taskIds({ ...obligationInput, analysisPriorities: [] })).toEqual([
      "task:audit-obligation:low", "task:audit-obligation:high",
      "task:audit-obligation:unlinked",
    ]);
  });
});

describe("obligation packet memory ownership", () => {
  it("reuses only immutable empties and proof policy, without merging task identities or evidence", () => {
    const evidence = {
      id: "ev:shared", origin: "source-code", scope: "selected-artifact",
      locator: "behavior_packs/BP/scripts/main.js:7:9", summary: "Exact authored source",
    };
    const input = {
      admission: { firstBlockingStage: undefined },
      procedure: {}, graph: {}, defectResolution: {}, world: {},
      auditRevision: "revision:source-only",
      intent: {
        schemaVersion: 1, id: "intent:selected", artifactId: "selected",
        evidence: [evidence], nodes: [], edges: [], invariants: [], unknowns: [],
      },
      auditObligations: [
        { id: "obligation:a", title: "Resolve A", reason: "Source A", stage: "UNDERSTAND",
          subjectIds: [], componentIds: [], evidenceIds: [], missingProof: "Proof A" },
        { id: "obligation:b", title: "Resolve B", reason: "Source B", stage: "UNDERSTAND",
          subjectIds: [], componentIds: [], evidenceIds: [], missingProof: "Proof B" },
        { id: "obligation:c", title: "Resolve C", reason: "Source C", stage: "UNDERSTAND",
          subjectIds: ["actor:real"], componentIds: [], evidenceIds: ["ev:shared"],
          missingProof: "Proof C" },
      ],
    } as any;
    const tasks = deriveAuditModelTaskPackets(input);
    const [a, b, c] = tasks;
    expect(tasks.map(task => task.id)).toEqual([
      "task:audit-obligation:obligation:a",
      "task:audit-obligation:obligation:b",
      "task:audit-obligation:obligation:c",
    ]);
    expect(a?.allowedOutputs).toBe(b?.allowedOutputs);
    expect(a?.forbiddenActions).toBe(b?.forbiddenActions);
    expect(a?.evidenceIds).toBe(b?.evidenceIds);
    expect(a?.evidenceContext).toBe(b?.evidenceContext);
    expect(a?.requiredKnowledgeIds).toBe(b?.requiredKnowledgeIds);
    expect(a?.knowledgeContext).toBe(b?.knowledgeContext);
    expect(Object.isFrozen(a?.allowedOutputs)).toBe(true);
    expect(Object.isFrozen(a?.evidenceIds)).toBe(true);
    expect(c?.evidenceIds).toEqual(["ev:shared"]);
    expect(c?.evidenceContext).toEqual([{
      id: "ev:shared", kind: "selected-artifact-evidence",
      origin: "source-code", locator: evidence.locator, summary: evidence.summary,
    }]);
    expect(c?.evidenceIds).not.toBe(a?.evidenceIds);
    expect(a?.unresolvedObligationIds).toEqual(["obligation:a"]);
    expect(b?.unresolvedObligationIds).toEqual(["obligation:b"]);
    expect(c?.unresolvedObligationIds).toEqual(["obligation:c"]);
    expect(a?.missingClaims).toEqual(["Proof A"]);
    expect(b?.missingClaims).toEqual(["Proof B"]);
    expect(c?.missingClaims).toEqual(["Proof C"]);
    expect(a?.stopCondition).toContain("Do not promote it directly");
  });
});


describe("one-batch Knowledge query reuse", () => {
  it("keeps duplicate task queries equivalent and does not reuse results across catalogs", () => {
    const catalog = {
      schemaVersion: 1,
      sources: [{ id: "source:official", title: "Documented inventory behavior",
        url: "https://learn.microsoft.com/minecraft/creator/",
        authority: "official", confidence: "documented", retrievedDate: "2026-10-30" }],
      facts: [{ id: "knowledge:arena-inventory", domain: "inventory",
        subject: "Arena inventory", statement: "Arena inventory state management",
        classification: "engine-fact", applicability: { editions: ["bedrock"] },
        sourceIds: ["source:official"], capabilityTags: ["arena"],
        riskSurfaces: ["inventory"] }],
      relations: [],
    };
    const obligation = (id: string) => ({
      id, source: "gameplay-closure", stage: "UNDERSTAND",
      title: "Resolve inventory source", reason: "Trace arena inventory state",
      missingProof: "Selected-source inventory state transition",
      validationTest: "Review exact guard and effect",
      validationGroupKey: "inventory:state",
      subjectIds: ["state:inventory"], componentIds: [],
      evidenceIds: ["ev:inventory"],
    });
    const input = {
      admission: { firstBlockingStage: undefined },
      procedure: {}, graph: {}, defectResolution: {}, world: {},
      auditRevision: "revision:knowledge-batch",
      intent: { schemaVersion: 1, id: "intent:selected", artifactId: "selected",
        evidence: [{ id: "ev:inventory", origin: "source-code",
          scope: "selected-artifact",
          locator: "behavior_packs/BP/scripts/inventory.js:14:4",
          summary: "Authored inventory state" }],
        nodes: [{ id: "state:inventory", kind: "state",
          label: "Arena inventory", status: "authored",
          evidenceIds: ["ev:inventory"] }],
        edges: [], invariants: [], unknowns: [] },
      auditObligations: [obligation("obligation:a"), obligation("obligation:b")],
      knowledgeCatalog: catalog, knowledgeEdition: "bedrock",
    } as any;
    const [first, second] = deriveAuditModelTaskPackets(input);
    expect(first?.id).not.toBe(second?.id);
    expect(first?.knowledgeLookup?.query).toBe(second?.knowledgeLookup?.query);
    expect(first?.retrievedKnowledge?.status).toBe("MATCHED");
    expect(second?.retrievedKnowledge).toEqual(first?.retrievedKnowledge);
    expect(first?.retrievedKnowledge?.references.map(item => item.knowledgeId))
      .toEqual(["knowledge:arena-inventory"]);
    expect(first?.retrievedKnowledge?.references[0]?.authority)
      .toBe("RETRIEVED_REFERENCE_NOT_BUG_PROOF");

    // Neither duplicate evidence nor duplicate subject identity may
    // select a Knowledge reference, irrespective of array order. A page
    // with only unresolved subjects must not touch the catalog body.
    let catalogReads = 0;
    const observedCatalog = {
      ...catalog,
      get facts() { catalogReads += 1; return catalog.facts; },
    };
    const duplicateEvidence = {
      ...input.intent.evidence[0],
      scope: "external-reference", locator: "previous-map/inventory.js:1",
    };
    for (const ambiguous of [
      { ...input.intent, evidence: [duplicateEvidence, ...input.intent.evidence] },
      { ...input.intent, evidence: [...input.intent.evidence, duplicateEvidence] },
      { ...input.intent, nodes: [...input.intent.nodes, { ...input.intent.nodes[0] }] },
    ]) {
      const tasks = deriveAuditModelTaskPackets({
        ...input, intent: ambiguous, knowledgeCatalog: observedCatalog,
      });
      expect(tasks.map(task => task.id)).toEqual([first?.id, second?.id]);
      expect(tasks.every(task => task.knowledgeLookup?.grounding === "GOAL_ONLY"))
        .toBe(true);
      expect(tasks.every(task => task.retrievedKnowledge === undefined)).toBe(true);
    }
    expect(catalogReads).toBe(0);
    const grounded = deriveAuditModelTaskPackets({
      ...input, knowledgeCatalog: observedCatalog,
    });
    expect(grounded).toEqual([first, second]);
    expect(catalogReads).toBe(1);

    // The visible page must equal the complete canonical packet while the
    // unrequested page keeps its identity, evidence and all proof fields.
    const page = deriveAuditModelTaskPackets({ ...input, referenceRange: { offset: 1, limit: 1 } });
    const noReferences = deriveAuditModelTaskPackets({ ...input, referenceRange: { offset: 0, limit: 0 } });
    const withoutReferences = ({ knowledgeLookup, retrievedKnowledge, developerPractice, ...task }:
      NonNullable<typeof first>) => task;
    expect(page).toHaveLength(2);
    expect(page[1]).toEqual(second);
    expect(page[0]).toEqual(withoutReferences(first!));
    expect(noReferences).toEqual([withoutReferences(first!), withoutReferences(second!)]);
    expect(deriveAuditModelTaskPackets({ ...input, referenceRange: { offset: 2, limit: 12 } }))
      .toEqual(noReferences);
    expect(() => deriveAuditModelTaskPackets({ ...input, referenceRange: { offset: -1, limit: 1 } }))
      .toThrow("Model task reference range");

    const next = deriveAuditModelTaskPackets({ ...input,
      knowledgeCatalog: { ...catalog, facts: [
        { ...catalog.facts[0]!, id: "knowledge:replacement" },
      ] },
    });
    expect(next[0]?.retrievedKnowledge?.references.map(item => item.knowledgeId))
      .toEqual(["knowledge:replacement"]);
    expect(first?.retrievedKnowledge?.references.map(item => item.knowledgeId))
      .toEqual(["knowledge:arena-inventory"]);
  });
});

describe("unclassified source-effect relationship reuse", () => {
  it("retains exact value guard and source return candidates without inventing gameplay", () => {
    const selected = { artifactId: "selected", relativePath: "scripts/novel.js" };
    const alternateSource = {
      artifactId: "selected", relativePath: "functions/alternate.mcfunction",
    };
    const ids = ["op:write", "effect:open", "return:accepted"];
    const alternateIds = ["op:other-write", "effect:other-open", "return:other"];
    const intent: GameplayIntentModel = {
      schemaVersion: 1, id: "novel", artifactId: "selected",
      evidence: [
        ...ids.map(id => ({
          id, origin: "source-code" as const, scope: "selected-artifact" as const,
          locator: "scripts/novel.js:10:1", summary: "Exact authored source",
        })),
        ...alternateIds.map(id => ({
          id, origin: "source-code" as const, scope: "selected-artifact" as const,
          locator: "functions/alternate.mcfunction:10:1",
          summary: "Same typed source behavior with unrelated names",
        })),
        { id: "effect:foreign", origin: "historical-diff" as const,
          scope: "external-reference" as const, locator: "old/novel.js:4",
          summary: "Historical source" },
        { id: "design:open", origin: "game-design-spec" as const,
          designStatus: "approved" as const, scope: "selected-artifact" as const,
          locator: "design/flow.md#objective", summary: "Approved authored objective" },
        { id: "cue:open", origin: "translation" as const,
          scope: "selected-artifact" as const,
          locator: "resource_packs/base/texts/en_US.lang#L12",
          summary: "Authored player-facing copy",
          playerFacingText: { key: "gate.prompt", text: "Open the door" } },
      ],
      nodes: [{
        id: "objective:gate", kind: "objective", label: "Possible objective",
        status: "authored", evidenceIds: ["effect:open", "design:open", "cue:open"],
      }],
      edges: [], invariants: [],
      unknowns: [{
        id: "unknown:entry", question: "What is the intended mechanic?",
        blockedSubjectIds: ["objective:gate"], sourceEntryRegionId: "source:entry",
        evidenceIds: [...ids, "effect:foreign"],
      }, {
        id: "unknown:other", question: "What does the alternate source do?",
        blockedSubjectIds: [], sourceEntryRegionId: "source:other",
        evidenceIds: alternateIds,
      }],
    };
    const step = (id: string, kind: string, operation?: string) => ({
      id, kind, executionRegionId: "source:entry", source: selected,
      ...(operation === undefined ? {} : { operation }),
      ...(operation === "write" ? { authoredWriteValueSyntax: "string:literal" } : {}),
    });
    const alternateStep = (id: string, kind: string, operation?: string) => ({
      id, kind, executionRegionId: "source:other", source: alternateSource,
      ...(operation === undefined ? {} : { operation }),
      ...(operation === "write" ? { authoredWriteValueSyntax: "string:literal" } : {}),
    });
    const context = [{
      unknownId: "unknown:entry", entryRegionId: "source:entry",
      materialEvidenceIds: ids, materialIdsWithoutEffectSlice: [],
      effectPaths: [{
        effectId: "effect:open", effectKind: "world-effect",
        worldEffectKind: "block-mutation", targetLabel: "open door",
        evidenceStatus: "CANDIDATE_INGRESS", effectGuards: [],
        guardStateReadIds: ["op:read"],
        sourceLocalStateValueHandoffs: [{
          guardReadOperationId: "op:read", writeOperationId: "op:write",
          surfaceId: "state:session", receiverHint: "world",
          authoredValue: "armed", scalarKind: "string", origin: "SOURCE_LOCAL",
        }],
        candidateOutcomeIds: ["return:accepted", "return:unrelated"],
        matchingIngress: [{
          executionEdgeIds: ["edge:entry"], pathGuards: [],
          temporalBoundaryEvidence: [], candidateCallerStateWriteIds: [],
        }],
        candidateFeatureContextIds: [],
      }, {
        effectId: "effect:foreign", effectKind: "world-effect",
        worldEffectKind: null, targetLabel: "old map effect",
        evidenceStatus: "NO_KNOWN_INGRESS", effectGuards: [],
        guardStateReadIds: [], sourceLocalStateValueHandoffs: [],
        candidateOutcomeIds: [], matchingIngress: [],
        candidateFeatureContextIds: [],
      }],
    }, {
      unknownId: "unknown:other", entryRegionId: "source:other",
      materialEvidenceIds: alternateIds,
      materialIdsWithoutEffectSlice: [],
      effectPaths: [{
        effectId: "effect:other-open", effectKind: "world-effect",
        worldEffectKind: "block-mutation", targetLabel: "unrelated label",
        evidenceStatus: "CANDIDATE_INGRESS", effectGuards: [],
        guardStateReadIds: ["op:other-read"],
        sourceLocalStateValueHandoffs: [{
          guardReadOperationId: "op:other-read",
          writeOperationId: "op:other-write",
          surfaceId: "state:other", receiverHint: "alternate",
          authoredValue: "different", scalarKind: "string", origin: "SOURCE_LOCAL",
        }],
        candidateOutcomeIds: ["return:other"],
        matchingIngress: [{
          executionEdgeIds: ["edge:other"], pathGuards: [],
          temporalBoundaryEvidence: [], candidateCallerStateWriteIds: [],
        }],
        candidateFeatureContextIds: [],
      }],
    }] as any;
    const auditInput: Parameters<typeof deriveAuditModelTaskPackets>[0] = {
      admission: { policy: "selected-map-audit-ordered-admission",
        status: "BLOCKED", firstBlockingStage: "UNDERSTAND", issues: [] },
      procedure: { checkpoints: [] } as any,
      graph: {
        causalLinks: [],
        gameplayJourneyCandidates: [{
          id: "journey:gate", exactSourceFlowIds: ["flow:entry", "flow:entry"],
          subjectIds: ["objective:gate"], evidenceIds: ["effect:open"],
        }],
        sourceFlowCandidates: [{
        id: "flow:entry", entryRegionId: "source:entry",
        entryKind: "script-function", sourceTraceStatus: "SOURCE_ROOT_TRACE",
        sourceSteps: [step("op:write", "state", "write"),
          step("effect:open", "world-effect"),
          step("return:accepted", "return"),
          { ...step("effect:foreign", "world-effect"),
            source: { artifactId: "old", relativePath: selected.relativePath } }],
        branchPoints: [], sourceHandoffs: [], unresolvedExecutionEdgeIds: [],
      }, {
        id: "flow:other", entryRegionId: "source:other",
        entryKind: "mcfunction", sourceTraceStatus: "SOURCE_ROOT_TRACE",
        sourceSteps: [
          alternateStep("op:other-write", "state", "write"),
          alternateStep("effect:other-open", "world-effect"),
          alternateStep("return:other", "return"),
        ],
        branchPoints: [], sourceHandoffs: [], unresolvedExecutionEdgeIds: [],
      }],
      } as any,
      sourceEffectContext: context,
      intent, defectResolution: {} as any, world: {} as any,
      auditRevision: "revision:novel",
      auditObligations: [{
        id: "uninterpreted-gameplay-intent", source: "gameplay-closure",
        stage: "UNDERSTAND", title: "Reconstruct source behavior",
        reason: "Unclassified material effect", missingProof: "Authored relationships",
        validationTest: "Examine exact source slice",
        validationGroupKey: "understand:novel",
        subjectIds: ["unknown:entry", "unknown:other"],
        componentIds: [], evidenceIds: [],
      }],
    };
    const tasks = deriveAuditModelTaskPackets(auditInput);
    const task = tasks.find(item => item.kind === "AUDIT_OBLIGATION")!;
    const effect = task.sourceInvestigation?.entries[0]?.effectPaths?.[0];
    expect(task.sourceInvestigation?.entries[0]?.effectPaths).toHaveLength(1);
    expect(effect?.sourceLocalStateValueHandoffs[0]?.writeOperationId).toBe("op:write");
    expect(effect?.candidateOutcomeIds).toEqual(["return:accepted"]);
    expect(task.evidenceIds).not.toContain("effect:foreign");
    expect(task.sourceInvestigation?.entries.map(entry =>
      entry.behaviorShape?.status)).toEqual([
        "STRUCTURAL_CANDIDATE", "STRUCTURAL_CANDIDATE",
      ]);
    expect(task.sourceInvestigation?.entries[0]?.gameplayEvidenceInquiry)
      .toMatchObject({
        designDisposition: "grounded-design",
        approvedDesignEvidenceIds: ["design:open"],
        playerFacingEvidenceIds: ["cue:open"],
      });
    expect(task.sourceInvestigation?.entries[0]?.candidateJourneyIds)
      .toEqual(["journey:gate"]);
    expect(task.sourceInvestigation?.entries[1]?.gameplayEvidenceInquiry)
      .toMatchObject({
        designDisposition: "implementation-only",
        approvedDesignEvidenceIds: [],
      });
    expect(task.sourceInvestigation?.structuralAnalogs).toMatchObject([{
      comparison: {
        disposition: "STRUCTURAL_ANALOG_CANDIDATE",
        proofBoundary: "SOURCE_STRUCTURE_NOT_GAMEPLAY_EQUIVALENCE_OR_RUNTIME",
      },
      gameplayContrast: {
        leftDesignEvidenceIds: ["design:open"],
        rightDesignEvidenceIds: [],
        leftPlayerFacingEvidenceIds: ["cue:open"],
        missingIndependentDesignFor: ["unknown:other"],
        entryKindsDiffer: true,
        proof: "SOURCE_ANALOGY_NOT_GAMEPLAY_EQUIVALENCE",
      },
    }]);
    expect(task.evidenceIds).not.toContain("design:open");

    // Preserve EVERY independently named obligation, but never rescan all
    // unknowns and source-flow candidates for unrelated operation IDs.
    const otherObligations = Array.from({ length: 256 }, (_, index) => ({
      ...auditInput.auditObligations![0]!,
      id: "discovery-challenge:operation:" + index,
      source: "discovery-challenge" as const,
      subjectIds: ["source-operation:" + index],
      evidenceIds: [],
    }));
    const expanded = deriveAuditModelTaskPackets({
      ...auditInput,
      auditObligations: [...otherObligations,
        ...(auditInput.auditObligations ?? [])],
    });
    expect(expanded).toHaveLength(otherObligations.length + tasks.length);
    expect(expanded.slice(0, otherObligations.length).every(item =>
      item.kind === "AUDIT_OBLIGATION" &&
      item.sourceInvestigation === undefined)).toBe(true);
    expect(expanded.at(-1)?.sourceInvestigation)
      .toEqual(task.sourceInvestigation);
    expect(expanded.at(-1)?.evidenceIds).toEqual(task.evidenceIds);
    expect(expanded.at(-1)?.unresolvedObligationIds)
      .toEqual(task.unresolvedObligationIds);

    const propose = (kind: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE" |
      "SOURCE_EFFECT_RETURN_CANDIDATE", fromStepId: string, toStepId: string) =>
      reviewAuditModelSourceInterpretation(task, {
        taskId: task.id, unknownId: "unknown:entry",
        fromStepId, toStepId, sourceClaim: kind,
        proposedGameplayMeaning: "These operations might describe a player action.",
        disconfirmingQuestion: "Could a different session or branch disprove this?",
      }, "selected");
    expect(propose("SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE",
      "op:write", "effect:open")).toMatchObject({
      disposition: "SOURCE_RELATION_CANDIDATE",
      sourceProjectionEligibility: "ROOTED_TYPED_SOURCE_CANDIDATE",
      sourceRelationEvidenceIds: ["effect:open", "op:write"],
    });
    expect(propose("SOURCE_EFFECT_RETURN_CANDIDATE",
      "effect:open", "return:accepted").disposition)
      .toBe("SOURCE_RELATION_CANDIDATE");
    expect(propose("SOURCE_EFFECT_RETURN_CANDIDATE",
      "op:write", "return:accepted")).toMatchObject({
      disposition: "SOURCE_RELATION_UNRESOLVED",
      sourceProjectionEligibility: "TYPED_SOURCE_RELATION_MISSING",
    });
    const relation = {
      taskId: task.id, unknownId: "unknown:entry",
      fromStepId: "op:write", toStepId: "effect:open",
      sourceClaim: "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE" as const,
      proposedGameplayMeaning: "These operations might describe a player action.",
      disconfirmingQuestion: "Could a different session or branch disprove this?",
    };
    const unreachable = {
      ...task, sourceInvestigation: {
        ...task.sourceInvestigation!,
        entries: task.sourceInvestigation!.entries.map(entry =>
          entry.unknownId !== "unknown:entry" ? entry : {
            ...entry, sourceTraceStatus: "DISCONNECTED_SOURCE_REGION" as const,
            unresolvedExecutionEdgeIds: ["edge:missing-root"],
          }),
      },
    };
    const unreachableReview = reviewAuditModelSourceInterpretation(
      unreachable, relation, "selected");
    expect(unreachableReview).toMatchObject({
      disposition: "SOURCE_RELATION_CANDIDATE",
      sourceProjectionEligibility: "SOURCE_ENTRY_NOT_ROOTED",
    });
    expect(unreachableReview.nextEvidenceQuestion).toContain("edge:missing-root");

    const noIngress = {
      ...task, sourceInvestigation: {
        ...task.sourceInvestigation!,
        entries: task.sourceInvestigation!.entries.map(entry =>
          entry.unknownId !== "unknown:entry" ? entry : {
            ...entry,
            effectPaths: entry.effectPaths?.map(effect => ({
              ...effect, evidenceStatus: "NO_KNOWN_INGRESS" as const,
            })),
          }),
      },
    };
    const ingressReview = reviewAuditModelSourceInterpretation(
      noIngress, relation, "selected");
    expect(ingressReview).toMatchObject({
      disposition: "SOURCE_RELATION_CANDIDATE",
      sourceProjectionEligibility: "EFFECT_INGRESS_UNVERIFIED",
    });
    expect(ingressReview.nextEvidenceQuestion).toContain("edge:entry");
    expect(() => propose("SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE",
      "op:write", "effect:foreign")).toThrow(/foreign operation IDs/);
  });
});

describe("EVALUATE source-scoped indicators on existing task", () => {
  it("uses the exact active source link, never neighboring or external evidence", () => {
    const preset = buildGameplayAuditScenarioPreset({ hasDeferredWork: true });
    const terminal = preset.scenarios.find(s => s.kind === "terminal-collision")!;
    const id = "preset:" + terminal.id;
    const intent: GameplayIntentModel = {
      schemaVersion: 1, id: "intent:current", artifactId: "selected",
      evidence: [
        { id: "ev:terminal", origin: "source-code",
          scope: "selected-artifact", locator: "scripts/end.js:12:4",
          summary: "Current terminal operation" },
        { id: "ev:foreign", origin: "source-code",
          scope: "external-reference", locator: "older/end.js:12:4",
          summary: "Previous map terminal operation" },
      ],
      nodes: [{ id: "state:end", kind: "state", label: "Terminal owner",
        status: "authored", evidenceIds: ["ev:terminal"] }],
      edges: [], invariants: [], unknowns: [],
    };
    const graph: GameplayScenarioGraph = {
      schemaVersion: 1, policy: "scenario-driven-causal-audit",
      scenarios: [{
        id, label: terminal.kind, gameplayStage: terminal.flowStage,
        purpose: terminal.reason, sourceSubjectIds: ["state:end"],
        componentIds: ["component:start", "component:end"],
        causalLinkIds: ["link:end"], requiredKnowledgeIds: [],
        playerCounts: [], composedScenarioIds: [],
      }],
      components: [{
        id: "component:start", label: "Start", kind: "state",
        technicalRole: "state", gameplayPurpose: "Round end",
        evidenceIds: ["ev:terminal"], usedByScenarioIds: [id], orphan: false,
      }, {
        id: "component:end", label: "Result", kind: "outcome",
        technicalRole: "outcome", gameplayPurpose: "Round end",
        evidenceIds: ["ev:terminal"], usedByScenarioIds: [id], orphan: false,
      }],
      causalLinks: [{
        id: "link:end", scenarioId: id,
        fromComponentId: "component:start", toComponentId: "component:end",
        purpose: "Result commit", evidenceIds: ["ev:terminal"],
        subjectIds: ["state:end"],
        componentIds: ["component:start", "component:end"],
        knowledgeRequirementIds: [], impactPathComponentIds: [],
        impactPathEvidenceIds: [], dimensionEvidence: {},
        status: "DETECTION_GAP", reason: "Result guard not proven",
      }],
      knowledgeRequirements: [], knowledgeReceipts: [],
      requiredInspectionGraph: {
        policy: "required-inspection-graph", nodes: [], receipts: [],
      },
    };
    const checkpoint: MandatoryAuditCheckpointReceipt = {
      id: "C6", block: "EVALUATE", label: "Terminal Ownership",
      status: "OPEN", reasonCode: "OBLIGATION_INCOMPLETE",
      blocksPublication: true, evidenceIds: ["ev:terminal"],
      outputIds: [], obligations: [], reason: "Terminal source unverified",
      investigationScenarioIds: [id],
    };
    const run = (overrides: Record<string, unknown> = {}) =>
      deriveAuditModelTaskPackets({
        admission: { firstBlockingStage: "EVALUATE" } as any,
        procedure: { checkpoints: [checkpoint] } as any,
        graph, scenarioPreset: preset, intent,
        world: {} as any, defectResolution: {} as any,
        auditRevision: "revision:selected",
        ...overrides,
      });
    const tasks = run();
    expect(tasks).toHaveLength(1);
    const task = tasks[0]!;
    expect(task).toMatchObject({
      id: "task:checkpoint:C6", kind: "CHECKPOINT_REASONING",
      stage: "EVALUATE", subjectIds: ["state:end"],
      componentIds: ["component:end", "component:start"],
      evidenceIds: ["ev:terminal"],
      scenarioIndicators: [{
        authority: "SCOPED_EVALUATE_QUESTION_NOT_DEFECT_PROOF",
        scenarioId: id, kind: "terminal-collision",
        sourceEvidenceIds: ["ev:terminal"],
        causalLinkIds: ["link:end"],
      }],
    });
    expect(task.decisionNeeded).toContain("selected-source-bound");
    expect(task.scenarioIndicators?.[0]?.indicator.counterProofToSeek)
      .toMatch(/guard/i);
    expect(graph.causalLinks[0]?.status).toBe("DETECTION_GAP");
    expect(tasks.some(x => x.kind === "COUNTERPROOF_SEARCH")).toBe(false);
    expect(run({ intent: { ...intent,
      evidence: intent.evidence.filter(x => x.id !== "ev:terminal") },
    })[0]?.scenarioIndicators).toBeUndefined();
    expect(run({ graph: { ...graph, scenarios: [{
      ...graph.scenarios[0]!, label: "unrelated",
    }] } })[0]?.scenarioIndicators).toBeUndefined();
    expect(run({ graph: { ...graph,
      causalLinks: [graph.causalLinks[0]!, { ...graph.causalLinks[0]! }],
    } })[0]?.scenarioIndicators).toBeUndefined();
    expect(run({ procedure: { checkpoints: [{
      ...checkpoint, investigationScenarioIds: ["preset:foreign"],
    }] } })[0]?.scenarioIndicators).toBeUndefined();
    expect(run({ scenarioPreset: undefined })[0]?.scenarioIndicators)
      .toBeUndefined();
    expect(run({ intent: { ...intent, evidence: [
      ...intent.evidence,
      { ...intent.evidence[0]!, scope: "external-reference" },
    ] } })[0]?.scenarioIndicators).toBeUndefined();

    // A C9 detection gap has no closure proof, but still owns an exact
    // selected-source investigation question.
    const c9: MandatoryAuditCheckpointReceipt = {
      ...checkpoint,
      id: "C9", label: "Cross-System Scenario Coverage", evidenceIds: [],
    };
    const singleC9 = run({ procedure: { checkpoints: [c9] } })[0]!;
    expect(singleC9.scenarioIndicators).toHaveLength(1);
    expect(singleC9.evidenceIds).toEqual(["ev:terminal"]);
    expect(singleC9.evidenceContext).toMatchObject([{
      id: "ev:terminal", kind: "selected-artifact-evidence",
    }]);
    expect(c9.status).toBe("OPEN");
    expect(c9.evidenceIds).toEqual([]);
    // The identical source-scoped terminal question is not duplicated
    // when the specialized C6 task and C9 both block.
    const both = run({
      procedure: { checkpoints: [checkpoint, c9] },
    });
    expect(both.map(x => x.id)).toEqual([
      "task:checkpoint:C6", "task:checkpoint:C9",
    ]);
    expect(both[0]?.scenarioIndicators).toHaveLength(1);
    expect(both[1]?.scenarioIndicators).toBeUndefined();
    expect(run({ procedure: { checkpoints: [{
      ...checkpoint, id: "C1", investigationScenarioIds: [],
    }] } })[0]?.scenarioIndicators).toBeUndefined();
    expect(run({ graph: { ...graph, causalLinks: [{
      ...graph.causalLinks[0]!, evidenceIds: ["ev:foreign"],
    }] } })[0]?.scenarioIndicators).toBeUndefined();
  });
});

const makeSharedSourceObligation = (
  id: string, key = "owner:wave",
  source: AuditObligation["source"] = "discovery-challenge",
  stage: AuditObligation["stage"] = "UNDERSTAND",
): AuditObligation => ({
  id, source, stage, validationGroupKey: key,
  title: "Resolve source step", reason: "different source fact: " + id,
  missingProof: "Exact selected-source gameplay owner",
  validationTest: "Trace authored owner and player-visible effect",
  subjectIds: [], componentIds: [], evidenceIds: ["evidence:" + id],
});
const makeSharedSourceTask = (item: AuditObligation): AuditModelTaskPacket => ({
  schemaVersion: 1, policy: "bounded-audit-model-task",
  id: "task:audit-obligation:" + item.id, auditRevision: "revision:pinned",
  kind: "AUDIT_OBLIGATION", stage: item.stage, goal: item.title,
  decisionNeeded: item.reason, subjectIds: [], componentIds: [],
  requiredKnowledgeIds: [], evidenceIds: item.evidenceIds,
  evidenceContext: [], unresolvedEvidenceIds: [], knowledgeContext: [],
  unresolvedObligationIds: [item.id], allowedOutputs: [],
  forbiddenActions: [], stopCondition: "Unresolved proof remains",
});

describe("shared-source AI investigation is not shared proof", () => {
  it("reviews distinct source questions before repeating one large owner", () => {
    const obligations = [
      ...Array.from({ length: 19 }, (_, i) =>
        makeSharedSourceObligation("long:" + i, "owner:long")),
      makeSharedSourceObligation("other", "owner:other"),
      makeSharedSourceObligation("later", "owner:later",
        "discovery-challenge", "PROVE"),
    ];
    const tasks = obligations.map(makeSharedSourceTask);
    const batches = planAuditModelInvestigationBatches({ tasks, obligations });
    expect(batches.map(batch => [
      batch.stage, batch.validationGroupKey, batch.members.length,
    ])).toEqual([
      ["UNDERSTAND", "owner:long", 8],
      ["UNDERSTAND", "owner:other", 1],
      ["UNDERSTAND", "owner:long", 8],
      ["UNDERSTAND", "owner:long", 3],
      ["PROVE", "owner:later", 1],
    ]);
    expect(batches.flatMap(batch => batch.members.map(member =>
      member.taskOffset)).sort((a, b) => a - b))
      .toEqual(tasks.map((_, index) => index));
  });

  it("keeps earlier source-ranked work ahead of a larger lower-ranked batch", () => {
    const obligations = [
      makeSharedSourceObligation("priority", "owner:priority"),
      ...Array.from({ length: 9 }, (_, i) =>
        makeSharedSourceObligation("volume:" + i, "owner:volume")),
    ];
    const batches = planAuditModelInvestigationBatches({
      obligations, tasks: obligations.map(makeSharedSourceTask),
    });
    expect(batches[0]?.validationGroupKey).toBe("owner:priority");
    expect(batches.flatMap(batch => batch.members.map(member => member.taskOffset))
      .sort((a, b) => a - b)).toEqual(obligations.map((_, i) => i));
  });

  it("schedules every obligation exactly once with bounded groups and separate reasons", () => {
    const obligations = [
      ...Array.from({ length: 19 }, (_, i) => makeSharedSourceObligation("edge:" + i)),
      makeSharedSourceObligation("different:owner", "owner:other"),
      makeSharedSourceObligation("different:stage", "owner:wave", "discovery-challenge", "PROVE"),
      makeSharedSourceObligation("different:source", "owner:wave", "detection-gap"),
    ];
    const tasks = obligations.map(makeSharedSourceTask);
    const batches = planAuditModelInvestigationBatches({ tasks, obligations });
    const main = batches.filter(batch =>
      batch.stage === "UNDERSTAND" && batch.source === "discovery-challenge" &&
      batch.validationGroupKey === "owner:wave");
    expect(main.map(batch => batch.members.length)).toEqual([8, 8, 3]);
    expect(main.flatMap(batch => batch.members.map(member => member.individualReason)))
      .toEqual(obligations.slice(0, 19).map(item => item.reason));
    const offsets = batches.flatMap(batch => batch.members.map(member => member.taskOffset))
      .sort((a, b) => a - b);
    expect(offsets).toEqual(tasks.map((_, index) => index));
    expect(batches.every(batch => batch.members.length > 0 &&
      batch.members.length <= 8 &&
      batch.proofBoundary === "SHARED_SOURCE_REVIEW_NOT_SHARED_PROOF_OR_MODEL_RESPONSE"))
      .toBe(true);
  });

  it("keeps causal links, special source investigations and independent proofs isolated", () => {
    const obligations = [
      makeSharedSourceObligation("one"), makeSharedSourceObligation("two"),
      { ...makeSharedSourceObligation("three"), missingProof: "Other proof" },
      { ...makeSharedSourceObligation("four"), validationTest: "Other question" },
    ];
    const tasks = obligations.map(makeSharedSourceTask);
    tasks[1] = { ...tasks[1]!, sourceInvestigation: {
      authority: "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF",
      entries: [], omittedEntries: 0,
    } };
    tasks[2] = { ...tasks[2]!, causalLinkId: "causal:independent" };
    expect(planAuditModelInvestigationBatches({ tasks, obligations })
      .every(batch => batch.members.length === 1)).toBe(true);
  });

  it("groups exact gameplay scenarios without assigning ambiguous or foreign source scope", () => {
    const scenario = (id: string, gameplayStage: string, subjects: string[]) => ({
      id, label: id, gameplayStage, purpose: "Source-backed test",
      sourceSubjectIds: subjects, componentIds: [], causalLinkIds: [],
      playerCounts: [], requiredKnowledgeIds: [], composedScenarioIds: [],
    });
    const graph: GameplayScenarioGraph = {
      schemaVersion: 1, policy: "scenario-driven-causal-audit",
      scenarios: [
        scenario("scenario:entry", "ENTRY_JOIN", ["entry", "shared"]),
        scenario("scenario:finish", "TERMINAL", ["finish", "shared"]),
      ],
      components: [], causalLinks: [], knowledgeRequirements: [],
      knowledgeReceipts: [], requiredInspectionGraph: {
        policy: "required-inspection-graph", nodes: [], receipts: [],
      },
    };
    const obligations = Array.from({ length: 6 }, (_, i) =>
      makeSharedSourceObligation("scenario:" + i));
    const tasks = obligations.map((obligation, index) => ({
      ...makeSharedSourceTask(obligation),
      subjectIds: [["entry"], ["finish"], ["entry"], ["shared"],
        ["foreign"], ["entry"]][index]!,
      auditRevision: index === 5 ? "revision:other" : "revision:pinned",
    }));
    const batches = planAuditModelInvestigationBatches({
      tasks, obligations, scenarioContext: { graph, auditRevision: "revision:pinned" },
    });
    expect(batches.map(batch => [
      batch.scenario?.id, batch.scenario?.gameplayStage,
      batch.members.map(member => member.taskOffset),
    ])).toEqual([
      ["scenario:entry", "ENTRY_JOIN", [0, 2]],
      ["scenario:finish", "TERMINAL", [1]],
      [undefined, undefined, [3]],
      [undefined, undefined, [4]],
      [undefined, undefined, [5]],
    ]);
    const duplicate = { ...graph, scenarios: [
      ...graph.scenarios, graph.scenarios[0]!,
    ] };
    expect(planAuditModelInvestigationBatches({
      tasks, obligations,
      scenarioContext: { graph: duplicate, auditRevision: "revision:pinned" },
    })[0]?.scenario).toBeUndefined();
  });

  it("prefers exact source witnesses in bounded batches without changing the task ledger", () => {
    const obligation = makeSharedSourceObligation("preview");
    const evidenceIds = ["analysis:a", "analysis:b", "unknown", "file", "site", "member"];
    const task = {
      ...makeSharedSourceTask(obligation), evidenceIds,
      evidenceContext: [
        { id: "analysis:a", kind: "analysis-receipt", summary: "Receipt" },
        { id: "file", kind: "selected-artifact-evidence", locator: "scripts/round.ts", summary: "File" },
        { id: "site", kind: "selected-artifact-evidence", locator: "scripts/reset.ts:19:2", summary: "Mutation" },
        { id: "member", kind: "selected-artifact-evidence", locator: "entities/e.json#/components/x", summary: "Member" },
        { id: "foreign", kind: "selected-artifact-evidence", locator: "scripts/foreign.ts:1:1", summary: "Not owned" },
      ],
    } as AuditModelTaskPacket;
    const member = planAuditModelInvestigationBatches({
      tasks: [task], obligations: [obligation],
    })[0]?.members[0];
    expect(member?.evidenceIds).toEqual(["site", "member", "file"]);
    expect(member?.omittedEvidenceIds).toBe(3);
    expect(task.evidenceIds).toEqual(evidenceIds);
    const ambiguous = { ...task, evidenceContext: [
      ...task.evidenceContext, { ...task.evidenceContext[2]! },
    ] };
    expect(planAuditModelInvestigationBatches({
      tasks: [ambiguous], obligations: [obligation],
    })[0]?.members[0]?.evidenceIds).toEqual(["member", "file", "analysis:a"]);
  });

  it("fails closed for duplicate IDs and invalid member budgets", () => {
    const obligations = [makeSharedSourceObligation("x"), makeSharedSourceObligation("y")];
    const tasks = obligations.map(makeSharedSourceTask);
    tasks[1] = { ...tasks[1]!, id: tasks[0]!.id };
    expect(planAuditModelInvestigationBatches({ tasks, obligations })).toHaveLength(2);
    expect(() => planAuditModelInvestigationBatches({ tasks, obligations }, 0))
      .toThrow("1 to 12");
    expect(() => planAuditModelInvestigationBatches({ tasks, obligations }, 13))
      .toThrow("1 to 12");
  });
});

describe("issue-first current-source navigation", () => {
  const source = (locator: string, kind = "selected-artifact-evidence") =>
    ({ id: "evidence:" + locator, kind, locator });
  const task = (id: string, overrides: Record<string, unknown> = {}) => ({
    schemaVersion: 1, policy: "bounded-audit-model-task", id,
    auditRevision: "revision:map", stage: "DISCOVERY", kind: "AUDIT_OBLIGATION",
    goal: "Review", decisionNeeded: "Inspect this source",
    subjectIds: [], componentIds: [], requiredKnowledgeIds: [],
    evidenceIds: Array.isArray(overrides.evidenceContext)
      ? overrides.evidenceContext.map(e => e.id) : [],
    evidenceContext: [], unresolvedEvidenceIds: [],
    knowledgeContext: [], unresolvedObligationIds: [],
    allowedOutputs: [], forbiddenActions: [], stopCondition: "One check",
    ...overrides,
  } as any);
  it("surfaces a current source counterproof behind 240 generic checkpoint tasks without dropping them", () => {
    const bulk = Array.from({ length: 240 }, (_, n) => task("general:" + n));
    const important = task("source:root", {
      stage: "PROVE", kind: "COUNTERPROOF_SEARCH",
      causalLinkId: "link:root", scenarioId: "scenario:round",
      evidenceContext: [source("scripts/end.ts:41:3")],
    });
    const tasks = [...bulk, important];
    const result = planAuditIssueFirstFocus({
      tasks, obligations: [], auditRevision: "revision:map",
      firstBlockingStage: "DISCOVERY",
    });
    expect(result.canonicalTaskCount).toBe(241);
    expect(result.mandatoryFirstBlockingStage).toBe("DISCOVERY");
    expect(result.suggestions.map(item => item.taskId)).toEqual(["source:root"]);
    expect(result.suggestions[0]).toMatchObject({
      taskOffset: 240, causalLinkId: "link:root",
      category: "CAUSAL_COUNTERPROOF",
      sourceLocators: ["scripts/end.ts:41:3"],
      proof: "SOURCE_REVIEW_HINT_NOT_BUG_PROOF",
    });
    expect(tasks[0]?.id).toBe("general:0");
  });
  it("deduplicates only the preview by exact causal scope and rejects foreign sources", () => {
    const generic = Array.from({ length: 72 }, (_, n) => task("general:" + n));
    const navigation = task("navigation:root", {
      stage: "PROVE", kind: "PROOF_NAVIGATION",
      causalLinkId: "link:root", scenarioId: "scenario:round",
      evidenceContext: [source("scripts/round.ts:19:2")],
      navigationRoute: [{ evidencePreference: "selected-artifact",
        question: "Which guard decides completion?", purpose: "Trace caller" }],
    });
    const counter = task("counter:root", {
      stage: "PROVE", kind: "COUNTERPROOF_SEARCH",
      causalLinkId: "link:root", scenarioId: "scenario:round",
      evidenceContext: [source("scripts/round.ts:21:2")],
    });
    const foreign = task("external:root", {
      stage: "PROVE", kind: "COUNTERPROOF_SEARCH",
      causalLinkId: "link:foreign", scenarioId: "scenario:foreign",
      evidenceContext: [source("old/scripts/round.ts:13:4", "analysis-receipt")],
    });
    const fallible = {
      id: "unchecked-commit-before-feedback:script-end",
      stage: "EVALUATE", source: "detection-gap",
      title: "Failed commit", reason: "Unresolved",
      missingProof: "Prove reachability", validationTest: "Trace fallible source",
      validationGroupKey: "source:unchecked-commit:scripts/end.ts:33:2",
      subjectIds: ["scripts/end.ts:33:2"], componentIds: [], evidenceIds: [],
    } as any;
    const failureTask = task("failure:source", {stage: "EVALUATE",
      unresolvedObligationIds: [fallible.id]});
    const tasks = [...generic, foreign, navigation, counter, failureTask];
    const result = planAuditIssueFirstFocus({
      tasks, obligations: [fallible], auditRevision: "revision:map",
    });
    expect(result.suggestions.map(item => item.taskId))
      .toEqual(["counter:root", "failure:source"]);
    expect(result.eligibleSourceGroups).toBe(2);
    expect(result.canonicalTaskCount).toBe(tasks.length);
    expect(result.suggestions[1]?.sourceLocators).toEqual(["scripts/end.ts:33:2"]);
  });

  it("keeps the exact failed-call site in both bounded navigation previews", () => {
    const caller = "scripts/z-publish.ts:33:2";
    const sources = Array.from({ length: 10 }, (_, i) => "scripts/a-store-" + i + ".ts:5");
    const obligation: AuditObligation = {
      id: "unchecked-commit-before-feedback:" + encodeURIComponent(caller),
      stage: "EVALUATE", source: "detection-gap",
      title: "Failed commit", reason: "Unresolved", missingProof: "Prove reachability",
      validationTest: "Trace fallible source",
      validationGroupKey: "source:unchecked-commit:" + caller,
      subjectIds: [...sources, caller].sort(), componentIds: [], evidenceIds: [],
    };
    const candidate = task("failure:bounded", {
      stage: "EVALUATE", unresolvedObligationIds: [obligation.id],
    });
    const input = { tasks: [candidate], obligations: [obligation],
      auditRevision: "revision:map" };
    const result = planAuditIssueFirstFocus(input);
    expect(result.suggestions[0]?.sourceLocators).toEqual([caller, ...sources.slice(0, 3)]);
    expect(result.canonicalTaskCount).toBe(1);
    const summary = summarizeAuditSourceFailurePaths([obligation], new Map([[obligation.id, 0]]));
    expect(summary.sourceFailurePathLeads[0]).toMatchObject({
      taskOffset: 0, sourceLocators: [caller, ...sources.slice(0, 7)],
      omittedSourceLocators: 3, proof: "SOURCE_ONLY_FAILURE_PATH_LEAD_NOT_BUG_PROOF",
    });
    // A group key alone does not add a new source locator or substitute
    // a different caller for the canonical obligation identity.
    const foreign = { ...obligation, validationGroupKey: "source:unchecked-commit:scripts/foreign.ts:9" };
    expect(planAuditIssueFirstFocus({ ...input, obligations: [foreign] })
      .suggestions[0]?.sourceLocators).toEqual(sources.slice(0, 4));
    const detached = { ...obligation, subjectIds: sources };
    expect(summarizeAuditSourceFailurePaths([detached]).sourceFailurePathLeads[0]?.sourceLocators)
      .toEqual(sources.slice(0, 8));
  });

  it("ranks a source effect whose selected evidence is file-only but the same SourceRef has a line", () => {
    const e = source("scripts/round-end.ts");
    const rooted = task("rooted:effect", {
      stage: "UNDERSTAND", kind: "AUDIT_OBLIGATION",
      unresolvedObligationIds: ["unknown:effect"],
      evidenceContext: [e],
      missingClaims: ["Check the failed return before reward commit"],
      sourceInvestigation: {
        authority: "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF",
        entries: [{
          unknownId: "unknown:effect", question: "Trace exact effect",
          sourceTraceStatus: "SOURCE_ROOT_TRACE",
          effectPaths: [{ effectId: "effect:bounded" }],
          steps: [{ id: e.id, kind: "world-effect",
            source: { artifactId: "map:pinned",
              relativePath: "scripts/round-end.ts",
              range: { lineStart: 42, columnStart: 7 } } }],
        }],
      },
    });
    const obligation = {
      id: "unknown:effect", source: "gameplay-closure", stage: "UNDERSTAND",
      title: "Unknown effect", reason: "Source question",
      missingProof: "Trace owner", validationTest: "Review source",
      validationGroupKey: "unknown:effect", subjectIds: [],
      componentIds: [], evidenceIds: [e.id],
    } as any;
    const tasks = [...Array.from({ length: 90 },
      (_, i) => task("bulk:" + i)), rooted];
    const focus = planAuditIssueFirstFocus({
      tasks, obligations: [obligation], auditRevision: "revision:map",
      firstBlockingStage: "DISCOVERY",
    });
    expect(focus.canonicalTaskCount).toBe(91);
    expect(focus.mandatoryFirstBlockingStage).toBe("DISCOVERY");
    expect(focus.suggestions).toHaveLength(1);
    expect(focus.suggestions[0]).toMatchObject({
      taskId: rooted.id, taskOffset: 90, category: "ROOTED_SOURCE_EFFECT",
      sourceLocators: ["scripts/round-end.ts:42:7"],
      nextCheck: "Check the failed return before reward commit",
      proof: "SOURCE_REVIEW_HINT_NOT_BUG_PROOF",
    });
  });

  it("does not rank disconnected, unbound, wrong-path, or file-only source steps", () => {
    const e = source("scripts/round-end.ts");
    const entry = (steps: unknown[], sourceTraceStatus = "SOURCE_ROOT_TRACE") => ({
      unknownId: "unknown:effect", question: "Investigate",
      sourceTraceStatus, effectPaths: [{ effectId: "effect" }], steps,
    });
    const site = (id: string, relativePath: string, range?: object) => ({
      id, kind: "world-effect",
      source: { artifactId: "map:pinned", relativePath,
        ...(range === undefined ? {} : { range }) },
    });
    const sourceSite = site(e.id, "scripts/round-end.ts", { lineStart: 42 });
    const failures = [
      entry([sourceSite], "DISCONNECTED_SOURCE_REGION"),
      entry([site("unbound:other", "scripts/round-end.ts", { lineStart: 42 })]),
      entry([site(e.id, "scripts/other.ts", { lineStart: 42 })]),
      entry([site(e.id, "scripts/round-end.ts")]),
    ];
    const obligation = {
      id: "unknown:effect", source: "gameplay-closure", stage: "UNDERSTAND",
      title: "Unknown effect", reason: "Source question",
      missingProof: "Trace owner", validationTest: "Review source",
      validationGroupKey: "unknown:effect", subjectIds: [],
      componentIds: [], evidenceIds: [e.id],
    } as any;
    for (const [i, variant] of failures.entries()) {
      const candidate = task("invalid:" + i, {
        stage: "UNDERSTAND", kind: "AUDIT_OBLIGATION",
        unresolvedObligationIds: ["unknown:effect"],
        evidenceContext: [e], sourceInvestigation: {
          authority: "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF",
          entries: [variant],
        },
      });
      expect(planAuditIssueFirstFocus({
        tasks: [candidate], obligations: [obligation],
        auditRevision: "revision:map",
      }).suggestions).toEqual([]);
    }
  });

  it("prioritizes exact shared-resource mutation sites without advancing the audit gate", () => {
    const surface = "state:round";
    const obligation = {
      id: "shared-resource:multi-writer:" + surface,
      source: "shared-resource", stage: "EVALUATE",
      title: "Shared state", reason: "Source candidates",
      missingProof: "Prove competing ownership", validationTest: "Compare exact mutations",
      validationGroupKey: "shared-resource:" + surface,
      subjectIds: [surface, "objective:round"], componentIds: ["writer", "cleanup", "objective:round"],
      evidenceIds: ["op:write", "op:clear", "op:read"],
    } as any;
    const evidence = (id: string, locator: string) => ({
      id, locator, kind: "selected-artifact-evidence", origin: "tag",
    });
    const shared = task("resource", {
      stage: "EVALUATE", unresolvedObligationIds: [obligation.id],
      componentIds: obligation.componentIds,
      evidenceContext: [
        evidence("op:write", "scripts/round.ts"),
        evidence("op:clear", "scripts/reset.ts"),
        evidence("op:read", "scripts/unrelated.ts:3:1"),
      ],
    });
    const op = (id: string, region: string, operation: string, path: string, line: number) => ({
      id, executionRegionId: region, operation, surfaceId: surface,
      source: { artifactId: "map:pinned", relativePath: path, range: { lineStart: line, columnStart: 2 } },
    });
    const operations = [
      op("op:write", "writer", "write", "scripts/round.ts", 42),
      op("op:clear", "cleanup", "clear", "scripts/reset.ts", 9),
      op("op:read", "writer", "read", "scripts/unrelated.ts", 3),
    ];
    const checkpoint = task("generic", { stage: "EVALUATE", kind: "CHECKPOINT_REASONING",
      evidenceContext: [source("scripts/generic.ts:4:2")] });
    const tasks = [checkpoint, shared];
    const focus = (rows = operations, candidate = shared, selectedArtifactId = "map:pinned",
        obligations = [obligation]) => planAuditIssueFirstFocus({
      tasks: [checkpoint, candidate], obligations, auditRevision: "revision:map",
      firstBlockingStage: "UNDERSTAND", selectedArtifactId,
      semanticIr: { state: { operations: rows }, execution: { edges: [], regions: [] } } as any,
    }, 1);
    const result = focus();
    expect(result.suggestions[0]).toMatchObject({ taskId: shared.id,
      category: "SHARED_RESOURCE_MUTATION", taskOffset: 1,
      sourceLocators: ["scripts/reset.ts:9:2", "scripts/round.ts:42:2"],
      nextCheck: obligation.validationTest, proof: "SOURCE_REVIEW_HINT_NOT_BUG_PROOF" });
    expect(result.canonicalTaskCount).toBe(tasks.length);
    expect(result.mandatoryFirstBlockingStage).toBe("UNDERSTAND");
    expect(result.omittedSourceGroups).toBe(1);
    expect(focus(operations, shared, "map:foreign").suggestions[0]?.taskId).toBe(checkpoint.id);
    expect(focus([...operations, ...operations], shared).suggestions[0]?.taskId).toBe(checkpoint.id);
    expect(focus(operations.map(row => ({ ...row, surfaceId: "state:other" })))
      .suggestions[0]?.taskId).toBe(checkpoint.id);
    expect(focus(operations, { ...shared, auditRevision: "revision:old" })
      .suggestions[0]?.taskId).toBe(checkpoint.id);
    expect(focus(operations, { ...shared, componentIds: ["foreign"] })
      .suggestions[0]?.taskId).toBe(checkpoint.id);
    expect(focus(operations, { ...shared, evidenceIds: ["op:read"] })
      .suggestions[0]?.taskId).toBe(checkpoint.id);
    expect(focus(operations, { ...shared, evidenceContext: [
      evidence("op:write", "scripts/other.ts"), evidence("op:clear", "scripts/reset.ts:99:1"),
    ] }).suggestions[0]?.taskId).toBe(checkpoint.id);
    expect(focus(operations, shared, "map:pinned", [obligation, { ...obligation }])
      .suggestions[0]?.taskId).toBe(checkpoint.id);
  });

  it("prefers actionable competing-writer witnesses among equal-risk resource questions", () => {
    const make = (surface: string, regions: string[], kind = "multi-writer") => {
      const operations = regions.map((region, i) => ({
        id: surface + ":op:" + i, surfaceId: surface, executionRegionId: region,
        operation: i === 0 ? "write" : "clear",
        source: { artifactId: "map:pinned", relativePath: "scripts/" + region + ".ts",
          range: { lineStart: 10, columnStart: 2 } },
      }));
      const obligation: AuditObligation = {
        id: "shared-resource:" + kind + ":" + surface,
        source: "shared-resource", stage: "EVALUATE", title: "Resource",
        reason: "Compare current mutations", missingProof: "Authority",
        validationTest: "Check exact owners", validationGroupKey: "shared-resource:" + surface,
        subjectIds: [surface], componentIds: regions,
        evidenceIds: operations.map(op => op.id),
      };
      const packet = task(surface, {
        stage: "EVALUATE", unresolvedObligationIds: [obligation.id],
        componentIds: regions, evidenceContext: operations.map(op => ({
          id: op.id, locator: op.source.relativePath, origin: "source-code",
          kind: "selected-artifact-evidence",
        })),
      });
      return { operations, obligation, packet };
    };
    const partial = make("state:partial", ["one"]);
    const complete = make("state:complete", ["two", "three"]);
    const deferred = make("state:deferred", ["four"], "deferred-writer");
    const items = [partial, deferred, complete];
    const input = {
      tasks: items.map(item => item.packet), obligations: items.map(item => item.obligation),
      auditRevision: "revision:map", selectedArtifactId: "map:pinned",
      semanticIr: { state: { operations: items.flatMap(item => item.operations) },
        execution: { regions: [], edges: [] } } as any,
    };
    const result = planAuditIssueFirstFocus(input, 2);
    expect(result.suggestions.map(item => item.taskId)).toEqual(["state:deferred", "state:complete"]);
    expect(result.eligibleSourceGroups).toBe(3);
    expect(result.omittedSourceGroups).toBe(1);
    expect(result.canonicalTaskCount).toBe(3);
    // A higher existing gameplay priority still outranks a more complete
    // navigation witness; the incomplete question is not dropped.
    expect(planAuditIssueFirstFocus({ ...input, analysisPriorities: [
      { surfaceId: "one", criticality: "high", score: 6,
        historyPressure: 0, rigDemand: 0 } as any,
    ] }, 1).suggestions[0]?.taskId).toBe("state:partial");
  });

  it("retains two scenario checks for one template link but one per scenario", () => {
    const make = (id: string, scenarioId: string) => task(id, {
      stage: "PROVE", kind: "COUNTERPROOF_SEARCH", scenarioId,
      causalLinkId: "link:shared",
      evidenceContext: [source("scripts/" + scenarioId + ".ts:18:3")],
    });
    const tasks = [make("arena:one", "arena-one"),
      make("arena:one-repeat", "arena-one"),
      make("arena:two", "arena-two")];
    const focus = planAuditIssueFirstFocus({
      tasks, obligations: [], auditRevision: "revision:map",
    });
    expect(focus.suggestions.map(item => item.taskId))
      .toEqual(["arena:one", "arena:two"]);
    expect(focus.eligibleSourceGroups).toBe(2);
    expect(focus.canonicalTaskCount).toBe(3);
  });

  it("keeps distinct obligation scopes visible even with identical investigation questions", () => {
    const make = (id: string, scenarioId: string, subjectId: string) => {
      const obligation = { ...makeSharedSourceObligation(id, "shared:question"),
        subjectIds: [subjectId], componentIds: [subjectId] };
      return { obligation, packet: task(id, {
        stage: obligation.stage, scenarioId,
        subjectIds: [subjectId], componentIds: [subjectId],
        unresolvedObligationIds: [obligation.id],
        evidenceContext: [source("scripts/" + id + ".ts:12:2")],
      }) };
    };
    const items = [
      make("a", "scenario:one", "state:round"),
      make("repeat", "scenario:one", "state:round"),
      make("b", "scenario:two", "state:round"),
      make("c", "scenario:one", "state:other"),
    ];
    const result = planAuditIssueFirstFocus({
      tasks: items.map(item => item.packet),
      obligations: items.map(item => item.obligation),
      auditRevision: "revision:map",
    });
    expect(result.canonicalTaskCount).toBe(4);
    expect(result.eligibleSourceGroups).toBe(3);
    expect(result.suggestions.map(item => item.taskId)).toEqual(["a", "b", "c"]);
  });

  it("rejects an unrelated evidenceContext locator absent from the original task evidence IDs", () => {
    const injected = task("injected:locator", {
      stage: "PROVE", kind: "COUNTERPROOF_SEARCH",
      scenarioId: "scenario:one", causalLinkId: "link:one",
      evidenceIds: ["current:evidence"],
      evidenceContext: [source("scripts/foreign.ts:80:2")],
    });
    const focus = planAuditIssueFirstFocus({
      tasks: [injected], obligations: [], auditRevision: "revision:map",
    });
    expect(focus.suggestions).toEqual([]);
    expect(focus.canonicalTaskCount).toBe(1);
  });


  it("does not navigate ambiguous evidence contexts or hide independent witnesses", () => {
    const current = source("scripts/current.ts:12:3");
    const other = source("scripts/independent.ts:20:2");
    const candidate = task("ambiguous:source", {
      stage: "PROVE", kind: "COUNTERPROOF_SEARCH",
      scenarioId: "scenario:one", causalLinkId: "link:one",
      evidenceIds: [current.id, other.id],
      evidenceContext: [current, other],
    });
    const focus = (evidenceContext: typeof current[]) =>
      planAuditIssueFirstFocus({
        tasks: [{ ...candidate, evidenceContext }], obligations: [],
        auditRevision: "revision:map",
      });
    expect(focus([current, other]).suggestions[0]?.sourceLocators)
      .toEqual([current.locator, other.locator]);
    for (const collision of [
      { ...current },
      { ...current, locator: "scripts/foreign.ts:1:1" },
      { ...current, kind: "analysis-receipt" },
    ]) {
      expect(focus([current, collision]).suggestions).toEqual([]);
      expect(focus([current, collision]).canonicalTaskCount).toBe(1);
      expect(focus([current, collision, other]).suggestions[0]?.sourceLocators)
        .toEqual([other.locator]);
      expect(focus([other, collision, current]).suggestions[0]?.sourceLocators)
        .toEqual([other.locator]);
    }
    expect(candidate.evidenceIds).toEqual([current.id, other.id]);
  });

  it("shows only exact same-artifact resolved cross-file caller-to-callee jumps", () => {
    const current = task("bundle:source", {
      stage: "PROVE", kind: "COUNTERPROOF_SEARCH",
      causalLinkId: "link:bundle", scenarioId: "scenario:one",
      evidenceContext: [source("scripts/chunks/entry.js:12:3")],
    });
    const sourceSite = { artifactId: "map:pinned",
      relativePath: "scripts/chunks/entry.js",
      range: { lineStart: 12, columnStart: 3 } };
    const targetSite = { artifactId: "map:pinned",
      relativePath: "scripts/chunks/store.js",
      range: { lineStart: 81, columnStart: 4 } };
    const edge = { id: "edge:resolved", kind: "synchronous-call",
      resolution: "resolved", from: "caller", to: "callee",
      source: sourceSite };
    const ir = { execution: {
      regions: [{ id: "callee", source: targetSite }],
      edges: [edge],
    } } as any;
    const input = { tasks: [current], obligations: [],
      auditRevision: "revision:map",
      selectedArtifactId: "map:pinned", semanticIr: ir };
    const result = planAuditIssueFirstFocus(input);
    expect(result.suggestions[0]?.sourceHops).toEqual([{
      edgeId: "edge:resolved",
      callerLocator: "scripts/chunks/entry.js:12:3",
      calleeLocator: "scripts/chunks/store.js:81:4",
      proof: "RESOLVED_SOURCE_CALL_NOT_RUNTIME_OR_BUG_PROOF",
    }]);
    expect(result.suggestions[0]?.omittedSourceHops).toBe(0);
    expect(result.canonicalTaskCount).toBe(1);
    expect(result.proofBoundary)
      .toBe("READ_ONLY_NAVIGATION_NOT_AUDIT_ADMISSION");

    const negatives = [
      { ...edge, resolution: "unresolved" },
      { ...edge, kind: "static-module-dependency" },
      { ...edge, source: { ...sourceSite, artifactId: "old-map" } },
      { ...edge, source: { ...sourceSite,
        range: { lineStart: 12, columnStart: 4 } } },
      { ...edge, to: "nonexistent" },
      { ...edge, source: { ...sourceSite, relativePath: "scripts/other.js" } },
    ];
    for (const variant of negatives) {
      const invalid = planAuditIssueFirstFocus({
        ...input, semanticIr: { execution: {
          regions: ir.execution.regions, edges: [variant],
        } } as any,
      });
      expect(invalid.suggestions[0]?.sourceHops).toBeUndefined();
      expect(invalid.suggestions[0]?.taskId).toBe("bundle:source");
    }
    const staleTarget = planAuditIssueFirstFocus({
      ...input, semanticIr: { execution: {
        regions: [{ id: "callee", source: { ...targetSite,
          artifactId: "old-map" } }], edges: [edge],
      } } as any,
    });
    expect(staleTarget.suggestions[0]?.sourceHops).toBeUndefined();
    expect(planAuditIssueFirstFocus({ ...input, semanticIr: undefined })
      .suggestions[0]?.sourceHops).toBeUndefined();

    // A single authored source call with two plausible different targets
    // has no unique navigation destination, even when both edges are
    // individually resolved. Preserve the canonical task as OPEN.
    const alternateTarget = { ...targetSite,
      relativePath: "scripts/chunks/other.js" };
    const twoTargets = planAuditIssueFirstFocus({
      ...input, semanticIr: { execution: {
        regions: [...ir.execution.regions,
          { id: "alternative", source: alternateTarget }],
        edges: [edge, { ...edge, id: "edge:alternative",
          to: "alternative" }],
      } } as any,
    });
    expect(twoTargets.suggestions[0]?.sourceHops).toBeUndefined();
    expect(twoTargets.suggestions[0]?.taskId).toBe("bundle:source");

    // A matching current region must never shadow another owner of the
    // same ID. Retain the source task while abstaining from the jump.
    for (const competitor of [
      { ...ir.execution.regions[0]!, source: alternateTarget },
      { ...ir.execution.regions[0]!, source: { ...targetSite, artifactId: "old-map" } },
      { ...ir.execution.regions[0]! },
    ]) {
      for (const regions of [
        [...ir.execution.regions, competitor],
        [competitor, ...ir.execution.regions],
      ]) {
        const ambiguous = planAuditIssueFirstFocus({
          ...input, semanticIr: { execution: { regions, edges: [edge] } } as any,
        });
        expect(ambiguous.suggestions[0]?.sourceHops).toBeUndefined();
        expect(ambiguous.suggestions[0]?.sourceLocators)
          .toEqual(result.suggestions[0]?.sourceLocators);
        expect(ambiguous.canonicalTaskCount).toBe(result.canonicalTaskCount);
      }
    }
    const colocated = planAuditIssueFirstFocus({
      ...input, semanticIr: { execution: {
        regions: [...ir.execution.regions, { id: "alternative", source: targetSite }],
        edges: [edge, { ...edge, id: "edge:alternative", to: "alternative" }],
      } } as any,
    });
    expect(colocated.suggestions[0]?.sourceHops).toBeUndefined();
    const unrelatedDuplicate = planAuditIssueFirstFocus({
      ...input, semanticIr: { execution: {
        regions: [...ir.execution.regions,
          { id: "unrelated", source: targetSite },
          { id: "unrelated", source: alternateTarget }],
        edges: [edge],
      } } as any,
    });
    expect(unrelatedDuplicate).toEqual(result);

    // An unresolved competitor at the identical source site is also a
    // deciding-proof gap; do not hide that uncertainty with a resolved hint.
    const mixed = planAuditIssueFirstFocus({
      ...input, semanticIr: { execution: {
        regions: ir.execution.regions,
        edges: [edge, { ...edge, id: "edge:unknown",
          resolution: "unresolved", to: undefined }],
      } } as any,
    });
    expect(mixed.suggestions[0]?.sourceHops).toBeUndefined();
    const repeated = planAuditIssueFirstFocus({
      ...input, semanticIr: { execution: {
        regions: ir.execution.regions,
        edges: [edge, { ...edge, id: "edge:repeat" }],
      } } as any,
    });
    expect(repeated.suggestions[0]?.sourceHops).toEqual(
      result.suggestions[0]?.sourceHops);

    // Duplicate call IDs cannot be used as provenance even if all rows
    // point to the same destination. Check collisions before site filtering.
    for (const competitor of [
      { ...edge },
      { ...edge, source: { ...sourceSite, artifactId: "old-map" } },
      { ...edge, kind: "static-module-dependency" },
      { ...edge, source: { ...sourceSite, relativePath: "scripts/other.js" } },
    ]) {
      for (const edges of [[edge, competitor], [competitor, edge]]) {
        const ambiguous = planAuditIssueFirstFocus({
          ...input, semanticIr: { execution: {
            edges,
            get regions() { throw new Error("Ambiguous edges need no target index"); },
          } } as any,
        });
        expect(ambiguous.suggestions[0]?.sourceHops).toBeUndefined();
        expect(ambiguous.suggestions[0]?.sourceLocators)
          .toEqual(result.suggestions[0]?.sourceLocators);
        expect(ambiguous.canonicalTaskCount).toBe(result.canonicalTaskCount);
      }
    }
    const independent = { ...edge, id: "edge:independent",
      source: { ...sourceSite, relativePath: "scripts/independent.js" } };
    const independentTask = task("bundle:independent", {
      stage: "PROVE", kind: "COUNTERPROOF_SEARCH",
      causalLinkId: "link:independent", scenarioId: "scenario:one",
      evidenceContext: [source("scripts/independent.js:12:3")],
    });
    const isolated = planAuditIssueFirstFocus({
      ...input, tasks: [current, independentTask], semanticIr: { execution: {
        regions: ir.execution.regions, edges: [edge, { ...edge }, independent],
      } } as any,
    });
    expect(isolated.suggestions.find(item => item.taskId === current.id)?.sourceHops)
      .toBeUndefined();
    expect(isolated.suggestions.find(item => item.taskId === independentTask.id)?.sourceHops)
      .toMatchObject([{ edgeId: independent.id, calleeLocator: "scripts/chunks/store.js:81:4" }]);
    expect(isolated.canonicalTaskCount).toBe(2);
    // A different unique edge at an ambiguous caller cannot hide the collision.
    const mixedIdentity = planAuditIssueFirstFocus({
      ...input, semanticIr: { execution: {
        regions: ir.execution.regions, edges: [edge, { ...edge }, { ...edge, id: "edge:unique" }],
      } } as any,
    });
    expect(mixedIdentity.suggestions[0]?.sourceHops).toBeUndefined();
    const unrelatedEdge = { ...edge, id: "edge:unrelated",
      source: { ...sourceSite, relativePath: "scripts/unrelated.js" } };
    expect(planAuditIssueFirstFocus({
      ...input, semanticIr: { execution: {
        regions: ir.execution.regions, edges: [edge, unrelatedEdge, { ...unrelatedEdge }],
      } } as any,
    })).toEqual(result);
  });


  it("does not inspect unrelated IR regions when no selected source site exists", () => {
    const semanticIr = { execution: {
      get regions() { throw new Error("No source site requires an IR index"); },
      edges: [],
    } } as any;
    const result = planAuditIssueFirstFocus({
      tasks: [task("no-source")], obligations: [],
      auditRevision: "revision:map",
      selectedArtifactId: "map:pinned", semanticIr,
    });
    expect(result.suggestions).toEqual([]);
    expect(result.canonicalTaskCount).toBe(1);
  });

  it("does not index source regions for unmatched selected call sites", () => {
    const selected = task("source:without-call", {
      kind: "COUNTERPROOF_SEARCH", stage: "PROVE",
      causalLinkId: "link:one", scenarioId: "scenario:one",
      evidenceContext: [source("scripts/caller.js:12:3")],
    });
    const ir = { execution: {
      edges: [{
        id: "unrelated", kind: "synchronous-call",
        resolution: "resolved", to: "callee",
        source: { artifactId: "map:pinned", relativePath: "scripts/other.js",
          range: { lineStart: 1, columnStart: 2 } },
      }],
      get regions() { throw new Error("Unmatched edge needs no target index"); },
    } } as any;
    const result = planAuditIssueFirstFocus({
      tasks: [selected], obligations: [], auditRevision: "revision:map",
      selectedArtifactId: "map:pinned", semanticIr: ir,
    });
    expect(result.suggestions[0]?.sourceHops).toBeUndefined();
    expect(result.canonicalTaskCount).toBe(1);
  });

  it("never promotes unknown, stale or unlocated evidence", () => {
    const tasks = [
      task("stale", {auditRevision: "old", stage: "PROVE",
        kind: "COUNTERPROOF_SEARCH", causalLinkId: "x", scenarioId: "one",
        evidenceContext: [source("scripts/current.ts:15:2")]}),
      task("unsited", {stage: "PROVE",
        kind: "COUNTERPROOF_SEARCH", causalLinkId: "y", scenarioId: "two",
        evidenceContext: [source("scripts/current.ts")]}),
      task("external", {stage: "PROVE",
        kind: "COUNTERPROOF_SEARCH", causalLinkId: "z", scenarioId: "three",
        evidenceContext: [source("old/scripts.ts:10:4", "analysis-receipt")]}),
    ];
    const result = planAuditIssueFirstFocus({
      tasks, obligations: [], auditRevision: "revision:map",
    });
    expect(result.suggestions).toEqual([]);
    expect(result.canonicalTaskCount).toBe(3);
    expect(result.proofBoundary).toBe("READ_ONLY_NAVIGATION_NOT_AUDIT_ADMISSION");
    expect(() => planAuditIssueFirstFocus({
      tasks, obligations: [], auditRevision: "revision:map",
    }, 0)).toThrow(/limit/);
  });
});


describe("batch-local evidence index across audit packet owners", () => {
  it("keeps unique evidence, ambiguous IDs and analysis receipts consistent across task owners", () => {
    const revision = "revision:batch-evidence";
    const evidenceIds = [
      "e:current", "e:duplicate", "e:foreign", "analysis:run", "e:missing",
    ];
    const intent = {
      schemaVersion: 1, id: "intent:batch-evidence", artifactId: "map:selected",
      evidence: [
        { id: "e:duplicate", origin: "source-code", scope: "external-reference",
          locator: "old/scripts/start.js:1", summary: "Old owner" },
        { id: "e:current", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/start.js:14:2", summary: "Current owner" },
        { id: "e:foreign", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/old.js:5", summary: "Superseded owner" },
        { id: "e:foreign", origin: "source-code", scope: "external-reference",
          locator: "old/scripts/old.js:5", summary: "Untrusted final owner" },
        { id: "e:duplicate", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/start.js:20:1", summary: "Selected final owner" },
      ],
      nodes: [], edges: [], invariants: [], unknowns: [],
    } as any;
    const input: Parameters<typeof deriveAuditModelTaskPackets>[0] = {
      admission: { firstBlockingStage: undefined } as any,
      procedure: { checkpoints: [] } as any,
      graph: { causalLinks: [], knowledgeRequirements: [] } as any,
      defectResolution: {} as any, world: {} as any,
      auditRevision: revision, intent,
      needValidationFindings: [{
        causalLinkId: "link:review", scenarioId: "scenario:review",
        subjectIds: [], componentIds: [], knowledgeRequirementIds: [],
        evidenceIds, validationReason: "Determine exact source owner",
        proofNavigation: {
          proofGoal: "Trace this selected source",
          provenClaims: [], missingClaims: ["Current owner not yet proven"],
          route: [], evidenceSubstitutions: [], historicalSearchHints: [],
          historyPressure: 0, familyProofCriteria: [],
          proofStopRule: "Stop at deciding source proof",
          runtimeRequired: false,
        },
      }] as any,
    };
    const navigation = deriveAuditModelTaskPackets(input)
      .find(item => item.kind === "PROOF_NAVIGATION");
    const checkpoint = deriveAuditModelTaskPackets({
      ...input,
      admission: { firstBlockingStage: "DISCOVERY" } as any,
      needValidationFindings: [],
      procedure: { checkpoints: [{
        id: "A2", block: "DISCOVERY", label: "Discover",
        status: "OPEN", reasonCode: "OBLIGATION_INCOMPLETE",
        blocksPublication: true, evidenceIds, outputIds: [], obligations: [],
        reason: "Unresolved source identity",
        investigationScenarioIds: [],
      }] } as any,
    }).find(item => item.kind === "CHECKPOINT_REASONING");

    const expected = [
      { id: "analysis:run", kind: "analysis-receipt",
        summary: expect.any(String) },
      { id: "e:current", kind: "selected-artifact-evidence",
        origin: "source-code", locator: "scripts/start.js:14:2",
        summary: "Current owner" },
    ];
    expect(navigation?.evidenceContext).toEqual(expected);
    expect(checkpoint?.evidenceContext).toEqual(expected);
    expect(navigation?.unresolvedEvidenceIds).toEqual(["e:duplicate", "e:foreign", "e:missing"]);
    expect(checkpoint?.unresolvedEvidenceIds).toEqual(["e:duplicate", "e:foreign", "e:missing"]);
    const reversed = deriveAuditModelTaskPackets({
      ...input, intent: { ...intent, evidence: [...intent.evidence].reverse() },
    }).find(item => item.kind === "PROOF_NAVIGATION");
    expect(reversed?.evidenceContext).toEqual(expected);
    expect(reversed?.unresolvedEvidenceIds).toEqual(navigation?.unresolvedEvidenceIds);
    expect(navigation?.evidenceIds).toEqual(evidenceIds);
    expect(checkpoint?.evidenceIds).toEqual([...evidenceIds].sort());
    expect(navigation?.auditRevision).toBe(revision);
    expect(checkpoint?.auditRevision).toBe(revision);
  });
});
