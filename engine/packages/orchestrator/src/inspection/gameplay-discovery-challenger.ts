import {
  semanticIrExecutionTraces,
  type SemanticIr,
} from "../../../semantic-ir/src/index.js";
import {
  reconcileSourceStateOutcomes,
  reconcileSourceResourceOutcomes,
  reconcileSourceWorldEffectOutcomes,
} from "../../../behavior-model/src/index.js";
import {
  isCurrentArtifactSourceEvidence,
  uniqueGameplayIntentEvidenceById,
  uniqueGameplayIntentNodesById,
  type GameplayIntentModel,
} from "../../../gameplay-intent/src/index.js";
import {
  sourceLocatorMatchesSourceRef,
  type SourceRef,
} from "../../../project-model/src/index.js";
import {
  ambiguousGameplayGraphIds,
  prepareGameplayCausalLinkScope,
  deriveObservedGameplaySourceRelationships,
  type GameplayScenarioGraph,
} from "./gameplay-scenario-model.js";

export interface GameplayDiscoveryChallengeSignal {
  readonly id: string;
  readonly kind:
    | "unowned-state-operation"
    | "unowned-return-outcome"
    | "unowned-resource-action"
    | "unowned-world-effect"
    | "unowned-execution-region"
    | "unresolved-execution-edge"
    | "unowned-execution-edge"
    | "unowned-temporal-relation"
    | "unmodeled-source-relationship";
  readonly subjectId: string;
  readonly evidenceIds: readonly string[];
  readonly reason: string;
}

/** An evidence ID shared by two source records has no unique owner. */
function uniquelySelectedEvidence(
  intent: GameplayIntentModel,
): ReadonlyMap<string, GameplayIntentModel["evidence"][number]> {
  // Count identity collisions before selecting source authority. Approved
  // design and external/runtime observations cannot account for raw IR.
  return new Map([...uniqueGameplayIntentEvidenceById(intent)]
    .filter(([, item]) => isCurrentArtifactSourceEvidence(item)));
}

function usedEvidenceIds(
  intent: GameplayIntentModel,
  graph: GameplayScenarioGraph,
  selected: ReadonlyMap<string, GameplayIntentModel["evidence"][number]>,
): ReadonlySet<string> {
  // Do not close an IR obligation from unregistered or duplicate IDs.
  // A duplicate Intent identity has no unambiguous authored owner,
  // even if one row is authored and the other is merely inferred.
  const edgeCounts = new Map<string, number>();
  for (const edge of intent.edges) {
    edgeCounts.set(edge.id, (edgeCounts.get(edge.id) ?? 0) + 1);
  }
  const authoredEvidenceIds = new Set<string>();
  for (const node of uniqueGameplayIntentNodesById(intent).values()) {
    if (node.status !== "authored") continue;
    for (const id of node.evidenceIds) {
      if (selected.has(id)) authoredEvidenceIds.add(id);
    }
  }
  for (const edge of intent.edges) {
    if (edge.status !== "authored" || edgeCounts.get(edge.id) !== 1) continue;
    for (const id of edge.evidenceIds) {
      if (selected.has(id)) authoredEvidenceIds.add(id);
    }
  }
  if (authoredEvidenceIds.size === 0) return authoredEvidenceIds;
  // Scenario composition must consume the same exact evidence identity.
  // A stranded intent fact is not proof of a modeled gameplay path.
  // Neither component placement nor unproven links establish a gameplay path.
  const ambiguous = ambiguousGameplayGraphIds(graph);
  const ambiguousComponents = new Set(ambiguous.componentIds);
  const components = new Set(graph.components
    .filter(component => !ambiguousComponents.has(component.id))
    .map(component => component.id));
  const resolveScope = prepareGameplayCausalLinkScope(graph, ambiguous);
  const scenarioEvidenceIds = new Set(graph.causalLinks
    .filter(link =>
      // Use the same ownership boundary as PROVE; keep Discovery's
      // independent requirement for actual endpoint definitions.
      link.status === "PROVEN" &&
      resolveScope(link.id)?.link === link &&
      components.has(link.fromComponentId) &&
      components.has(link.toComponentId) &&
      link.componentIds.every(id => components.has(id)))
    .flatMap(link => link.evidenceIds));
  return new Set([...authoredEvidenceIds].filter(id => scenarioEvidenceIds.has(id)));
}

/**
 * Challenges Discovery Closure from the opposite direction:
 * raw executable/state evidence must not disappear merely because no semantic
 * owner was reconstructed for it.
 */
export function challengeGameplayDiscovery(input: {
  readonly semanticIr: SemanticIr;
  readonly intent: GameplayIntentModel;
  readonly graph: GameplayScenarioGraph;
}): readonly GameplayDiscoveryChallengeSignal[] {
  const selected = uniquelySelectedEvidence(input.intent);
  const evidence = usedEvidenceIds(
    input.intent,
    input.graph,
    selected,
  );
  const output: GameplayDiscoveryChallengeSignal[] = [];
  const evidenceLocations = new Map([...selected.values()]
    .map(item => [item.id, item.locator.replaceAll("\\", "/")] as const));
  const matchesSource = (id: string, source: SourceRef): boolean => {
    const locator = evidenceLocations.get(id);
    // An older selected map may reuse the same path and ID. When the
    // source model identifies this artifact, require that exact identity.
    if (!evidence.has(id) || locator === undefined ||
        (input.intent.artifactId !== undefined &&
          input.intent.artifactId !== source.artifactId)) return false;
    // A source locator cannot borrow an unrelated same-file operation
    // or JSON member when the IR has a precise authored-site witness.
    return sourceLocatorMatchesSourceRef(locator, {
      ...source,
      relativePath: source.relativePath.replaceAll("\\", "/"),
    });
  };

  for (const operation of input.semanticIr.state.operations) {
    // Surface ownership alone does not account for every state mutation.
    // Require the individual operation to be consumed as evidence.
    if (matchesSource(operation.id, operation.source)) {
      continue;
    }
    output.push({
      id: "discovery-challenge:state:" + operation.id,
      kind: "unowned-state-operation",
      subjectId: operation.surfaceId,
      evidenceIds: [operation.id],
      reason:
        "Semantic IR contains a material state operation that is not consumed by gameplay intent/scenario evidence. Its gameplay meaning may be missing from discovery.",
    });
  }

  for (const outcome of input.semanticIr.execution.outcomes ?? []) {
    if (matchesSource(outcome.id, outcome.source)) continue;
    output.push({
      id: "discovery-challenge:outcome:" + outcome.id,
      kind: "unowned-return-outcome",
      subjectId: outcome.executionRegionId,
      evidenceIds: [outcome.id],
      reason:
        "An authored function return value is not reconciled with a gameplay scenario; its property/value cannot establish a win/loss or player-visible outcome.",
    });
  }

  for (const action of input.semanticIr.state.resourceActions ?? []) {
    if (matchesSource(action.id, action.source)) continue;
    output.push({
      id: "discovery-challenge:resource:" + action.id,
      kind: "unowned-resource-action",
      subjectId: action.executionRegionId,
      evidenceIds: [action.id],
      reason:
        "An authored acquire/release action is not reconciled with a gameplay scenario; it does not by itself prove cleanup or successful reset.",
    });
  }

  // A standalone world effect is material even when it has no return
  // outcome to participate in the relationship challenge below.
  for (const effect of input.semanticIr.execution.worldEffects ?? []) {
    if (matchesSource(effect.id, effect.source)) continue;
    output.push({
      id: "discovery-challenge:world-effect:" + effect.id,
      kind: "unowned-world-effect",
      subjectId: effect.executionRegionId,
      evidenceIds: [effect.id],
      reason:
        "Authored " + effect.kind + " attempt is not reconciled with gameplay intent/scenario evidence. Its source presence does not establish gameplay purpose, successful execution or a player-visible result.",
    });
  }

  // A consumed state mutation does not prove ownership of the whole
  // executable region, which may contain other unmodeled behavior.
  const ownedRegions = new Set(
    input.semanticIr.execution.regions
      .filter((region) => region.source !== undefined &&
        matchesSource(region.id, region.source))
      .map((region) => region.id),
  );
  for (const region of input.semanticIr.execution.regions) {
    if (ownedRegions.has(region.id)) {
      continue;
    }
    output.push({
      id: "discovery-challenge:region:" + region.id,
      kind: "unowned-execution-region",
      subjectId: region.id,
      evidenceIds: [region.id],
      reason:
        "Authored execution region is present in Semantic IR but lacks an exact gameplay/scenario evidence owner; source presence alone does not prove activation or meaning.",
    });
  }

  for (const edge of input.semanticIr.execution.edges) {
    // Native Promise executor resolvers and runtime-provided Bedrock modules
    // are intentionally external targets. They stay UNOBSERVED in the IR,
    // but cannot be resolved to another authored function in this ZIP.
    // The selected-map source gate already excludes precisely these IDs from
    // unresolved-source-link accounting; Discovery must agree with that
    // authoritative boundary rather than invent a missing callback owner.
    if (edge.resolution === "unresolved" &&
        (edge.externalPromiseResolver === true ||
         edge.externalRuntimeModule !== undefined)) continue;
    if (edge.resolution === "resolved" && matchesSource(edge.id, edge.source)) {
      continue;
    }
    const unresolved = edge.resolution === "unresolved";
    output.push({
      id: "discovery-challenge:edge:" + edge.id,
      kind: unresolved
        ? "unresolved-execution-edge"
        : "unowned-execution-edge",
      subjectId: edge.from,
      evidenceIds: [edge.id],
      reason: unresolved
        ? "Execution edge target is unresolved, so downstream gameplay effects may exist outside the current semantic graph."
        : "Resolved execution edge is not consumed by gameplay intent/scenario evidence; target resolution alone does not establish its gameplay meaning.",
    });
  }

  for (const relation of input.semanticIr.temporal.relations) {
    // An exact Promise resolver is a platform callback, not an authored
    // source target. Its native delivery remains unverified; do not
    // manufacture a Discovery link whose implementation cannot exist.
    if (relation.resolution === "unresolved" &&
        (relation.externalPromiseResolver === true ||
         relation.externalRuntimeModule !== undefined)) continue;
    // A generation guard proves a scheduling safety property, not that
    // the temporal relation has a gameplay/scenario owner.
    const relatedEvidence = matchesSource(relation.id, relation.source);
    // Evidence ownership cannot turn an unresolved scheduler target into
    // a resolved execution path.
    if (relatedEvidence && relation.resolution === "resolved") continue;
    output.push({
      id: "discovery-challenge:temporal:" + relation.id,
      kind: "unowned-temporal-relation",
      subjectId: relation.from,
      evidenceIds: [relation.id],
      reason: relation.resolution === "unresolved"
        ? "Deferred/periodic target remains unresolved even when the relation is referenced by gameplay evidence."
        : "Deferred/periodic relation is not semantically owned by a gameplay scenario, so stale work or hidden lifecycle effects may be missed.",
    });
  }


  // A map's two technical records may each appear on a different PROVEN
  // scenario link while their observed source relationship has no owner.
  // Challenge the *pair*, not just its members. When either member is
  // unowned, its existing single-record challenge already preserves the gap.
  const ownedOutcomes = (input.semanticIr.execution.outcomes ?? []).some(item =>
    matchesSource(item.id, item.source));
  const hasOwnedPrecursor = ownedOutcomes && (
    input.semanticIr.execution.regions.some(item => item.source &&
      matchesSource(item.id, item.source)) ||
    input.semanticIr.execution.edges.some(item =>
      item.resolution === "resolved" &&
      matchesSource(item.id, item.source)) ||
    input.semanticIr.state.operations.some(item =>
      matchesSource(item.id, item.source)) ||
    (input.semanticIr.state.resourceActions ?? []).some(item =>
      matchesSource(item.id, item.source)) ||
    (input.semanticIr.execution.worldEffects ?? []).some(item =>
      matchesSource(item.id, item.source))
  );
  if (hasOwnedPrecursor) {
    const sourceRelations = deriveObservedGameplaySourceRelationships(
      input.graph,
      {
        executionTraces: semanticIrExecutionTraces(input.semanticIr).traces,
        stateOutcomeEvidence: reconcileSourceStateOutcomes(input.semanticIr),
        resourceOutcomeEvidence: reconcileSourceResourceOutcomes(input.semanticIr),
        worldEffectOutcomeEvidence: reconcileSourceWorldEffectOutcomes(input.semanticIr),
        semanticIr: input.semanticIr,
      },
    );
    const sourceById = new Map([
      ...input.semanticIr.execution.edges.map(item => [item.id, item.source] as const),
      ...input.semanticIr.execution.regions.flatMap(item =>
        item.source ? [[item.id, item.source] as const] : []),
      ...input.semanticIr.state.operations.map(item => [item.id, item.source] as const),
      ...(input.semanticIr.state.resourceActions ?? []).map(item => [item.id, item.source] as const),
      ...(input.semanticIr.execution.outcomes ?? []).map(item => [item.id, item.source] as const),
      ...(input.semanticIr.execution.worldEffects ?? []).map(item => [item.id, item.source] as const),
    ]);
    for (const relation of sourceRelations) {
      const from = sourceById.get(relation.fromEvidenceId);
      const to = sourceById.get(relation.outcomeId);
      if (relation.gap === null ||
          from === undefined || to === undefined ||
          !matchesSource(relation.fromEvidenceId, from) ||
          !matchesSource(relation.outcomeId, to)) continue;
      output.push({
        id: "discovery-challenge:relationship:" + relation.kind + ":" +
          relation.fromEvidenceId + ":" + relation.outcomeId,
        kind: "unmodeled-source-relationship",
        subjectId: relation.outcomeId,
        evidenceIds: [relation.fromEvidenceId, relation.outcomeId],
        reason: "Both exact selected-artifact records have individual authored " +
          "scenario evidence, but their source-observed " + relation.kind +
          " relationship remains " + relation.gap +
          " (" + relation.sourceBasis + "). Individual proof links, shared " +
          "scenario membership or an ambiguous source order do not prove " +
          "the intervening gameplay behavior.",
      });
    }
  }

  // Retain the first exact evidence identity in linear time. Large maps may
  // produce thousands of source challenges; quadratic findIndex scans would
  // repeatedly traverse that entire proof backlog. Preserve the canonical
  // stable ID ordering and never drop an independently named challenge.
  const seen = new Set<string>();
  return output
    .filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
