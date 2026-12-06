import {
  deriveUnknownGameplayEvidenceInquiry,
  isCurrentArtifactSourceEvidence,
  uniqueGameplayIntentEvidenceById,
  uniqueGameplayIntentNodesById,
  type GameplayIntentModel,
  type UnknownGameplayEvidenceInquiry,
} from "../../gameplay-intent/src/index.js";
import {
  describeSourceBehaviorShape,
  compareSourceBehaviorShapes,
  type SourceBehaviorShape,
  type SourceBehaviorShapeComparison,
} from "../../behavior-model/src/source-behavior-shape.js";
import {
  findExclusiveAuthoredBranch,
  type AuthoredBranchExclusion,
  type SemanticIr,
} from "../../semantic-ir/src/index.js";
import type { InspectedPack } from "./core/types.js";
import { sourceLocatorMatchesSourceRef } from "../../project-model/src/index.js";
import type {
  GameplayAuditScenarioPreset,
  GameplayAuditDetectionIndicator,
  GameplayAuditScenarioKind,
} from "../../diagnostic-reasoning/src/gameplay-audit-scenario-preset.js";
import {
  compileDeveloperPracticeReferenceContext,
  prepareDeveloperPracticeReferenceSelector,
  type CompiledDeveloperPracticeReferenceContext,
  type DeveloperPracticeReferenceData,
} from "./workflow/resource-context.js";
import { prepareTextDocumentScorer } from "../../analysis-planner/src/index.js";
import type {
  KnowledgeApplicability,
  KnowledgeCatalog,
  KnowledgeEdition,
  KnowledgeSource,
} from "../../knowledge/src/index.js";
import type {
  GameplayWorldModel,
} from "./inspection/gameplay-world-model.js";
import { platformClaimDomainsForScenario } from "./inspection/gameplay-scenario-knowledge.js";
import {
  compareGameplayAnalysisPriority,
  type GameplayAnalysisPriority,
} from "./inspection/gameplay-analysis-priority.js";
import type {
  MandatoryAuditProcedureReceipt,
  MandatoryAuditCheckpointReceipt,
} from "./inspection/mandatory-audit-procedure.js";
import {
  ambiguousGameplayGraphIds,
  prepareGameplayCausalLinkScope,
  uniqueGameplayCausalLinkScope,
} from "./inspection/gameplay-scenario-model.js";
import type {
  GameplayArchitectureNavigation,
  GameplayScenarioGraph,
  GameplaySourceFlowCandidate,
} from "./inspection/gameplay-scenario-model.js";
import {
  requiredCounterProofDimensions,
  type CounterProofSearchDimension,
  type GameplayDefectResolutionGate,
} from "./inspection/gameplay-defect-resolution.js";
import {
  prepareSourceBoundAuditEvidence,
  type sourceBoundAuditEvidence,
} from "./map-audit-proof-saturation.js";
import {
  SELECTED_MAP_AUDIT_STAGE_ORDER,
  type SelectedMapAuditAdmission,
  type SelectedMapAuditStage,
} from "./map-audit-admission.js";
import {
  isSourceBackedFailurePathObligation,
  sourceFailurePathLocators,
  type AuditObligation,
} from "./map-audit-obligations.js";
import {
  auditUserIntentAuthorityNote,
  deriveAuditUserIntentSearchPressure,
  type AuditUserIntentEnvelope,
} from "./map-audit-user-intent.js";

export type AuditModelTaskKind =
  | "CHECKPOINT_REASONING"
  | "GAMEPLAY_TRANSLATION"
  | "COUNTERPROOF_SEARCH"
  | "PROOF_NAVIGATION"
  | "AUDIT_OBLIGATION";

/** Shared model response eligibility vocabulary. A task kind alone never
 * authorizes causal proof: both handoff and canonical response gate also
 * require the source-backed causal-link / audit-revision checks.
 */
export const MODEL_RESOLVABLE_KINDS: ReadonlySet<AuditModelTaskKind> = new Set([
  "COUNTERPROOF_SEARCH",
  "GAMEPLAY_TRANSLATION",
  "PROOF_NAVIGATION",
]);

export interface AuditModelTaskEvidenceContext {
  readonly id: string;
  readonly kind: "selected-artifact-evidence" | "analysis-receipt";
  readonly origin?: string;
  readonly locator?: string;
  readonly summary?: string;
}

export interface AuditModelTaskKnowledgeContext {
  readonly requirementId: string;
  readonly domain: string;
  readonly status: string;
  readonly capabilityIds: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly platformClaims?: GameplayWorldModel["platformKnowledge"]["claims"];
}

export interface AuditModelTaskKnowledgeLookup {
  readonly query: string;
  readonly matchedSubjectIds: readonly string[];
  readonly sourceEvidenceIds: readonly string[];
  readonly sourceLocators: readonly string[];
  readonly unresolvedSubjectIds: readonly string[];
  readonly omittedSupportedSubjectIds: readonly string[];
  readonly grounding: "SELECTED_ARTIFACT" | "GOAL_ONLY";
  readonly authority: "SEARCH_HINT_NOT_GAMEPLAY_PROOF";
}

export interface AuditModelTaskKnowledgeReference {
  readonly knowledgeId: string;
  readonly kind: "fact" | "relation";
  readonly domain: string;
  readonly statement: string;
  readonly classification: string;
  /** Claim scope from Knowledge source, not a validated gameplay claim. */
  readonly applicability: KnowledgeApplicability;
  readonly editionCheck: "MATCHED_EDITION_ONLY" | "NOT_EVALUATED";
  readonly sourceIds: readonly string[];
  readonly sources: readonly KnowledgeSource[];
  readonly matchedMechanicTerms: readonly string[];
  readonly authority: "RETRIEVED_REFERENCE_NOT_BUG_PROOF";
}

export interface AuditModelTaskKnowledgeSelection {
  readonly status: "MATCHED" | "NO_SCOPED_MATCH";
  readonly references: readonly AuditModelTaskKnowledgeReference[];
  readonly omitted: number;
  readonly basis: "CURRENT_MAP_SOURCE_GROUNDED_MECHANICS";
}


/**
 * A bounded SOURCE investigation of material operations whose gameplay owner
 * is still unknown. It is a view of the existing Intent/Scenario/IR owners,
 * never another gameplay contract, proof receipt, or AI-generated source fact.
 */
type UnclassifiedSourceEffect = GameplayArchitectureNavigation[
  "gameplayStructure"]["uninterpretedSourceFlows"][number]["effectPaths"][number];

/** Read-only model task projection over the existing canonical source graph. */
export interface AuditModelSourceInvestigation {
  readonly authority: "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF";
  readonly entries: readonly {
    readonly unknownId: string;
    readonly question: string;
    readonly entryRegionId: string;
    readonly sourceTraceStatus:
      "SOURCE_ROOT_TRACE" | "DISCONNECTED_SOURCE_REGION" | "UNKNOWN";
    readonly steps: ReadonlyArray<GameplaySourceFlowCandidate["sourceSteps"][number]>;
    readonly omittedSteps: number;
    /** Already accepted exact source pairs; do not ask AI to rediscover
     * them or treat them as an inferred player objective.
     */
    readonly reviewedSourceRelationships?: NonNullable<
      GameplayScenarioGraph["reviewedSourceRelationships"]
    >;
    /** Branch membership describes authored source syntax, not feasibility. */
    readonly branchContexts: readonly {
      readonly expression: string;
      readonly source: GameplaySourceFlowCandidate["branchPoints"][number]["source"];
      readonly arms: readonly {
        readonly branch: "true" | "false";
        readonly matchedStepIds: readonly string[];
      }[];
    }[];
    readonly omittedBranchContexts: number;
    /** Resolved source calls are candidates, not observed callback delivery. */
    readonly handoffs: ReadonlyArray<
      NonNullable<GameplaySourceFlowCandidate["sourceHandoffs"]>[number]
    >;
    readonly omittedHandoffs: number;
    /** Existing source-effect slices: candidate syntax, never game semantics. */
    readonly effectPaths?: readonly {
      readonly effectId: string;
      readonly effectKind: UnclassifiedSourceEffect["effectKind"];
      readonly worldEffectKind: UnclassifiedSourceEffect["worldEffectKind"];
      readonly targetLabel: string | null;
      readonly evidenceStatus: UnclassifiedSourceEffect["evidenceStatus"];
      readonly guardStateReadIds: readonly string[];
      readonly omittedGuardStateReads: number;
      readonly sourceLocalStateValueHandoffs:
        UnclassifiedSourceEffect["sourceLocalStateValueHandoffs"];
      readonly omittedValueHandoffs: number;
      readonly candidateOutcomeIds: readonly string[];
      readonly omittedCandidateOutcomes: number;
      readonly ingressEdgeIds: readonly string[];
      readonly omittedIngressEdges: number;
      readonly temporalBoundaryCount: number;
    }[];
    readonly omittedEffectPaths?: number;
    /** Name-independent authored anatomy; not a gameplay rule. */
    readonly behaviorShape?: SourceBehaviorShape;
    /** Independently source-linked design / player presentation / Intent
     * navigation. Never a confirmed mechanic or playable journey.
     */
    readonly gameplayEvidenceInquiry?: UnknownGameplayEvidenceInquiry;
    /** Existing authored journey candidates joined by exact source-flow and
     * selected source evidence. Context only, NOT causal/gameplay proof.
     */
    readonly candidateJourneyIds?: readonly string[];
    readonly omittedCandidateJourneys?: number;
    readonly unresolvedExecutionEdgeIds: readonly string[];
    readonly omittedUnresolvedExecutionEdges: number;
    /** Selected-source evidence not represented by this one exact IR flow. */
    readonly unmatchedEvidenceIds: readonly string[];
    readonly omittedUnmatchedEvidence: number;
  }[];
  readonly omittedEntries: number;
  /** Name-independent structural analogs among this task's source entries. */
  readonly structuralAnalogs?: readonly {
    readonly leftUnknownId: string;
    readonly rightUnknownId: string;
    readonly comparison: SourceBehaviorShapeComparison;
    /** Separate design and player-flow questions must be settled per entry;
     * similarity cannot transfer an objective from one source path to another.
     */
    readonly gameplayContrast: {
      readonly question: string;
      readonly leftDesignEvidenceIds: readonly string[];
      readonly rightDesignEvidenceIds: readonly string[];
      readonly leftPlayerFacingEvidenceIds: readonly string[];
      readonly rightPlayerFacingEvidenceIds: readonly string[];
      readonly missingIndependentDesignFor: readonly string[];
      readonly entryKindsDiffer: boolean;
      readonly proof: "SOURCE_ANALOGY_NOT_GAMEPLAY_EQUIVALENCE";
    };
  }[];
  readonly omittedStructuralAnalogs?: number;
}


/** A model's bounded SAME-ARM source hypothesis, never authored design. */
export interface AuditModelSourceInterpretationProposal {
  readonly taskId: string;
  readonly unknownId: string;
  readonly fromStepId: string;
  readonly toStepId: string;
  readonly proposedGameplayMeaning: string;
  readonly disconfirmingQuestion: string;
  readonly sourceClaim:
    | "SAME_AUTHORED_BRANCH_CANDIDATE"
    | "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE"
    | "SOURCE_EFFECT_RETURN_CANDIDATE";
}

/** Source-falsification review: never a Gameplay Intent or PROVE receipt. */
export interface AuditModelSourceInterpretationReview
  extends AuditModelSourceInterpretationProposal {
  readonly disposition:
    | "AUTHORED_BRANCH_COUNTEREXAMPLE"
    | "SOURCE_RELATION_UNRESOLVED"
    | "SOURCE_RELATION_CANDIDATE";
  /** Exact source operation IDs are NOT observed/runtime or gameplay proof. */
  readonly sourceRelationEvidenceIds?: readonly string[];
  readonly counterexample?: AuthoredBranchExclusion;
  /** First unmet SOURCE condition for a candidate relation. The eligibility
   * is only to enter the existing Intent/Scenario source projection, never
   * evidence of actual gameplay, player reachability, or a defect.
   */
  readonly sourceProjectionEligibility:
    | "ROOTED_TYPED_SOURCE_CANDIDATE"
    | "AUTHORED_BRANCH_COUNTEREXAMPLE"
    | "TYPED_SOURCE_RELATION_MISSING"
    | "SOURCE_ENTRY_NOT_ROOTED"
    | "EFFECT_INGRESS_UNVERIFIED";
  readonly nextEvidenceQuestion: string;
  readonly proofBoundary:
    "AI_INTERPRETATION_NOT_GAMEPLAY_DESIGN_DEFECT_OR_RUNTIME_PROOF";
}

/** Temporary comparison of exact current-map source hypotheses.
 * This never becomes new gameplay, proof, or persisted learning authority.
 */
export interface AuditModelSourceComparison {
  readonly unknownId: string;
  readonly candidateCount: number;
  readonly admissibleSourceCandidateCount: number;
  /** Ambiguity concerns the inferred GAMEPLAY meaning, not whether
   * individually supported typed source relationships may coexist.
   * Multiple source facts still need individual canonical projection.
   */
  readonly disposition: "UNIQUE_ROOTED_SOURCE_RELATION"
    | "AMBIGUOUS_ROOTED_SOURCE_RELATIONS" | "NO_ROOTED_SOURCE_RELATION";
  readonly sourceEvidenceIds: readonly string[];
  readonly nextEvidenceQuestion: string;
  readonly proofBoundary: "SOURCE_COMPARISON_NOT_GAMEPLAY_OR_DEFECT_PROOF";
}

/** Source-scoped EVALUATE question. It never grants gameplay/proof authority. */
export interface AuditModelTaskScenarioIndicator {
  readonly authority: "SCOPED_EVALUATE_QUESTION_NOT_DEFECT_PROOF";
  readonly scenarioId: string;
  readonly kind: GameplayAuditScenarioKind;
  readonly indicator: GameplayAuditDetectionIndicator;
  readonly causalLinkIds: readonly string[];
  readonly omittedCausalLinks: number;
  readonly sourceEvidenceIds: readonly string[];
  readonly omittedSourceEvidenceIds: number;
  readonly subjectIds: readonly string[];
  readonly componentIds: readonly string[];
}

export interface AuditModelTaskPacket {
  readonly schemaVersion: 1;
  readonly policy: "bounded-audit-model-task";
  readonly id: string;
  readonly auditRevision: string;
  readonly kind: AuditModelTaskKind;
  readonly stage: SelectedMapAuditStage;
  readonly goal: string;
  readonly decisionNeeded: string;
  readonly scenarioId?: string;
  readonly causalLinkId?: string;
  readonly checkpointId?: string;
  /** Bounded advisory from this checkpoint's exact selected-source causal links. */
  readonly scenarioIndicators?: readonly AuditModelTaskScenarioIndicator[];
  readonly omittedScenarioIndicators?: number;
  readonly subjectIds: readonly string[];
  readonly componentIds: readonly string[];
  readonly requiredKnowledgeIds: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly evidenceContext: readonly AuditModelTaskEvidenceContext[];
  readonly unresolvedEvidenceIds: readonly string[];
  /** Unclassified source behavior is investigable without inventing a mechanic. */
  readonly sourceInvestigation?: AuditModelSourceInvestigation;
  /** One-shot, non-authoritative model review; discarded on audit rebuild. */
  readonly sourceInterpretationReviews?: readonly AuditModelSourceInterpretationReview[];
  /** Ephemeral contrast; omitted on the next canonical audit rebuild. */
  readonly sourceComparisons?: readonly AuditModelSourceComparison[];
  /** Routing provenance, not an audit checkpoint or proof-state change. */
  readonly subjectSelection?: {
    readonly basis: "CHECKPOINT_EVIDENCE_LINK" | "SOURCE_ROLE_CANDIDATE";
    readonly omittedCandidates: number;
  };
  readonly knowledgeContext: readonly AuditModelTaskKnowledgeContext[];
  /** Route ChatGPT/source lookup from the current map, not from a generic bug taxonomy. */
  readonly knowledgeLookup?: AuditModelTaskKnowledgeLookup;
  /** Bounded, source-grounded Knowledge references; never a detector proof. */
  readonly retrievedKnowledge?: AuditModelTaskKnowledgeSelection;
  /** Optional reference questions; never a gameplay assertion or proof. */
  readonly developerPractice?: CompiledDeveloperPracticeReferenceContext;
  readonly unresolvedObligationIds: readonly string[];
  readonly userSearchContext?: {
    readonly authorityNote: string;
    readonly priorityDomains:
      readonly string[];
    readonly priorityPlayerFlows:
      readonly string[];
    readonly symptomHints:
      readonly string[];
    readonly suspicionHints:
      readonly string[];
    readonly expectationHints:
      readonly string[];
    readonly designHints:
      readonly string[];
    readonly historicalHints:
      readonly string[];
    readonly scopeHints:
      readonly string[];
    readonly exclusionHints:
      readonly string[];
    readonly testConstraints:
      readonly string[];
  };
  readonly proofGoal?: string;
  readonly provenClaims?: readonly string[];
  readonly missingClaims?: readonly string[];
  /** Bounded progress from this exact current causal-link graph. This is
   * source review reuse, NOT task completion, evidence admission or BUG proof.
   */
  readonly sourceCounterProofProgress?: {
    readonly policy: "current-graph-counterproof-progress";
    readonly completedDimensions: readonly {
      readonly dimension: CounterProofSearchDimension;
      readonly evidenceIds: readonly string[];
    }[];
    readonly remainingDimensions: readonly CounterProofSearchDimension[];
    readonly proof: "SOURCE_SCOPE_REVIEW_NOT_GAMEPLAY_OR_BUG_PROOF";
  };
  readonly navigationRoute?: readonly {
    readonly order: number;
    readonly knowledgeDomain: string;
    readonly question: string;
    readonly purpose: string;
    readonly evidencePreference: string;
  }[];
  readonly evidenceSubstitutions?: readonly {
    readonly id: string;
    readonly replaces: string;
    readonly requiredEvidence: readonly string[];
    readonly applicableBecause: readonly string[];
    readonly decisionRule: string;
  }[];
  readonly historicalSearchHints?: readonly {
    readonly id: string;
    readonly family: string;
    readonly priority: "high" | "medium";
    readonly knowledgeDomains: readonly string[];
    readonly searchQuestions: readonly string[];
    readonly matchedBecause: readonly string[];
  }[];
  readonly historyPressure?: number;
  readonly familyProofCriteria?: readonly string[];
  readonly proofStopRule?: string;
  /**
   * False means the model must keep resolving source/cross-domain/formal proof
   * and must not hand the task to a local Minecraft/player test.
   */
  readonly runtimeRequired?: boolean;
  readonly allowedOutputs: readonly string[];
  readonly forbiddenActions: readonly string[];
  readonly stopCondition: string;
}

/** Shared, frozen read-only projection values for the high-volume obligation
 * lane. Values are not a new evidence store: each packet retains all own
 * source IDs, reason, missing proof and task identity. */
const EMPTY_TASK_IDS: readonly string[] = Object.freeze([] as string[]);
const EMPTY_TASK_CONTEXT: readonly AuditModelTaskEvidenceContext[] =
  Object.freeze([] as AuditModelTaskEvidenceContext[]);
const EMPTY_KNOWLEDGE_CONTEXT: readonly AuditModelTaskKnowledgeContext[] =
  Object.freeze([] as AuditModelTaskKnowledgeContext[]);
const EMPTY_EVIDENCE_RESULT = Object.freeze({
  context: EMPTY_TASK_CONTEXT,
  unresolved: EMPTY_TASK_IDS,
});
const OBLIGATION_ALLOWED_OUTPUTS: readonly string[] = Object.freeze([
  "selected-artifact evidence that resolves the obligation",
  "evidence-backed not-applicable or normal-behavior disposition",
  "new causal dependency/contradiction evidence for a fresh canonical audit run",
  "source-bounded interpretation hypothesis with a counterexample, never an inferred gameplay rule",
  "exact remaining missing-proof statement",
]);
const OBLIGATION_FORBIDDEN_ACTIONS: readonly string[] = Object.freeze([
  "classify BUG or DESIGN_MISMATCH without a player-visible causal contradiction",
  "assign severity",
  "invent expected behavior",
  "treat risk presence as defect proof",
  "use stale or external map behavior as current gameplay authority",
  "claim the obligation is closed from model narrative alone",
]);

function unique(values: readonly string[]): string[] {
  return [...new Set(
    values.filter((value) => value.trim().length > 0),
  )].sort();
}

// A lookup suggestion uses only source-grounded selected-map mechanics.
// Unknown/hypothetical subjects remain visible and never become a reason to
// invent a mechanic or force an unrelated global knowledge domain.
/** Ephemeral lookup tables for one audit-result projection. The canonical Intent
 * arrays remain the authority; no cache survives a run or its revisions. */
interface AuditModelIntentLookup {
  readonly evidenceById: ReadonlyMap<string, GameplayIntentModel["evidence"][number]>;
  readonly nodeById: ReadonlyMap<string, GameplayIntentModel["nodes"][number]>;
}
function buildAuditModelIntentLookup(intent: GameplayIntentModel): AuditModelIntentLookup {
  // Count collisions before scope filtering: an external record with the
  // same ID cannot become a selected-source owner by array ordering.
  return {
    evidenceById: uniqueGameplayIntentEvidenceById(intent),
    nodeById: uniqueGameplayIntentNodesById(intent),
  };
}

export function deriveAuditModelKnowledgeLookup(
  intent: GameplayIntentModel,
  question: string,
  subjectIds: readonly string[],
  lookupIndex?: AuditModelIntentLookup,
): AuditModelTaskKnowledgeLookup | undefined {
  const wanted = unique(subjectIds);
  if (wanted.length === 0) return undefined;

  const index = lookupIndex ?? buildAuditModelIntentLookup(intent);
  const evidenceById = index.evidenceById;
  const bySubject = index.nodeById;
  const supported = wanted.flatMap((id) => {
    const node = bySubject.get(id);
    if (node === undefined || node.status === "hypothesis") return [];
    const sourceEvidenceIds = node.evidenceIds.filter((evidenceId) => {
      return isCurrentArtifactSourceEvidence(evidenceById.get(evidenceId));
    });
    return sourceEvidenceIds.length === 0
      ? []
      : [{ node, sourceEvidenceIds }];
  });
  const matchedIds = new Set(supported.map(({ node }) => node.id));
  const bounded = supported.slice(0, 4);
  const query = [
    question.trim().slice(0, 220),
    ...bounded.map(({ node }) => node.label.trim().slice(0, 90)),
  ].filter(Boolean).join(" ").trim();
  if (!query) return undefined;
  const usedEvidenceIds = unique(
    bounded.flatMap(({ sourceEvidenceIds }) => sourceEvidenceIds),
  );

  return {
    query,
    matchedSubjectIds: bounded.map(({ node }) => node.id),
    sourceEvidenceIds: usedEvidenceIds,
    sourceLocators: unique(usedEvidenceIds.flatMap((id) => {
      const locator = evidenceById.get(id)?.locator;
      return locator === undefined ? [] : [locator];
    })),
    unresolvedSubjectIds: wanted.filter((id) => !matchedIds.has(id)),
    omittedSupportedSubjectIds: supported.slice(4).map(({ node }) => node.id),
    grounding: bounded.length > 0 ? "SELECTED_ARTIFACT" : "GOAL_ONLY",
    authority: "SEARCH_HINT_NOT_GAMEPLAY_PROOF",
  };
}


/** One-query-batch Knowledge index. Same catalog, edition and source order;
 * only repeated tokenization/source resolution is avoided. Not a knowledge
 * cache across audits, proof state, map revisions or source variants. */
function prepareAuditTaskKnowledgeIndex(
  catalog: KnowledgeCatalog,
  edition?: KnowledgeEdition,
) {
  const sourcesById = new Map(
    catalog.sources.map(source => [source.id, source]),
  );
  const entries = [
    ...catalog.facts.map((item) => ({
      kind: "fact" as const,
      item,
      statement: item.statement,
      extra: [
        ...item.capabilityTags,
        ...item.riskSurfaces,
        ...(item.diagnosticHints ?? []),
      ],
    })),
    ...(catalog.relations ?? []).map((item) => ({
      kind: "relation" as const,
      item,
      statement: item.subject + " " + item.kind + " " + item.object,
      extra: [
        ...(item.diagnosticHint === undefined ? [] : [item.diagnosticHint]),
        ...(item.causalConsequences ?? []),
      ],
    })),
  ].filter(({ item }) =>
    item.classification !== "project-policy" &&
    item.classification !== "open-assumption" &&
    (edition === undefined ||
      item.applicability.editions.includes(edition))
  );
  const documents = entries.map(({ item, statement, extra }) => ({
    id: item.id,
    text: [
      item.id, item.domain, item.subject, statement, ...extra,
    ].join(" "),
  }));
  // Index the same Unicode terms already used by candidate matching. The
  // lookup contains only entry POSITIONS; it is rebuilt for each audit and
  // cannot supply new Knowledge facts or cross-map scope.
  const bodyTerms = documents.map(doc => new Set(
    doc.text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [],
  ));
  const entriesByTerm = new Map<string, number[]>();
  for (let index = 0; index < bodyTerms.length; index += 1) {
    for (const term of bodyTerms[index]!) {
      const matches = entriesByTerm.get(term);
      if (matches) matches.push(index);
      else entriesByTerm.set(term, [index]);
    }
  }
  const bm25 = prepareTextDocumentScorer(documents);
  // Only exact repeated queries from THIS immutable catalog+edition batch
  // may reuse numerical BM25 scores. This is never a cross-map proof cache.
  const scoresByQuery = new Map<string, Readonly<Record<string, number>>>();
  const score = (query: string): Readonly<Record<string, number>> => {
    const cached = scoresByQuery.get(query);
    if (cached !== undefined) return cached;
    const value = bm25(query);
    // Prevent per-map memory growth when almost every question is unique.
    // Eviction affects computation cost only, not the selected evidence.
    if (scoresByQuery.size >= 512) {
      scoresByQuery.delete(scoresByQuery.keys().next().value!);
    }
    scoresByQuery.set(query, value);
    return value;
  };
  return {
    catalog,
    edition,
    sourcesById,
    entries,
    score,
    bodyTerms,
    entriesByTerm,
  };
}

// This is a read-only retrieval projection of the already-loaded Knowledge
// Catalog. The index and scores are ephemeral; source files retain authority.
// No Knowledge entry can create a gameplay subject or a report finding.
export function retrieveAuditTaskKnowledge(input: {
  readonly catalog: KnowledgeCatalog;
  readonly lookup: AuditModelTaskKnowledgeLookup;
  readonly intent: GameplayIntentModel;
  readonly edition?: KnowledgeEdition;
  /** Optional only within one projection; independent calls rebuild from current Intent. */
  readonly lookupIndex?: AuditModelIntentLookup;
  /** One canonical preprocessed catalog per model-task batch. */
  readonly preparedKnowledge?: ReturnType<typeof prepareAuditTaskKnowledgeIndex>;
}): AuditModelTaskKnowledgeSelection {
  const empty = (): AuditModelTaskKnowledgeSelection => ({
    status: "NO_SCOPED_MATCH",
    references: [],
    omitted: 0,
    basis: "CURRENT_MAP_SOURCE_GROUNDED_MECHANICS",
  });
  if (
    input.lookup.grounding !== "SELECTED_ARTIFACT" ||
    input.lookup.matchedSubjectIds.length === 0 ||
    input.lookup.sourceEvidenceIds.length === 0
  ) return empty();

  const index = input.lookupIndex ?? buildAuditModelIntentLookup(input.intent);
  const subjects = index.nodeById;
  const evidenceById = index.evidenceById;
  const groundedEvidenceIds = new Set(
    input.lookup.sourceEvidenceIds.filter((id) =>
      isCurrentArtifactSourceEvidence(evidenceById.get(id))),
  );
  const groundedSubjectIds = input.lookup.matchedSubjectIds.filter((id) => {
    const subject = subjects.get(id);
    return subject !== undefined &&
      subject.status !== "hypothesis" &&
      subject.evidenceIds.some((evidenceId) =>
        groundedEvidenceIds.has(evidenceId));
  });
  if (groundedSubjectIds.length === 0) return empty();
  const common = new Set([
    "the", "and", "from", "with", "this", "that", "game", "level",
    "challenge", "start", "source", "state", "system", "gameplay",
    "does", "what", "when", "where", "which", "that", "this",
    "determine", "whether", "expected", "actual", "result",
    "before", "after", "into", "with", "from", "keep",
  ]);
  const subjectTerms = groundedSubjectIds.map(id => [...new Set(
    (subjects.get(id)?.label.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
      .filter(token => token.length >= 3 && !common.has(token)),
  )]);
  const mechanicTokens = [...new Set(subjectTerms.flat())].sort();
  if (mechanicTokens.length === 0) return empty();
  const questionTerms = [...new Set(
    input.lookup.query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [],
  )].filter((token) =>
    token.length >= 4 &&
    !common.has(token) &&
    !mechanicTokens.includes(token));

  const edition = input.edition;
  const prepared = input.preparedKnowledge?.catalog === input.catalog &&
    input.preparedKnowledge.edition === edition
      ? input.preparedKnowledge
      : prepareAuditTaskKnowledgeIndex(input.catalog, edition);
  const { sourcesById, entries, bodyTerms, entriesByTerm } = prepared;
  // Apply the existing >=2 (or >=1) gate to each grounded subject,
  // not the union of unrelated labels. A candidate must match at least
  // one subject; partial matches across subjects cannot add eligibility.
  // Use the strongest coherent match for ranking and reuse the postings.
  const eligibleMatches = new Map<number, number>();
  for (const terms of subjectTerms) {
    const counts = new Map<number, number>();
    for (const token of terms) {
      for (const index of entriesByTerm.get(token) ?? []) {
        counts.set(index, (counts.get(index) ?? 0) + 1);
      }
    }
    const minimumMatch = Math.min(2, terms.length);
    for (const [index, count] of counts) {
      if (count >= minimumMatch) {
        eligibleMatches.set(index, Math.max(count, eligibleMatches.get(index) ?? 0));
      }
    }
  }
  const candidateIndices = [...eligibleMatches.keys()].sort((a, b) => a - b);
  // BM25 can only rank eligible mechanic candidates. An empty inverted
  // intersection cannot yield a reference, so skip query scoring entirely.
  if (candidateIndices.length === 0) return empty();
  const scores = prepared.score(input.lookup.query);
  const candidates = candidateIndices.flatMap((index) => {
    const { kind, item, statement } = entries[index]!;
    if ((scores[item.id] ?? 0) <= 0) return [];
    const sourceIds = item.sourceIds;
    const sources = sourceIds.flatMap((id) => {
      const source = sourcesById.get(id);
      return source === undefined ||
          source.authority === "project-policy"
        ? []
        : [source];
    });
    if (sourceIds.length === 0 || sources.length !== sourceIds.length) {
      return [];
    }
    const bodyTermsForEntry = bodyTerms[index];
    const matchedMechanicTerms = mechanicTokens.filter((token) =>
      bodyTermsForEntry?.has(token));
    const matchedQuestionTerms = questionTerms.filter((token) =>
      bodyTermsForEntry?.has(token));

    return [{
      record: {
        knowledgeId: item.id,
        kind,
        domain: item.domain,
        statement,
        classification: item.classification ?? "unspecified",
        applicability: item.applicability,
        editionCheck: edition === undefined
          ? "NOT_EVALUATED" as const
          : "MATCHED_EDITION_ONLY" as const,
        sourceIds: [...sourceIds],
        sources,
        matchedMechanicTerms,
        authority: "RETRIEVED_REFERENCE_NOT_BUG_PROOF" as const,
      },
      relevance: eligibleMatches.get(index)!,
      questionRelevance: matchedQuestionTerms.length,
      score: scores[item.id] ?? 0,
    }];
  });
  candidates.sort((a, b) =>
    b.questionRelevance - a.questionRelevance ||
    b.relevance - a.relevance ||
    b.score - a.score ||
    a.record.knowledgeId.localeCompare(b.record.knowledgeId));

  // Prefer records answering the specific question, rather than merely
  // repeating broad mechanic/domain words. A single broad prerequisite
  // is safer than three weak coincidences when no specific term matches.
  const focused = candidates.some((item) => item.questionRelevance > 0)
    ? candidates.filter((item) => item.questionRelevance > 0)
    : candidates.slice(0, 1);
  const limit = 3;
  return {
    status: focused.length > 0 ? "MATCHED" : "NO_SCOPED_MATCH",
    references: focused.slice(0, limit).map(({ record }) => record),
    omitted: Math.max(0, candidates.length - Math.min(limit, focused.length)),
    basis: "CURRENT_MAP_SOURCE_GROUNDED_MECHANICS",
  };
}

function evidenceContext(
  evidenceIds: readonly string[],
  intent: GameplayIntentModel,
  lookupIndex?: AuditModelIntentLookup,
): {
  readonly context: readonly AuditModelTaskEvidenceContext[];
  readonly unresolved: readonly string[];
} {
  if (evidenceIds.length === 0) return EMPTY_EVIDENCE_RESULT;
  const byId = (lookupIndex ?? buildAuditModelIntentLookup(intent)).evidenceById;
  const context: AuditModelTaskEvidenceContext[] = [];
  const unresolved: string[] = [];

  for (const id of unique(evidenceIds)) {
    const evidence = byId.get(id);
    // Scope is source authority, not an optional convenience. An unscoped,
    // runtime or external reference must not become a selected-map witness
    // merely because its ID is present in the Gameplay Intent model.
    if (isCurrentArtifactSourceEvidence(evidence)) {
      context.push({
        id,
        kind: "selected-artifact-evidence",
        origin: evidence.origin,
        locator: evidence.locator,
        summary: evidence.summary,
      });
      continue;
    }

    if (id.startsWith("analysis:")) {
      context.push({
        id,
        kind: "analysis-receipt",
        summary:
          "Capability execution receipt; resolve concrete scoped evidence from the matching RIG knowledge receipt before making a factual source claim.",
      });
      continue;
    }

    unresolved.push(id);
  }

  return {
    context,
    unresolved: unresolved.sort(),
  };
}

function knowledgeContextFor(
  requirementIds: readonly string[],
  scenarioId: string,
  assess: ReturnType<typeof prepareSourceBoundAuditEvidence>["assessKnowledge"],
  world: GameplayWorldModel,
  requirements: GameplayScenarioGraph["knowledgeRequirements"],
): readonly AuditModelTaskKnowledgeContext[] {
  return unique(requirementIds).flatMap<AuditModelTaskKnowledgeContext>((requirementId) => {
    const assessment = assess(requirementId, scenarioId);
    // Preserve unresolved Knowledge IDs as task context without choosing a
    // foreign/duplicate owner or borrowing a SATISFIED receipt as evidence.
    if (assessment === undefined) return [{
      requirementId,
      domain: "unresolved",
      status: "MISSING_RECEIPT",
      capabilityIds: [],
      evidenceIds: [],
    }];
    const { requirement, receipt: scoped, satisfiedReceipt: admitted } = assessment;
    const platformDomains = requirement.domain === "platform-constraints"
      ? platformClaimDomainsForScenario(requirement.scenarioId, requirements)
      : undefined;
    // Keep relevant unknowns and every explicitly referenced current claim,
    // even if a receipt's relation is outside the derived domain scope.
    // Selection is advisory; only the existing assessment supplies receipt proof.
    const referencedClaims = new Set(scoped?.knowledgeIds ?? []);
    return [{
      requirementId,
      domain: requirement.domain,
      status: admitted?.status ??
        (scoped?.status !== "SATISFIED"
          ? scoped?.status ?? "MISSING_RECEIPT"
          : "MISSING_RECEIPT"),
      capabilityIds:
        admitted?.capabilityIdsUsed.length
          ? [...admitted.capabilityIdsUsed]
          : [...requirement.capabilityIds],
      evidenceIds: [...(admitted?.evidenceIds ?? [])],
      ...(platformDomains === undefined ? {} : {
        platformClaims: world.platformKnowledge.claims.filter(claim =>
          platformDomains.has(claim.domain) || referencedClaims.has(claim.relationId)),
      }),
    }];
  });
}

/** Map UNDERSTAND checkpoints to actual Intent subjects without creating
 * another mechanic extractor. Direct evidence/unknown links win; A3–A6 can
 * use bounded source-backed role candidates when the receipt carries only
 * IR/scenario IDs. A7 never falls back to unrelated gameplay subjects.
 */
export function selectCheckpointIntentSubjects(
  checkpoint: MandatoryAuditCheckpointReceipt,
  intent: GameplayIntentModel,
  lookupIndex?: AuditModelIntentLookup,
): {
  readonly subjectIds: readonly string[];
  readonly basis?: "CHECKPOINT_EVIDENCE_LINK" | "SOURCE_ROLE_CANDIDATE";
  readonly omittedCandidates: number;
} {
  if (checkpoint.block !== "UNDERSTAND" || !checkpoint.blocksPublication) {
    return { subjectIds: [], omittedCandidates: 0 };
  }
  const kindsByCheckpoint: Readonly<Record<string, readonly string[]>> = {
    A3: ["objective", "phase", "outcome"],
    A4: ["state", "resource"],
    A5: ["actor", "role", "lifecycle", "state"],
    A6: ["objective", "phase", "outcome"],
    A7: ["mechanic", "objective", "phase", "state", "lifecycle",
      "resource", "actor", "role", "outcome", "spatial-region", "policy"],
  };
  const kinds = kindsByCheckpoint[checkpoint.id];
  if (!kinds) return { subjectIds: [], omittedCandidates: 0 };
  const eligibleKinds = new Set(kinds);
  const { evidenceById, nodeById } = lookupIndex ?? buildAuditModelIntentLookup(intent);
  const openIds = checkpoint.obligations
    .filter(item => item.required && !item.satisfied)
    .flatMap(item => item.evidenceIds);
  // Aggregate checkpoint evidence includes completed work. When the open
  // obligation names its own witnesses, do not let completed siblings take
  // the bounded selection budget. An unresolved ID is still unresolved.
  const receiptIds = new Set(openIds.length > 0 ? openIds : checkpoint.evidenceIds);
  const blockedSubjectIds = new Set(intent.unknowns
    .filter(item => receiptIds.has(item.id) ||
      (item.evidenceIds ?? []).some(id => receiptIds.has(id) &&
        isCurrentArtifactSourceEvidence(evidenceById.get(id))))
    .flatMap(item => item.blockedSubjectIds));
  const linkedEdgeSubjects = new Set(intent.edges
    .filter(edge => receiptIds.has(edge.id) && edge.status !== "hypothesis" &&
      edge.evidenceIds.some(id => isCurrentArtifactSourceEvidence(evidenceById.get(id))))
    .flatMap(edge => [edge.from, edge.to]));
  const eligible = intent.nodes.filter(node =>
    nodeById.get(node.id) === node &&
    eligibleKinds.has(node.kind) && node.status !== "hypothesis" &&
    node.evidenceIds.some(id =>
      isCurrentArtifactSourceEvidence(evidenceById.get(id))));
  const linked = eligible.filter(node => receiptIds.has(node.id) ||
    blockedSubjectIds.has(node.id) || linkedEdgeSubjects.has(node.id) ||
    node.evidenceIds.some(id => receiptIds.has(id) &&
      isCurrentArtifactSourceEvidence(evidenceById.get(id))));
  // A7 source debt may be enormous: use precise selected-source links only.
  const candidates = linked.length > 0 ? linked :
    checkpoint.id === "A7" ? [] : eligible;
  const selected = candidates.slice(0, 4);
  if (selected.length === 0) return { subjectIds: [], omittedCandidates: 0 };
  return {
    subjectIds: selected.map(node => node.id),
    basis: linked.length > 0
      ? "CHECKPOINT_EVIDENCE_LINK" : "SOURCE_ROLE_CANDIDATE",
    omittedCandidates: candidates.length - selected.length,
  };
}


/**
 * Existing EVALUATE checkpoint -> uniquely owned Scenario Graph -> existing
 * detection-indicator question. No generic mechanic routing, sibling-link
 * borrowing, new lane, proof receipt or automatic finding classification.
 */
function scopedCheckpointScenarioIndicators(
  checkpoint: MandatoryAuditCheckpointReceipt,
  graph: GameplayScenarioGraph,
  preset: GameplayAuditScenarioPreset | undefined,
  lookupIndex: AuditModelIntentLookup,
  alreadyRouted: ReadonlySet<string>,
): { readonly indicators: readonly AuditModelTaskScenarioIndicator[];
     readonly omitted: number } {
  // The Mandatory Audit Procedure owns applicability. An analysis receipt
  // or a matching label cannot activate an unrelated scenario.
  const required = checkpoint.investigationScenarioIds ?? [];
  if (checkpoint.block !== "EVALUATE" || preset === undefined ||
      required.length === 0 || new Set(required).size !== required.length) {
    return { indicators: [], omitted: 0 };
  }
  const eligible = new Set(required);
  const { evidenceById, nodeById } = lookupIndex;
  const origins = new Set(["source-code", "command", "structure", "world-db"]);
  const isImplementation = (id: string): boolean => {
    const evidence = evidenceById.get(id);
    return isCurrentArtifactSourceEvidence(evidence) &&
      origins.has(evidence.origin);
  };
  const ambiguous = ambiguousGameplayGraphIds(graph);
  const rows: {
    readonly priority: number;
    readonly value: AuditModelTaskScenarioIndicator;
  }[] = [];
  for (const authored of preset.scenarios) {
    if (!authored.detectionIndicator) continue;
    const scenarioId = "preset:" + authored.id;
    if (!eligible.has(scenarioId) || alreadyRouted.has(scenarioId)) continue;
    const matches = graph.scenarios.filter(item =>
      item.id === scenarioId &&
      item.label === authored.kind &&
      item.gameplayStage === authored.flowStage);
    if (matches.length !== 1 ||
        ambiguous.scenarioIds.includes(scenarioId)) continue;
    const scenario = matches[0]!;
    const linked = scenario.causalLinkIds.flatMap(id => {
      const owned = uniqueGameplayCausalLinkScope(graph, id, ambiguous);
      if (!owned || owned.scenario !== scenario) return [];
      // DETECTION_GAP is still investigable when the selected-source link
      // exists; this does NOT convert it to C9 closure-admissible evidence.
      const sources = owned.link.evidenceIds.filter(isImplementation);
      if (sources.length === 0) return [];
      const sourceEndpoint = [
        owned.link.fromComponentId, owned.link.toComponentId,
      ].some(componentId => graph.components.some(component =>
        component.id === componentId &&
        component.evidenceIds.some(isImplementation)));
      return sourceEndpoint ? [{ link: owned.link, sources }] : [];
    });
    if (linked.length === 0) continue;
    const sources = unique(linked.flatMap(x => x.sources));
    const links = unique(linked.map(x => x.link.id));
    const subjects = unique(scenario.sourceSubjectIds.filter(id => {
      const node = nodeById.get(id);
      return node !== undefined && node.status !== "hypothesis" &&
        node.evidenceIds.some(eid => sources.includes(eid));
    }));
    const components = unique(linked.flatMap(x => [
      x.link.fromComponentId, x.link.toComponentId, ...x.link.componentIds,
    ]));
    const statusRank: Record<string, number> = {
      DETECTION_GAP: 0, CONTRADICTED: 1,
      RUNTIME_BLOCKED: 2, PROVEN: 3,
    };
    rows.push({
      priority: Math.min(...linked.map(x => statusRank[x.link.status] ?? 4)),
      value: {
        authority: "SCOPED_EVALUATE_QUESTION_NOT_DEFECT_PROOF",
        scenarioId, kind: authored.kind,
        indicator: authored.detectionIndicator,
        causalLinkIds: links.slice(0, 6),
        omittedCausalLinks: Math.max(0, links.length - 6),
        sourceEvidenceIds: sources.slice(0, 8),
        omittedSourceEvidenceIds: Math.max(0, sources.length - 8),
        subjectIds: subjects.slice(0, 4),
        componentIds: components.slice(0, 12),
      },
    });
  }
  rows.sort((a, b) => a.priority - b.priority ||
    a.value.scenarioId.localeCompare(b.value.scenarioId));
  return {
    indicators: rows.slice(0, 3).map(item => item.value),
    omitted: Math.max(0, rows.length - 3),
  };
}
function checkpointPackets(
  stage: SelectedMapAuditStage,
  procedure: MandatoryAuditProcedureReceipt,
  auditRevision: string,
  intent: GameplayIntentModel,
  graph: GameplayScenarioGraph,
  lookupIndex: AuditModelIntentLookup,
  scenarioPreset?: GameplayAuditScenarioPreset,
): readonly AuditModelTaskPacket[] {
  // Batch-local de-duplication: C6/C8 own their scenario before C9.
  const routedScenarioIds = new Set<string>();
  return procedure.checkpoints
    .filter((checkpoint) =>
      checkpoint.blocksPublication &&
      (
        (stage === "TARGET" && checkpoint.id === "A1") ||
        (stage === "DISCOVERY" && checkpoint.id === "A2") ||
        (stage === "UNDERSTAND" && checkpoint.id.startsWith("A") && checkpoint.id !== "A1" && checkpoint.id !== "A2") ||
        (stage === "FORMALIZE" && checkpoint.id.startsWith("B")) ||
        (stage === "EVALUATE" && checkpoint.id.startsWith("C")) ||
        (stage === "REPORT" && checkpoint.id.startsWith("E"))
      )
    )
    .map((checkpoint) => {
      const unresolved = checkpoint.obligations
        .filter((item) => item.required && !item.satisfied)
        .map((item) => item.id)
        .sort();
      const openEvidenceIds = checkpoint.obligations
        .filter(item => item.required && !item.satisfied)
        .flatMap(item => item.evidenceIds);
      const ids = unique(stage === "UNDERSTAND" && openEvidenceIds.length > 0
        ? openEvidenceIds
        : [
            ...checkpoint.evidenceIds,
            ...checkpoint.obligations.flatMap((item) => item.evidenceIds),
          ]);
      const selection = selectCheckpointIntentSubjects(checkpoint, intent, lookupIndex);
      const scoped = stage === "EVALUATE"
        ? scopedCheckpointScenarioIndicators(
            checkpoint, graph, scenarioPreset, lookupIndex, routedScenarioIds)
        : { indicators: [], omitted: 0 };
      for (const item of scoped.indicators) {
        routedScenarioIds.add(item.scenarioId);
      }
      // Source-backed QUESTION context is separate from the checkpoint's
      // proof evidence, which may correctly be empty on DETECTION_GAP.
      const taskEvidenceIds = unique([
        ...ids,
        // Exact selected-source witnesses of explicitly linked subjects are
        // question context, not a new checkpoint receipt or closure proof.
        ...(selection.basis === "CHECKPOINT_EVIDENCE_LINK"
          ? selection.subjectIds.flatMap(id =>
              (lookupIndex.nodeById.get(id)?.evidenceIds ?? []).filter(evidenceId =>
                isCurrentArtifactSourceEvidence(lookupIndex.evidenceById.get(evidenceId))))
          : []),
        ...scoped.indicators.flatMap(item => item.sourceEvidenceIds),
      ]);
      const evidence = evidenceContext(taskEvidenceIds, intent, lookupIndex);
      return {
        schemaVersion: 1 as const,
        policy: "bounded-audit-model-task" as const,
        id: "task:checkpoint:" + checkpoint.id,
        auditRevision,
        kind: "CHECKPOINT_REASONING" as const,
        stage,
        goal:
          "Resolve only the blocking audit checkpoint " +
          checkpoint.id +
          " (" + checkpoint.label + ").",
        decisionNeeded: checkpoint.reason +
          (scoped.indicators.length === 0
            ? ""
            : " Investigate only the selected-source-bound scenario(s): " +
              scoped.indicators.map(item =>
                item.kind + " [" + item.scenarioId + "]").join(", ") +
              ". Establish intent from the selected map; challenge the " +
              "failure signal, inspect the minimum evidence, and search " +
              "for blocking counter-proof. This is not a bug verdict." +
              (scoped.omitted > 0
                ? " " + scoped.omitted + " more scoped indicators are " +
                  "omitted from this bounded view." : "")),
        checkpointId: checkpoint.id,
        ...(scoped.indicators.length === 0 ? {} : {
          scenarioIndicators: scoped.indicators,
          ...(scoped.omitted === 0
            ? {} : { omittedScenarioIndicators: scoped.omitted }),
        }),
        subjectIds: unique([
          ...selection.subjectIds,
          ...scoped.indicators.flatMap(item => item.subjectIds),
        ]),
        ...(selection.basis === undefined ? {} : {
          subjectSelection: {
            basis: selection.basis,
            omittedCandidates: selection.omittedCandidates,
          },
        }),
        componentIds: unique(scoped.indicators.flatMap(item =>
          item.componentIds)),
        requiredKnowledgeIds: [],
        evidenceIds: taskEvidenceIds,
        evidenceContext: evidence.context,
        unresolvedEvidenceIds: evidence.unresolved,
        knowledgeContext: [],
        unresolvedObligationIds: unresolved,
        allowedOutputs: [
          "diagnostic explanation of the blocking obligation",
          "missing evidence request",
          "detection gap",
        ],
        forbiddenActions: [
          "create or rank bug report items",
          "inspect unrelated gameplay systems",
          "infer intent from external/stale documents",
          "change audit stage",
          "claim the checkpoint is closed",
          "override deterministic obligation status",
          "infer the contents of unresolvedEvidenceIds",
        ],
        stopCondition:
          "Stop after diagnosing the current blocker and identifying the smallest evidence/engine change required. Do not close the checkpoint from model narrative; closure requires a new canonical audit run over updated evidence/engine state.",
      };
    });
}


/** An ephemeral index for ONE model-task batch; no gameplay/proof authority.
 * Last writer of duplicate unknown/effect IDs and source-flow ordering are
 * exactly those of the original per-obligation Map construction.
 */
interface SourceInvestigationLookup {
  readonly unknownById: ReadonlyMap<
    string, GameplayIntentModel["unknowns"][number]>;
  readonly effectByUnknown: ReadonlyMap<
    string,
    GameplayArchitectureNavigation["gameplayStructure"]["uninterpretedSourceFlows"][number]
  >;
  readonly flowsByEntry: ReadonlyMap<
    string, readonly GameplaySourceFlowCandidate[]>;
  readonly reviewedByUnknownEntry: ReadonlyMap<
    string, readonly NonNullable<GameplayScenarioGraph["reviewedSourceRelationships"]>[number][]>;
  readonly journeysByFlow: ReadonlyMap<
    string, readonly NonNullable<GameplayScenarioGraph["gameplayJourneyCandidates"]>[number][]>;
}

/** Bind an existing UNDERSTAND obligation to its exact selected-source IR
 * neighborhood. Do not classify methods or infer gameplay from symbols;
 * unmatched paths and omitted sites remain visible, not silently absent.
 */
function deriveSourceInvestigation(
  obligation: AuditObligation,
  intent: GameplayIntentModel,
  graph: GameplayScenarioGraph,
  evidenceById: AuditModelIntentLookup["evidenceById"],
  lookup: SourceInvestigationLookup,
  sourceEffects?: GameplayArchitectureNavigation["gameplayStructure"]["uninterpretedSourceFlows"],
): AuditModelSourceInvestigation | undefined {
  if (obligation.stage !== "UNDERSTAND" ||
      intent.artifactId === undefined) return undefined;
  const { unknownById, effectByUnknown, flowsByEntry } = lookup;
  const candidates = obligation.subjectIds.flatMap(unknownId => {
    const unknown = unknownById.get(unknownId);
    if (!unknown?.sourceEntryRegionId) return [];
    const scopedIds = new Set((unknown.evidenceIds ?? []).filter(id =>
      isCurrentArtifactSourceEvidence(evidenceById.get(id))));
    if (scopedIds.size === 0) return [];
    const matching = (flowsByEntry.get(unknown.sourceEntryRegionId) ?? [])
      .map(flow => ({
        flow,
        matchedSteps: flow.sourceSteps.filter(step =>
          scopedIds.has(step.id) &&
          step.source.artifactId === intent.artifactId),
      }))
      .filter(item => item.matchedSteps.length > 0)
      .sort((a, b) =>
        Number(b.flow.sourceTraceStatus === "SOURCE_ROOT_TRACE") -
          Number(a.flow.sourceTraceStatus === "SOURCE_ROOT_TRACE") ||
        b.matchedSteps.length - a.matchedSteps.length ||
        a.flow.id.localeCompare(b.flow.id));
    const best = matching[0];
    return best === undefined ? [] : [{
      unknown,
      scopedIds,
      flow: best.flow,
      matchedSteps: best.matchedSteps,
    }];
  }).sort((a, b) =>
    Number(b.flow.sourceTraceStatus === "SOURCE_ROOT_TRACE") -
      Number(a.flow.sourceTraceStatus === "SOURCE_ROOT_TRACE") ||
    b.matchedSteps.length - a.matchedSteps.length ||
    a.unknown.id.localeCompare(b.unknown.id));

  if (candidates.length === 0) return undefined;
  const entries = candidates.slice(0, 4).map(({ unknown, scopedIds, flow, matchedSteps }) => {
    const steps = matchedSteps.slice(0, 6);
    const matchedIds = new Set(steps.map(step => step.id));
    const branchContexts = flow.branchPoints.flatMap(point => {
      if (point.source.artifactId !== intent.artifactId) return [];
      const arms = point.branches.map(arm => ({
        branch: arm.branch,
        matchedStepIds: [...new Set([
          ...arm.stateWriteOperationIds,
          ...arm.returnOutcomeIds,
          ...arm.resourceActionIds,
          ...(arm.worldEffectIds ?? []),
        ].filter(id => matchedIds.has(id)))].sort(),
      })).filter(arm => arm.matchedStepIds.length > 0);
      return arms.length > 0
        ? [{ expression: point.expression, source: point.source, arms }]
        : [];
    });
    const handoffs = (flow.sourceHandoffs ?? []).filter(handoff =>
      handoff.source.artifactId === intent.artifactId &&
      handoff.directTargetStepIds.some(id => matchedIds.has(id)));
    const unresolved = unique(flow.unresolvedExecutionEdgeIds);
    const matchedAll = new Set(matchedSteps.map(step => step.id));
    const unmatched = [...scopedIds].filter(id =>
      !matchedAll.has(id)).sort();
    const sourceEffect = effectByUnknown.get(unknown.id);
    // Match the SAME unknown, entry, selected-artifact effect identity and
    // bound source steps. Other map versions and neighboring paths cannot
    // silently provide evidence for this task.
    const applicableEffects = sourceEffect !== undefined &&
      sourceEffect.entryRegionId === flow.entryRegionId
      ? sourceEffect.effectPaths.filter(effect =>
          scopedIds.has(effect.effectId) &&
          steps.some(step => step.id === effect.effectId &&
            step.source.artifactId === intent.artifactId))
        .sort((a, b) => a.effectId.localeCompare(b.effectId))
      : [];
    const gameplayEvidenceInquiry = deriveUnknownGameplayEvidenceInquiry(
      intent, unknown.id, steps.map(step => step.id));
    // Cross from source to an existing authored journey ONLY when the same
    // current source effect ID and rooted flow are both represented AND a
    // selected Intent subject is explicitly linked to this unknown. No
    // chronological claim follows from this membership.
    const linkedSubjects = new Set(gameplayEvidenceInquiry?.subjectLinks
      .map(link => link.subjectId) ?? []);
    const journeyLeads = flow.sourceTraceStatus === "SOURCE_ROOT_TRACE"
      ? (lookup.journeysByFlow.get(flow.id) ?? []).filter(journey =>
          journey.evidenceIds.some(id => matchedIds.has(id)) &&
          journey.subjectIds.some(id => linkedSubjects.has(id)))
        .sort((a, b) => a.id.localeCompare(b.id))
      : [];
    const effectPaths = applicableEffects.slice(0, 4).map(effect => {
      const guardReads = unique(effect.guardStateReadIds);
      const handoffs = effect.sourceLocalStateValueHandoffs.filter(item =>
        guardReads.includes(item.guardReadOperationId) &&
        steps.some(step => step.id === item.writeOperationId &&
          step.kind === "state" && step.operation === "write" &&
          step.source.artifactId === intent.artifactId));
      const outcomes = unique(effect.candidateOutcomeIds.filter(id =>
        steps.some(step => step.id === id &&
          step.kind === "return" &&
          step.source.artifactId === intent.artifactId)));
      const ingressIds = unique(effect.matchingIngress
        .flatMap(path => path.executionEdgeIds));
      return {
        effectId: effect.effectId,
        effectKind: effect.effectKind,
        worldEffectKind: effect.worldEffectKind,
        targetLabel: effect.targetLabel,
        evidenceStatus: effect.evidenceStatus,
        guardStateReadIds: guardReads.slice(0, 6),
        omittedGuardStateReads: Math.max(0, guardReads.length - 6),
        sourceLocalStateValueHandoffs: handoffs.slice(0, 4),
        omittedValueHandoffs: Math.max(0, handoffs.length - 4),
        candidateOutcomeIds: outcomes.slice(0, 6),
        omittedCandidateOutcomes: Math.max(0, outcomes.length - 6),
        ingressEdgeIds: ingressIds.slice(0, 6),
        omittedIngressEdges: Math.max(0, ingressIds.length - 6),
        temporalBoundaryCount: effect.matchingIngress.reduce((sum, path) =>
          sum + path.temporalBoundaryEvidence.length, 0),
      };
    });
    const reviewedRelationships = lookup.reviewedByUnknownEntry.get(
      JSON.stringify([unknown.id, flow.entryRegionId])) ?? [];
    return {
      unknownId: unknown.id,
      question: unknown.question,
      entryRegionId: unknown.sourceEntryRegionId!,
      sourceTraceStatus: flow.sourceTraceStatus ?? ("UNKNOWN" as const),
      steps,
      omittedSteps: matchedSteps.length - steps.length,
      ...(reviewedRelationships.length === 0 ? {} : {
        reviewedSourceRelationships: [...reviewedRelationships],
      }),
      ...(gameplayEvidenceInquiry === undefined ? {} : {
        gameplayEvidenceInquiry,
        candidateJourneyIds: journeyLeads.slice(0, 3).map(item => item.id),
        omittedCandidateJourneys: Math.max(0, journeyLeads.length - 3),
      }),
      branchContexts: branchContexts.slice(0, 4),
      omittedBranchContexts: branchContexts.length - Math.min(4, branchContexts.length),
      handoffs: handoffs.slice(0, 4),
      omittedHandoffs: handoffs.length - Math.min(4, handoffs.length),
      ...(sourceEffects === undefined ? {} : {
        effectPaths,
        omittedEffectPaths: applicableEffects.length - effectPaths.length,
        behaviorShape: describeSourceBehaviorShape({
          sourceTraceStatus: flow.sourceTraceStatus ?? "UNKNOWN",
          entryKind: flow.entryKind,
          steps,
          effects: effectPaths,
          omittedSteps: matchedSteps.length - steps.length,
          omittedEffects: applicableEffects.length - effectPaths.length,
          unresolvedSourceEdges: flow.unresolvedExecutionEdgeIds.length,
        }),
      }),
      unresolvedExecutionEdgeIds: unresolved.slice(0, 6),
      omittedUnresolvedExecutionEdges: unresolved.length - Math.min(6, unresolved.length),
      unmatchedEvidenceIds: unmatched.slice(0, 4),
      omittedUnmatchedEvidence: unmatched.length - Math.min(4, unmatched.length),
    };
  });
  // Pair only already-selected source entries. This neither discovers new
  // mechanics nor permits source-shape similarity to serve as defect proof.
  const comparable = entries.flatMap((left, index) =>
    entries.slice(index + 1).flatMap(right => {
      // Never compare one duplicated unknown or its same execution entry as
      // independent implementations, even when their shape is identical.
      if (left.unknownId === right.unknownId ||
          left.entryRegionId === right.entryRegionId ||
          !left.behaviorShape || !right.behaviorShape) return [];
      const comparison = compareSourceBehaviorShapes(
        left.behaviorShape, right.behaviorShape);
      if (comparison.disposition !== "STRUCTURAL_ANALOG_CANDIDATE") return [];
      const leftDesign = left.gameplayEvidenceInquiry?.approvedDesignEvidenceIds ?? [];
      const rightDesign = right.gameplayEvidenceInquiry?.approvedDesignEvidenceIds ?? [];
      const leftPlayer = left.gameplayEvidenceInquiry?.playerFacingEvidenceIds ?? [];
      const rightPlayer = right.gameplayEvidenceInquiry?.playerFacingEvidenceIds ?? [];
      return [{
        leftUnknownId: left.unknownId,
        rightUnknownId: right.unknownId,
        comparison,
        gameplayContrast: {
          question: "Compare exact source entry " +
            left.entryRegionId.slice(0, 120) +
            " (" + left.behaviorShape.entryKind + ") with " +
            right.entryRegionId.slice(0, 120) + " (" + right.behaviorShape.entryKind +
            "). Do they serve the SAME player objective and flow step? " +
            "Left approved design: " +
            (leftDesign.length
              ? leftDesign.slice(0, 2).map(id => id.slice(0, 120)).join(", ")
              : "NOT LINKED") +
            "; right approved design: " +
            (rightDesign.length
              ? rightDesign.slice(0, 2).map(id => id.slice(0, 120)).join(", ")
              : "NOT LINKED") +
            ". Independently verify both trigger conditions, player/arena/session " +
            "ownership, source outcome and presented UI" +
            (comparison.entryKindsDiffer
              ? "; their authored entry kinds differ"
              : "") + ". Source-shape similarity is not gameplay equivalence.",
          leftDesignEvidenceIds: leftDesign,
          rightDesignEvidenceIds: rightDesign,
          leftPlayerFacingEvidenceIds: leftPlayer,
          rightPlayerFacingEvidenceIds: rightPlayer,
          missingIndependentDesignFor: [
            ...(leftDesign.length ? [] : [left.unknownId]),
            ...(rightDesign.length ? [] : [right.unknownId]),
          ],
          entryKindsDiffer: comparison.entryKindsDiffer,
          proof: "SOURCE_ANALOGY_NOT_GAMEPLAY_EQUIVALENCE" as const,
        },
      }];
    }));
  return {
    authority: "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF",
    entries,
    omittedEntries: candidates.length - entries.length,
    ...(sourceEffects === undefined ? {} : {
      structuralAnalogs: comparable.slice(0, 4),
      omittedStructuralAnalogs: Math.max(0, comparable.length - 4),
    }),
  };
}


/** Validate exact source ownership before assessing a model-supplied claim.
 * The only falsifiable relation here is SAME-ARM code-site membership; do
 * not promote model language into authored game rules or defect findings.
 */
export function reviewAuditModelSourceInterpretation(
  task: AuditModelTaskPacket,
  proposal: AuditModelSourceInterpretationProposal,
  selectedArtifactId: string,
): AuditModelSourceInterpretationReview {
  if (task.kind !== "AUDIT_OBLIGATION" ||
      task.stage !== "UNDERSTAND" ||
      task.id !== proposal.taskId ||
      task.sourceInvestigation?.authority !==
        "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF" ||
      !([
        "SAME_AUTHORED_BRANCH_CANDIDATE",
        "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE",
        "SOURCE_EFFECT_RETURN_CANDIDATE",
      ] as readonly string[]).includes(proposal.sourceClaim) ||
      !selectedArtifactId.trim()) {
    throw new Error("Source interpretation is not a current UNDERSTAND source task.");
  }
  const meaning = proposal.proposedGameplayMeaning?.trim();
  const question = proposal.disconfirmingQuestion?.trim();
  if (typeof meaning !== "string" || meaning.length < 5 || meaning.length > 500 ||
      typeof question !== "string" || question.length < 5 || question.length > 400 ||
      typeof proposal.fromStepId !== "string" ||
      typeof proposal.toStepId !== "string" ||
      !proposal.fromStepId.trim() || !proposal.toStepId.trim() ||
      proposal.fromStepId === proposal.toStepId) {
    throw new Error("Source interpretation requires two distinct steps and bounded falsifiable wording.");
  }
  const entries = task.sourceInvestigation.entries.filter(entry =>
    entry.unknownId === proposal.unknownId);
  if (entries.length !== 1) {
    throw new Error("Source interpretation lacks a unique selected unknown.");
  }
  const entry = entries[0]!;
  if (entry.reviewedSourceRelationships?.some(relation =>
    relation.sourceClaim === proposal.sourceClaim &&
    relation.fromStepId === proposal.fromStepId &&
    relation.toStepId === proposal.toStepId)) {
    throw new Error("Source relationship already admitted; investigate remaining gameplay meaning instead.");
  }
  const from = entry.steps.filter(step =>
    step.id === proposal.fromStepId &&
    step.source.artifactId === selectedArtifactId);
  const to = entry.steps.filter(step =>
    step.id === proposal.toStepId &&
    step.source.artifactId === selectedArtifactId);
  if (from.length !== 1 || to.length !== 1 ||
      !task.evidenceIds.includes(proposal.fromStepId) ||
      !task.evidenceIds.includes(proposal.toStepId)) {
    throw new Error("Source interpretation cites missing, duplicate or foreign operation IDs.");
  }
  const contexts = entry.branchContexts.map(point => ({
    expression: point.expression,
    source: point.source,
    arms: point.arms.map(arm => ({
      branch: arm.branch,
      evidenceIds: arm.matchedStepIds,
    })),
  }));
  const counterexample = proposal.sourceClaim === "SAME_AUTHORED_BRANCH_CANDIDATE"
    ? findExclusiveAuthoredBranch(
        contexts, [proposal.fromStepId], [proposal.toStepId], selectedArtifactId)
    : undefined;
  // An existing typed SourceEffectSlice is a candidate semantic relationship,
  // not a causal or gameplay proof. Missing relationship stays UNKNOWN.
  const matchedEffect = (entry.effectPaths ?? []).find(effect =>
    proposal.sourceClaim === "SOURCE_GUARD_VALUE_HANDOFF_CANDIDATE"
      ? effect.effectId === proposal.toStepId &&
        effect.sourceLocalStateValueHandoffs.some(handoff =>
          handoff.writeOperationId === proposal.fromStepId &&
          effect.guardStateReadIds.includes(handoff.guardReadOperationId))
      : proposal.sourceClaim === "SOURCE_EFFECT_RETURN_CANDIDATE"
        ? effect.effectId === proposal.fromStepId &&
          effect.candidateOutcomeIds.includes(proposal.toStepId)
        : false);
  const sourceRelationEvidenceIds = matchedEffect === undefined
    ? undefined : unique([proposal.fromStepId, proposal.toStepId]);
  // ONE canonical source-adoption decision. The audit coordinator consumes
  // this result rather than rebuilding a second effect/ingress matcher.
  const sourceProjectionEligibility =
    counterexample !== undefined
      ? "AUTHORED_BRANCH_COUNTEREXAMPLE" as const
      : matchedEffect === undefined
        ? "TYPED_SOURCE_RELATION_MISSING" as const
        : entry.sourceTraceStatus !== "SOURCE_ROOT_TRACE"
          ? "SOURCE_ENTRY_NOT_ROOTED" as const
          : matchedEffect.evidenceStatus !== "CANDIDATE_INGRESS"
            ? "EFFECT_INGRESS_UNVERIFIED" as const
            : "ROOTED_TYPED_SOURCE_CANDIDATE" as const;
  const pair = proposal.fromStepId + " -> " + proposal.toStepId;
  const missingEdges = entry.unresolvedExecutionEdgeIds.slice(0, 3);
  const sourceProjectionNextCheck =
    sourceProjectionEligibility === "AUTHORED_BRANCH_COUNTEREXAMPLE"
      ? "Compare source " + pair +
        " against the exclusive authored branches, then trace any later re-entry/repeat paths; a code branch alone does not establish gameplay."
      : sourceProjectionEligibility === "TYPED_SOURCE_RELATION_MISSING"
        ? "Find an exact typed effect/value or effect/return witness for " +
          pair + " in source entry " + entry.entryRegionId +
          "; textual meaning and a common source region are insufficient."
        : sourceProjectionEligibility === "SOURCE_ENTRY_NOT_ROOTED"
          ? "Resolve source entry " + entry.entryRegionId + " for " +
            pair + " to a current-artifact source root" +
            (missingEdges.length ? " through unresolved edges " +
              missingEdges.join(", ") : " using its exact call/guard path") +
            "; do not assume that a resolved import or shared filename was executed."
          : sourceProjectionEligibility === "EFFECT_INGRESS_UNVERIFIED"
            ? "Resolve the effect ingress for source " + pair +
              " using the actual current-artifact entry/guard witnesses" +
              (matchedEffect?.ingressEdgeIds.length
                ? " (" + matchedEffect.ingressEdgeIds.slice(0, 3).join(", ") + ")"
                : "") +
              "; an effect with no supported ingress remains UNKNOWN."
            : "Source pair " + pair + " has a rooted typed candidate. " +
              "Independently establish player purpose, guards, receiver/session " +
              "identity and delivery before any gameplay or defect claim.";
  return {
    taskId: task.id,
    unknownId: entry.unknownId,
    fromStepId: proposal.fromStepId,
    toStepId: proposal.toStepId,
    proposedGameplayMeaning: meaning,
    disconfirmingQuestion: question,
    sourceClaim: proposal.sourceClaim,
    disposition: counterexample
      ? "AUTHORED_BRANCH_COUNTEREXAMPLE"
      : sourceRelationEvidenceIds !== undefined
        ? "SOURCE_RELATION_CANDIDATE" : "SOURCE_RELATION_UNRESOLVED",
    ...(counterexample ? { counterexample } : {}),
    ...(sourceRelationEvidenceIds === undefined ? {} : { sourceRelationEvidenceIds }),
    sourceProjectionEligibility,
    nextEvidenceQuestion: sourceProjectionNextCheck,
    proofBoundary: "AI_INTERPRETATION_NOT_GAMEPLAY_DESIGN_DEFECT_OR_RUNTIME_PROOF",
  };
}

function obligationPackets(
  obligations: readonly AuditObligation[],
  auditRevision: string,
  intent: GameplayIntentModel,
  lookupIndex: AuditModelIntentLookup,
  graph: GameplayScenarioGraph,
  sourceEffects?: GameplayArchitectureNavigation["gameplayStructure"]["uninterpretedSourceFlows"],
): readonly AuditModelTaskPacket[] {
  const unknownById = new Map(intent.unknowns.map(item => [item.id, item]));
  const evidenceById = lookupIndex.evidenceById;
  // Thousands of Discovery obligations have operation/source IDs, not
  // Gameplay Intent unknown IDs. Do not repeatedly index the same graph for
  // those unrelated tasks. Build one immutable source lookup only if a task
  // has an exact selected-artifact unknown eligible for source investigation.
  let sourceLookup: SourceInvestigationLookup | undefined;
  const sourceLookupForBatch = (): SourceInvestigationLookup => {
    if (sourceLookup !== undefined) return sourceLookup;
    const flowsByEntry = new Map<string, GameplaySourceFlowCandidate[]>();
    for (const flow of graph.sourceFlowCandidates ?? []) {
      const group = flowsByEntry.get(flow.entryRegionId);
      if (group !== undefined) group.push(flow);
      else flowsByEntry.set(flow.entryRegionId, [flow]);
    }
    // The original filters preserve source-array order and duplicate
    // relationship records. Index their exact pair identity once per
    // projection; never merge reviews from another entry or unknown.
    const reviewedByUnknownEntry = new Map<string,
      NonNullable<GameplayScenarioGraph["reviewedSourceRelationships"]>[number][]>();
    for (const relation of graph.reviewedSourceRelationships ?? []) {
      const key = JSON.stringify([relation.unknownId, relation.sourceEntryRegionId]);
      const group = reviewedByUnknownEntry.get(key);
      if (group) group.push(relation);
      else reviewedByUnknownEntry.set(key, [relation]);
    }
    // A journey may list the same flow more than once. The original
    // .includes() matched that journey once, so index each unique flow
    // ID once while retaining original journey order and multiplicity.
    const journeysByFlow = new Map<string,
      NonNullable<GameplayScenarioGraph["gameplayJourneyCandidates"]>[number][]>();
    for (const journey of graph.gameplayJourneyCandidates ?? []) {
      for (const flowId of new Set(journey.exactSourceFlowIds)) {
        const group = journeysByFlow.get(flowId);
        if (group) group.push(journey);
        else journeysByFlow.set(flowId, [journey]);
      }
    }
    sourceLookup = {
      unknownById,
      effectByUnknown: new Map(
        (sourceEffects ?? []).map(item => [item.unknownId, item] as const)),
      flowsByEntry,
      reviewedByUnknownEntry,
      journeysByFlow,
    };
    return sourceLookup;
  };
  return obligations.map((obligation) => {
    // UNDERSTAND obligations may reference exact unknown IDs rather than
    // ordinary model nodes. Preserve those identities while supplying their
    // actual selected-source operations to the same canonical model task.
    // The linked source is INVESTIGATION CONTEXT, never a design rule,
    // checkpoint closure, or authorization to confirm a gameplay defect.
    const unknownEvidenceIds = obligation.stage === "UNDERSTAND"
      ? unique(obligation.subjectIds.flatMap(id =>
          unknownById.get(id)?.evidenceIds ?? []))
        .filter(id => isCurrentArtifactSourceEvidence(evidenceById.get(id)))
      : EMPTY_TASK_IDS;
    const hasSourceUnknown = obligation.stage === "UNDERSTAND" &&
      intent.artifactId !== undefined &&
      obligation.subjectIds.some(id => {
        const unknown = unknownById.get(id);
        return Boolean(unknown?.sourceEntryRegionId) &&
          (unknown?.evidenceIds ?? []).some(evidenceId =>
            isCurrentArtifactSourceEvidence(evidenceById.get(evidenceId)));
      });
    const sourceInvestigation = hasSourceUnknown
      ? deriveSourceInvestigation(
          obligation, intent, graph, evidenceById,
          sourceLookupForBatch(), sourceEffects)
      : undefined;
    // Prioritize exact material source operations over unrelated unknown IDs.
    // This preserves the one-packet budget and never changes proof admission.
    const prioritizedIds = sourceInvestigation?.entries.flatMap(entry =>
      entry.steps.map(step => step.id)) ?? [];
    const selectedUnknownEvidenceIds = unknownEvidenceIds.length === 0
      ? EMPTY_TASK_IDS
      : [...new Set([...prioritizedIds, ...unknownEvidenceIds])].slice(0, 24);
    const omittedUnknownEvidenceCount =
      unknownEvidenceIds.filter(id => !selectedUnknownEvidenceIds.includes(id)).length;
    const evidenceIds = obligation.evidenceIds.length === 0 &&
        selectedUnknownEvidenceIds.length === 0
      ? EMPTY_TASK_IDS
      : unique([...obligation.evidenceIds, ...selectedUnknownEvidenceIds]);
    const evidence = evidenceContext(evidenceIds, intent, lookupIndex);
    const selectedEntries = new Set(
      sourceInvestigation?.entries.map(entry => entry.unknownId) ?? []);
    const exactSourceQuestions = (obligation.sourceProofRequirements ?? [])
      .filter(item => selectedEntries.has(item.unknownId))
      .flatMap(item => item.missingClaims.map(claim =>
        item.unknownId + ": " + claim)).slice(0, 12);
    const verifiedSourceClaims = (obligation.sourceProofRequirements ?? [])
      .filter(item => selectedEntries.has(item.unknownId))
      .flatMap(item => (item.sourceResolvedClaims ?? []).map(claim =>
        item.unknownId + ": " + claim)).slice(0, 6);
    const omittedSourceRequirements =
      (obligation.omittedSourceProofRequirements ?? 0) +
      (obligation.sourceProofRequirements ?? [])
        .filter(item => !selectedEntries.has(item.unknownId)).length;

    return {
      schemaVersion: 1 as const,
      policy: "bounded-audit-model-task" as const,
      id:
        "task:audit-obligation:" +
        obligation.id,
      auditRevision,
      kind: "AUDIT_OBLIGATION" as const,
      stage: obligation.stage,
      goal: obligation.title,
      decisionNeeded: obligation.reason +
        (exactSourceQuestions.length > 0
          ? " Investigate only the source-specific missing claims " +
            "listed in this task; they do not prove gameplay by themselves."
          : "") +
        (omittedSourceRequirements > 0
          ? " " + omittedSourceRequirements + " additional unknown source " +
            "identities remain outside this bounded task view." : "") +
        (sourceInvestigation?.entries.some(entry =>
          (entry.reviewedSourceRelationships?.length ?? 0) > 0)
          ? " Exact typed source relationships are already reviewed. " +
            "Investigate remaining player intent, scope and outcome; do not " +
            "repeat these source-pair hypotheses or claim gameplay proof." : "") +
        (omittedUnknownEvidenceCount === 0 ? "" :
          " The bounded source view omits " + omittedUnknownEvidenceCount +
          " additional selected-artifact operations; the canonical Intent unknowns retain them."),
      subjectIds: obligation.subjectIds.length === 0
        ? EMPTY_TASK_IDS : [...obligation.subjectIds],
      componentIds: obligation.componentIds.length === 0
        ? EMPTY_TASK_IDS : [...obligation.componentIds],
      requiredKnowledgeIds: EMPTY_TASK_IDS,
      evidenceIds,
      evidenceContext: evidence.context,
      unresolvedEvidenceIds:
        evidence.unresolved,
      ...(sourceInvestigation === undefined ? {} : { sourceInvestigation }),
      knowledgeContext: EMPTY_KNOWLEDGE_CONTEXT,
      unresolvedObligationIds: [
        obligation.id,
      ],
      ...(verifiedSourceClaims.length === 0
        ? {} : { provenClaims: verifiedSourceClaims }),
      missingClaims: exactSourceQuestions.length > 0
        ? exactSourceQuestions
        : [obligation.missingProof],
      allowedOutputs: OBLIGATION_ALLOWED_OUTPUTS,
      forbiddenActions: OBLIGATION_FORBIDDEN_ACTIONS,
      stopCondition:
        "Stop when the obligation is either evidence-backed normal/not-applicable, causally grounded for a fresh audit run, or reduced to one exact missing-proof requirement. Do not promote it directly to a report issue from model narrative.",
    };
  });
}


/** Reuse only already-completed, current graph-scope counterproof work.
 * The model task has no right to certify source receipts or discharge any
 * proof requirement. Mismatched, stale or ambiguous records simply abstain.
 */
function scopedCounterProofProgress(
  graph: GameplayScenarioGraph,
  resolution: GameplayDefectResolutionGate["resolutions"][number] | undefined,
  link: GameplayScenarioGraph["causalLinks"][number],
  source: ReturnType<typeof sourceBoundAuditEvidence>,
): AuditModelTaskPacket["sourceCounterProofProgress"] | undefined {
  if (link.status !== "CONTRADICTED" || source?.link !== link ||
      resolution === undefined || resolution.causalLinkId !== link.id ||
      resolution.disposition !== "COUNTERPROOF_SEARCH_REQUIRED" ||
      resolution.scenarioId !== link.scenarioId ||
      resolution.counterProofSearch === undefined) return undefined;

  // Evidence and navigation consume the same fresh, exact-link search.
  // The prior receipt may originate from a model continuation and must
  // still match this current source assessment before any progress is shown.
  const current = source.counterProofSearch;
  const prior = resolution.counterProofSearch;
  if (current.conclusion !== "NO_BLOCKING_PROOF" ||
      current.exhaustiveWithinScope ||
      prior.schemaVersion !== 1 ||
      prior.policy !== "bounded-counterproof-search" ||
      JSON.stringify(prior) !== JSON.stringify(current)) return undefined;

  const demanded = requiredCounterProofDimensions(graph, link, source.scenario);
  const completedDimensions = current.dimensionReceipts
    .filter(receipt => receipt.exhaustiveWithinScope &&
      receipt.evidenceIds.length > 0)
    .map(receipt => ({
      dimension: receipt.dimension,
      evidenceIds: [...receipt.evidenceIds],
    }));
  const completed = new Set(completedDimensions.map(item => item.dimension));
  const remainingDimensions = demanded.filter(dimension =>
    !completed.has(dimension));
  if (remainingDimensions.length === 0) return undefined;
  return {
    policy: "current-graph-counterproof-progress",
    completedDimensions,
    remainingDimensions,
    proof: "SOURCE_SCOPE_REVIEW_NOT_GAMEPLAY_OR_BUG_PROOF",
  };
}

function provePackets(
  graph: GameplayScenarioGraph,
  gate: GameplayDefectResolutionGate,
  auditRevision: string,
  intent: GameplayIntentModel,
  lookupIndex: AuditModelIntentLookup,
  world: GameplayWorldModel,
  sourceAssessment: ReturnType<typeof prepareSourceBoundAuditEvidence>,
): readonly AuditModelTaskPacket[] {
  // The causal link already carries its scenario identity. Do not scan the
  // full scenario list for an unused value on every selected link, and do
  // not rescan translation IDs to classify every task.
  const translationIds = new Set(gate.gameplayTranslationRequiredIds);
  const ids = new Set([
    ...translationIds,
    ...gate.counterProofSearchRequiredIds,
  ]);

  // Keep duplicate resolutions ambiguous, even when their contents agree.
  const resolutions = new Map<string, GameplayDefectResolutionGate["resolutions"][number] | undefined>();
  if (gate.counterProofSearchRequiredIds.length > 0) {
    for (const resolution of gate.resolutions) {
      const id = resolution.causalLinkId;
      resolutions.set(id, resolutions.has(id) ? undefined : resolution);
    }
  }
  return graph.causalLinks
    .filter((link) => ids.has(link.id))
    .map((link) => {
      const needsTranslation = translationIds.has(link.id);
      // Use the canonical source owner once for both evidence and progress.
      // No neighboring or old receipt may supply evidence for this link.
      const source = sourceAssessment.forLink(link.id);
      const sourceProgress = needsTranslation ? undefined :
        scopedCounterProofProgress(graph, resolutions.get(link.id), link, source);
      const remaining = sourceProgress?.remainingDimensions ?? [];
      const requirementIds = unique(link.knowledgeRequirementIds);
      const ids = source?.evidenceIds ?? EMPTY_TASK_IDS;
      const evidence = evidenceContext(ids, intent, lookupIndex);
      return {
        schemaVersion: 1 as const,
        policy: "bounded-audit-model-task" as const,
        id:
          "task:" +
          (needsTranslation ? "translate:" : "counterproof:") +
          link.id,
        auditRevision,
        kind:
          needsTranslation
            ? "GAMEPLAY_TRANSLATION" as const
            : "COUNTERPROOF_SEARCH" as const,
        stage: "PROVE" as const,
        goal:
          needsTranslation
            ? "Translate the contradicted technical dependency into one concrete gameplay failure."
            : "Search only for deterministic blocking counter-proof for this contradicted gameplay dependency.",
        decisionNeeded:
          needsTranslation
            ? "Determine trigger, expected outcome, actual outcome, player-visible consequence, and affected scope."
            : remaining.length > 0
              ? "Investigate the first still-open counterproof dimension '" +
                remaining[0] + "' for this exact causal source scope; " +
                (remaining.length - 1) + " other dimension(s) remain. " +
                "Do not repeat a completed graph-scope review or infer a BUG."
              : "Determine whether a reachable guard/owner/generation/scope/cleanup/exclusion makes the wrong state unreachable before commit.",
        ...(sourceProgress === undefined ? {} : {
          sourceCounterProofProgress: sourceProgress,
          missingClaims: remaining.map(dimension =>
            "Counterproof dimension '" + dimension + "' is not source-exhaustive " +
            "for this exact causal link. Find its missing blocking witness " +
            "or explicitly retain UNKNOWN."),
        }),
        scenarioId: link.scenarioId,
        causalLinkId: link.id,
        subjectIds: unique(link.subjectIds),
        componentIds: unique(link.componentIds),
        requiredKnowledgeIds: requirementIds,
        evidenceIds: ids,
        evidenceContext: evidence.context,
        unresolvedEvidenceIds: evidence.unresolved,
        knowledgeContext:
          knowledgeContextFor(
            requirementIds, link.scenarioId, sourceAssessment.assessKnowledge,
            world, graph.knowledgeRequirements,
          ),
        unresolvedObligationIds: [],
        allowedOutputs:
          needsTranslation
            ? [
                "gameplay translation",
                "detection gap",
              ]
            : [
                "blocking counter-proof with evidence + CounterProofSearchReceipt",
                "counter-proof search exhausted within supplied scope + CounterProofSearchReceipt",
                "runtime proof required",
                "detection gap",
              ],
        forbiddenActions: [
          "inspect unrelated scenarios",
          "invent expected behavior not grounded in the selected artifact",
          "use nearby healthy code as counter-proof",
          "create final report text",
          "change severity",
          "infer the contents of unresolvedEvidenceIds",
        ],
        stopCondition:
          needsTranslation
            ? "Stop after one complete gameplay-causal translation or one explicit evidence gap."
            : "Stop only after returning a CounterProofSearchReceipt bound to this causal link scope. Exhaustion requires explicit searched dimensions, coverage evidence, exhaustiveWithinScope=true, and NO_BLOCKING_PROOF; a blocker requires BLOCKING_PROOF_FOUND.",
      };
    });
}


/** Developer method routing only; never a map-specific gameplay truth. */
const DEVELOPER_KIND_DOMAINS: Readonly<Record<string, readonly string[]>> = {
  actor: ["entity"], role: ["player"],
  phase: ["round", "timing"],
  lifecycle: ["lifecycle", "session"],
  state: ["state", "persistence"],
  resource: ["state", "inventory"],
  objective: ["progression"],
  outcome: ["round", "progression"],
  "spatial-region": ["spatial"],
};

/** Read-only AI investigation scheduling. The canonical task and Audit
 * Obligation identities remain independent; shared source is not shared proof.
 */
export interface AuditModelInvestigationBatch {
  readonly stage: SelectedMapAuditStage;
  readonly source: string;
  readonly validationGroupKey: string;
  readonly sharedQuestion: string;
  readonly sharedMissingProof: string;
  /** Exact current scenario membership for navigation, not gameplay proof. */
  readonly scenario?: {
    readonly id: string;
    readonly gameplayStage: string;
    readonly label: string;
  };
  readonly members: readonly {
    readonly taskOffset: number;
    readonly taskId: string;
    readonly obligationId: string | null;
    readonly individualReason: string;
    readonly evidenceIds: readonly string[];
    readonly omittedEvidenceIds: number;
  }[];
  readonly proofBoundary: "SHARED_SOURCE_REVIEW_NOT_SHARED_PROOF_OR_MODEL_RESPONSE";
}

/** Index exact scenario membership once per handoff. Unresolved or
 * ambiguous membership stays unassigned; never guess from labels. */
function buildInvestigationScenarioLookup(graph: GameplayScenarioGraph) {
  const ambiguous = ambiguousGameplayGraphIds(graph);
  const duplicateScenarios = new Set(ambiguous.scenarioIds);
  const duplicateComponents = new Set(ambiguous.componentIds);
  const byId = new Map(graph.scenarios
    .filter(scenario => !duplicateScenarios.has(scenario.id))
    .map(scenario => [scenario.id, scenario] as const));
  const bySubject = new Map<string, Set<string>>();
  const byComponent = new Map<string, Set<string>>();
  const add = (index: Map<string, Set<string>>, key: string, id: string) => {
    const ids = index.get(key) ?? new Set<string>();
    ids.add(id);
    index.set(key, ids);
  };
  // Duplicate scenario memberships still contribute to ambiguity.
  for (const scenario of graph.scenarios) {
    for (const id of scenario.sourceSubjectIds) add(bySubject, id, scenario.id);
    for (const id of scenario.componentIds) add(byComponent, id, scenario.id);
  }
  return (task: AuditModelTaskPacket) => {
    if (task.componentIds.some(id => duplicateComponents.has(id))) return undefined;
    if (task.scenarioId !== undefined) return byId.get(task.scenarioId);
    const memberships = [
      ...task.subjectIds.map(id => bySubject.get(id)),
      ...task.componentIds.map(id => byComponent.get(id)),
    ];
    if (memberships.length === 0 || memberships.some(ids => ids === undefined)) {
      return undefined;
    }
    const candidates = [...memberships[0]!].filter(id =>
      memberships.every(ids => ids!.has(id)));
    return candidates.length === 1 ? byId.get(candidates[0]!) : undefined;
  };
}

/** Only canonical task IDs with exactly one context row can guide
 * source navigation. Count collisions before filtering context kind.
 */
function uniqueTaskEvidenceContext(task: AuditModelTaskPacket) {
  const owned = new Set(task.evidenceIds);
  const byId = new Map<string, AuditModelTaskEvidenceContext | undefined>();
  for (const item of task.evidenceContext) {
    if (!owned.has(item.id)) continue;
    byId.set(item.id, byId.has(item.id) ? undefined : item);
  }
  return byId;
}

/** Bounded source-read preview, never an evidence authorization. Prefer
 * precise selected-source locators over file-only context and receipts.
 * Preserve the original ledger IDs and omission count; never invent IDs.
 */
function investigationEvidencePreview(task: AuditModelTaskPacket): readonly string[] {
  if (task.evidenceIds.length <= 3) return task.evidenceIds.slice();
  const byId = uniqueTaskEvidenceContext(task);
  const precise: string[] = [];
  const file: string[] = [];
  const rest: string[] = [];
  for (const id of task.evidenceIds) {
    const item = byId.get(id);
    if (item?.kind !== "selected-artifact-evidence" ||
        typeof item.locator !== "string" || !item.locator.trim()) {
      rest.push(id);
    } else if (hasPreciseSourceLocator(item.locator)) {
      precise.push(id);
    } else {
      file.push(id);
    }
  }
  return [...precise, ...file, ...rest].slice(0, 3);
}

function hasPreciseSourceLocator(locator: string): boolean {
  return /(?:#[/]\S+|#L[1-9]\d*(?:-L?[1-9]\d*)?(?::[1-9]\d*)?|:[1-9]\d*(?::[1-9]\d*)?)$/.test(locator);
}

/** Assign EVERY canonical task exactly once. Non-causal obligations may
 * share identical source questions. A causal task may share a batch only
 * with its exact mirrored PROVE obligation. Individual reasons, source
 * scope, task identities and response/proof gates remain independent.
 */
export function planAuditModelInvestigationBatches(input: {
  readonly tasks: readonly AuditModelTaskPacket[];
  readonly obligations: readonly AuditObligation[];
  readonly scenarioContext?: {
    readonly auditRevision: string;
    readonly graph: GameplayScenarioGraph;
  };
}, maximumMembers = 8): readonly AuditModelInvestigationBatch[] {
  if (!Number.isSafeInteger(maximumMembers) || maximumMembers < 1 ||
      maximumMembers > 12) {
    throw new Error("Investigation batch size must be an integer from 1 to 12.");
  }
  const counts = new Map<string, number>();
  const taskById = new Map<string, AuditModelTaskPacket>();
  const causalCounts = new Map<string, number>();
  for (const task of input.tasks) {
    counts.set(task.id, (counts.get(task.id) ?? 0) + 1);
    taskById.set(task.id, task);
    if (task.causalLinkId !== undefined) {
      causalCounts.set(task.causalLinkId, (causalCounts.get(task.causalLinkId) ?? 0) + 1);
    }
  }
  const obligationCounts = new Map<string, number>();
  for (const item of input.obligations) {
    obligationCounts.set(item.id, (obligationCounts.get(item.id) ?? 0) + 1);
  }
  const byObligation = new Map(input.obligations.map(item =>
    [item.id, item] as const));
  const scenarioFor = input.scenarioContext === undefined
    ? undefined : buildInvestigationScenarioLookup(input.scenarioContext.graph);
  // Pair only a current, unique causal task with its exact ledger mirror.
  // This is a shared source read, not a shared answer or proof disposition.
  const mirroredByTaskId = new Map<string, {
    causal: AuditModelTaskPacket;
    obligation: AuditObligation;
    scenario: GameplayScenarioGraph["scenarios"][number];
  }>();
  const sameIds = (a: readonly string[], b: readonly string[]) => {
    if (a.length !== b.length || new Set(a).size !== a.length) return false;
    const right = new Set(b);
    return right.size === b.length && a.every(id => right.has(id));
  };
  const context = input.scenarioContext;
  if (context !== undefined && maximumMembers >= 2) {
    // Only a viable mirror pair needs graph-wide owner preparation.
    let resolveScope: ReturnType<typeof prepareGameplayCausalLinkScope> | undefined;
    for (const causal of input.tasks) {
      const source = causal.kind === "COUNTERPROOF_SEARCH" ? "counterproof-search" :
        causal.kind === "GAMEPLAY_TRANSLATION" ? "gameplay-translation" : undefined;
      const id = causal.causalLinkId;
      if (source === undefined || id === undefined || causal.stage !== "PROVE" ||
          causal.auditRevision !== context.auditRevision ||
          causalCounts.get(id) !== 1 || counts.get(causal.id) !== 1 ||
          causal.unresolvedObligationIds.length !== 0 ||
          causal.sourceInvestigation !== undefined) continue;
      const obligation = byObligation.get(id);
      const mirror = taskById.get("task:audit-obligation:" + id);
      if (obligation === undefined || obligationCounts.get(id) !== 1 ||
          obligation.stage !== "PROVE" || obligation.source !== source ||
          obligation.validationGroupKey.trim().length === 0 ||
          obligation.evidenceIds.length === 0 ||
          mirror === undefined || counts.get(mirror.id) !== 1 ||
          mirror.kind !== "AUDIT_OBLIGATION" || mirror.stage !== "PROVE" ||
          mirror.auditRevision !== context.auditRevision ||
          mirror.causalLinkId !== undefined || mirror.sourceInvestigation !== undefined ||
          (mirror.provenClaims?.length ?? 0) !== 0 || mirror.requiredKnowledgeIds.length !== 0 ||
          !sameIds(mirror.unresolvedObligationIds, [id]) ||
          !sameIds(mirror.evidenceIds, obligation.evidenceIds) ||
          !sameIds(mirror.subjectIds, obligation.subjectIds) ||
          !sameIds(mirror.componentIds, obligation.componentIds) ||
          mirror.decisionNeeded !== obligation.reason ||
          !sameIds(mirror.missingClaims ?? [], [obligation.missingProof]) ||
          !obligation.evidenceIds.every(evidenceId => causal.evidenceIds.includes(evidenceId))) continue;
      const owned = (resolveScope ??= prepareGameplayCausalLinkScope(context.graph))(id);
      if (owned?.link.status !== "CONTRADICTED" ||
          causal.scenarioId !== owned.scenario.id ||
          (mirror.scenarioId !== undefined && mirror.scenarioId !== owned.scenario.id) ||
          !sameIds(owned.link.subjectIds, causal.subjectIds) ||
          !sameIds(owned.link.componentIds, causal.componentIds) ||
          !sameIds(causal.subjectIds, obligation.subjectIds) ||
          !sameIds(causal.componentIds, obligation.componentIds)) continue;
      const pair = { causal, obligation, scenario: owned.scenario };
      mirroredByTaskId.set(causal.id, pair);
      mirroredByTaskId.set(mirror.id, pair);
    }
  }
  const groups = new Map<string, {
    stage: SelectedMapAuditStage;
    scenario?: AuditModelInvestigationBatch["scenario"];
    source: string;
    validationGroupKey: string;
    question: string;
    missingProof: string;
    failurePathLead: boolean;
    offsets: number[];
  }>();
  input.tasks.forEach((task, index) => {
    const id = task.unresolvedObligationIds.length === 1
      ? task.unresolvedObligationIds[0] : undefined;
    const pair = mirroredByTaskId.get(task.id);
    const obligation = pair?.obligation ??
      (id === undefined ? undefined : byObligation.get(id));
    const compatible = task.kind === "AUDIT_OBLIGATION" &&
      counts.get(task.id) === 1 &&
      id !== undefined && obligationCounts.get(id) === 1 &&
      obligation !== undefined && obligation.stage === task.stage &&
      obligation.validationGroupKey.trim().length > 0 &&
      task.causalLinkId === undefined &&
      task.sourceInvestigation === undefined &&
      (task.provenClaims?.length ?? 0) === 0 &&
      task.requiredKnowledgeIds.length === 0;
    const scenario = pair?.scenario ??
      (task.auditRevision === input.scenarioContext?.auditRevision
        ? scenarioFor?.(task) : undefined);
    // Unassigned tasks retain exact scope; unrelated mechanics do not
    // accidentally share a scenario or source-review batch.
    const scenarioScope = scenario === undefined
      ? ["unassigned", task.scenarioId ?? null,
          [...new Set(task.subjectIds)].sort(),
          [...new Set(task.componentIds)].sort()]
      : ["scenario", scenario.id];
    const groupKey = pair !== undefined
      ? JSON.stringify(["causal-obligation-mirror", pair.causal.id])
      : compatible && obligation !== undefined
      ? JSON.stringify([
          "shared-source-question", task.auditRevision, task.stage,
          scenarioScope, obligation.source, obligation.validationGroupKey,
          obligation.missingProof, obligation.validationTest,
        ])
      : JSON.stringify(["independent-task", index]);
    const group = groups.get(groupKey);
    if (group) {
      group.offsets.push(index);
    } else {
      groups.set(groupKey, {
        stage: task.stage,
        ...(scenario === undefined ? {} : { scenario: {
          id: scenario.id, gameplayStage: scenario.gameplayStage,
          label: scenario.label,
        } }),
        source: obligation?.source ?? "independent-task",
        validationGroupKey: obligation?.validationGroupKey ?? task.id,
        question: pair === undefined
          ? obligation?.validationTest ?? task.decisionNeeded
          : pair.causal.decisionNeeded + " " + pair.obligation.validationTest,
        missingProof: obligation?.missingProof ??
          task.missingClaims?.[0] ?? "Unresolved selected-source proof",
        failurePathLead: compatible && obligation !== undefined &&
          isSourceBackedFailurePathObligation(obligation),
        offsets: [index],
      });
    }
  });
  const stageOrder = new Map(SELECTED_MAP_AUDIT_STAGE_ORDER.map((stage, index) =>
    [stage, index] as const));
  const ordered = [...groups.values()].sort((a, b) =>
    (stageOrder.get(a.stage) ?? 99) - (stageOrder.get(b.stage) ?? 99) ||
    // Within EVALUATE only, make a current-source fallible commit/ordered
    // write lead reachable before bulk generic questions. Earlier audit
    // stages and all original task/obligation IDs remain unchanged.
    Number(b.failurePathLead) - Number(a.failurePathLead) ||
    a.offsets[0]! - b.offsets[0]! ||
    b.offsets.length - a.offsets.length);
  // In each canonical stage, offer one source-review batch per distinct
  // question before asking for a second batch from any one source owner.
  // This schedules existing work only: no task, evidence or proof is merged.
  const wavesByStage = new Map<SelectedMapAuditStage,
    AuditModelInvestigationBatch[][]>();
  for (const group of ordered) {
    const waves = wavesByStage.get(group.stage) ?? [];
    for (let start = 0; start < group.offsets.length; start += maximumMembers) {
      const offsets = group.offsets.slice(start, start + maximumMembers);
      (waves[start / maximumMembers] ??= []).push({
        stage: group.stage,
        ...(group.scenario === undefined ? {} : { scenario: group.scenario }),
        source: group.source,
        validationGroupKey: group.validationGroupKey,
        sharedQuestion: group.question,
        sharedMissingProof: group.missingProof,
        members: offsets.map(taskOffset => {
          const task = input.tasks[taskOffset]!;
          return {
            taskOffset,
            taskId: task.id,
            obligationId: task.unresolvedObligationIds.length === 1
              ? task.unresolvedObligationIds[0]! : null,
            individualReason: task.decisionNeeded,
            evidenceIds: investigationEvidencePreview(task),
            omittedEvidenceIds: Math.max(0, task.evidenceIds.length - 3),
          };
        }),
        proofBoundary: "SHARED_SOURCE_REVIEW_NOT_SHARED_PROOF_OR_MODEL_RESPONSE",
      });
    }
    wavesByStage.set(group.stage, waves);
  }
  return SELECTED_MAP_AUDIT_STAGE_ORDER.flatMap(stage =>
    (wavesByStage.get(stage) ?? []).flat());
}

/** Read-only, current-revision shortlist into EXISTING model tasks.
 * Ranking never updates the canonical stage, obligations, proof, or findings.
 */
export interface AuditIssueFirstFocus {
  readonly policy: "issue-first-source-navigation";
  readonly auditRevision: string;
  readonly mandatoryFirstBlockingStage: SelectedMapAuditStage | null;
  readonly canonicalTaskCount: number;
  readonly eligibleSourceGroups: number;
  readonly suggestions: readonly {
    readonly taskId: string;
    readonly taskOffset: number;
    readonly category: string;
    readonly causalLinkId?: string;
    readonly obligationId?: string;
    readonly sourceLocators: readonly string[];
    /** Up to two EXACT caller-to-callee source jumps already resolved by
     * canonical Semantic IR. Never a root cause or executed path. */
    readonly sourceHops?: readonly {
      readonly edgeId: string;
      readonly callerLocator: string;
      readonly calleeLocator: string;
      readonly proof: "RESOLVED_SOURCE_CALL_NOT_RUNTIME_OR_BUG_PROOF";
    }[];
    readonly omittedSourceHops?: number;
    readonly nextCheck: string;
    readonly missingProof: readonly string[];
    readonly proof: "SOURCE_REVIEW_HINT_NOT_BUG_PROOF";
  }[];
  readonly omittedSourceGroups: number;
  readonly proofBoundary: "READ_ONLY_NAVIGATION_NOT_AUDIT_ADMISSION";
}

/** Pick the earliest falsifiable *source-backed* decisions, not the first
 * generated questions. Only a precise current-source locator or canonical
 * A28 failure-path witness can enter this preview. Source method is advisory.
 */
export function planAuditIssueFirstFocus(input: {
  readonly tasks: readonly AuditModelTaskPacket[];
  readonly obligations: readonly AuditObligation[];
  readonly auditRevision: string;
  readonly analysisPriorities?: readonly GameplayAnalysisPriority[];
  readonly firstBlockingStage?: SelectedMapAuditStage;
  /** Existing selected-artifact Semantic IR only; no new parser or graph. */
  readonly semanticIr?: SemanticIr;
  readonly selectedArtifactId?: string;
}, maximum = 5): AuditIssueFirstFocus {
  if (!Number.isSafeInteger(maximum) || maximum < 1 || maximum > 12) {
    throw new Error("Issue-first shortlist limit must be from 1 to 12.");
  }
  const byObligation = new Map(input.obligations.map(o => [o.id, o] as const));
  const countIds = new Map();
  for (const obligation of input.obligations) {
    countIds.set(obligation.id, (countIds.get(obligation.id) ?? 0) + 1);
  }
  const bySurface = new Map((input.analysisPriorities ?? [])
    .map(p => [p.surfaceId, p] as const));
  const precise = hasPreciseSourceLocator;
  const positive = (value: number | undefined): value is number =>
    typeof value === "number" && Number.isSafeInteger(value) && value > 0;
  // Reuse exact selected-map state operation identities for resource
  // navigation. Build a narrow index only when a resource task needs it.
  const resourceSurface = (obligation: AuditObligation): string | undefined => {
    const prefix = "shared-resource:";
    if (obligation.stage !== "EVALUATE" || obligation.source !== "shared-resource" ||
        !obligation.validationGroupKey.startsWith(prefix)) return undefined;
    const surface = obligation.validationGroupKey.slice(prefix.length);
    return surface && obligation.subjectIds.includes(surface) &&
      ["multi-writer", "deferred-writer", "higher-order"].some(kind =>
        obligation.id === prefix + kind + ":" + surface) ? surface : undefined;
  };
  let resourceOperations: Map<string, SemanticIr["state"]["operations"][number]> | undefined;
  const operationsForResourceTasks = () => {
    if (resourceOperations !== undefined) return resourceOperations;
    resourceOperations = new Map();
    const wanted = new Set(input.obligations
      .filter(o => countIds.get(o.id) === 1 && resourceSurface(o) !== undefined)
      .flatMap(o => o.evidenceIds));
    const duplicates = new Set<string>();
    for (const op of input.semanticIr?.state?.operations ?? []) {
      if (!wanted.has(op.id)) continue;
      if (resourceOperations.has(op.id)) duplicates.add(op.id);
      else resourceOperations.set(op.id, op);
    }
    for (const id of duplicates) resourceOperations.delete(id);
    return resourceOperations;
  };
  const candidates = input.tasks.flatMap((task, taskOffset) => {
    if (task.auditRevision !== input.auditRevision) return [];
    const obligationId = task.kind === "AUDIT_OBLIGATION" &&
      task.unresolvedObligationIds.length === 1
        ? task.unresolvedObligationIds[0] : undefined;
    const obligation = obligationId === undefined ||
      countIds.get(obligationId) !== 1
        ? undefined : byObligation.get(obligationId);
    const sameStageObligation = obligation?.stage === task.stage
      ? obligation : undefined;
    const isFailure = sameStageObligation !== undefined &&
      isSourceBackedFailurePathObligation(sameStageObligation);

    // Most model tasks have no selected-source context. Avoid per-task
    // evidence indexes for those; A28 obligations retain their separately
    // grounded source-location route even with empty evidenceContext.
    if (task.evidenceContext.length === 0 && !isFailure) return [];

    // Only the canonical task's selected source evidence can guide a
    // source jump. An unrelated evidenceContext entry is not sufficient.
    const bySelectedId = new Map<string, AuditModelTaskEvidenceContext>();
    for (const [id, item] of uniqueTaskEvidenceContext(task)) {
      if (item?.kind === "selected-artifact-evidence") bySelectedId.set(id, item);
    }
    const selectedSource = [...bySelectedId.values()];
    const selectedLocators = selectedSource.flatMap(e =>
      typeof e.locator === "string" && precise(e.locator)
        ? [e.locator] : []);

    // An UNDERSTAND task can already carry rooted, source-linked operations
    // even when their evidence locator is only a filename. Bind the
    // precise SourceRef to the SAME selected evidence ID and source path.
    // This is navigation, not evidence that the effect ran or is a bug.
    const rootedEntries = task.kind === "AUDIT_OBLIGATION" &&
      task.sourceInvestigation?.authority ===
        "SELECTED_SOURCE_PATH_CONTEXT_NOT_GAMEPLAY_OR_RUNTIME_PROOF"
      ? task.sourceInvestigation.entries.filter(entry =>
          entry.sourceTraceStatus === "SOURCE_ROOT_TRACE" &&
          (entry.effectPaths?.length ?? 0) > 0)
      : [];
    const rootedLocators = rootedEntries.flatMap(entry =>
      entry.steps.flatMap(step => {
        const evidenceLocator = bySelectedId.get(step.id)?.locator;
        if (typeof evidenceLocator !== "string" ||
            !step.source.artifactId?.trim() ||
            !sourceLocatorMatchesSourceRef(evidenceLocator, step.source)) {
          return [];
        }
        if (precise(evidenceLocator)) return [evidenceLocator];
        if (typeof step.source.jsonPointer === "string" &&
            step.source.jsonPointer.startsWith("/")) {
          return [step.source.relativePath + "#" + step.source.jsonPointer];
        }
        const line = step.source.range?.lineStart;
        if (!positive(line)) return [];
        const column = step.source.range?.columnStart;
        return [step.source.relativePath + ":" + line +
          (positive(column) ? ":" + column : "")];
      }));

    const surface = sameStageObligation && resourceSurface(sameStageObligation);
    const resourceLocators: string[] = [];
    let resourceWitnessIncomplete = false;
    if (surface && sameStageObligation && input.selectedArtifactId?.trim() &&
        input.semanticIr && selectedSource.length > 0) {
      const operations = operationsForResourceTasks();
      const obligationEvidence = new Set(sameStageObligation.evidenceIds);
      const regions = new Set(sameStageObligation.componentIds);
      const taskRegions = new Set(task.componentIds);
      const byRegion = new Map<string, Set<string>>();
      for (const e of selectedSource) {
        const op = operations.get(e.id);
        if (!op || !obligationEvidence.has(e.id) ||
            op.surfaceId !== surface || !regions.has(op.executionRegionId) ||
            !taskRegions.has(op.executionRegionId) ||
            !["write", "clear", "delete"].includes(op.operation) ||
            op.source.artifactId !== input.selectedArtifactId ||
            !["source-code", "command", "tag", "scoreboard"].includes(e.origin ?? "") ||
            typeof e.locator !== "string" ||
            !sourceLocatorMatchesSourceRef(e.locator, op.source) ||
            !positive(op.source.range?.lineStart)) continue;
        const column = op.source.range?.columnStart;
        const locator = op.source.relativePath + ":" + op.source.range!.lineStart +
          (positive(column) ? ":" + column : "");
        const sites = byRegion.get(op.executionRegionId) ?? new Set<string>();
        sites.add(locator);
        byRegion.set(op.executionRegionId, sites);
      }
      // A competing-owner question needs at least two distinct witnessed
      // mutation regions. A single exact deferred writer is still actionable.
      // This is a navigation tie-break, not interaction/proof completeness.
      resourceWitnessIncomplete = !sameStageObligation.id.startsWith("shared-resource:deferred-writer:") &&
        byRegion.size < 2;
      // Prefer distinct mutation owners within the existing four-site budget.
      const groups = [...byRegion].sort(([a], [b]) => a.localeCompare(b))
        .map(([, sites]) => [...sites].sort());
      resourceLocators.push(...new Set([
        ...groups.flatMap(sites => sites.slice(0, 1)),
        ...groups.flatMap(sites => sites.slice(1)),
      ]));
    }

    let tier = 99;
    let category = "SOURCE_BOUND_OBLIGATION";
    if (task.causalLinkId && task.scenarioId &&
        task.kind === "COUNTERPROOF_SEARCH") {
      tier = 0; category = "CAUSAL_COUNTERPROOF";
    } else if (task.causalLinkId && task.scenarioId &&
        task.kind === "GAMEPLAY_TRANSLATION") {
      tier = 1; category = "CAUSAL_TRANSLATION";
    } else if (task.causalLinkId && task.scenarioId &&
        task.kind === "PROOF_NAVIGATION" &&
        task.navigationRoute?.some(s => s.evidencePreference !== "runtime")) {
      tier = 2; category = "CAUSAL_PROOF_NAVIGATION";
    } else if (isFailure) {
      tier = 3; category = "FALLIBLE_COMMIT_PATH";
    } else if (rootedLocators.length > 0) {
      tier = 4; category = "ROOTED_SOURCE_EFFECT";
    } else if (resourceLocators.length > 0) {
      tier = 5; category = "SHARED_RESOURCE_MUTATION";
    } else if (task.kind === "CHECKPOINT_REASONING") {
      tier = 6; category = "SOURCE_BOUND_CHECKPOINT";
    } else if (task.kind === "AUDIT_OBLIGATION" &&
        sameStageObligation !== undefined) {
      tier = 7;
    } else return [];

    // Rooted source effects show the actual grounded operations, not a
    // separate selected-file context attached to the same question.
    const locators = category === "SHARED_RESOURCE_MUTATION"
      ? resourceLocators
      : category === "FALLIBLE_COMMIT_PATH" && sameStageObligation
        ? [...new Set([...sourceFailurePathLocators(sameStageObligation),
            ...selectedLocators.sort()])]
        : [...new Set(category === "ROOTED_SOURCE_EFFECT"
          ? rootedLocators : selectedLocators)].sort();
    if (locators.length === 0) return [];

    const sourceCheck = task.navigationRoute?.find(s =>
      s.evidencePreference !== "runtime");
    const prior = task.componentIds.flatMap(id => {
      const found = bySurface.get(id);
      return found === undefined ? [] : [found];
    }).sort(compareGameplayAnalysisPriority)[0];
    const group = task.causalLinkId
      ? JSON.stringify(["causal-scenario", task.causalLinkId, task.scenarioId])
      : sameStageObligation && task.sourceInvestigation === undefined
        ? JSON.stringify([sameStageObligation.stage, sameStageObligation.source,
            sameStageObligation.validationGroupKey, sameStageObligation.missingProof,
            sameStageObligation.validationTest, task.scenarioId ?? null,
            unique(task.subjectIds), unique(task.componentIds)])
        : "task:" + task.id;
    return [{
      group, tier, prior, taskOffset,
      resourceWitnessIncomplete: category === "SHARED_RESOURCE_MUTATION" &&
        resourceWitnessIncomplete,
      item: {
        taskId: task.id, taskOffset, category,
        ...(task.causalLinkId ? { causalLinkId: task.causalLinkId } : {}),
        ...(obligationId ? { obligationId } : {}),
        sourceLocators: locators.slice(0, 4),
        nextCheck: sourceCheck
          ? sourceCheck.question + " " + sourceCheck.purpose
          : category === "ROOTED_SOURCE_EFFECT"
            ? (task.missingClaims?.[0] ??
                rootedEntries[0]?.question ?? task.decisionNeeded)
            : sameStageObligation?.validationTest ?? task.decisionNeeded,
        missingProof: task.missingClaims?.length
          ? [...task.missingClaims]
          : sameStageObligation ? [sameStageObligation.missingProof] : [],
        proof: "SOURCE_REVIEW_HINT_NOT_BUG_PROOF" as const,
      },
    }];
  });
  candidates.sort((a, b) => a.tier - b.tier ||
    (a.prior === undefined
      ? (b.prior === undefined ? 0 : 1)
      : b.prior === undefined ? -1 :
        compareGameplayAnalysisPriority(a.prior, b.prior)) ||
    Number(a.resourceWitnessIncomplete) - Number(b.resourceWitnessIncomplete) ||
    a.taskOffset - b.taskOffset);
  const included = new Set();
  const selected = [];
  for (const candidate of candidates) {
    if (included.has(candidate.group)) continue;
    included.add(candidate.group);
    if (selected.length < maximum) selected.push(candidate.item);
  }
  // Enrich only the already-selected source shortlist, never the complete
  // task ledger. A line/column-exact, same-artifact synchronous IR edge can
  // reduce the number of files the operator must search. Missing or
  // ambiguous coordinates abstain; source execution is still UNKNOWN.
  const sites = new Set(selected.flatMap(item => item.sourceLocators));
  // Match only canonical source calls at current selected source locations.
  // An unresolved competitor, missing exact target, or two distinct targets
  // for the SAME caller means UNKNOWN. Do not present one as definitive.
  const selectedArtifactId = input.selectedArtifactId;
  const edges = !selectedArtifactId?.trim() || sites.size === 0
    ? [] : input.semanticIr?.execution.edges ?? [];
  const relevantCalls = edges.flatMap(edge => {
        if (edge.kind !== "synchronous-call" ||
            edge.source.artifactId !== selectedArtifactId ||
            !positive(edge.source.range?.lineStart) ||
            !positive(edge.source.range?.columnStart)) return [];
        const callerLocator = edge.source.relativePath + ":" +
          edge.source.range.lineStart + ":" + edge.source.range.columnStart;
        return sites.has(callerLocator) ? [{ edge, callerLocator }] : [];
      });
  // An edge ID must identify exactly one IR row, including rows outside
  // the selected artifact, call kind or shortlist. Count only wanted IDs.
  const relevantEdgeIds = new Set(relevantCalls.map(({ edge }) => edge.id));
  const seenEdgeIds = new Set<string>();
  const ambiguousEdgeIds = new Set<string>();
  if (relevantEdgeIds.size > 0) {
    for (const edge of edges) {
      if (!relevantEdgeIds.has(edge.id)) continue;
      if (seenEdgeIds.has(edge.id)) ambiguousEdgeIds.add(edge.id);
      else seenEdgeIds.add(edge.id);
    }
  }
  // Avoid indexing tens of thousands of unrelated IR regions. A matched,
  // source-resolved call is the only reason to look up its target source.
  const targetIds = new Set(relevantCalls.flatMap(({ edge }) =>
    !ambiguousEdgeIds.has(edge.id) &&
      edge.resolution === "resolved" && edge.to !== undefined
      ? [edge.to] : []));
  // Count collisions before checking artifact or coordinates. A matching
  // row must not shadow another owner of the same execution region ID.
  const targetRegions = new Map<string, SemanticIr["execution"]["regions"][number] | undefined>();
  if (targetIds.size > 0) {
    for (const region of input.semanticIr?.execution.regions ?? []) {
      if (!targetIds.has(region.id)) continue;
      targetRegions.set(region.id, targetRegions.has(region.id) ? undefined : region);
    }
  }
  const inconclusiveCallers = new Set<string>();
  const targetsByCaller = new Map<string, Set<string>>();
  const candidatesForHops = relevantCalls.flatMap(({ edge, callerLocator }) => {
    if (ambiguousEdgeIds.has(edge.id) ||
        edge.resolution !== "resolved" || edge.to === undefined) {
      inconclusiveCallers.add(callerLocator);
      return [];
    }
    const target = targetRegions.get(edge.to)?.source;
    if (!target || target.artifactId !== selectedArtifactId ||
        edge.source.relativePath === target.relativePath ||
        !positive(target.range?.lineStart) ||
        !positive(target.range?.columnStart)) {
      inconclusiveCallers.add(callerLocator);
      return [];
    }
    const destinations = targetsByCaller.get(callerLocator) ?? new Set<string>();
    destinations.add(edge.to);
    targetsByCaller.set(callerLocator, destinations);
    return [{
      edgeId: edge.id, callerLocator,
      calleeLocator: target.relativePath + ":" + target.range.lineStart +
        ":" + target.range.columnStart,
      proof: "RESOLVED_SOURCE_CALL_NOT_RUNTIME_OR_BUG_PROOF" as const,
    }];
  }).sort((a, b) =>
    a.callerLocator.localeCompare(b.callerLocator) ||
    a.calleeLocator.localeCompare(b.calleeLocator) ||
    a.edgeId.localeCompare(b.edgeId));
  // Distinct target IDs are ambiguous even at the same source coordinate.
  const deduplicated = new Set<string>();
  const hopsByCaller = new Map<string, typeof candidatesForHops>();
  for (const hop of candidatesForHops) {
    if (inconclusiveCallers.has(hop.callerLocator) ||
        targetsByCaller.get(hop.callerLocator)?.size !== 1) continue;
    const pair = JSON.stringify([hop.callerLocator, hop.calleeLocator]);
    if (deduplicated.has(pair)) continue;
    deduplicated.add(pair);
    const grouped = hopsByCaller.get(hop.callerLocator) ?? [];
    grouped.push(hop);
    hopsByCaller.set(hop.callerLocator, grouped);
  }
  const suggestions = selected.map(item => {
    const matching = item.sourceLocators.flatMap(locator =>
      hopsByCaller.get(locator) ?? []);
    return matching.length === 0 ? item : {
      ...item,
      sourceHops: matching.slice(0, 2),
      omittedSourceHops: Math.max(0, matching.length - 2),
    };
  });
  return {
    policy: "issue-first-source-navigation",
    auditRevision: input.auditRevision,
    mandatoryFirstBlockingStage: input.firstBlockingStage ?? null,
    canonicalTaskCount: input.tasks.length,
    eligibleSourceGroups: included.size,
    suggestions,
    omittedSourceGroups: Math.max(0, included.size - selected.length),
    proofBoundary: "READ_ONLY_NAVIGATION_NOT_AUDIT_ADMISSION",
  };
}

/** Advisory reference retrieval only; task identity, evidence and order are unchanged. */
export interface AuditModelTaskReferenceRange {
  readonly offset: number;
  readonly limit: number;
}

export function deriveAuditModelTaskPackets(input: {
  readonly admission: SelectedMapAuditAdmission;
  readonly procedure: MandatoryAuditProcedureReceipt;
  readonly graph: GameplayScenarioGraph;
  /** Same immutable selected-map scenario preset consumed by the compiler. */
  readonly scenarioPreset?: GameplayAuditScenarioPreset;
  /** Produced by the ONE canonical source/behavior navigation for this map. */
  readonly sourceEffectContext?: GameplayArchitectureNavigation["gameplayStructure"]["uninterpretedSourceFlows"];
  readonly defectResolution: GameplayDefectResolutionGate;
  readonly intent: GameplayIntentModel;
  readonly auditRevision: string;
  readonly world: GameplayWorldModel;
  /** Current selected-artifact risk, for ordering not proof admission. */
  readonly analysisPriorities?: readonly GameplayAnalysisPriority[];
  readonly needValidationFindings?: readonly import("./map-audit-issue-projection.js").NeedValidationAuditIssueProjection[];
  readonly auditObligations?: readonly AuditObligation[];
  readonly userIntent?: AuditUserIntentEnvelope;
  readonly knowledgeCatalog?: KnowledgeCatalog;
  readonly developerPractice?: DeveloperPracticeReferenceData;
  readonly semanticIr?: SemanticIr;
  /** Selected artifact's manifest-backed packs, never a runtime state claim. */
  readonly selectedPacks?: readonly InspectedPack[];
  /** Only edition identity may be checked here; API/version remain unverified. */
  readonly knowledgeEdition?: KnowledgeEdition;
  /** Omitted = full reference context. A zero limit skips advisory retrieval. */
  readonly referenceRange?: AuditModelTaskReferenceRange;
}): readonly AuditModelTaskPacket[] {
  const range = input.referenceRange;
  if (range !== undefined && (!Number.isSafeInteger(range.offset) || range.offset < 0 ||
      !Number.isSafeInteger(range.limit) || range.limit < 0)) {
    throw new Error("Model task reference range requires nonnegative safe integers.");
  }
  const lookupIndex = buildAuditModelIntentLookup(input.intent);
  const sourceAssessment = prepareSourceBoundAuditEvidence(input.graph);
  const userPressure =
    deriveAuditUserIntentSearchPressure(
      input.userIntent,
    );
  const userSearchContext =
    input.userIntent === undefined
      ? undefined
      : {
          authorityNote:
            auditUserIntentAuthorityNote(),
          priorityDomains:
            Object.keys(userPressure.domains)
              .filter(
                (key) =>
                  (userPressure.domains as Record<string, number | undefined>)[key] !==
                  undefined,
              )
              .sort(),
          priorityPlayerFlows:
            Object.keys(userPressure.playerFlows)
              .filter(
                (key) =>
                  (userPressure.playerFlows as Record<string, number | undefined>)[key] !==
                  undefined,
              )
              .sort(),
          symptomHints:
            [...userPressure.symptomHints],
          suspicionHints:
            [...userPressure.suspicionHints],
          expectationHints:
            [...userPressure.expectationHints],
          designHints:
            [...userPressure.designHints],
          historicalHints:
            [...userPressure.historicalHints],
          scopeHints:
            [...userPressure.scopeHints],
          exclusionHints:
            [...userPressure.exclusionHints],
          testConstraints:
            [...userPressure.testConstraints],
        };

  const navigationPackets =
    (input.needValidationFindings ?? [])
      .filter((finding) =>
        finding.proofNavigation !== undefined
      )
      .map((finding) => {
        const navigation =
          finding.proofNavigation!;
        const universalOnly = finding.missingProofCriteria !== undefined &&
          finding.missingProofCriteria.length > 0 &&
          finding.missingProofCriteria.every(item => item.scope === "universal") &&
          navigation.runtimeRequired !== true;
        const evidence =
          evidenceContext(
            finding.evidenceIds,
            input.intent,
            lookupIndex,
          );
        return {
          schemaVersion: 1 as const,
          policy: "bounded-audit-model-task" as const,
          id:
            "task:proof-navigation:" +
            finding.causalLinkId,
          auditRevision: input.auditRevision,
          kind: "PROOF_NAVIGATION" as const,
          stage: "PROVE" as const,
          goal:
            "Resolve NEED_VALIDATION finding " +
            finding.causalLinkId +
            " toward PROVEN using the cheapest sufficient proof route before runtime.",
          decisionNeeded: universalOnly
            ? navigation.route[0]?.question ?? finding.validationReason
            : finding.validationReason,
          scenarioId: finding.scenarioId,
          causalLinkId: finding.causalLinkId,
          subjectIds: [...finding.subjectIds],
          componentIds: [...finding.componentIds],
          requiredKnowledgeIds: unique(finding.knowledgeRequirementIds ?? []),
          evidenceIds: [...finding.evidenceIds],
          evidenceContext: evidence.context,
          unresolvedEvidenceIds:
            evidence.unresolved,
          knowledgeContext: knowledgeContextFor(
            unique(finding.knowledgeRequirementIds ?? []),
            finding.scenarioId,
            sourceAssessment.assessKnowledge,
            input.world,
            input.graph.knowledgeRequirements,
          ),
          unresolvedObligationIds: [],
          proofGoal: navigation.proofGoal,
          provenClaims: [
            ...navigation.provenClaims,
          ],
          missingClaims: [
            ...navigation.missingClaims,
          ],
          navigationRoute: [
            ...navigation.route,
          ],
          evidenceSubstitutions: [
            ...navigation.evidenceSubstitutions,
          ],
          historicalSearchHints:
            navigation.historicalSearchHints.map(
              (hint) => ({
                id: hint.id,
                family: hint.family,
                priority: hint.priority,
                knowledgeDomains: [
                  ...hint.knowledgeDomains,
                ],
                searchQuestions: [
                  ...hint.searchQuestions,
                ],
                matchedBecause: [
                  ...hint.matchedBecause,
                ],
              }),
            ),
          historyPressure:
            navigation.historyPressure,
          familyProofCriteria: [
            ...navigation.familyProofCriteria,
          ],
          proofStopRule:
            navigation.proofStopRule,
          runtimeRequired:
            navigation.runtimeRequired === true,
          allowedOutputs: [
            "new selected-artifact proof",
            "cross-domain corroboration",
            ...(!universalOnly ? ["historically informed targeted search"] : []),
            "blocking counter-proof",
            "formal contradiction proof",
            ...(!universalOnly ? ["evidence substitution that removes runtime need"] : []),
            "PROVEN-ready causal resolution",
            ...(navigation.familyProofCriteria.length > 0 ? [
              "incremental familyProof with only still-missing criterion IDs, " +
                "exact current-source evidence, and unchanged confirmed disposition",
            ] : []),
            ...(navigation.runtimeRequired === true
              ? [
                  "exactly one narrow runtime proof request after earlier routes are exhausted",
                ]
              : []),
          ],
          forbiddenActions: [
            "skip directly to runtime while an earlier navigation route remains applicable",
            ...(navigation.runtimeRequired === true
              ? []
              : [
                  "request a local Minecraft/player test while runtimeRequired=false",
                ]),
            "invent evidence",
            "infer unresolved evidence contents",
            "change severity",
            "inspect unrelated scenarios",
            "use historical/stale map behavior as current gameplay authority",
          ],
          stopCondition:
            navigation.runtimeRequired === true
              ? "Stop immediately when universal minimum proof and every applicable family saturation criterion are grounded with counter-proof cleared. If non-runtime proof still cannot decide the explicitly runtime-native claim, request exactly one narrow deciding runtime observation."
              : "Keep resolving selected-artifact, cross-domain, or formal proof until the claim is decided or the evidence model itself is shown insufficient. Do not request Minecraft/player testing merely to confirm a source-decidable claim.",
        };
      });

  // Only exact current-artifact component IDs can rank a proof task.
  // An unlinked task remains available after linked work; do not infer
  // component ownership from labels, memories or user-reported symptoms.
  const bySurface = new Map(
    (input.analysisPriorities ?? []).map(item => [item.surfaceId, item] as const),
  );
  const bestPriority = (
    componentIds: readonly string[],
  ): GameplayAnalysisPriority | undefined => {
    let best: GameplayAnalysisPriority | undefined;
    for (const id of componentIds) {
      const item = bySurface.get(id);
      if (item !== undefined &&
          (best === undefined || compareGameplayAnalysisPriority(item, best) < 0)) {
        best = item;
      }
    }
    return best;
  };
  // Risk changes the order of independent source-review work, never
  // the audit ledger, checkpoint admission, or individual proof status.
  const rankByCurrentSurfacePriority = <T extends {
    readonly componentIds: readonly string[];
  }>(items: readonly T[]): T[] => items.map((packet, index) => ({
    packet, index, priority: bestPriority(packet.componentIds),
  })).sort((a, b) => {
    if (a.priority === undefined) {
      return b.priority === undefined ? a.index - b.index : 1;
    }
    if (b.priority === undefined) return -1;
    return compareGameplayAnalysisPriority(a.priority, b.priority) ||
      a.index - b.index;
  }).map(item => item.packet);
  const rankedNavigationPackets = rankByCurrentSurfacePriority(navigationPackets);

  const rankedObligationPackets = rankByCurrentSurfacePriority(
    obligationPackets(
      input.auditObligations ?? [],
      input.auditRevision,
      input.intent,
      lookupIndex,
      input.graph,
      input.sourceEffectContext,
    ),
  );

  const stage = input.admission.firstBlockingStage;
  const prove = stage === "PROVE" ? provePackets(
    input.graph, input.defectResolution, input.auditRevision, input.intent,
    lookupIndex, input.world, sourceAssessment,
  ) : [];
  const packets = [
    ...(stage !== undefined && prove.length === 0 ? checkpointPackets(
      stage, input.procedure, input.auditRevision, input.intent, input.graph,
      lookupIndex, input.scenarioPreset,
    ) : prove),
    ...rankedNavigationPackets,
    ...rankedObligationPackets,
  ];

  // Navigation, PROVE and obligation packets may all be valid independent
  // work, but handoff must always introduce the earliest unresolved stage
  // first. Retain intra-stage producer order and every existing task ID.
  const orderedPackets = packets.sort((a, b) =>
    SELECTED_MAP_AUDIT_STAGE_ORDER.indexOf(a.stage) -
      SELECTED_MAP_AUDIT_STAGE_ORDER.indexOf(b.stage)
  );
  // All canonical tasks exist before any optional reference retrieval. A
  // page needs only its own Knowledge/Skills context; no other task is lost.
  const hasReferenceTasks = orderedPackets.length > 0 &&
    (range === undefined || (range.limit > 0 && range.offset < orderedPackets.length));
  // Pages containing only ungrounded/subjectless questions need no catalog
  // indexing. Prepare the same immutable index at the first grounded lookup.
  let preparedKnowledge: ReturnType<typeof prepareAuditTaskKnowledgeIndex> | undefined;
  const selectDeveloperReference = hasReferenceTasks && input.developerPractice !== undefined &&
    input.semanticIr !== undefined && input.intent.artifactId
      ? prepareDeveloperPracticeReferenceSelector(
          input.semanticIr, input.intent.artifactId,
        ) : undefined;
  // Source/pack inputs are immutable during this audit projection. Index
  // uniquely owned node positions once, preserving source-array order.
  // Ambiguous subjects do not acquire developer-reference domains.
  // Neither these routing indexes nor vendor references create map proof.
  const sourceNodePositionsById = new Map<string, number[]>();
  if (selectDeveloperReference !== undefined) {
    input.intent.nodes.forEach((node, index) => {
      if (lookupIndex.nodeById.get(node.id) !== node) return;
      const positions = sourceNodePositionsById.get(node.id);
      if (positions) positions.push(index);
      else sourceNodePositionsById.set(node.id, [index]);
    });
  }
  const manifestWitnesses = selectDeveloperReference === undefined ? [] :
    (input.selectedPacks ?? [])
      .filter(pack => pack.manifestSource !== undefined)
      .map(pack => ({
        packRoot: pack.root,
        source: pack.manifestSource!,
        ...(pack.minEngineVersion === undefined ? {} :
          { minEngineVersion: pack.minEngineVersion }),
        scriptModules: pack.scriptModules,
        ...(pack.worldAttachment === undefined ? {} :
          { worldAttachment: pack.worldAttachment }),
      }));
  return orderedPackets.map((packet, index) => {
    const base = userSearchContext === undefined ? packet : { ...packet, userSearchContext };
    if (range !== undefined && (index < range.offset || index - range.offset >= range.limit)) {
      return base;
    }
    const knowledgeLookup = deriveAuditModelKnowledgeLookup(
      input.intent,
      packet.decisionNeeded,
      packet.subjectIds,
      lookupIndex,
    );
    const retrievedKnowledge =
      input.knowledgeCatalog === undefined ||
      knowledgeLookup === undefined ||
      knowledgeLookup.grounding !== "SELECTED_ARTIFACT"
        ? undefined
        : retrieveAuditTaskKnowledge({
            catalog: input.knowledgeCatalog,
            lookup: knowledgeLookup,
            intent: input.intent,
            lookupIndex,
            preparedKnowledge: preparedKnowledge ??= prepareAuditTaskKnowledgeIndex(
              input.knowledgeCatalog, input.knowledgeEdition),
            ...(input.knowledgeEdition === undefined
              ? {}
              : { edition: input.knowledgeEdition }),
          });
    // Developer source methods are advisory: a task with a *current selected
    // artifact's concrete evidence* can have no Gameplay Intent subject yet.
    // Previously that source was invisible to the same canonical reference
    // consumer because its optional Knowledge lookup was GOAL_ONLY/absent.
    // Do not invent a subject or weaken Knowledge provenance to bridge it.
    const scopedSourceLocators = unique(packet.evidenceContext.flatMap(item =>
      item.kind === "selected-artifact-evidence" && item.locator
        ? [item.locator] : []));
    let reference: CompiledDeveloperPracticeReferenceContext | undefined;
    if (selectDeveloperReference !== undefined &&
        (knowledgeLookup?.grounding === "SELECTED_ARTIFACT" ||
         scopedSourceLocators.length > 0)) {
      const subjectIds = new Set(knowledgeLookup?.matchedSubjectIds ?? []);
      const authoredKinds = [...subjectIds]
        .flatMap(id => sourceNodePositionsById.get(id) ?? [])
        .sort((left, right) => left - right)
        .flatMap(index => {
          const kind = input.intent.nodes[index]!.kind;
          return [kind, ...(DEVELOPER_KIND_DOMAINS[kind] ?? [])];
        });
      const domains = [...new Set([
        // Keep canonical hyphenated domain IDs untouched. Maintain original
        // source-array kind order for uniquely owned subjects.
        ...packet.knowledgeContext.map(item => item.domain.toLowerCase()),
        ...[knowledgeLookup?.query ?? packet.decisionNeeded, ...authoredKinds]
          .join(" ").toLowerCase().split(/[^a-z0-9]+/g),
      ].filter(Boolean))];
      const versionQuestion = domains.some(term => [
        "manifest", "version", "versions", "edition", "compatibility",
        "compatible", "experiments", "experiment", "api",
      ].includes(term));
      // A causal task can carry an exact authored guard/effect site even
      // when its Gameplay Intent subject is not yet classified.
      const candidateSourceLocators = unique([
        ...(knowledgeLookup?.sourceLocators ?? []),
        ...scopedSourceLocators,
      ]);
      const preciseSourceSite = (locator: string): boolean =>
        /(?:#[/]\S+|#L[1-9]\d*(?:-L?[1-9]\d*)?(?::[1-9]\d*)?|:[1-9]\d*(?::[1-9]\d*)?)$/.test(locator);
      const scopedSites = scopedSourceLocators.filter(preciseSourceSite);
      const allSites = candidateSourceLocators.filter(preciseSourceSite);
      const referenceSourceLocators =
        packet.causalLinkId !== undefined && scopedSites.length > 0
          ? scopedSites
          : allSites.length > 0 ? allSites : candidateSourceLocators;
      if (referenceSourceLocators.length > 0 && domains.length > 0) {
        reference = selectDeveloperReference({
          data: input.developerPractice!,
          domains: [...new Set([
            ...domains,
            ...(versionQuestion ? ["manifest", "edition", "script-api"] : []),
          ])],
          sourceLocators: referenceSourceLocators,
          manifestWitnesses,
        });
      }
    }
    return {
      ...base,
      ...(knowledgeLookup === undefined ? {} : { knowledgeLookup }),
      ...(retrievedKnowledge === undefined ? {} : { retrievedKnowledge }),
      ...(reference?.items.length ? { developerPractice: reference } : {}),
    };
  });
}
