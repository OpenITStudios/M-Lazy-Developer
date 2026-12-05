import {
  uniqueGameplayCausalLinkScope,
  type GameplayScenarioGraph,
} from "./inspection/gameplay-scenario-model.js";
import {
  uniqueScenarioKnowledgeRequirement,
} from "./inspection/gameplay-scenario-knowledge.js";
import {
  blockingCounterProofFor,
  capabilityDeliveryMatchesScope,
  requiredCounterProofDimensions,
  type CounterProofSearchDimension,
  type GameplayDefectResolutionGate,
} from "./inspection/gameplay-defect-resolution.js";
import {
  classifyGameplayIssue,
  type GameplayCapabilityDeliveryAssessment,
  type GameplayReportIssueType,
  type GameplayIssueFailureDomain,
  type GameplayIssueFlowStage,
} from "../../diagnostic-reasoning/src/index.js";

export type AuditIssueStatus =
  | "PROVEN"
  | "NEED_VALIDATION";

interface AuditIssueProjectionBase {
  readonly status: AuditIssueStatus;
  readonly issueType: GameplayReportIssueType;
  readonly failureDomain: GameplayIssueFailureDomain;
  readonly contributingDomains:
    readonly GameplayIssueFailureDomain[];
  readonly gameplayFlow: GameplayIssueFlowStage;
  readonly informationMismatch: boolean;
  readonly playerFacingEvidenceIds: readonly string[];
  readonly causalLinkId: string;
  readonly scenarioId: string;
  readonly gameplayStage: string;
  readonly scenarioLabel: string;
  readonly gameplayTrigger: string;
  readonly gameplayConsequence: string;
  readonly expectedOutcome: string;
  readonly actualOutcome: string;
  readonly affectedScope: string;
  readonly subjectIds: readonly string[];
  readonly componentIds: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly knowledgeRequirementIds?: readonly string[];
}

export interface ReadyAuditIssueProjection
  extends AuditIssueProjectionBase {
  readonly status: "PROVEN";
}

export interface NeedValidationAuditIssueProjection
  extends AuditIssueProjectionBase {
  readonly status: "NEED_VALIDATION";
  readonly validationReason: string;
  readonly missingProof: string;
  readonly validationTest: string;
  /** Exact unsatisfied criteria from the canonical saturation owner.
   * Missing proof remains missing; this is an investigation index only.
   */
  readonly missingProofCriteria?: readonly {
    readonly id: string;
    readonly description: string;
    readonly scope: "universal" | "family";
  }[];
  /** Only canonical graph-scope counter-proof dimensions still without an
   * exhaustive source-bound witness; never runtime or missing-bug proof.
   */
  readonly missingCounterProofDimensions?: readonly CounterProofSearchDimension[];
  readonly proofNavigation?: import("./map-audit-proof-navigation.js").AuditProofNavigation;
  /**
   * Stable consolidation key. Multiple unresolved findings with the same key
   * should be exercised by one targeted test rather than repeated manually.
   */
  readonly validationGroupKey: string;
}

export type AuditIssueProjection =
  | ReadyAuditIssueProjection
  | NeedValidationAuditIssueProjection;

import {
  assessReadyResolutionProof,
  sourceBoundAuditEvidence,
} from "./map-audit-proof-saturation.js";

export function relatedCapabilityDelivery(
  scenarioLabel: string,
  subjectIds: readonly string[],
  componentIds: readonly string[],
  capabilityDelivery:
    readonly GameplayCapabilityDeliveryAssessment[],
): readonly GameplayCapabilityDeliveryAssessment[] {
  return capabilityDelivery.filter(item =>
    (item.status === "DEGRADED" || item.status === "MISSING") &&
    capabilityDeliveryMatchesScope(
      item.subjectId,
      scenarioLabel,
      subjectIds,
      componentIds,
    )
  );
}

export function issueTypeFor(
  scenarioLabel: string,
  subjectIds: readonly string[],
  componentIds: readonly string[],
  capabilityDelivery:
    readonly GameplayCapabilityDeliveryAssessment[],
): GameplayReportIssueType {
  const related = relatedCapabilityDelivery(
    scenarioLabel,
    subjectIds,
    componentIds,
    capabilityDelivery,
  );

  return related.some(
    (item) =>
      item.issueType ===
      "DESIGN_MISMATCH",
  )
    ? "DESIGN_MISMATCH"
    : "BUG";
}

const GAMEPLAY_FLOW_ORDER: Readonly<
  Record<GameplayIssueFlowStage, number>
> = {
  ENTRY_JOIN: 0,
  READY_START: 1,
  SETUP: 2,
  ACTIVE_GAMEPLAY: 3,
  PROGRESSION: 4,
  TERMINAL: 5,
  CLEANUP_REPLAY: 6,
  RECOVERY: 7,
};

function nonEmpty(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function projectionContext(
  graph: GameplayScenarioGraph,
  causalLinkId: string,
  capabilityDelivery:
    readonly GameplayCapabilityDeliveryAssessment[],
) {
  // A stale gate/confirmation index cannot supply the first matching
  // component, scenario or causal-link owner to the published finding.
  // Use the exact scope used by the canonical PROVE gate.
  const owned = sourceBoundAuditEvidence(graph, causalLinkId);
  return owned === undefined ? undefined :
    projectionContextForSource(graph, owned, capabilityDelivery);
}

// Only this module consumes a freshly derived source assessment; callers
// of projectionContext cannot inject one from a stale revision.
function projectionContextForSource(
  graph: GameplayScenarioGraph,
  owned: NonNullable<ReturnType<typeof sourceBoundAuditEvidence>>,
  capabilityDelivery: readonly GameplayCapabilityDeliveryAssessment[],
) {
  const { link, scenario, counterProofSearch } = owned;

  const subjectIds = [...new Set(link.subjectIds)].sort();
  const componentIds = [...new Set(link.componentIds)].sort();
  // Report taxonomy must not derive its domain from the first matching
  // ID when a Knowledge requirement has foreign or duplicate owners.
  // PROVE uses exactly this unique link-scenario ownership boundary.
  const knowledgeDomains = link.knowledgeRequirementIds.flatMap((id) => {
    const requirement = uniqueScenarioKnowledgeRequirement(
      graph, id, link.scenarioId,
    );
    return requirement === undefined ? [] : [requirement.domain];
  });
  // A shared subject/arena can participate in several independent causal
  // links. Only capability evidence bound to THIS exact link may change
  // BUG vs DESIGN_MISMATCH or assert player-facing information mismatch.
  // Reuse the same canonical proof/source evidence selector that REPORT
  // already uses, rather than taking a neighbor's capability by name.
  const authorizedEvidenceIds = new Set(owned.evidenceIds);
  const relatedDelivery = relatedCapabilityDelivery(
    scenario.label,
    subjectIds,
    componentIds,
    capabilityDelivery,
  ).filter(item =>
    item.evidenceIds.some(id => authorizedEvidenceIds.has(id)));
  const playerFacingEvidenceIds = [
    ...new Set(
      relatedDelivery.flatMap(item =>
        item.playerFacingEvidenceIds.filter(id =>
          authorizedEvidenceIds.has(id))),
    ),
  ].sort();
  const classification =
    classifyGameplayIssue({
      gameplayStage: scenario.gameplayStage,
      scenarioLabel: scenario.label,
      componentIds,
      knowledgeDomains,
    });

  return {
    link,
    scenario,
    subjectIds,
    componentIds,
    knowledgeDomains,
    playerFacingEvidenceIds,
    informationMismatch:
      relatedDelivery.some(item =>
        item.informationMismatch && item.playerFacingEvidenceIds.some(id =>
          authorizedEvidenceIds.has(id))),
    authorizedEvidenceIds,
    counterProofSearch,
    classification,
    issueType: issueTypeFor(
      scenario.label,
      subjectIds,
      componentIds,
      relatedDelivery,
    ),
  };
}

export function sortIssues<T extends AuditIssueProjection>(
  issues: readonly T[],
): readonly T[] {
  return [...issues].sort((a, b) =>
    GAMEPLAY_FLOW_ORDER[a.gameplayFlow] -
      GAMEPLAY_FLOW_ORDER[b.gameplayFlow] ||
    a.failureDomain.localeCompare(
      b.failureDomain,
    ) ||
    a.causalLinkId.localeCompare(
      b.causalLinkId,
    )
  );
}

/** One current-graph projection for both report statuses. The optional
 * filter retains the behavior of the existing status-specific API surfaces.
 * Rejected contradictions and unfinished audit obligations are not findings.
 */
function projectAuditIssues(
  graph: GameplayScenarioGraph,
  gate: GameplayDefectResolutionGate,
  capabilityDelivery: readonly GameplayCapabilityDeliveryAssessment[],
  filter?: AuditIssueStatus,
): readonly AuditIssueProjection[] {
  const confirmed = new Set(gate.confirmedDefectReadyIds);
  const proven: ReadyAuditIssueProjection[] = [];
  const pending: NeedValidationAuditIssueProjection[] = [];
  for (const resolution of gate.resolutions) {
    // Reject the bulk non-reportable work before any graph-wide scan.
    if (!confirmed.has(resolution.causalLinkId) ||
        resolution.disposition !== "CONFIRMED_DEFECT_READY") continue;
    const scope = uniqueGameplayCausalLinkScope(graph, resolution.causalLinkId);
    if (scope?.link.status !== "CONTRADICTED" ||
        resolution.scenarioId !== scope.link.scenarioId) continue;
    // An exact blocker rejects the hypothesis, not just its PROVEN status.
    // The PROVEN-only call already checks this in the canonical saturation.
    if (filter !== "PROVEN" && blockingCounterProofFor(graph, scope.link).length > 0) continue;

    const { saturation, source } = assessReadyResolutionProof(graph, resolution);
    const status = saturation.saturated ? "PROVEN" : "NEED_VALIDATION";
    if (filter !== undefined && status !== filter) continue;
    const isProven = status === "PROVEN";
    if (isProven && !nonEmpty(resolution.scenarioId)) continue;
    const context = source === undefined ? undefined :
      projectionContextForSource(graph, source, capabilityDelivery);
    if (context === undefined) {
      throw new Error((isProven
        ? "CONFIRMED_DEFECT_READY resolution lost its scenario/causal-link owner: "
        : "Confirmation-ready unresolved defect lost its causal-link/scenario owner: ") +
        resolution.causalLinkId + ".");
    }
    const {
      link, scenario, subjectIds, componentIds, playerFacingEvidenceIds,
      informationMismatch, classification, issueType, authorizedEvidenceIds,
    } = context;
    // Preserve the existing raw PROVEN text and trimmed pending text.
    const gameplayTrigger = isProven ? resolution.gameplayTrigger : resolution.gameplayTrigger?.trim();
    const gameplayConsequence = isProven ? resolution.gameplayConsequence : resolution.gameplayConsequence?.trim();
    const expectedOutcome = isProven ? resolution.expectedOutcome : resolution.expectedOutcome?.trim();
    const actualOutcome = isProven ? resolution.actualOutcome : resolution.actualOutcome?.trim();
    const affectedScope = isProven ? resolution.affectedScope : resolution.affectedScope?.trim();
    if (!nonEmpty(gameplayTrigger) || !nonEmpty(gameplayConsequence) ||
        !nonEmpty(expectedOutcome) || !nonEmpty(actualOutcome) || !nonEmpty(affectedScope)) {
      if (isProven) continue;
      throw new Error(
        "CONFIRMED_DEFECT_READY resolution lacks the gameplay translation required for a NEED_VALIDATION finding: " +
          resolution.causalLinkId + ".",
      );
    }
    const common = {
      issueType,
      failureDomain: classification.failureDomain,
      contributingDomains: classification.contributingDomains,
      gameplayFlow: classification.gameplayFlow,
      informationMismatch,
      playerFacingEvidenceIds,
      causalLinkId: resolution.causalLinkId,
      scenarioId: scenario.id,
      gameplayStage: scenario.gameplayStage,
      scenarioLabel: scenario.label,
      gameplayTrigger,
      gameplayConsequence,
      expectedOutcome,
      actualOutcome,
      affectedScope,
      subjectIds,
      componentIds,
      // Conserve the actual canonical proof witnesses even when the supplied
      // resolution did not copy them. Partial Knowledge receipts are still
      // useful evidence, but never upgrade the finding's proof ceiling.
      evidenceIds: [...new Set([
        ...link.evidenceIds,
        ...(resolution.evidenceIds ?? []),
        ...(isProven ? [] : resolution.counterProofSearch?.evidenceIds ?? []),
        ...saturation.universalCriteria.filter(item =>
          item.id === "required-knowledge-satisfied" ||
          (item.id === "counter-proof-cleared" && item.satisfied))
          .flatMap(item => item.evidenceIds),
        ...saturation.familyCriteria.filter(item => item.satisfied)
          .flatMap(item => item.evidenceIds),
      ].filter(id => authorizedEvidenceIds.has(id)))].sort(),
      ...(link.knowledgeRequirementIds.length === 0 ? {} : {
        knowledgeRequirementIds: [...new Set(link.knowledgeRequirementIds)].sort(),
      }),
    };
    if (isProven) {
      proven.push({ status: "PROVEN", ...common });
      continue;
    }

    const missingProofCriteria = [
      ...saturation.universalCriteria.filter(item => !item.satisfied)
        .map(item => ({
          id: item.id, description: item.description,
          scope: "universal" as const,
        })),
      ...saturation.familyCriteria.filter(item => !item.satisfied)
        .map(item => ({
          id: item.id, description: item.description,
          scope: "family" as const,
        })),
    ];
    const missingCriteria = missingProofCriteria.map(item => item.id);
    const counterProofPending = saturation.missingUniversalCriteriaIds
      .includes("counter-proof-cleared");
    // Reuse the fresh graph-owned search already computed during saturation.
    // Neither a submitted receipt nor a previous audit can close these dimensions.
    const currentCounterProof = counterProofPending
      ? context.counterProofSearch
      : undefined;
    const missingCounterProofDimensions = currentCounterProof === undefined
      ? []
      : requiredCounterProofDimensions(graph, link, scenario)
        .filter(dimension => {
          const matched = currentCounterProof.dimensionReceipts.filter(item =>
            item.dimension === dimension
          );
          const witness = matched[0];
          return matched.length !== 1 ||
            witness === undefined ||
            witness.exhaustiveWithinScope !== true ||
            witness.evidenceIds.length === 0;
        });
    pending.push({
      status: "NEED_VALIDATION",
      ...common,
      missingProofCriteria,
      ...(missingCounterProofDimensions.length > 0
        ? { missingCounterProofDimensions }
        : {}),
      validationReason: counterProofPending
        ? "A source-grounded contradiction has been translated, but the canonical counter-proof search is incomplete or disputed; a confirmed gameplay defect is not established."
        : "The gameplay contradiction is translated and bounded counter-proof is cleared, but minimum sufficient proof remains unsatisfied.",
      missingProof:
        missingCriteria.length > 0
          ? "Unsatisfied proof criteria: " +
            missingCriteria.join(", ") +
            "."
          : "Minimum sufficient proof remains incomplete.",
      validationTest: counterProofPending
        ? "Resolve the canonical source-scoped counter-proof for '" +
          scenario.label + "'." +
          (missingCounterProofDimensions.length > 0
            ? " Collect exact, exhaustive source witnesses for missing dimension(s): " +
              missingCounterProofDimensions.join(", ") + "."
            : " Canonical dimension witnesses exist, but the current proof receipt is incomplete, disputed or stale; reconcile it against the source graph.") +
          " Then resolve only the remaining missing criteria: " +
          missingCriteria.filter(id => id !== "counter-proof-cleared").join(", ") +
          ". Never treat an unverified guard as cleared."
        : "Resolve only the unsatisfied proof criteria for '" +
          scenario.label + "': " + missingCriteria.join(", ") +
          ". Do not request new runtime evidence for already-satisfied dimensions.",
      validationGroupKey:
        scenario.id +
        ":" +
        (
          (link.knowledgeRequirementIds.length
            ? [...new Set(link.knowledgeRequirementIds)].sort().join("+")
            : classification.failureDomain)
        ),
    });
  }
  // Preserve the previous combined view's PROVEN-first stable tie order.
  return sortIssues([...proven, ...pending]);
}

export function projectReadyAuditIssues(
  graph: GameplayScenarioGraph,
  gate: GameplayDefectResolutionGate,
  capabilityDelivery: readonly GameplayCapabilityDeliveryAssessment[] = [],
): readonly ReadyAuditIssueProjection[] {
  return projectAuditIssues(graph, gate, capabilityDelivery, "PROVEN")
    .filter((issue): issue is ReadyAuditIssueProjection => issue.status === "PROVEN");
}

export function projectNeedValidationAuditIssues(
  graph: GameplayScenarioGraph,
  gate: GameplayDefectResolutionGate,
  capabilityDelivery: readonly GameplayCapabilityDeliveryAssessment[] = [],
): readonly NeedValidationAuditIssueProjection[] {
  return projectAuditIssues(graph, gate, capabilityDelivery, "NEED_VALIDATION")
    .filter((issue): issue is NeedValidationAuditIssueProjection => issue.status === "NEED_VALIDATION");
}

export function projectAllAuditIssues(
  graph: GameplayScenarioGraph,
  gate: GameplayDefectResolutionGate,
  capabilityDelivery: readonly GameplayCapabilityDeliveryAssessment[] = [],
): readonly AuditIssueProjection[] {
  return projectAuditIssues(graph, gate, capabilityDelivery);
}
