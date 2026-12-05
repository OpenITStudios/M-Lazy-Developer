import {
  classifyGameplayIssue,
  type GameplayIssueFailureDomain,
} from "../../diagnostic-reasoning/src/index.js";
import {
  automaticCounterProofSearch,
  assessCurrentCounterProofSearch,
  familyCounterProofDimensionsForCriterion,
  type GameplayDefectResolution,
  type FamilyProofCriterionReceipt,
} from "./inspection/gameplay-defect-resolution.js";
import {
  prepareGameplayCausalLinkScope,
  uniqueGameplayCausalLinkScope,
  type GameplayScenarioGraph,
} from "./inspection/gameplay-scenario-model.js";
import {
  assessScenarioKnowledgeReceipt,
  prepareScenarioKnowledgeAssessment,
} from "./inspection/gameplay-scenario-knowledge.js";

export interface AuditProofSaturationCriterion {
  readonly id: string;
  readonly description: string;
  readonly satisfied: boolean;
  readonly evidenceIds: readonly string[];
}

export interface AuditProofSaturationAssessment {
  readonly policy: "minimum-sufficient-proof";
  readonly causalLinkId: string;
  readonly failureDomain: GameplayIssueFailureDomain;
  readonly universalCriteria:
    readonly AuditProofSaturationCriterion[];
  readonly familyCriteria: readonly AuditProofSaturationCriterion[];
  readonly saturated: boolean;
  readonly missingUniversalCriteriaIds: readonly string[];
  readonly missingFamilyCriteriaIds: readonly string[];
  readonly stopRule: string;
}

const FAMILY_CRITERIA: Readonly<
  Record<
    GameplayIssueFailureDomain,
    readonly { readonly id: string; readonly description: string }[]
  >
> = {
  "progression-wave-objective": [
    { id: "completion-dependency-grounded", description: "Completion dependency is grounded." },
    { id: "failing-path-reachable", description: "The failing/incorrect mutation or missing accounting path is reachable." },
    { id: "reconciliation-exhausted", description: "No alternate reconciliation path repairs progression before player impact." },
  ],
  "arena-multi-arena": [
    { id: "arena-contract-grounded", description: "Arena ownership/capacity contract is grounded." },
    { id: "concurrent-violation-reachable", description: "The violating shared/global/capacity path is reachable under concurrent use." },
    { id: "arena-counterproof-exhausted", description: "Isolation/admission/cleanup counter-proof is exhausted." },
  ],
  "inventory-economy": [
    { id: "item-scope-grounded", description: "Item/currency identity and player/run scope are grounded." },
    { id: "competing-writer-reachable", description: "Competing grant/restore/consume path reachability is grounded." },
    { id: "idempotency-exclusion-exhausted", description: "Mutual exclusion/idempotency/generation counter-proof is exhausted." },
  ],
  "temporal-async": [
    { id: "deferred-work-grounded", description: "Deferred work and eventual mutation are grounded." },
    { id: "owner-change-reachable", description: "Owner/session/arena/phase can change before commit." },
    { id: "commit-revalidation-missing", description: "Commit-time cancellation/generation revalidation is absent or contradicted." },
  ],
  "chunk-simulation": [
    { id: "simulation-dependency-grounded", description: "Gameplay-critical simulation dependency is grounded." },
    { id: "residency-requirement-grounded", description: "Simulation ownership/readiness requirement is grounded." },
    { id: "platform-constraint-bound", description: "Applicable platform/resource constraint and missing/insufficient ownership are grounded." },
  ],
  "persistence-recovery": [
    { id: "persisted-scope-grounded", description: "Persisted state identity, scope, and intended lifetime are grounded." },
    { id: "recovery-path-reachable", description: "Recovery/reset path is reachable." },
    { id: "restore-outcome-derived", description: "Missing/stale/duplicate restore outcome follows from the grounded lifecycle." },
  ],
  "state-ownership": [
    { id: "state-owner-grounded", description: "Material state owner and writers are grounded." },
    { id: "conflict-path-reachable", description: "Conflicting/missing reset or exit path is reachable." },
    { id: "ownership-counterproof-exhausted", description: "No guard/ownership rule makes the wrong state unreachable." },
  ],
  "entity-ai-combat": [
    { id: "actor-contract-grounded", description: "Actor/combat lifecycle contract is grounded." },
    { id: "actor-failure-reachable", description: "Failing spawn/navigation/hurt/death/revive path is reachable." },
    { id: "actor-player-impact-grounded", description: "Player-visible gameplay dependency on that actor/lifecycle is grounded." },
  ],
  "world-structure-mutation": [
    { id: "mutation-contract-grounded", description: "World/structure mutation contract and target scope are grounded." },
    { id: "mutation-failure-reachable", description: "Incorrect ordering/residue/leakage path is reachable." },
    { id: "cleanup-containment-missing", description: "Required cleanup/replacement/spatial containment is absent or contradicted." },
  ],
  "boundary-capacity": [
    { id: "boundary-grounded", description: "The intended/visible boundary is grounded." },
    { id: "effective-limit-grounded", description: "The effective implementation/platform limit is grounded." },
    { id: "boundary-contradiction-derived", description: "Below/at/above-boundary behavior yields a deterministic contradiction." },
  ],
  "player-lifecycle": [
    { id: "lifecycle-owner-grounded", description: "Lifecycle transition and owning player/session state are grounded." },
    { id: "invalid-transition-reachable", description: "The invalid join/leave/death/reconnect/recovery path is reachable." },
    { id: "recovery-counterproof-exhausted", description: "A valid recovery/reset alternative does not block the wrong state." },
  ],
  "ui-feedback-information": [
    { id: "presented-information-grounded", description: "Player-facing information is grounded." },
    { id: "actual-state-grounded", description: "Actual gameplay state/capability is independently grounded." },
    { id: "same-condition-mismatch-reachable", description: "The mismatch is reachable in the same player-facing condition." },
  ],
  "platform-performance": [
    { id: "platform-constraint-grounded", description: "Exact selected-version platform constraint is grounded." },
    { id: "gameplay-dependency-affected", description: "A required gameplay dependency is affected by that constraint." },
    { id: "player-degradation-derived", description: "The resulting player-visible degradation/limit is deterministically derived." },
  ],
};

function nonEmpty(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Evidence of a causal contradiction belongs to the exact causal link.
 * Overlapping subject/component membership is only discovery context; it
 * cannot make another link's source observations proof of this contradiction.
 */
function causalSourceEvidenceIds(
  link: GameplayScenarioGraph["causalLinks"][number],
  impactEvidenceIds: readonly string[],
): readonly string[] {
  // Raw dimensionEvidence is a typed claim, not an independent source
  // authority. Counterproof must first bind its witness to the exact link
  // and scope; only admitted canonical dimension receipts join the report.
  return [...new Set([
    ...link.evidenceIds,
    ...impactEvidenceIds,
  ])].filter(nonEmpty).sort();
}

/** Compiler-owned impact paths are usable only within the current scenario.
 * An invalid path cannot contribute evidence or satisfy impact criteria;
 * independently bound contradiction evidence remains available. */
function scopedImpactEvidenceIds(
  graph: GameplayScenarioGraph,
  owned: NonNullable<ReturnType<typeof uniqueGameplayCausalLinkScope>>,
): readonly string[] {
  const { link, scenario } = owned;
  if (link.impactPathComponentIds.length === 0 ||
      link.impactPathEvidenceIds.length === 0 ||
      link.impactPathComponentIds.some(id =>
        !scenario.componentIds.includes(id) ||
        !graph.components.some(component => component.id === id))) return [];
  return link.impactPathEvidenceIds.filter(nonEmpty);
}

/** Resolve each exact link-owned Knowledge ID once. No supplied resolution
 * or caller-provided receipt can enlarge this scope.
 */
function assessLinkKnowledge(
  graph: GameplayScenarioGraph,
  link: GameplayScenarioGraph["causalLinks"][number] | undefined,
  assess: ReturnType<typeof prepareScenarioKnowledgeAssessment>["assess"] =
    (id, scenarioId) => assessScenarioKnowledgeReceipt(graph, id, scenarioId),
) {
  const ids = [...new Set(link?.knowledgeRequirementIds ?? [])].sort();
  const assessments = ids.flatMap(id => {
    const assessment = assess(id, link?.scenarioId ?? "");
    return assessment === undefined ? [] : [assessment];
  });
  const satisfied = assessments.flatMap(({ requirement, satisfiedReceipt }) =>
    satisfiedReceipt === undefined ? [] : [{ requirement, receipt: satisfiedReceipt }]);
  const satisfiedIds = new Set(satisfied.map(item => item.requirement.id));
  return {
    requirements: assessments.map(item => item.requirement),
    satisfied,
    missingIds: ids.filter(id => !satisfiedIds.has(id)),
  };
}

function sourceEvidenceForOwnedLink(
  graph: GameplayScenarioGraph,
  owned: NonNullable<ReturnType<typeof uniqueGameplayCausalLinkScope>>,
  knowledge: ReturnType<typeof assessLinkKnowledge>,
  impactEvidenceIds = scopedImpactEvidenceIds(graph, owned),
  searched = automaticCounterProofSearch(graph, owned.link, owned.scenario),
) {
  const { link } = owned;
  return {
    ...owned,
    counterProofSearch: searched,
    evidenceIds: [...new Set([
      ...causalSourceEvidenceIds(link, impactEvidenceIds),
      ...searched.dimensionReceipts.flatMap(receipt => receipt.evidenceIds),
      ...knowledge.satisfied.flatMap(item => item.receipt.evidenceIds),
    ])].filter(nonEmpty).sort(),
  };
}

/** One fresh scoped source assessment for evidence and task navigation.
 * No caller-supplied search receipt or cached graph result is accepted.
 */
export function sourceBoundAuditEvidence(
  graph: GameplayScenarioGraph,
  causalLinkId: string,
) {
  const owned = uniqueGameplayCausalLinkScope(graph, causalLinkId);
  return owned === undefined ? undefined :
    sourceEvidenceForOwnedLink(graph, owned, assessLinkKnowledge(graph, owned.link));
}

/** One immutable graph per packet batch. Prepare the existing collision-safe
 * lookups only when requested; never retain a prior graph or search receipt. */
export function prepareSourceBoundAuditEvidence(graph: GameplayScenarioGraph) {
  let scope: ReturnType<typeof prepareGameplayCausalLinkScope> | undefined;
  let knowledge: ReturnType<typeof prepareScenarioKnowledgeAssessment> | undefined;
  const assessKnowledge = (id: string, scenarioId: string) =>
    (knowledge ??= prepareScenarioKnowledgeAssessment(graph)).assess(id, scenarioId);
  return {
    assessKnowledge,
    forLink: (id: string) => {
      const owned = (scope ??= prepareGameplayCausalLinkScope(graph))(id);
      return owned === undefined ? undefined : sourceEvidenceForOwnedLink(
        graph, owned, assessLinkKnowledge(graph, owned.link, assessKnowledge),
      );
    },
  };
}

export function sourceBoundAuditEvidenceIds(
  graph: GameplayScenarioGraph,
  causalLinkId: string,
): readonly string[] {
  return sourceBoundAuditEvidence(graph, causalLinkId)?.evidenceIds ?? [];
}

export function proofSaturationFamilyCriteria(
  domain: GameplayIssueFailureDomain,
): readonly string[] {
  return FAMILY_CRITERIA[domain].map((item) => item.description);
}

// A causal contradiction is not by itself proof that the player-facing
// outcome is reachable. These family criteria require the link's own
// independently traced impact path, not just a scoped evidence ID.
const IMPACT_PATH_CRITERIA = new Set([
  "actor-player-impact-grounded",
  "gameplay-dependency-affected",
  "player-degradation-derived",
]);

function derivedFamilyCriterionEvidence(input: {
  criterionId: string;
  link: GameplayScenarioGraph["causalLinks"][number] | undefined;
  resolution: GameplayDefectResolution;
  knowledgeEvidenceByDomain: ReadonlyMap<string, readonly string[]>;
  impactEvidence: readonly string[];
}): readonly string[] {
  const { criterionId, link, resolution, knowledgeEvidenceByDomain, impactEvidence } = input;
  if (link === undefined || link.status !== "CONTRADICTED") return [];

  // Only the contradiction owner, not an externally supplied resolution or
  // loosely related scenario neighbor, can supply family source evidence.
  const contradictionEvidence = [
    ...new Set(link.evidenceIds),
  ].filter(Boolean);
  const familyCounterproofDimensions =
    familyCounterProofDimensionsForCriterion(criterionId);
  const searchedDimensions =
    resolution.counterProofSearch?.searchedDimensions ?? [];
  if (familyCounterproofDimensions.length > 0) {
    // A family claim such as reconciliation-exhausted cannot be established
    // by the subset that happened to be searched. Every declared family
    // dimension needs one exhaustive receipt from the current source graph.
    if (!familyCounterproofDimensions.every((dimension) =>
      searchedDimensions.includes(dimension as any)
    )) return [];
    const receipts =
      resolution.counterProofSearch?.dimensionReceipts ?? [];
    const matched = familyCounterproofDimensions.map((dimension) =>
      receipts.filter((receipt) =>
        receipt.dimension === dimension &&
        receipt.exhaustiveWithinScope === true &&
        receipt.evidenceIds.length > 0
      )
    );
    if (matched.some((records) => records.length !== 1)) return [];
    return [...new Set(matched.flatMap((records) =>
      records[0]?.evidenceIds ?? []
    ))].sort();
  }
  if (
    criterionId === "commit-revalidation-missing" ||
    criterionId === "cleanup-containment-missing" ||
    criterionId === "restore-outcome-derived"
  ) {
    // Presence of a guard, cleanup or owner witness proves the positive
    // observation, not that revalidation/containment/recovery is missing.
    // These negative-outcome criteria require an independently grounded
    // explicit family receipt from the contradicted causal owner.
    return [];
  }
  if (IMPACT_PATH_CRITERIA.has(criterionId)) {
    return impactEvidence;
  }
  if (criterionId.includes("platform-constraint")) {
    return knowledgeEvidenceByDomain.get("platform-constraints") ?? [];
  }
  if (criterionId.includes("residency-requirement")) {
    return knowledgeEvidenceByDomain.get("chunk-simulation") ?? [];
  }
  if (criterionId.includes("reachable")) {
    // CONTRADICTED does not prove that the failing action can be reached.
    // A reachability claim needs a separate, exact-source family receipt;
    // its evidence must be attached to this causal link, not a neighbor.
    return [];
  }
  if (
    criterionId.includes("grounded") &&
    !criterionId.includes("platform") &&
    !criterionId.includes("residency")
  ) {
    return contradictionEvidence;
  }
  return [];
}

export function assessReadyResolutionSaturation(
  graph: GameplayScenarioGraph,
  resolution: GameplayDefectResolution,
): AuditProofSaturationAssessment {
  return assessReadyResolutionProof(graph, resolution).saturation;
}

/** One current-graph assessment for PROVE and its immediate REPORT consumer.
 * The standalone saturation API retains its original result shape. No
 * external receipt can replace the source assessment used in this call.
 */
export function assessReadyResolutionProof(
  graph: GameplayScenarioGraph,
  resolution: GameplayDefectResolution,
): {
  readonly saturation: AuditProofSaturationAssessment;
  readonly source: ReturnType<typeof sourceBoundAuditEvidence>;
} {
  const owned = uniqueGameplayCausalLinkScope(
    graph, resolution.causalLinkId,
  );
  const link = owned?.link;
  const scenario = owned?.scenario;

  // The causal link, not a supplied resolution, owns required knowledge.
  // Every exact scenario requirement must have one matching satisfied receipt;
  // a source contradiction/family proof cannot replace missing RIG knowledge.
  const knowledge = assessLinkKnowledge(graph, link);
  const { requirements: scopedRequirements, satisfied: satisfiedKnowledge,
    missingIds: missingKnowledgeRequirementIds } = knowledge;
  const impactEvidence = owned === undefined ? [] : scopedImpactEvidenceIds(graph, owned);
  const counterProof = owned === undefined ? undefined :
    assessCurrentCounterProofSearch(graph, owned.link, owned.scenario, resolution.counterProofSearch);
  const source = owned === undefined || counterProof === undefined ? undefined :
    sourceEvidenceForOwnedLink(graph, owned, knowledge, impactEvidence, counterProof.current);
  const knownEvidenceIds = new Set(source?.evidenceIds ?? []);
  const contradictionEvidenceIds = link?.evidenceIds.filter(nonEmpty) ?? [];
  const evidenceIds = [
    ...new Set([
      ...(link?.evidenceIds ?? []),
      ...(resolution.evidenceIds ?? []),
      ...(resolution.counterProofSearch?.evidenceIds ?? []),
      ...impactEvidence,
      ...satisfiedKnowledge.flatMap((item) => item.receipt.evidenceIds),
    ]),
  ].filter((id) => knownEvidenceIds.has(id)).sort();
  const knowledgeEvidenceByDomain = new Map<string, string[]>();
  for (const { requirement, receipt } of satisfiedKnowledge) {
    knowledgeEvidenceByDomain.set(requirement.domain, [
      ...new Set([
        ...(knowledgeEvidenceByDomain.get(requirement.domain) ?? []),
        ...receipt.evidenceIds,
      ]),
    ].sort());
  }

  // Graph ownership alone selects the failure family. An externally supplied
  // resolution cannot add a foreign component to change the proof policy.
  const componentIds = [...new Set(link?.componentIds ?? [])].sort();

  // Ambiguous Knowledge IDs must not choose an arbitrary domain for proof
  // family selection; source-valid scoped requirements remain navigable.
  const knowledgeDomains =
    scopedRequirements.map((item) => item.domain);
  const classification = classifyGameplayIssue({
    gameplayStage:
      scenario?.gameplayStage ?? "ACTIVE_GAMEPLAY",
    scenarioLabel:
      scenario?.label ?? resolution.scenarioId ?? "unknown",
    componentIds,
    knowledgeDomains,
  });

  const counterProofIds =
    resolution.counterProofSearch?.evidenceIds ?? [];
  const counterProofEvidenceBound =
    counterProofIds.length > 0 &&
    counterProofIds.every((id) => knownEvidenceIds.has(id));
  // The counterproof owner compares the submitted receipt against the same
  // fresh search used for evidence selection, including exact-target blockers.
  const counterProofCleared =
    counterProof?.grounded === true && counterProofEvidenceBound;

  const familyReceipt =
    resolution.familyProof;
  const familyReceiptSchemaValid = familyReceipt === undefined ||
    (familyReceipt.schemaVersion === 1 &&
      familyReceipt.policy === "family-proof-receipt" &&
      familyReceipt.failureDomain === classification.failureDomain &&
      familyReceipt.criteria.every((item) =>
        FAMILY_CRITERIA[classification.failureDomain]
          .some((criterion) => criterion.id === item.id)
      ) &&
      new Set(familyReceipt.criteria.map((item) => item.id)).size ===
        familyReceipt.criteria.length);
  const universalCriteria:
    AuditProofSaturationCriterion[] = [
      {
        id: "scenario-grounded",
        description:
          "Finding is attached to its exact current gameplay scenario with selected-artifact components.",
        satisfied:
          scenario !== undefined &&
          resolution.scenarioId === scenario.id &&
          scenario.componentIds.length > 0,
        evidenceIds,
      },
      {
        id: "contradiction-grounded",
        description:
          "Confirmed-defect disposition and contradictory actual behavior are grounded.",
        satisfied:
          resolution.disposition === "CONFIRMED_DEFECT_READY" &&
          link?.status === "CONTRADICTED" &&
          nonEmpty(link.purpose) &&
          nonEmpty(link.reason),
        evidenceIds,
      },
      {
        id: "player-impact-translated",
        description:
          "Trigger and player-visible gameplay consequence are explicit.",
        satisfied:
          nonEmpty(resolution.gameplayTrigger) &&
          nonEmpty(resolution.gameplayConsequence),
        evidenceIds,
      },
      {
        id: "expected-actual-bound",
        description:
          "Expected and actual outcomes are explicitly bound.",
        satisfied:
          nonEmpty(resolution.expectedOutcome) &&
          nonEmpty(resolution.actualOutcome),
        evidenceIds,
      },
      {
        id: "scope-bound",
        description:
          "Affected gameplay/source scope is explicit.",
        satisfied:
          nonEmpty(resolution.affectedScope),
        evidenceIds,
      },
      {
        id: "evidence-bound",
        description:
          "The exact contradicted causal link carries source evidence for its own failure.",
        satisfied: contradictionEvidenceIds.length > 0,
        evidenceIds: contradictionEvidenceIds,
      },
      {
        id: "required-knowledge-satisfied",
        description:
          "Every knowledge requirement owned by the causal link has a matching, satisfied scenario receipt.",
        satisfied: missingKnowledgeRequirementIds.length === 0,
        evidenceIds: satisfiedKnowledge.flatMap((item) =>
          item.receipt.evidenceIds),
      },
      {
        id: "counter-proof-cleared",
        description:
          "Bounded counter-proof search is exhaustive in scope and found no blocking proof.",
        satisfied: counterProofCleared,
        evidenceIds: counterProofIds.filter((id) =>
          knownEvidenceIds.has(id)),
      },
      {
        id: "family-proof-receipt-valid",
        description:
          "Optional family proof has supported schema, owned criteria and no duplicate criterion identities.",
        satisfied: familyReceiptSchemaValid,
        evidenceIds: [],
      },
    ];

  const familyReceiptById = new Map(
    (familyReceiptSchemaValid ? familyReceipt?.criteria ?? [] : [])
      .map((item) => [item.id, item]),
  );
  const familyCriteria =
    FAMILY_CRITERIA[
      classification.failureDomain
    ].map((criterion) => {
      const receipt =
        familyReceipt?.failureDomain ===
          classification.failureDomain
          ? familyReceiptById.get(criterion.id)
          : undefined;
      // Explicit family evidence must match the proof dimension it closes:
      // platform/runtime knowledge is matched to its RIG receipt; player
      // impact requires this causal link's own traced impact-path evidence.
      // A contradiction elsewhere in the same scenario is not impact proof.
      const requiredKnowledgeDomain = criterion.id.includes("platform-constraint")
        ? "platform-constraints"
        : criterion.id.includes("residency-requirement")
          ? "chunk-simulation"
          : undefined;
      const counterproofFamilyDimensions =
        familyCounterProofDimensionsForCriterion(criterion.id);
      const familyCounterproofReceipts =
        resolution.counterProofSearch?.dimensionReceipts ?? [];
      const familyCounterproofEvidence = counterProofCleared &&
        counterproofFamilyDimensions.length > 0 &&
        counterproofFamilyDimensions.every((dimension) =>
          familyCounterproofReceipts.some((item) =>
            item.dimension === dimension &&
            item.exhaustiveWithinScope &&
            item.evidenceIds.length > 0
          )
        )
        ? familyCounterproofReceipts
          .filter((item) => counterproofFamilyDimensions.includes(item.dimension))
          .flatMap((item) => item.evidenceIds)
        : [];
      // Negative claims and direct reachable/grounded claims must not take
      // arbitrary evidence from other links in the same scenario.
      const sourceSpecificFamilyClaim =
        criterion.id === "commit-revalidation-missing" ||
        criterion.id === "cleanup-containment-missing" ||
        criterion.id === "restore-outcome-derived" ||
        criterion.id.includes("reachable") ||
        criterion.id.includes("grounded");
      const allowedCriterionEvidenceIds =
        IMPACT_PATH_CRITERIA.has(criterion.id)
          ? new Set(impactEvidence)
          : counterproofFamilyDimensions.length > 0
            ? new Set(familyCounterproofEvidence)
            : requiredKnowledgeDomain !== undefined
              ? new Set(knowledgeEvidenceByDomain.get(requiredKnowledgeDomain) ?? [])
              : sourceSpecificFamilyClaim
                ? new Set(link?.evidenceIds ?? [])
                : undefined;
      const explicitEvidence =
        receipt?.satisfied === true &&
        receipt.evidenceIds.length > 0 &&
        receipt.evidenceIds.every((id) =>
          knownEvidenceIds.has(id) &&
          (allowedCriterionEvidenceIds === undefined ||
            allowedCriterionEvidenceIds.has(id))
        )
          ? [...receipt.evidenceIds]
          : [];
      const derivedEvidence =
        explicitEvidence.length > 0
          ? []
          : derivedFamilyCriterionEvidence({
              criterionId: criterion.id,
              link,
              resolution,
              knowledgeEvidenceByDomain,
              impactEvidence,
            }).filter((id) =>
              knownEvidenceIds.has(id) &&
              (allowedCriterionEvidenceIds === undefined ||
                allowedCriterionEvidenceIds.has(id))
            );
      const criterionEvidence = [
        ...new Set([
          ...explicitEvidence,
          ...derivedEvidence,
        ]),
      ].sort();
      return {
        id: criterion.id,
        description: criterion.description,
        satisfied: criterionEvidence.length > 0,
        evidenceIds: criterionEvidence,
      };
    });

  const missingUniversalCriteriaIds = universalCriteria
    .filter((item) => !item.satisfied)
    .map((item) => item.id)
    .sort();
  const missingFamilyCriteriaIds =
    familyCriteria
      .filter((item) => !item.satisfied)
      .map((item) => item.id)
      .sort();

  const saturation: AuditProofSaturationAssessment = {
    policy: "minimum-sufficient-proof",
    causalLinkId: resolution.causalLinkId,
    failureDomain:
      classification.failureDomain,
    universalCriteria,
    familyCriteria,
    saturated:
      missingUniversalCriteriaIds.length === 0 &&
      missingFamilyCriteriaIds.length === 0,
    missingUniversalCriteriaIds,
    missingFamilyCriteriaIds,
    stopRule:
      missingUniversalCriteriaIds.length === 0 &&
      missingFamilyCriteriaIds.length === 0
        ? "Universal and family-specific proof are saturated. Stop searching; runtime manifestation is unnecessary unless a separate irreducible runtime claim exists."
        : "Continue only on missing universal/family proof criteria. Do not broaden search into already-satisfied dimensions.",
  };
  return { saturation, source };
}


/**
 * Admit one incremental family-proof reply for a confirmation-ready causal
 * link. The existing audit revision, task, and exact graph scope must already
 * have been checked by the caller. This is NOT an evidence source: PROVE must
 * find the submitted criterion's witness in the canonical current graph.
 *
 * Only previously unsatisfied family criteria can be updated. Source-bound
 * confirmed claims and canonical counter-proof receipts are preserved, never
 * replaced by a short model reply. Return a full existing resolution so the
 * regular resolveSelectedMapAudit / Proof Saturation path decides the result.
 */
export function mergePendingFamilyProof(
  graph: GameplayScenarioGraph,
  previous: GameplayDefectResolution,
  update: GameplayDefectResolution,
): GameplayDefectResolution {
  const owned = uniqueGameplayCausalLinkScope(graph, previous.causalLinkId);
  const receipt = update.familyProof;
  if (owned === undefined ||
      owned.link.status !== "CONTRADICTED" ||
      previous.scenarioId !== owned.scenario.id ||
      previous.disposition !== "CONFIRMED_DEFECT_READY" ||
      update.causalLinkId !== previous.causalLinkId ||
      update.disposition !== "CONFIRMED_DEFECT_READY" ||
      (update.scenarioId !== undefined &&
       update.scenarioId !== owned.scenario.id) ||
      receipt === undefined) {
    throw new Error(
      "Incremental family proof requires one current, confirmation-ready " +
      "causal link and its matching selected-map scenario.",
    );
  }

  const before = assessReadyResolutionSaturation(graph, previous);
  const existing = previous.familyProof;
  if (before.missingUniversalCriteriaIds.includes("family-proof-receipt-valid") ||
      receipt.schemaVersion !== 1 ||
      receipt.policy !== "family-proof-receipt" ||
      receipt.failureDomain !== before.failureDomain ||
      (existing !== undefined &&
        (existing.schemaVersion !== 1 ||
         existing.policy !== "family-proof-receipt" ||
         existing.failureDomain !== before.failureDomain)) ||
      !Array.isArray(receipt.criteria) ||
      receipt.criteria.length === 0 ||
      receipt.criteria.some(item =>
        item === null ||
        typeof item !== "object" ||
        typeof item.id !== "string" ||
        !Array.isArray(item.evidenceIds))) {
    throw new Error(
      "Incremental family proof has no valid current-domain proof receipt.",
    );
  }

  const pending = new Set(before.missingFamilyCriteriaIds);
  const seen = new Set<string>();
  for (const item of receipt.criteria) {
    if (!pending.has(item.id) || seen.has(item.id)) {
      throw new Error(
        "Incremental family proof may update only unique, still-missing " +
        "criterion IDs for this causal link: " + item.id,
      );
    }
    seen.add(item.id);
  }

  const additions = new Map<string, FamilyProofCriterionReceipt>(
    receipt.criteria.map(item => [item.id, item]),
  );
  const retained = (existing?.criteria ?? [])
    .filter(item => !additions.has(item.id));
  const merged: GameplayDefectResolution = {
    ...previous,
    familyProof: {
      schemaVersion: 1,
      policy: "family-proof-receipt",
      failureDomain: before.failureDomain,
      criteria: [...retained, ...receipt.criteria]
        .sort((a, b) => a.id.localeCompare(b.id)),
    },
  };

  // The same current source graph independently rechecks allowed evidence,
  // family-specific semantics, counter-proof, and all previously proven work.
  // An AI assertion without a decisive witness makes no progress and cannot
  // be persisted as if it closed a proof obligation.
  const after = assessReadyResolutionSaturation(graph, merged);
  const gained = receipt.criteria.some(item =>
    after.familyCriteria.some(criterion =>
      criterion.id === item.id && criterion.satisfied));
  const lost = [
    ...before.universalCriteria.filter(item => item.satisfied),
    ...before.familyCriteria.filter(item => item.satisfied),
  ].some(item =>
    ![...after.universalCriteria, ...after.familyCriteria]
      .some(next => next.id === item.id && next.satisfied));
  if (!gained ||
      lost ||
      after.missingUniversalCriteriaIds.includes("family-proof-receipt-valid")) {
    throw new Error(
      "Incremental family proof adds no admissible missing criterion or " +
      "would invalidate already established proof for this source scope.",
    );
  }

  return merged;
}
