import type { SemanticIr } from "../../../semantic-ir/src/index.js";
import {
  isCurrentArtifactSourceEvidence,
  uniqueGameplayIntentEvidenceById,
  uniqueGameplayIntentNodesById,
  type GameplayIntentEdge,
  type GameplayIntentModel,
} from "../../../gameplay-intent/src/index.js";
import type { GameplayDiscoveryClosure } from "./gameplay-discovery-closure.js";

export type MandatoryAuditBlock =
  | "TARGET"
  | "DISCOVERY"
  | "UNDERSTAND"
  | "FORMALIZE"
  | "EVALUATE"
  | "PROVE"
  | "REPORT";

/** Complete emitted checkpoint inventory for procedure schema version 1.
 * The producer emits each ID even when its applicability is disproved.
 * Admission consumes this contract; documentation may contain other section IDs.
 */
export const MANDATORY_AUDIT_CHECKPOINT_IDS = [
  "A1", "A2", "A3", "A4", "A5", "A6", "A7",
  "B1", "B2", "B3", "B4", "B5", "B6",
  "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "C9",
  "D1", "D2", "D3", "D4", "E1",
] as const;

export type MandatoryAuditCheckpointStatus =
  | "CLOSED"
  | "PARTIAL"
  | "OPEN"
  | "NOT_APPLICABLE";

export type MandatoryAuditCheckpointReasonCode =
  | "COMPLETE"
  | "NOT_APPLICABLE_PROVEN"
  | "RUNTIME_PROOF_REQUIRED"
  | "DISCOVERY_INCOMPLETE"
  | "SCOPE_INCOMPLETE"
  | "OBLIGATION_INCOMPLETE"
  | "KNOWLEDGE_GAP"
  | "CAPABILITY_GAP"
  | "PROCEDURE_BLOCKED";

export interface MandatoryAuditObligation {
  readonly id: string;
  readonly required: boolean;
  readonly satisfied: boolean;
  readonly evidenceIds: readonly string[];
  readonly reason: string;
}

export interface MandatoryAuditCheckpointReceipt {
  readonly id: string;
  readonly block: MandatoryAuditBlock;
  readonly label: string;
  readonly status: MandatoryAuditCheckpointStatus;
  readonly reasonCode: MandatoryAuditCheckpointReasonCode;
  readonly blocksPublication: boolean;
  readonly obligations: readonly MandatoryAuditObligation[];
  readonly evidenceIds: readonly string[];
  readonly outputIds: readonly string[];
  /** Applicable preset identities for investigation, not source/proof receipts. */
  readonly investigationScenarioIds?: readonly string[];
  readonly reason: string;
}

export interface MandatoryAuditBlockClosure {
  readonly block: MandatoryAuditBlock;
  readonly status: Exclude<
    MandatoryAuditCheckpointStatus,
    "NOT_APPLICABLE"
  >;
  readonly checkpointIds: readonly string[];
  readonly openCheckpointIds: readonly string[];
  readonly partialCheckpointIds: readonly string[];
}

export interface MandatoryAuditStateRecord {
  readonly surfaceId: string;
  readonly surfaceKind: string;
  readonly key: string;
  readonly declaredScope:
    | "player"
    | "entity"
    | "arena"
    | "round"
    | "world"
    | "unknown";
  readonly persistenceScope:
    | "player"
    | "entity"
    | "item"
    | "arena"
    | "session"
    | "world"
    | "unknown";
  readonly lifetime:
    | "round"
    | "match"
    | "player-session"
    | "world"
    | "unknown";
  readonly persistent: boolean;
  readonly staleRisk:
    | "bounded"
    | "possible"
    | "unknown";
  readonly readRegions: readonly string[];
  readonly writeRegions: readonly string[];
  readonly clearRegions: readonly string[];
  readonly authorityContractIds: readonly string[];
}

export interface MandatoryAuditOwnershipRecord {
  readonly stateSurfaceId: string;
  readonly authorityStatus:
    | "explicit-contract"
    | "single-writer-observed"
    | "multi-writer-unresolved"
    | "no-writer";
  readonly authorityContractId?: string;
  readonly authoritySurfaceId?: string;
  readonly mirrorSurfaceIds: readonly string[];
  readonly declaredScope:
    | "player"
    | "entity"
    | "arena"
    | "round"
    | "world"
    | "unknown";
  readonly purpose?: string;
  readonly observedWriterRegionIds: readonly string[];
}

export interface MandatoryAuditProgressionRecord {
  readonly subjectId: string;
  readonly kind: "objective" | "phase" | "outcome";
  readonly inboundEdgeIds: readonly string[];
  readonly outboundEdgeIds: readonly string[];
  readonly entryEdgeIds: readonly string[];
  readonly dependencyEdgeIds: readonly string[];
  readonly stateResourceSubjectIds: readonly string[];
  readonly effectEdgeIds: readonly string[];
  readonly transitionEdgeIds: readonly string[];
  readonly terminalEdgeIds: readonly string[];
}

export interface MandatoryAuditProcedureReceipt {
  readonly schemaVersion: 1;
  readonly policy: "mandatory-gameplay-audit-procedure";
  readonly checkpoints: readonly MandatoryAuditCheckpointReceipt[];
  readonly blocks: readonly MandatoryAuditBlockClosure[];
  readonly status: "CLOSED" | "PARTIAL" | "OPEN";
  readonly stateRegistry: readonly MandatoryAuditStateRecord[];
  readonly ownershipRegistry: readonly MandatoryAuditOwnershipRecord[];
  readonly progressionContracts: readonly MandatoryAuditProgressionRecord[];
  readonly blockingCheckpointIds: readonly string[];
  readonly reasons: readonly string[];
}

export function mandatoryAuditReceipt(
  id: string,
  block: MandatoryAuditBlock,
  label: string,
  status: MandatoryAuditCheckpointStatus,
  reason: string,
  evidenceIds: readonly string[] = [],
  outputIds: readonly string[] = [],
  options: {
    readonly reasonCode?: MandatoryAuditCheckpointReasonCode;
    readonly blocksPublication?: boolean;
    readonly obligations?: readonly MandatoryAuditObligation[];
    readonly investigationScenarioIds?: readonly string[];
  } = {},
): MandatoryAuditCheckpointReceipt {
  const obligations = options.obligations ?? [];
  const unsatisfiedRequired = obligations.some(
    (item) => item.required && !item.satisfied,
  );
  const effectiveStatus =
    status === "CLOSED" && unsatisfiedRequired
      ? "PARTIAL"
      : status;
  return {
    id,
    block,
    label,
    status: effectiveStatus,
    reasonCode:
      options.reasonCode ??
      (effectiveStatus === "NOT_APPLICABLE"
        ? "NOT_APPLICABLE_PROVEN"
        : effectiveStatus === "CLOSED"
          ? "COMPLETE"
          : "OBLIGATION_INCOMPLETE"),
    blocksPublication:
      options.blocksPublication ??
      (
        effectiveStatus === "OPEN" ||
        (
          effectiveStatus === "PARTIAL" &&
          (options.reasonCode ?? "OBLIGATION_INCOMPLETE") !==
            "RUNTIME_PROOF_REQUIRED"
        )
      ),
    obligations,
    reason,
    evidenceIds: [...new Set(evidenceIds)].sort(),
    outputIds: [...new Set(outputIds)].sort(),
    ...(options.investigationScenarioIds?.length
      ? { investigationScenarioIds:
          [...new Set(options.investigationScenarioIds)].sort() }
      : {}),
  };
}

export function mandatoryAuditObligation(
  id: string,
  required: boolean,
  satisfied: boolean,
  reason: string,
  evidenceIds: readonly string[] = [],
): MandatoryAuditObligation {
  return {
    id,
    required,
    satisfied,
    reason,
    evidenceIds: [...new Set(evidenceIds)].sort(),
  };
}

export function positiveNotApplicable(
  discovery: GameplayDiscoveryClosure,
  hasSemanticDemand: boolean,
  hasRuntimeSignal: boolean,
): boolean {
  return (
    discovery.status === "COMPLETE" &&
    discovery.semanticUnderstandingGaps === 0 &&
    discovery.discoveryChallengeIds.length === 0 &&
    discovery.gameplayIntentUnknownIds.length === 0 &&
    (discovery.unresolvedSourceLinkIds?.length ?? 0) === 0 &&
    !hasSemanticDemand &&
    !hasRuntimeSignal
  );
}

/** One applicability decision for conditional domain checkpoints. Demand is
 * a reason to investigate, never evidence that the domain was implemented.
 * The existing receipt still owns closure and required-obligation handling. */
export function mandatoryAuditDomainCoverage(input: {
  readonly domain: string;
  readonly label: string;
  readonly sourceDetected: boolean;
  readonly semanticDemand: boolean;
  readonly discoverySupportsAbsence: boolean;
  readonly requirementIds: readonly string[];
  readonly detectedStatus?: "CLOSED" | "PARTIAL";
  readonly detectedReason: string;
}): Pick<MandatoryAuditCheckpointReceipt, "status" | "reason" | "obligations"> {
  if (input.sourceDetected) return {
    status: input.detectedStatus ?? "CLOSED",
    reason: input.detectedReason,
    obligations: [],
  };
  if (input.semanticDemand || input.requirementIds.length > 0) {
    const reason = input.label +
      " is required by analysis or scenario demand, but matching source coverage is missing.";
    return {
      status: "OPEN",
      reason,
      obligations: [mandatoryAuditObligation(
        input.domain + "-source-coverage", true, false, reason,
        ["analysis:" + input.domain, ...input.requirementIds],
      )],
    };
  }
  return input.discoverySupportsAbsence
    ? {
        status: "NOT_APPLICABLE",
        reason: "No " + input.label + " source or demand remains after complete discovery.",
        obligations: [],
      }
    : {
        status: "OPEN",
        reason: input.label + " applicability remains unresolved while source or semantic discovery is incomplete.",
        obligations: [],
      };
}

export interface MandatoryAuditPersistenceProjection {
  readonly propertyId: string;
  readonly growth: string;
  readonly scope:
    | "player"
    | "entity"
    | "item"
    | "arena"
    | "session"
    | "world"
    | "unknown";
  readonly lifetime:
    | "round"
    | "match"
    | "player-session"
    | "world"
    | "unknown";
}

export function deriveMandatoryStateRegistry(
  ir: SemanticIr,
  persistence:
    readonly MandatoryAuditPersistenceProjection[] = [],
): readonly MandatoryAuditStateRecord[] {
  const persistenceByKey = new Map(
    persistence.map((item) => [
      item.propertyId,
      item,
    ]),
  );

  return ir.state.surfaces.map((surface) => {
    const operations = ir.state.operations.filter(
      (operation) => operation.surfaceId === surface.id,
    );
    const regionsFor = (...kinds: string[]) =>
      [...new Set(
        operations
          .filter((operation) =>
            kinds.includes(operation.operation)
          )
          .map((operation) => operation.executionRegionId),
      )].sort();
    const bindings = ir.state.authorityBindings
      .filter((binding) =>
        binding.authoritySurfaceId === surface.id ||
        binding.mirrorSurfaceIds.includes(surface.id)
      );
    const authorityContractIds =
      bindings.map((binding) => binding.contract.id).sort();
    const declaredScopes = [
      ...new Set(
        bindings
          .map((binding) => binding.contract.scope)
          .filter(
            (value): value is NonNullable<typeof value> =>
              value !== undefined,
          ),
      ),
    ];
    const persisted =
      surface.ref.kind === "dynamic-property"
        ? persistenceByKey.get(surface.ref.key)
        : undefined;
    const writes = regionsFor("write");
    const clears = regionsFor("clear", "delete");
    // A wildcard dynamic-property key may cover different runtime keys.
    // A delete observed for one unknown key cannot prove cleanup for all
    // other unknown writes that were merged into this surface.
    const clearsExactSurface = clears.length > 0 &&
      !(surface.ref.kind === "dynamic-property" && surface.ref.key === "*");
    const persistent =
      surface.ref.kind === "dynamic-property" ||
      persisted !== undefined;
    const staleRisk =
      writes.length === 0
        ? "bounded" as const
        : clearsExactSurface
          ? "bounded" as const
          : persistent &&
              (
                persisted === undefined ||
                persisted.scope === "world" ||
                persisted.lifetime === "world" ||
                persisted.growth === "append-without-clear"
              )
            ? "possible" as const
            : "unknown" as const;

    return {
      surfaceId: surface.id,
      surfaceKind: surface.ref.kind,
      key: surface.ref.key,
      declaredScope:
        declaredScopes.length === 1
          ? declaredScopes[0]!
          : "unknown",
      persistenceScope:
        persisted?.scope ?? "unknown",
      lifetime:
        persisted?.lifetime ?? "unknown",
      persistent,
      staleRisk,
      readRegions: regionsFor("read", "enumerate", "size"),
      writeRegions: writes,
      clearRegions: clears,
      authorityContractIds,
    };
  });
}

/** A clear region is not necessarily a clear of the exact written state.
 * Reuse the registry's stale-risk classification rather than overriding it
 * with the mere presence of a delete/clear operation (e.g. a wildcard key).
 */
export function unboundedMandatoryWritableStates(
  states: readonly MandatoryAuditStateRecord[],
): readonly MandatoryAuditStateRecord[] {
  return states.filter(item =>
    item.writeRegions.length > 0 &&
    item.authorityContractIds.length === 0 &&
    item.staleRisk !== "bounded",
  );
}

export function deriveMandatoryOwnershipRegistry(
  ir: SemanticIr,
): readonly MandatoryAuditOwnershipRecord[] {
  // Destructive mutations are writers for ownership, but do not become
  // value producers in the separate State Registry. Index once per IR.
  const writersBySurface = new Map<string, Set<string>>();
  for (const op of ir.state.operations) {
    if (op.operation !== "write" && op.operation !== "clear" && op.operation !== "delete") continue;
    const writers = writersBySurface.get(op.surfaceId) ?? new Set<string>();
    writers.add(op.executionRegionId);
    writersBySurface.set(op.surfaceId, writers);
  }
  return ir.state.surfaces.map((surface) => {
    const binding = ir.state.authorityBindings.find(
      (item) =>
        item.authoritySurfaceId === surface.id ||
        item.mirrorSurfaceIds.includes(surface.id),
    );
    const writers = [...(writersBySurface.get(surface.id) ?? [])].sort();

    return {
      stateSurfaceId: surface.id,
      authorityStatus:
        binding !== undefined
          ? "explicit-contract"
          : writers.length === 0
            ? "no-writer"
            : writers.length === 1
              ? "single-writer-observed"
              : "multi-writer-unresolved",
      ...(binding === undefined
        ? {}
        : {
            authorityContractId: binding.contract.id,
            authoritySurfaceId: binding.authoritySurfaceId,
            purpose: binding.contract.purpose,
          }),
      mirrorSurfaceIds:
        binding === undefined
          ? []
          : [...binding.mirrorSurfaceIds].sort(),
      declaredScope:
        binding?.contract.scope ?? "unknown",
      observedWriterRegionIds: writers,
    };
  });
}

export function deriveMandatoryProgressionContracts(
  intent: GameplayIntentModel,
): readonly MandatoryAuditProgressionRecord[] {
  // Name-only source functions are navigation candidates, not completed
  // gameplay objectives/stages. Retain them in Intent/A7 but do not turn
  // their helper calls into mandatory progression chains.
  const flowKinds = new Set([
    "produces", "consumes", "resets", "persists",
    "transitions-to", "recovers-to", "wins-by", "loses-by",
  ]);
  const evidenceById = uniqueGameplayIntentEvidenceById(intent);
  const nodeById = uniqueGameplayIntentNodesById(intent);
  const hasSource = (ids: readonly string[]) =>
    ids.some(id => isCurrentArtifactSourceEvidence(evidenceById.get(id)));
  const groundedNodes = new Set([...nodeById.values()]
    .filter(node => node.status !== "hypothesis" && hasSource(node.evidenceIds))
    .map(node => node.id));
  const incoming = new Map<string, GameplayIntentEdge[]>();
  const outgoing = new Map<string, GameplayIntentEdge[]>();
  const append = (index: Map<string, GameplayIntentEdge[]>, id: string, edge: GameplayIntentEdge) => {
    const edges = index.get(id);
    if (edges === undefined) index.set(id, [edge]);
    else edges.push(edge);
  };
  const grounded = (edge: GameplayIntentEdge) =>
    edge.from !== edge.to &&
    groundedNodes.has(edge.from) && groundedNodes.has(edge.to) &&
    hasSource(edge.evidenceIds);
  const authoredFlowNodes = new Set<string>();
  for (const edge of intent.edges) {
    if (edge.status === "hypothesis") continue;
    append(incoming, edge.to, edge);
    append(outgoing, edge.from, edge);
    if (edge.status === "authored" && flowKinds.has(edge.kind) && grounded(edge)) {
      authoredFlowNodes.add(edge.from);
      authoredFlowNodes.add(edge.to);
    }
  }
  return intent.nodes
    .filter((node) =>
      (node.kind === "objective" ||
       node.kind === "phase" ||
       node.kind === "outcome") &&
      node.status !== "hypothesis" &&
      (node.status === "authored" || authoredFlowNodes.has(node.id))
    )
    .map((node) => {
      const allInbound = incoming.get(node.id) ?? [];
      const allOutbound = outgoing.get(node.id) ?? [];
      const inbound = allInbound.filter(edge => flowKinds.has(edge.kind) && grounded(edge));
      const outbound = allOutbound.filter(edge => flowKinds.has(edge.kind) && grounded(edge));
      // Preserve every technical requires/ownership witness for follow-up;
      // such a witness must not satisfy an entry or exit progression gate.
      const incident = [...allInbound, ...allOutbound];
      const stateResourceSubjectIds = [
        ...new Set(
          incident.flatMap((edge) => {
            const otherId =
              edge.from === node.id
                ? edge.to
                : edge.from;
            const other = nodeById.get(otherId);
            return other !== undefined &&
              (
                other.kind === "state" ||
                other.kind === "resource"
              )
              ? [other.id]
              : [];
          }),
        ),
      ].sort();

      return {
        subjectId: node.id,
        kind:
          node.kind as
            | "objective"
            | "phase"
            | "outcome",
        inboundEdgeIds:
          inbound.map((edge) => edge.id).sort(),
        outboundEdgeIds:
          outbound.map((edge) => edge.id).sort(),
        entryEdgeIds:
          allInbound
            .filter((edge) =>
              grounded(edge) && (
                edge.kind === "produces" ||
                edge.kind === "transitions-to" ||
                edge.kind === "recovers-to" ||
                edge.kind === "participates-in"
              )
            )
            .map((edge) => edge.id)
            .sort(),
        dependencyEdgeIds:
          incident
            .filter((edge) =>
              edge.kind === "requires" ||
              edge.kind === "valid-during" ||
              edge.kind === "scoped-to" ||
              edge.kind === "owns"
            )
            .map((edge) => edge.id)
            .sort(),
        stateResourceSubjectIds,
        effectEdgeIds:
          outbound
            .filter((edge) =>
              edge.kind === "produces" ||
              edge.kind === "consumes" ||
              edge.kind === "resets" ||
              edge.kind === "persists"
            )
            .map((edge) => edge.id)
            .sort(),
        transitionEdgeIds:
          outbound
            .filter((edge) =>
              edge.kind === "transitions-to" ||
              edge.kind === "recovers-to"
            )
            .map((edge) => edge.id)
            .sort(),
        terminalEdgeIds:
          [...inbound, ...outbound]
            .filter((edge) =>
              edge.kind === "wins-by" ||
              edge.kind === "loses-by"
            )
            .map((edge) => edge.id)
            .sort(),
      };
    });
}

/** Direction matters: an outcome must receive an effect, not merely name
 * a terminal edge that leaves it. An incoming terminal edge is not an
 * objective's exit. This is structural coverage, not gameplay execution. */
export function incompleteMandatoryProgressionContracts(
  contracts: readonly MandatoryAuditProgressionRecord[],
): readonly MandatoryAuditProgressionRecord[] {
  return contracts.filter(item =>
    item.kind === "objective"
      ? item.inboundEdgeIds.length === 0 ||
        (item.effectEdgeIds.length === 0 &&
          item.transitionEdgeIds.length === 0 &&
          !item.terminalEdgeIds.some(id => item.outboundEdgeIds.includes(id)))
      : item.kind === "outcome"
        ? item.inboundEdgeIds.length === 0
        : item.inboundEdgeIds.length === 0 && item.outboundEdgeIds.length === 0,
  );
}

export function mandatoryAuditBlockClosure(
  block: MandatoryAuditBlock,
  checkpoints: readonly MandatoryAuditCheckpointReceipt[],
): MandatoryAuditBlockClosure {
  const relevant = checkpoints.filter((item) => item.block === block);
  const open = relevant.filter((item) => item.status === "OPEN");
  const partial = relevant.filter((item) => item.status === "PARTIAL");
  return {
    block,
    status:
      open.length > 0
        ? "OPEN"
        : partial.length > 0
          ? "PARTIAL"
          : "CLOSED",
    checkpointIds: relevant.map((item) => item.id),
    openCheckpointIds: open.map((item) => item.id),
    partialCheckpointIds: partial.map((item) => item.id),
  };
}
