import {
  ambiguousGameplayGraphIds,
  prepareGameplayCausalLinkScope,
  uniqueGameplayCausalLinkScope,
  type GameplayCausalLink,
  type GameplayScenarioGraph,
} from "./gameplay-scenario-model.js";
import {
  satisfiedScenarioKnowledgeReceipt,
  uniqueScenarioKnowledgeRequirement,
} from "./gameplay-scenario-knowledge.js";
import {
  classifyGameplayIssue,
  type GameplayIssueFailureDomain,
} from "../../../diagnostic-reasoning/src/index.js";
import {
  uniqueGameplayIntentEvidenceById,
  uniqueGameplayIntentNodesById,
  type GameplayIntentModel,
} from "../../../gameplay-intent/src/index.js";
import type { GameplayDiscoveryClosure } from "./gameplay-discovery-closure.js";
import type { GameplayScenarioClosure } from "./gameplay-scenario-model.js";

/**
 * Read-only *positive source coverage* assessment for one explicit QA
 * invariant. Reuses the existing PROVE graph/knowledge owners. Even a
 * fully accounted selected-source graph is NOT a QA SAFE, PASS, or
 * NOT_APPLICABLE decision, nor evidence of Minecraft execution.
 */
export interface QaPositiveSourceCoverageAssessment {
  readonly status:
    "SOURCE_RELATIONS_ACCOUNTED" |
    "RUNTIME_PROOF_REQUIRED" |
    "UNRESOLVED";
  readonly causalLinkIds: readonly string[];
  readonly sourceEvidenceIds: readonly string[];
  readonly unresolvedReasons: readonly string[];
  readonly proof: "SCOPED_SOURCE_COVERAGE_NOT_QA_SAFE_OR_NOT_APPLICABLE";
}

export function assessQaPositiveSourceCoverage(input: {
  readonly graph: GameplayScenarioGraph;
  readonly intent: GameplayIntentModel;
  readonly discovery: GameplayDiscoveryClosure;
  readonly scenarioClosure: GameplayScenarioClosure;
  readonly qaInvariantId: string;
  readonly modeGameSubjectId?: string;
}): QaPositiveSourceCoverageAssessment {
  const {graph, intent, discovery, scenarioClosure, qaInvariantId} = input;
  const reasons: string[] = [];
  const evidenceById = new Map<string, GameplayIntentModel["evidence"][number][]>();
  for (const item of intent.evidence) {
    const matching = evidenceById.get(item.id) ?? [];
    matching.push(item);
    evidenceById.set(item.id, matching);
  }
  const uniqueSelected = (id: string) => {
    const matching = evidenceById.get(id) ?? [];
    return matching.length === 1 &&
      matching[0]?.scope === "selected-artifact";
  };
  const sourceImplementation = (id: string) => {
    const item = evidenceById.get(id);
    return item?.length === 1 && item[0]?.scope === "selected-artifact" &&
      (item[0].origin === "source-code" || item[0].origin === "command");
  };
  const rules = intent.invariants.filter(rule => rule.id === qaInvariantId);
  const rule = rules.length === 1 ? rules[0] : undefined;
  if (rule === undefined || rule.status !== "authored" ||
      (rule.strength !== "must" && rule.strength !== "must-not")) {
    reasons.push("QA rule must have one exact authored must/must-not source owner.");
  }
  const subjects = [...new Set(rule?.subjectIds ?? [])].sort();
  if (subjects.length === 0 || subjects.length !== (rule?.subjectIds.length ?? 0) ||
      subjects.some(id => {
        const nodes = intent.nodes.filter(node => node.id === id);
        return nodes.length !== 1 || nodes[0]?.status === "hypothesis" ||
          !nodes[0]?.evidenceIds.some(uniqueSelected);
      })) {
    reasons.push("QA rule subject ownership is missing, duplicated or outside selected source.");
  }
  if (input.modeGameSubjectId !== undefined &&
      (!subjects.includes(input.modeGameSubjectId) ||
       intent.nodes.filter(node =>
         node.id === input.modeGameSubjectId && node.kind === "game" &&
         node.status === "authored" &&
         node.evidenceIds.some(uniqueSelected)).length !== 1)) {
    reasons.push("Exact per-mode game subject is not grounded by the QA rule.");
  }
  const ruleEvidence = rule?.evidenceIds ?? [];
  if (ruleEvidence.length === 0 || ruleEvidence.some(id => !uniqueSelected(id))) {
    reasons.push("QA invariant needs unambiguous exact selected-source evidence.");
  }
  if (discovery.status !== "COMPLETE" ||
      !discovery.sourceFileAccountingComplete ||
      !discovery.sourceInventoryBalanced ||
      !discovery.sourceCoverageComplete ||
      discovery.semanticUnderstandingGaps !== 0 ||
      discovery.sourceParseFailures !== 0 ||
      discovery.unsupportedRelevantSources !== 0 ||
      discovery.nativeWorldScanIncomplete ||
      discovery.unresolvedReferences !== 0 ||
      discovery.discoveryChallengeIds.length > 0 ||
      (discovery.unresolvedSourceLinkIds?.length ?? 0) > 0 ||
      discovery.gameplayIntentUnknownIds.length > 0 ||
      intent.unknowns.length > 0) {
    reasons.push("Selected-artifact discovery has open or unsupported source surfaces.");
  }
  if (scenarioClosure.status !== "CLOSED") {
    reasons.push("Canonical scenario closure is not complete at source tier.");
  }

  // Every graph link touching the invariant's exact subjects contributes
  // to the source coverage challenge, even if it does not share a source
  // witness. This prevents selectively proving one convenient route.
  const related = graph.causalLinks.filter(link =>
    subjects.some(id => link.subjectIds.includes(id)));
  const exact = related.filter(link =>
    subjects.every(id => link.subjectIds.includes(id)) &&
    ruleEvidence.some(id => link.evidenceIds.includes(id)));
  if (exact.length === 0) {
    reasons.push("No exact causal link shares every QA subject and rule evidence.");
  }
  if (related.length === 0 ||
      related.some(link => link.status !== "PROVEN" ||
        uniqueGameplayCausalLinkScope(graph, link.id) === undefined)) {
    reasons.push("At least one relevant causal link lacks a unique PROVEN source owner.");
  }
  const sourceIds = new Set<string>(ruleEvidence.filter(uniqueSelected));
  const usable: string[] = [];
  for (const link of exact) {
    if (link.status !== "PROVEN" ||
        uniqueGameplayCausalLinkScope(graph, link.id) === undefined ||
        !link.evidenceIds.some(sourceImplementation)) {
      reasons.push("QA causal link is not source-proven with implementation evidence: " + link.id);
      continue;
    }
    const required = link.knowledgeRequirementIds;
    if (required.length === 0 || required.some(id => {
      const requirement = uniqueScenarioKnowledgeRequirement(
        graph, id, link.scenarioId);
      return requirement === undefined ||
        satisfiedScenarioKnowledgeReceipt(graph, requirement) === undefined;
    })) {
      reasons.push("QA causal link is missing exact satisfied knowledge: " + link.id);
      continue;
    }
    usable.push(link.id);
    for (const id of link.evidenceIds.filter(uniqueSelected)) sourceIds.add(id);
    for (const id of required) {
      const requirement = uniqueScenarioKnowledgeRequirement(
        graph, id, link.scenarioId);
      const receipt = requirement === undefined
        ? undefined : satisfiedScenarioKnowledgeReceipt(graph, requirement);
      for (const evidenceId of receipt?.evidenceIds ?? []) {
        if (uniqueSelected(evidenceId)) sourceIds.add(evidenceId);
      }
    }
  }
  // Runtime work in another game or subsystem must not become this QA's
  // native-runtime requirement. Global closure still blocks source coverage,
  // but the runtime label belongs only to the exact related causal links.
  const runtime = related.some(link => link.status === "RUNTIME_BLOCKED");
  const sortedReasons = [...new Set(reasons)].sort();
  return {
    status: runtime ? "RUNTIME_PROOF_REQUIRED" :
      sortedReasons.length === 0 && usable.length === exact.length &&
      usable.length > 0
        ? "SOURCE_RELATIONS_ACCOUNTED" : "UNRESOLVED",
    causalLinkIds: [...new Set(usable)].sort(),
    sourceEvidenceIds: [...sourceIds].sort(),
    unresolvedReasons: sortedReasons,
    proof: "SCOPED_SOURCE_COVERAGE_NOT_QA_SAFE_OR_NOT_APPLICABLE",
  };
}

/** Exact selected-artifact subject/scope relation; not a proof of reachability or delivery. */
export function capabilityDeliveryMatchesScope(
  subjectId: string,
  scenarioLabel: string | undefined,
  subjectIds: readonly string[],
  componentIds: readonly string[],
): boolean {
  return subjectIds.includes(subjectId) ||
    componentIds.includes(subjectId) ||
    (subjectId === "runtime:arena-capacity" &&
      scenarioLabel === "arena-capacity-plus-one");
}

export type GameplayDefectResolutionDisposition =
  | "CONFIRMED_DEFECT_READY"
  | "BLOCKING_COUNTERPROOF"
  | "RUNTIME_PROOF_REQUIRED"
  | "DETECTION_GAP"
  | "GAMEPLAY_TRANSLATION_REQUIRED"
  | "COUNTERPROOF_SEARCH_REQUIRED";

export type CounterProofSearchDimension =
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
  | "representation";

export interface CounterProofDimensionReceipt {
  readonly dimension: CounterProofSearchDimension;
  readonly scopeIds: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly exhaustiveWithinScope: boolean;
}

export interface CounterProofSearchReceipt {
  readonly schemaVersion: 1;
  readonly policy: "bounded-counterproof-search";
  readonly searchedDimensions:
    readonly CounterProofSearchDimension[];
  readonly dimensionReceipts:
    readonly CounterProofDimensionReceipt[];
  readonly scopeIds: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly exhaustiveWithinScope: boolean;
  readonly conclusion:
    | "NO_BLOCKING_PROOF"
    | "BLOCKING_PROOF_FOUND";
}

export interface FamilyProofCriterionReceipt {
  readonly id: string;
  readonly satisfied: boolean;
  readonly evidenceIds: readonly string[];
}

export interface FamilyProofReceipt {
  readonly schemaVersion: 1;
  readonly policy: "family-proof-receipt";
  readonly failureDomain: string;
  readonly criteria: readonly FamilyProofCriterionReceipt[];
}

export interface GameplayDefectResolution {
  readonly causalLinkId: string;
  readonly scenarioId?: string;
  /** Explicit exact QA invariant bound to a canonical proven contradiction.
   * Not independent defect evidence and never a QA PASS.
   */
  readonly qaInvariantId?: string;
  readonly knowledgeRequirementIds?: readonly string[];
  readonly subjectIds?: readonly string[];
  readonly componentIds?: readonly string[];
  readonly evidenceIds?: readonly string[];
  readonly disposition: GameplayDefectResolutionDisposition;
  readonly gameplayTrigger?: string;
  readonly gameplayConsequence?: string;
  readonly expectedOutcome?: string;
  readonly actualOutcome?: string;
  readonly affectedScope?: string;
  readonly counterProofEvidenceIds?: readonly string[];
  readonly counterProofSearch?: CounterProofSearchReceipt;
  readonly familyProof?: FamilyProofReceipt;
  readonly runtimeReason?: string;
  readonly narrowRuntimeQuestion?: string;
  readonly detectionGapReason?: string;
  readonly missingCapability?: string;
}

export interface GameplayDefectResolutionGate {
  readonly status:
    | "READY_FOR_PROPOSED_BUG_SET"
    | "BLOCKED";
  readonly contradictedCausalLinkIds: readonly string[];
  readonly resolutions: readonly GameplayDefectResolution[];
  readonly confirmedDefectReadyIds: readonly string[];
  readonly blockingCounterProofIds: readonly string[];
  readonly runtimeProofRequiredIds: readonly string[];
  readonly detectionGapIds: readonly string[];
  readonly gameplayTranslationRequiredIds: readonly string[];
  readonly counterProofSearchRequiredIds: readonly string[];
  readonly issues: readonly string[];
}

function nonEmpty(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function unique(values: readonly string[] | undefined): readonly string[] {
  return [...new Set(
    (values ?? []).map((value) => value.trim()).filter(Boolean),
  )].sort();
}

/**
 * Source owner for family-specific counterproof obligations. PROVE/REPORT
 * consume this same policy; they must not define a competing dimension list.
 */
const FAMILY_COUNTERPROOF_CRITERIA: Readonly<Partial<Record<
  GameplayIssueFailureDomain,
  { readonly criterionId: string; readonly dimensions: readonly CounterProofSearchDimension[] }
>>> = {
  "progression-wave-objective": {
    criterionId: "reconciliation-exhausted",
    dimensions: ["guard", "exclusion", "scope"],
  },
  "arena-multi-arena": {
    criterionId: "arena-counterproof-exhausted",
    dimensions: ["owner", "guard", "generation", "cleanup", "exclusion", "scope"],
  },
  "inventory-economy": {
    criterionId: "idempotency-exclusion-exhausted",
    dimensions: ["guard", "generation", "exclusion", "scope"],
  },
  "state-ownership": {
    criterionId: "ownership-counterproof-exhausted",
    dimensions: ["owner", "guard", "exclusion", "scope"],
  },
  "player-lifecycle": {
    criterionId: "recovery-counterproof-exhausted",
    dimensions: ["owner", "generation", "cleanup", "guard", "scope"],
  },
};

export function familyCounterProofDimensionsForCriterion(
  criterionId: string,
): readonly CounterProofSearchDimension[] {
  return Object.values(FAMILY_COUNTERPROOF_CRITERIA)
    .find((item) => item?.criterionId === criterionId)
    ?.dimensions ?? [];
}

export function requiredCounterProofDimensions(
  graph: GameplayScenarioGraph,
  link: GameplayCausalLink,
  scenario:
    GameplayScenarioGraph["scenarios"][number] | undefined,
): readonly CounterProofSearchDimension[] {
  const required = new Set<CounterProofSearchDimension>([
    "scope",
  ]);
  const components = new Set(link.componentIds);
  const knowledgeDomains = new Set(
    link.knowledgeRequirementIds.flatMap((id) => {
      const owner = uniqueScenarioKnowledgeRequirement(
        graph, id, link.scenarioId,
      );
      if (owner !== undefined) return [owner.domain];
      // An ambiguous Knowledge ID can never satisfy a proof criterion.
      // Counter-proof search is only a conservative plan: consider all
      // possible domains rather than silently choosing the first one and
      // omitting a necessary blocking dimension.
      return graph.knowledgeRequirements
        .filter((requirement) => requirement.id === id)
        .map((requirement) => requirement.domain);
    }),
  );
  const hasComponent = (...ids: string[]) =>
    ids.some((id) => components.has(id));
  const hasKnowledge = (...domains: string[]) =>
    domains.some((domain) => knowledgeDomains.has(domain as any));

  const guardSensitive =
    hasComponent(
      "runtime:player-capability",
      "runtime:inventory",
      "runtime:arena",
      "runtime:persistence",
      "runtime:state",
    ) ||
    hasKnowledge(
      "state-flow",
      "arena-lifecycle",
      "multiplayer-interleaving",
      "inventory-state",
      "persistence-recovery",
      "temporal-ownership",
    );
  if (guardSensitive) {
    required.add("guard");
  }

  const exclusionSensitive =
    hasComponent(
      "runtime:arena",
      "runtime:inventory",
      "runtime:persistence",
      "runtime:combat",
      "runtime:entities",
    ) ||
    hasKnowledge(
      "arena-lifecycle",
      "multiplayer-interleaving",
      "inventory-state",
      "persistence-recovery",
      "combat-lifecycle",
      "entity-behavior",
      "temporal-ownership",
    );
  if (exclusionSensitive) {
    required.add("exclusion");
  }

  const canonicalLifecycleStage =
    scenario?.gameplayStage === "RECOVERY" ||
    scenario?.gameplayStage === "CLEANUP_REPLAY" ||
    scenario?.gameplayStage === "TERMINAL";
  const lifecycleStructure =
    hasComponent(
      "runtime:persistence",
      "runtime:arena-cleanup",
      "runtime:arena",
      "runtime:state",
    ) ||
    hasKnowledge(
      "persistence-recovery",
      "arena-lifecycle",
      "temporal-ownership",
      "state-flow",
    );
  const legacyLifecycleFallback =
    scenario !== undefined &&
    ![
      "ENTRY_JOIN",
      "READY_START",
      "SETUP",
      "ACTIVE_GAMEPLAY",
      "PROGRESSION",
      "TERMINAL",
      "CLEANUP_REPLAY",
      "RECOVERY",
    ].includes(scenario.gameplayStage) &&
    /reconnect|reload|repeated|deferred|recovery|terminal/i.test(
      scenario.label + " " + scenario.gameplayStage,
    );
  const recoveryLike =
    canonicalLifecycleStage ||
    lifecycleStructure ||
    legacyLifecycleFallback;
  const ownershipSensitive =
    hasComponent(
      "runtime:arena",
      "runtime:persistence",
      "runtime:chunks",
      "runtime:inventory",
      "runtime:state",
    ) ||
    hasKnowledge(
      "arena-lifecycle",
      "multiplayer-interleaving",
      "persistence-recovery",
      "inventory-state",
      "temporal-ownership",
      "state-flow",
    ) ||
    (scenario?.playerCounts.some((count) => count > 1) ?? false);
  if (ownershipSensitive) {
    required.add("owner");
  }
  if (
    recoveryLike ||
    hasComponent(
      "runtime:arena",
      "runtime:persistence",
      "runtime:chunks",
      "runtime:arena-cleanup",
    ) ||
    hasKnowledge(
      "arena-lifecycle",
      "persistence-recovery",
      "chunk-simulation",
      "temporal-ownership",
    )
  ) {
    required.add("generation");
    required.add("cleanup");
  }

  if (
    hasComponent(
      "runtime:spatial",
      "runtime:structures",
      "runtime:arena-replica-integrity",
    ) ||
    hasKnowledge(
      "spatial-authority",
      "world-structure",
    )
  ) {
    required.add("geometry");
  }

  if (
    hasComponent("runtime:player-capability")
  ) {
    required.add("capability");
    required.add("activation");
  }

  if (
    hasComponent("runtime:world-rules")
  ) {
    required.add("world-rule");
  }

  if (
    hasComponent("runtime:client-reconciliation")
  ) {
    required.add("representation");
  }

  if (
    hasComponent("runtime:chunks") ||
    hasKnowledge("chunk-simulation")
  ) {
    required.add("owner");
    required.add("cleanup");
  }

  if (
    hasComponent("runtime:combat", "runtime:entities") ||
    hasKnowledge("combat-lifecycle", "entity-behavior")
  ) {
    required.add("exclusion");
  }

  if (
    hasComponent("runtime:inventory", "runtime:economy") ||
    hasKnowledge("inventory-state", "economy-reward")
  ) {
    required.add("owner");
    required.add("exclusion");
  }

  const scenarioText = [
    scenario?.label ?? "",
    scenario?.gameplayStage ?? "",
    scenario?.purpose ?? "",
    link.purpose,
    link.reason,
  ].join(" ");

  if (
    !required.has("geometry") &&
    /escape|boundary|contain|flight|fly|path|travers|spatial|geometry|barrier|collision/i.test(
      scenarioText,
    )
  ) {
    required.add("geometry");
  }

  if (
    !required.has("capability") &&
    /admin|roommaster|operator|permission|creative|spectator|capabilit|privileg|spawn.?egg|manual.?spawn/i.test(
      scenarioText,
    )
  ) {
    required.add("capability");
    required.add("activation");
  }

  if (
    !required.has("world-rule") &&
    /gamerule|natural.?spawn|mob.?spawn|weather|daylight|world.?setting/i.test(
      scenarioText,
    )
  ) {
    required.add("world-rule");
  }

  if (
    !required.has("representation") &&
    /client|visual|waterlog|prediction|desync|ghost|render|reconcil/i.test(
      scenarioText,
    )
  ) {
    required.add("representation");
  }

  if (scenario !== undefined &&
      (link.componentIds.length > 0 || link.knowledgeRequirementIds.length > 0)) {
    const failureDomain = classifyGameplayIssue({
      gameplayStage: scenario.gameplayStage,
      scenarioLabel: scenario.label,
      componentIds: link.componentIds,
      knowledgeDomains: [...knowledgeDomains],
    }).failureDomain;
    for (const dimension of FAMILY_COUNTERPROOF_CRITERIA[failureDomain]
      ?.dimensions ?? []) required.add(dimension);
  }
  return [...required].sort();
}

type CausalScopeLookup = ReturnType<typeof prepareGameplayCausalLinkScope>;

// One lazy owner lookup per immutable graph evaluation. Reuse only identity
// preparation, never a counterproof search result or a submitted receipt.
function lazyCausalScopeLookup(
  graph: GameplayScenarioGraph,
  ambiguous?: ReturnType<typeof ambiguousGameplayGraphIds>,
): CausalScopeLookup {
  let resolveScope: CausalScopeLookup | undefined;
  return id => (resolveScope ??= prepareGameplayCausalLinkScope(graph, ambiguous))(id);
}

function validateResolution(
  graph: GameplayScenarioGraph,
  link: GameplayCausalLink,
  resolution: GameplayDefectResolution,
  scenario:
    GameplayScenarioGraph["scenarios"][number] | undefined,
  intent: GameplayIntentModel | undefined,
  resolveScope: CausalScopeLookup,
  linksForScenario: (id: string) => readonly GameplayCausalLink[],
): readonly string[] {
  const issues: string[] = [];

  // QA rule association belongs to the same canonical PROVE gate as the
  // original causal-link resolution. Never accept a name-matched assertion,
  // a mere scenario link, or a source witness from another map/mode.
  if (resolution.qaInvariantId !== undefined) {
    const qaId = resolution.qaInvariantId;
    const isCanonical =
      /^(?:qa:)?(?:U|P|BLD|CBT|SUR|STG|PUZ|QST|CRS|SKL)\d{2}$/.test(qaId) ||
      /^qa:mode:[A-Za-z0-9_.!~*'()%\-]+:(?:U|P|BLD|CBT|SUR|STG|PUZ|QST|CRS|SKL)\d{2}$/.test(qaId);
    if (!isCanonical || resolution.disposition !== "CONFIRMED_DEFECT_READY" ||
        link.status !== "CONTRADICTED") {
      issues.push(link.id +
        ": QA invariant binding requires a valid ID on a confirmed contradicted causal link.");
    } else if (intent === undefined) {
      issues.push(link.id +
        ": QA invariant binding requires the current selected-artifact Gameplay Intent.");
    } else {
      // Resolve identities across the whole current Intent before filtering
      // source scope or status. A foreign duplicate cannot authorize QA proof.
      const evidenceById = uniqueGameplayIntentEvidenceById(intent);
      const nodesById = uniqueGameplayIntentNodesById(intent);
      const selected = (id: string) => evidenceById.get(id)?.scope === "selected-artifact";
      const matches = intent.invariants.filter(item => item.id === qaId);
      const rule = matches.length === 1 ? matches[0] : undefined;
      const subjectIds = [...new Set(rule?.subjectIds ?? [])];
      const commonEvidence = (rule?.evidenceIds ?? []).filter(id =>
        selected(id) && link.evidenceIds.includes(id) &&
        (resolution.evidenceIds ?? []).includes(id));
      const groundedSubjects = subjectIds.length > 0 &&
        subjectIds.every(id => {
          const node = nodesById.get(id);
          return link.subjectIds.includes(id) && node !== undefined &&
            node.status !== "hypothesis" && node.evidenceIds.some(selected);
        });
      const gameScoped = !qaId.startsWith("qa:mode:") ||
        subjectIds.some(id => {
          const node = nodesById.get(id);
          return node?.kind === "game" && node.status === "authored";
        });
      if (rule === undefined || rule.status !== "authored" ||
          (rule.strength !== "must" && rule.strength !== "must-not") ||
          rule.evidenceIds.length === 0 ||
          !rule.evidenceIds.every(selected) ||
          !groundedSubjects || !gameScoped || commonEvidence.length === 0) {
        issues.push(link.id +
          ": QA binding lacks one authored must/must-not rule, uniquely scoped subjects and common source evidence.");
      }
    }
  }


  if (resolution.disposition === "CONFIRMED_DEFECT_READY") {
    const scenarioLinks = linksForScenario(link.scenarioId);
    const blocking = blockingCounterProofInScope(scenarioLinks, link, resolveScope);
    if (blocking.length > 0) {
      issues.push(
        link.id +
          ": confirmed defect cannot override source-proven blocking counter-proof at the same commit target.",
      );
    }
    if (!nonEmpty(resolution.gameplayTrigger)) {
      issues.push(link.id + ": confirmed defect requires gameplayTrigger.");
    }
    if (!nonEmpty(resolution.gameplayConsequence)) {
      issues.push(link.id + ": confirmed defect requires gameplayConsequence.");
    }
    if (!nonEmpty(resolution.expectedOutcome)) {
      issues.push(link.id + ": confirmed defect requires expectedOutcome.");
    }
    if (!nonEmpty(resolution.actualOutcome)) {
      issues.push(link.id + ": confirmed defect requires actualOutcome.");
    }
    if (!nonEmpty(resolution.affectedScope)) {
      issues.push(link.id + ": confirmed defect requires affectedScope.");
    }
    const search = resolution.counterProofSearch;
    if (search === undefined) {
      issues.push(
        link.id +
          ": confirmed defect requires CounterProofSearchReceipt.",
      );
    } else {
      if (
        search.schemaVersion !== 1 ||
        search.policy !== "bounded-counterproof-search"
      ) {
        issues.push(
          link.id +
            ": counter-proof search receipt has unsupported schema/policy.",
        );
      }
      const searchedDimensions =
        unique(search.searchedDimensions) as readonly CounterProofSearchDimension[];
      if (searchedDimensions.length === 0) {
        issues.push(
          link.id +
            ": counter-proof search must record searched dimensions.",
        );
      }
      const dimensionReceipts =
        search.dimensionReceipts ?? [];
      // A NO_BLOCKING_PROOF search must cover the exact causal-link scope.
      // Supplied receipts cannot introduce unobserved targets or evidence.
      const linkScopeIds = new Set([
        ...link.subjectIds,
        ...link.componentIds,
      ]);
      const searchScopeIds = unique(search.scopeIds);
      const requiredDimensions = requiredCounterProofDimensions(graph, link, scenario);
      const canonicalSearch = buildCounterProofSearch(scenarioLinks, link, requiredDimensions, blocking, resolveScope);
      if (
        searchScopeIds.length !== linkScopeIds.size ||
        searchScopeIds.some((id) => !linkScopeIds.has(id))
      ) {
        issues.push(link.id +
          ": exhaustive counter-proof search must bind the entire exact causal-link scope.");
      }
      if (search.exhaustiveWithinScope && !canonicalSearch.exhaustiveWithinScope) {
        issues.push(link.id +
          ": counter-proof exhaustion is not established by canonical dimension witnesses.");
      }
      const scopedEvidenceIds = new Set(dimensionCandidates(scenarioLinks, link, false)
        .flatMap((candidate) => [
          ...candidate.evidenceIds,
          ...Object.values(candidate.dimensionEvidence ?? {}).flat(),
        ]));
      if (searchScopeIds.some((id) => !linkScopeIds.has(id))) {
        issues.push(link.id +
          ": counter-proof scope is outside the causal-link source target.");
      }
      if (unique(search.evidenceIds).some((id) =>
          !scopedEvidenceIds.has(id))) {
        issues.push(link.id +
          ": counter-proof evidence is absent from the selected-scenario causal source.");
      }
      if (dimensionReceipts.length !== searchedDimensions.length ||
          search.searchedDimensions.length !== searchedDimensions.length) {
        issues.push(link.id +
          ": counter-proof dimensions require exactly one receipt each.");
      }
      for (const dimension of searchedDimensions) {
        const matches = dimensionReceipts.filter(
          (item) => item.dimension === dimension,
        );
        const receipt = matches[0];
        // Reuse a fresh current-graph result, not the submitted receipt.
        // Extra or unwitnessed dimensions still receive the original check.
        const current = canonicalSearch.dimensionReceipts.find(
          item => item.dimension === dimension,
        ) ?? assessCounterProofDimension(scenarioLinks, link, dimension, resolveScope);
        const verifiedEvidence = new Set(current.evidenceIds);
        const verifiedExhaustion = current.exhaustiveWithinScope;
        if (
          matches.length !== 1 ||
          receipt === undefined ||
          unique(receipt.scopeIds).length === 0 ||
          unique(receipt.evidenceIds).length === 0 ||
          receipt.exhaustiveWithinScope !== true ||
          unique(receipt.scopeIds).length !== searchScopeIds.length ||
          unique(receipt.scopeIds).some((id) =>
            !searchScopeIds.includes(id)) ||
          !verifiedExhaustion ||
          unique(receipt.evidenceIds).some((id) =>
            !scopedEvidenceIds.has(id) || !verifiedEvidence.has(id))
        ) {
          issues.push(
            link.id +
              ": counter-proof dimension '" +
              dimension +
              "' requires unique, source-bound scope/evidence and exhaustive dimension receipt.",
          );
        }
      }
      const missingDimensions =
        requiredDimensions.filter(
          (dimension) =>
            !searchedDimensions.includes(dimension),
        );
      if (missingDimensions.length > 0) {
        issues.push(
          link.id +
            ": counter-proof search is incomplete; missing relevant dimensions: " +
            missingDimensions.join(", ") +
            ".",
        );
      }
      if (unique(search.scopeIds).length === 0) {
        issues.push(
          link.id +
            ": counter-proof search must bind the searched gameplay/source scope.",
        );
      }
      if (unique(search.evidenceIds).length === 0) {
        issues.push(
          link.id +
            ": counter-proof search must include coverage evidence.",
        );
      }
      if (!search.exhaustiveWithinScope) {
        issues.push(
          link.id +
            ": confirmed defect requires counter-proof search exhaustion within the bounded scope.",
        );
      }
      if (search.conclusion !== "NO_BLOCKING_PROOF") {
        issues.push(
          link.id +
            ": confirmed defect requires NO_BLOCKING_PROOF conclusion.",
        );
      }
      // Source/graph freshness is checked by the same canonical search
      // contract consumed at PROVE; a self-attested receipt is insufficient.
      if (!matchesCurrentCounterProofSearch(search, () => canonicalSearch)) {
        issues.push(
          link.id +
            ": counter-proof receipt is not an exact, complete canonical search for the current causal graph.",
        );
      }
    }
  }

  if (resolution.disposition === "BLOCKING_COUNTERPROOF") {
    const supportedIds = blockingCounterProofInScope(
      linksForScenario(link.scenarioId), link, resolveScope,
    );
    const suppliedIds = unique(resolution.counterProofEvidenceIds);
    // A supplied proof cannot dismiss a CONTRADICTED source link with
    // unrelated evidence or a guard on another commit target.
    if (supportedIds.length === 0 ||
        suppliedIds.length === 0 ||
        !suppliedIds.every((id) => supportedIds.includes(id))) {
      issues.push(
        link.id +
          ": blocking counter-proof must cite an exact PROVEN exclusion at the contradicted commit target; foreign or unsupported evidence cannot suppress the finding.",
      );
    }
    if (
      resolution.counterProofSearch !== undefined &&
      resolution.counterProofSearch.conclusion !==
        "BLOCKING_PROOF_FOUND"
    ) {
      issues.push(
        link.id +
          ": blocking counter-proof search receipt must conclude BLOCKING_PROOF_FOUND.",
      );
    }
  }

  if (resolution.disposition === "RUNTIME_PROOF_REQUIRED") {
    if (!nonEmpty(resolution.runtimeReason)) {
      issues.push(link.id + ": runtime proof requires runtimeReason.");
    }
    if (!nonEmpty(resolution.narrowRuntimeQuestion)) {
      issues.push(
        link.id +
          ": runtime proof requires one narrowRuntimeQuestion; do not emit a broad validation checklist.",
      );
    }
  }

  if (resolution.disposition === "DETECTION_GAP") {
    if (!nonEmpty(resolution.detectionGapReason)) {
      issues.push(link.id + ": detection gap requires detectionGapReason.");
    }
    if (!nonEmpty(resolution.missingCapability)) {
      issues.push(link.id + ": detection gap requires missingCapability.");
    }
  }

  return issues;
}

function overlapping(
  left: readonly string[],
  right: readonly string[],
): boolean {
  const set = new Set(left);
  return right.some((item) => set.has(item));
}

/** Exact commitment identity, not a shared label or a same-scenario neighbor. */
function sameCommitTarget(
  left: GameplayCausalLink,
  right: GameplayCausalLink,
): boolean {
  return left.scenarioId === right.scenarioId &&
    left.fromComponentId === right.fromComponentId &&
    left.toComponentId === right.toComponentId;
}

/**
 * Exclusions must address the complete exact modeled dependency, not merely
 * overlap one subject or borrow a guard intended for a neighboring arena.
 * Runtime session/arena identity still requires an independent proof owner.
 */
function sameModeledScope(
  left: GameplayCausalLink,
  right: GameplayCausalLink,
): boolean {
  const leftSubjects = unique(left.subjectIds);
  const rightSubjects = unique(right.subjectIds);
  const leftComponents = unique(left.componentIds);
  const rightComponents = unique(right.componentIds);
  return leftSubjects.length > 0 && leftComponents.length > 0 &&
    leftSubjects.length === rightSubjects.length &&
    leftComponents.length === rightComponents.length &&
    leftSubjects.every((id) => rightSubjects.includes(id)) &&
    leftComponents.every((id) => rightComponents.includes(id));
}

const EXACT_COUNTERPROOF_DIMENSIONS = new Set<CounterProofSearchDimension>([
  "guard", "scope", "exclusion",
]);

function dimensionCandidates(
  scenarioLinks: readonly GameplayCausalLink[],
  contradicted: GameplayCausalLink,
  exact: boolean,
): readonly GameplayCausalLink[] {
  return scenarioLinks.filter((candidate) =>
    candidate.scenarioId === contradicted.scenarioId &&
    (
      exact
        ? sameCommitTarget(candidate, contradicted) &&
          sameModeledScope(candidate, contradicted)
        : candidate.id === contradicted.id ||
          overlapping(candidate.subjectIds, contradicted.subjectIds) ||
          overlapping(candidate.componentIds, contradicted.componentIds)
    )
  );
}

/**
 * Exhaustion within a graph scope requires a dimension-specific witness and
 * no unresolved candidate at that exact target. This is not whole-map proof.
 */
function assessCounterProofDimension(
  scenarioLinks: readonly GameplayCausalLink[],
  contradicted: GameplayCausalLink,
  dimension: CounterProofSearchDimension,
  resolveScope: CausalScopeLookup,
  candidates = dimensionCandidates(scenarioLinks, contradicted, EXACT_COUNTERPROOF_DIMENSIONS.has(dimension)),
): { readonly evidenceIds: readonly string[]; readonly exhaustiveWithinScope: boolean } {
  const componentHints: Readonly<Record<CounterProofSearchDimension, readonly string[]>> = {
    owner: ["runtime:arena", "runtime:persistence", "runtime:inventory", "runtime:state", "runtime:chunks"],
    guard: [],
    generation: ["runtime:arena", "runtime:persistence", "runtime:chunks"],
    scope: [],
    cleanup: ["runtime:arena-cleanup", "runtime:structures", "runtime:inventory", "runtime:chunks"],
    exclusion: [],
    geometry: ["runtime:spatial", "runtime:structures", "runtime:arena-replica-integrity"],
    capability: ["runtime:player-capability"],
    "world-rule": ["runtime:world-rules"],
    activation: ["runtime:player-capability"],
    representation: ["runtime:client-reconciliation"],
  };
  const exact = EXACT_COUNTERPROOF_DIMENSIONS.has(dimension);
  const witnesses: string[] = [];
  let hasRelevant = false;
  let exhaustive = true;
  for (const candidate of candidates) {
    const raw = boundedDimensionEvidence(candidate, dimension);
    if (!exact && candidate.id !== contradicted.id && raw.length === 0) continue;
    hasRelevant = true;
    // A detached or ambiguous relevant link cannot supply witnesses, nor
    // can ignoring it establish that the bounded search is exhaustive.
    if (resolveScope(candidate.id)?.link !== candidate) {
      exhaustive = false;
      continue;
    }
    const admitted = exact ? raw.filter(id => candidate.evidenceIds.includes(id)) : raw;
    // Hints constrain witness collection, never the closure of relevant scope.
    if (candidate.id === contradicted.id || componentHints[dimension].length === 0 ||
        candidate.componentIds.some(id => componentHints[dimension].includes(id))) {
      for (const id of admitted) witnesses.push(id);
    }
    if (candidate.evidenceIds.length === 0 ||
        candidate.status === "DETECTION_GAP" || candidate.status === "RUNTIME_BLOCKED" ||
        (exact && admitted.length === 0) ||
        // An authored return guard does not exhaust alternative blocking guards.
        (dimension === "guard" && candidate.intentEdgeKind === "requires" && raw.length > 0)) {
      exhaustive = false;
    }
  }
  const evidenceIds = unique(witnesses);
  return { evidenceIds, exhaustiveWithinScope: evidenceIds.length > 0 && hasRelevant && exhaustive };
}

/** Missing dimension evidence is unresolved, never an exhaustive search. */
function boundedDimensionEvidence(
  link: GameplayCausalLink,
  dimension: CounterProofSearchDimension,
): readonly string[] {
  return link.dimensionEvidence[dimension] ?? [];
}

function runtimeQuestionFor(
  link: GameplayCausalLink,
): string | undefined {
  switch (link.runtimeNativeReason) {
    case "client-reconciliation":
      return "Does the affected client visually reconcile the source-proven cancelled mutation, or does stale/ghost state remain visible?";
    case "entity-navigation-manifestation":
      return "Does the source-grounded navigation state manifest as the predicted entity pathing failure in the selected scenario?";
    case "network-timing":
      return "Under the selected network timing condition, does the source-grounded ordering ambiguity manifest in the predicted gameplay outcome?";
    case "engine-scheduling":
      return "Under the selected engine scheduling condition, does the source-grounded timing dependency manifest in the predicted gameplay outcome?";
    default:
      return undefined;
  }
}

export function automaticCounterProofSearch(
  graph: GameplayScenarioGraph,
  contradicted: GameplayCausalLink,
  scenario:
    GameplayScenarioGraph["scenarios"][number] | undefined,
): CounterProofSearchReceipt {
  const resolveScope = lazyCausalScopeLookup(graph);
  const scenarioLinks = graph.causalLinks.filter(link => link.scenarioId === contradicted.scenarioId);
  return buildCounterProofSearch(
    scenarioLinks, contradicted,
    requiredCounterProofDimensions(graph, contradicted, scenario),
    blockingCounterProofInScope(scenarioLinks, contradicted, resolveScope),
    resolveScope,
  );
}

// Private callers reuse only inputs derived from this graph and link.
function buildCounterProofSearch(
  scenarioLinks: readonly GameplayCausalLink[],
  contradicted: GameplayCausalLink,
  requiredDimensions: readonly CounterProofSearchDimension[],
  blocking: readonly string[],
  resolveScope: CausalScopeLookup,
): CounterProofSearchReceipt {
  // A required dimension is not searched by name alone. Derive each
  // witness set and its closure once from the current graph.
  const scopeIds = [
    ...new Set([
      ...contradicted.subjectIds,
      ...contradicted.componentIds,
    ]),
  ].sort();

  // Only typed, scope-relevant dimension witnesses may cross the
  // counterproof -> PROVE/REPORT boundary. Shared scenario membership or
  // one overlapping subject never turns a neighboring source ID into proof.
  // At most two candidate scopes per current search; dimensions still decide
  // their own witnesses and exhaustion. Neither scope survives this invocation.
  let exactCandidates: readonly GameplayCausalLink[] | undefined;
  let relatedCandidates: readonly GameplayCausalLink[] | undefined;
  const dimensionReceipts = requiredDimensions.flatMap((dimension) => {
    const candidates = EXACT_COUNTERPROOF_DIMENSIONS.has(dimension)
      ? (exactCandidates ??= dimensionCandidates(scenarioLinks, contradicted, true))
      : (relatedCandidates ??= dimensionCandidates(scenarioLinks, contradicted, false));
    const assessment = assessCounterProofDimension(scenarioLinks, contradicted, dimension, resolveScope, candidates);
    return assessment.evidenceIds.length === 0 ? [] : [{
      dimension,
      scopeIds,
      ...assessment,
    }];
  });
  const evidenceIds = unique([
    ...contradicted.evidenceIds,
    ...dimensionReceipts.flatMap((receipt) => receipt.evidenceIds),
  ]).filter(Boolean);

  return {
    schemaVersion: 1,
    policy: "bounded-counterproof-search",
    searchedDimensions: dimensionReceipts.map((receipt) => receipt.dimension),
    dimensionReceipts,
    scopeIds,
    evidenceIds,
    // Bounded graph-scope exhaustion only: all demanded dimensions have
    // witnesses and no corresponding modeled dependency remains unresolved.
    // This does not establish whole-map completeness or Minecraft runtime
    // correctness; missing source witnesses remain outstanding obligations.
    exhaustiveWithinScope:
      dimensionReceipts.length === requiredDimensions.length &&
      dimensionReceipts.every((receipt) => receipt.exhaustiveWithinScope),
    conclusion:
      blocking.length > 0
        ? "BLOCKING_PROOF_FOUND"
        : "NO_BLOCKING_PROOF",
  };
}

/**
 * A PROVEN source relation named "excludes" does not establish that a
 * blocking guard covers the same operation. Require exact modeled subjects,
 * components and source-bound scope/exclusion witnesses from the owner.
 * This source-level decision never asserts live Minecraft guard execution.
 */
/**
 * The graph's current counterproof owner, not an externally asserted
 * exhaustive flag, authorizes a source-bounded NO_BLOCKING_PROOF receipt.
 * Compare the full dimension inventory and each exact witness/scope set.
 * A prior receipt cannot survive a changed Scenario Graph by identity alone.
 */
export function counterProofSearchIsGraphGrounded(
  graph: GameplayScenarioGraph,
  contradicted: GameplayCausalLink,
  scenario: GameplayScenarioGraph["scenarios"][number] | undefined,
  submitted: CounterProofSearchReceipt | undefined,
): boolean {
  return matchesCurrentCounterProofSearch(
    submitted, () => automaticCounterProofSearch(graph, contradicted, scenario),
  );
}

/** Internal composition surface: derive the current graph search once for
 * both evidence selection and receipt validation. No caller can supply the
 * canonical result or reuse an assessment from an earlier graph.
 */
export function assessCurrentCounterProofSearch(
  graph: GameplayScenarioGraph,
  contradicted: GameplayCausalLink,
  scenario: GameplayScenarioGraph["scenarios"][number] | undefined,
  submitted: CounterProofSearchReceipt | undefined,
) {
  const current = automaticCounterProofSearch(graph, contradicted, scenario);
  return {
    current,
    grounded: matchesCurrentCounterProofSearch(submitted, () => current),
  };
}

// Only private callers can reuse a freshly computed canonical receipt.
// Public proof validation always derives its own from the current graph.
function matchesCurrentCounterProofSearch(
  submitted: CounterProofSearchReceipt | undefined,
  currentSearch: () => CounterProofSearchReceipt,
): boolean {
  if (submitted === undefined ||
      submitted.schemaVersion !== 1 ||
      submitted.policy !== "bounded-counterproof-search" ||
      submitted.conclusion !== "NO_BLOCKING_PROOF" ||
      submitted.exhaustiveWithinScope !== true ||
      !Array.isArray(submitted.scopeIds) ||
      !Array.isArray(submitted.evidenceIds) ||
      !Array.isArray(submitted.searchedDimensions) ||
      !Array.isArray(submitted.dimensionReceipts)) return false;

  const canonical = currentSearch();
  if (!canonical.exhaustiveWithinScope ||
      canonical.conclusion !== "NO_BLOCKING_PROOF") return false;

  const sameIds = (left: readonly string[], right: readonly string[]) => {
    const a = unique(left);
    const b = unique(right);
    return a.length === left.length &&
      b.length === right.length &&
      a.length === b.length &&
      a.every((value, index) => value === b[index]);
  };
  if (!sameIds(submitted.scopeIds, canonical.scopeIds) ||
      !sameIds(submitted.searchedDimensions, canonical.searchedDimensions) ||
      submitted.searchedDimensions.length !== submitted.dimensionReceipts.length ||
      submitted.evidenceIds.length === 0 ||
      !submitted.evidenceIds.every((id) =>
        canonical.evidenceIds.includes(id)
      )) return false;

  return canonical.dimensionReceipts.every((expected) => {
    const found = submitted.dimensionReceipts.filter((item) =>
      item.dimension === expected.dimension
    );
    const receipt = found[0];
    return found.length === 1 &&
      receipt !== undefined &&
      receipt.exhaustiveWithinScope === true &&
      expected.exhaustiveWithinScope === true &&
      Array.isArray(receipt.evidenceIds) &&
      Array.isArray(receipt.scopeIds) &&
      receipt.evidenceIds.length > 0 &&
      sameIds(receipt.evidenceIds, expected.evidenceIds) &&
      sameIds(receipt.scopeIds, expected.scopeIds);
  });
}

function counterProofAppliesAtCommit(
  candidate: GameplayCausalLink,
  contradicted: GameplayCausalLink,
): boolean {
  if (
    candidate.status !== "PROVEN" ||
    candidate.intentEdgeKind !== "excludes" ||
    candidate.evidenceIds.length === 0 ||
    !sameCommitTarget(candidate, contradicted) ||
    !sameModeledScope(candidate, contradicted)
  ) return false;

  const scopeWitnesses = unique(
    boundedDimensionEvidence(candidate, "scope"),
  );
  const exclusionWitnesses = unique(
    boundedDimensionEvidence(candidate, "exclusion"),
  );
  // An exclusion without an exact selected-source scope witness is only a
  // nearby declaration. Require both distinct proof obligations to be bound
  // to the same candidate, not just to neighboring scenario links.
  return scopeWitnesses.length > 0 && exclusionWitnesses.length > 0 &&
    scopeWitnesses.every((id) => candidate.evidenceIds.includes(id)) &&
    exclusionWitnesses.every((id) => candidate.evidenceIds.includes(id));
}

export function blockingCounterProofFor(
  graph: GameplayScenarioGraph,
  contradicted: GameplayCausalLink,
): readonly string[] {
  return blockingCounterProofInScope(graph.causalLinks, contradicted, lazyCausalScopeLookup(graph));
}

function blockingCounterProofInScope(
  scenarioLinks: readonly GameplayCausalLink[],
  contradicted: GameplayCausalLink,
  resolveScope: CausalScopeLookup,
): readonly string[] {
  return scenarioLinks
    .filter((candidate) => {
      if (!counterProofAppliesAtCommit(candidate, contradicted)) return false;
      return resolveScope(contradicted.id)?.link === contradicted &&
        resolveScope(candidate.id)?.link === candidate;
    })
    // Only the exact witnessed exclusion IDs can dismiss a contradiction.
    // Other evidence attached to the same authored relation is contextual.
    .flatMap((candidate) => boundedDimensionEvidence(candidate, "exclusion"))
    .filter(Boolean)
    .filter(
      (id, index, all) =>
        all.indexOf(id) === index,
    )
    .sort();
}

export function assessGameplayDefectResolutionGate(
  graph: GameplayScenarioGraph,
  suppliedResolutions: readonly GameplayDefectResolution[] = [],
  intent?: GameplayIntentModel,
): GameplayDefectResolutionGate {
  const contradicted = graph.causalLinks
    .filter((link) => link.status === "CONTRADICTED")
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));
  const runtimeBlocked = graph.causalLinks
    .filter((link) => link.status === "RUNTIME_BLOCKED")
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));
  const detectionGaps = graph.causalLinks
    .filter((link) => link.status === "DETECTION_GAP")
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));

  const resolvableIds = new Set([
    ...contradicted,
    ...runtimeBlocked,
    ...detectionGaps,
  ].map((link) => link.id));
  const byId = new Map<string, GameplayDefectResolution>();
  const issues: string[] = [];

  // Identity ambiguity must not pass from a source graph through EVALUATE
  // into a BUG, counter-proof dismissal, or report. One component may occur
  // in multiple scenarios, but its graph definition cannot be duplicated.
  const ambiguous = ambiguousGameplayGraphIds(graph);
  for (const id of ambiguous.causalLinkIds) issues.push(
    "Ambiguous causal-link ID " + id +
    " has multiple source owners; resolve graph identity before proof or report.",
  );
  for (const id of ambiguous.scenarioIds) issues.push(
    "Ambiguous scenario ID " + id +
    " has multiple owners; resolve graph identity before proof or report.",
  );
  for (const id of ambiguous.componentIds) issues.push(
    "Ambiguous component ID " + id +
    " has multiple source owners; resolve graph identity before proof or report.",
  );
  // Reuse the same per-link owner boundary as PROVE, report projection
  // and model-response admission. Independent causal scopes remain usable
  // even while the whole-map audit is blocked by an unrelated duplicate.
  const resolveScope = lazyCausalScopeLookup(graph, ambiguous);
  // Partition search candidates once when counterproof work is needed.
  // Retain all rows (including invalid/duplicate owners), in source order.
  // Only the graph-wide resolveScope above can admit their witnesses.
  let linksByScenario: Map<string, GameplayCausalLink[]> | undefined;
  const linksForScenario = (id: string): readonly GameplayCausalLink[] => {
    if (linksByScenario === undefined) {
      linksByScenario = new Map();
      for (const link of graph.causalLinks) {
        const group = linksByScenario.get(link.scenarioId);
        if (group) group.push(link);
        else linksByScenario.set(link.scenarioId, [link]);
      }
    }
    return linksByScenario.get(id) ?? [];
  };
  const uniquelyOwnedCausalLink = (id: string): boolean =>
    resolveScope(id) !== undefined;

  // Count collisions before validating any row. Neither input order nor
  // the first valid response can select authority for a duplicated target.
  // The existing graph-derived fallback preserves its unresolved or proven
  // disposition, independently of the rejected response inventory.
  const suppliedCounts = new Map<string, number>();
  for (const resolution of suppliedResolutions) {
    const id = resolution.causalLinkId;
    suppliedCounts.set(id, (suppliedCounts.get(id) ?? 0) + 1);
  }
  for (const resolution of suppliedResolutions) {
    if (!resolvableIds.has(resolution.causalLinkId)) {
      issues.push(
        "Resolution references a causal link that is not currently CONTRADICTED: " +
          resolution.causalLinkId +
          ".",
      );
      continue;
    }
    if (suppliedCounts.get(resolution.causalLinkId) !== 1) {
      issues.push(
        "Duplicate defect resolution for causal link: " +
          resolution.causalLinkId +
          ".",
      );
      continue;
    }
    if (!uniquelyOwnedCausalLink(resolution.causalLinkId)) {
      issues.push(
        resolution.causalLinkId +
          ": supplied resolution cannot select an ambiguous causal/scenario owner.",
      );
      continue;
    }
    const sourceLink = graph.causalLinks.find(
      (link) => link.id === resolution.causalLinkId,
    );
    if (
      resolution.scenarioId !== undefined &&
      resolution.scenarioId !== sourceLink?.scenarioId
    ) {
      issues.push(
        resolution.causalLinkId +
          ": supplied resolution scenarioId does not match the causal-link owner.",
      );
      continue;
    }
    if (
      sourceLink?.status === "DETECTION_GAP" &&
      resolution.disposition !== "DETECTION_GAP"
    ) {
      issues.push(
        resolution.causalLinkId +
          ": DETECTION_GAP cannot be promoted or converted into runtime validation; resolve selected-source causal evidence first.",
      );
      continue;
    }
    if (
      sourceLink?.status === "RUNTIME_BLOCKED" &&
      resolution.disposition !== "RUNTIME_PROOF_REQUIRED" &&
      resolution.disposition !== "DETECTION_GAP"
    ) {
      issues.push(
        resolution.causalLinkId +
          ": RUNTIME_BLOCKED cannot become a gameplay finding or safe counter-proof without a runtime-backed causal-link refresh.",
      );
      continue;
    }
    // Invalid externally supplied resolutions are never projected into
    // PROVE or the issue set, even while the overall admission is BLOCKED.
    // Fall back to the canonical graph-derived disposition instead.
    if (sourceLink === undefined) continue;
    const scenario = graph.scenarios.find(
      (candidate) => candidate.id === sourceLink.scenarioId,
    );
    const invalid = validateResolution(
      graph, sourceLink, resolution, scenario, intent, resolveScope, linksForScenario,
    );
    if (invalid.length > 0) {
      issues.push(...invalid);
      continue;
    }
    // Legacy responses may omit the redundant scenario ID. Canonicalize
    // only after validating the unique current causal owner and receipt.
    byId.set(resolution.causalLinkId,
      resolution.disposition === "CONFIRMED_DEFECT_READY" && resolution.scenarioId === undefined
        ? { ...resolution, scenarioId: sourceLink.scenarioId }
        : resolution);
  }

  // byId contains only admitted resolutions. Reuse them here; the final
  // inventory check below still validates supplied and generated results.
  const runtimeAndGapResolutions: GameplayDefectResolution[] = [
    ...runtimeBlocked.map((link) => {
      const supplied = byId.get(link.id);
      if (supplied) return supplied;
      const runtimeQuestion = runtimeQuestionFor(link);
      if (runtimeQuestion === undefined) {
        return {
          causalLinkId: link.id,
          scenarioId: link.scenarioId,
          knowledgeRequirementIds: [...link.knowledgeRequirementIds],
          subjectIds: [...link.subjectIds],
          componentIds: [...link.componentIds],
          evidenceIds: [...link.evidenceIds],
          disposition: "DETECTION_GAP" as const,
          detectionGapReason:
            "RUNTIME_BLOCKED causal link has no typed runtime-native semantic boundary.",
          missingCapability:
            "Classify the irreducible runtime semantic before requesting validation.",
        };
      }
      return {
        causalLinkId: link.id,
        scenarioId: link.scenarioId,
        knowledgeRequirementIds: [...link.knowledgeRequirementIds],
        subjectIds: [...link.subjectIds],
        componentIds: [...link.componentIds],
        evidenceIds: [...link.evidenceIds],
        disposition: "RUNTIME_PROOF_REQUIRED" as const,
        runtimeReason: link.reason,
        narrowRuntimeQuestion: runtimeQuestion,
      };
    }),
    ...detectionGaps.map((link) => {
      const supplied = byId.get(link.id);
      if (supplied) return supplied;
      return {
      causalLinkId: link.id,
      scenarioId: link.scenarioId,
      knowledgeRequirementIds: [...link.knowledgeRequirementIds],
      subjectIds: [...link.subjectIds],
      componentIds: [...link.componentIds],
      evidenceIds: [...link.evidenceIds],
      disposition: "DETECTION_GAP" as const,
      detectionGapReason: link.reason,
      missingCapability:
        "Resolve the missing selected-artifact causal evidence before requesting runtime validation.",
      };
    }),
  ];

  const resolutions: GameplayDefectResolution[] = [
    ...contradicted.map((link) => {
    const supplied = byId.get(link.id);
    if (supplied) return supplied;

    const scenario = graph.scenarios.find(
      (item) => item.id === link.scenarioId,
    );
    const scope = [
      ...new Set([
        ...link.subjectIds,
        ...link.componentIds,
      ]),
    ].sort();

    const impactPathLabels = link.impactPathComponentIds.map((id) => graph.components.find((component) => component.id === id)?.label ?? id);
    const propagatedConsequence = impactPathLabels.length > 0 ? "Dependency impact path: " + impactPathLabels.join(" -> ") + "." : undefined;
    const translationReady =
      scenario !== undefined &&
      link.purpose.trim().length > 0 &&
      link.reason.trim().length > 0 &&
      scope.length > 0 &&
      link.evidenceIds.length > 0;
    const scenarioLinks = linksForScenario(link.scenarioId);
    const blockingCounterProofEvidenceIds = blockingCounterProofInScope(scenarioLinks, link, resolveScope);
    const requiredDimensions = requiredCounterProofDimensions(graph, link, scenario);
    const automaticSearch = buildCounterProofSearch(
      scenarioLinks, link, requiredDimensions, blockingCounterProofEvidenceIds, resolveScope,
    );
    const missingAutomaticDimensions =
      requiredDimensions.filter(
        (dimension) =>
          !automaticSearch.searchedDimensions.includes(
            dimension,
          ),
      );
    const requiredDimensionEvidenceIds = [
      ...new Set(
        automaticSearch.dimensionReceipts
          .filter((receipt) =>
            requiredDimensions.includes(
              receipt.dimension,
            )
          )
          .flatMap((receipt) => receipt.evidenceIds),
      ),
    ].sort();

    return {
      causalLinkId: link.id,
      scenarioId: link.scenarioId,
      ...(link.knowledgeRequirementIds.length === 0
        ? {}
        : {
            knowledgeRequirementIds:
              [...link.knowledgeRequirementIds],
          }),
      subjectIds: [...link.subjectIds],
      componentIds: [...link.componentIds],
      evidenceIds: [
        ...new Set([
          ...link.evidenceIds,
          ...link.impactPathEvidenceIds,
          ...requiredDimensionEvidenceIds,
          ...link.knowledgeRequirementIds.flatMap((id) => {
            const required = uniqueScenarioKnowledgeRequirement(
              graph, id, link.scenarioId,
            );
            return required === undefined ? [] :
              satisfiedScenarioKnowledgeReceipt(graph, required)?.evidenceIds ?? [];
          }),
        ]),
      ].sort(),
      ...(blockingCounterProofEvidenceIds.length > 0
        ? {
            counterProofEvidenceIds:
              blockingCounterProofEvidenceIds,
            counterProofSearch:
              automaticSearch,
            disposition:
              "BLOCKING_COUNTERPROOF" as const,
          }
        : translationReady
        ? missingAutomaticDimensions.length > 0 ||
          !automaticSearch.exhaustiveWithinScope
          ? {
              gameplayTrigger:
                scenario.purpose,
              gameplayConsequence:
                "A required dependency for " +
                scenario.label +
                " is contradicted, but sensitive counter-proof dimensions remain unresolved.",
              expectedOutcome:
                link.purpose,
              actualOutcome:
                link.reason,
              affectedScope:
                scope.join(", "),
              counterProofSearch:
                automaticSearch,
              disposition:
                "COUNTERPROOF_SEARCH_REQUIRED" as const,
            }
          : {
              gameplayTrigger:
                scenario.purpose,
              gameplayConsequence:
                propagatedConsequence ?? ("A required dependency for " + scenario.label + " is contradicted, so the scenario can produce an incorrect or blocked player-visible result."),
              expectedOutcome:
                link.purpose,
              actualOutcome:
                link.reason,
              affectedScope:
                scope.join(", "),
              counterProofSearch:
                automaticSearch,
              disposition:
                "CONFIRMED_DEFECT_READY" as const,
            }
        : {
            disposition:
              "GAMEPLAY_TRANSLATION_REQUIRED" as const,
          }),
    };
  }),
    ...runtimeAndGapResolutions,
  ];

  const idsFor = (
    disposition: GameplayDefectResolutionDisposition,
  ): readonly string[] =>
    resolutions
      .filter((item) => item.disposition === disposition)
      // Keep ambiguous graph identities visible as BLOCKED issues, but
      // never index their proposed confirmation as defect-ready.
      .filter((item) =>
        disposition !== "CONFIRMED_DEFECT_READY" ||
        uniquelyOwnedCausalLink(item.causalLinkId))
      .map((item) => item.causalLinkId)
      .sort();

  const confirmedDefectReadyIds =
    idsFor("CONFIRMED_DEFECT_READY");
  const blockingCounterProofIds =
    idsFor("BLOCKING_COUNTERPROOF");
  const runtimeProofRequiredIds =
    idsFor("RUNTIME_PROOF_REQUIRED");
  const detectionGapIds =
    idsFor("DETECTION_GAP");
  const gameplayTranslationRequiredIds =
    idsFor("GAMEPLAY_TRANSLATION_REQUIRED");
  const counterProofSearchRequiredIds =
    idsFor("COUNTERPROOF_SEARCH_REQUIRED");

  if (gameplayTranslationRequiredIds.length > 0) {
    issues.push(
      "Gameplay translation is incomplete for contradicted causal links: " +
        gameplayTranslationRequiredIds.join(", ") +
        ". This is AI analysis work, not tester validation.",
    );
  }

  if (counterProofSearchRequiredIds.length > 0) {
    issues.push(
      "Blocking counter-proof search is incomplete for contradicted causal links: " +
        counterProofSearchRequiredIds.join(", ") +
        ". Complete the source-side search before report publication.",
    );
  }

  // The resolution inventory includes non-finding runtime and detection-gap
  // obligations. Validate each against its own causal-link owner, not against
  // the CONTRADICTED subset (which would reject every valid gap/runtime item).
  const malformedFinalResolution = resolutions.some((resolution) => {
    const link = graph.causalLinks.find(
      (candidate) => candidate.id === resolution.causalLinkId,
    );
    if (
      link === undefined ||
      link.status === "PROVEN" ||
      (
        resolution.scenarioId !== undefined &&
        resolution.scenarioId !== link.scenarioId
      )
    ) return true;
    if (
      link.status === "DETECTION_GAP" &&
      resolution.disposition !== "DETECTION_GAP"
    ) return true;
    if (
      link.status === "RUNTIME_BLOCKED" &&
      resolution.disposition !== "RUNTIME_PROOF_REQUIRED" &&
      resolution.disposition !== "DETECTION_GAP"
    ) return true;
    const scenario = graph.scenarios.find(
      (item) => item.id === link.scenarioId,
    );
    return validateResolution(
      graph,
      link,
      resolution,
      scenario,
      intent,
      resolveScope,
      linksForScenario,
    ).length > 0;
  });

  // READY means the typed resolution inventory is coherent. It is not
  // proof that separate scenario-closure or publication gates have closed.
  const status =
    gameplayTranslationRequiredIds.length === 0 &&
    counterProofSearchRequiredIds.length === 0 &&
    !malformedFinalResolution &&
    issues.length === 0
      ? "READY_FOR_PROPOSED_BUG_SET" as const
      : "BLOCKED" as const;

  return {
    status,
    contradictedCausalLinkIds: contradicted.map((link) => link.id),
    resolutions,
    confirmedDefectReadyIds,
    blockingCounterProofIds,
    runtimeProofRequiredIds,
    detectionGapIds,
    gameplayTranslationRequiredIds,
    counterProofSearchRequiredIds,
    issues: [...new Set(issues)],
  };
}
