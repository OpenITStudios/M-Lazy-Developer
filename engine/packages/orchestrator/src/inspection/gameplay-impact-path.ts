import {
  hasIndependentApprovedDesignEvidence,
  isSelectedArtifactApprovedDesignEvidence,
  type GameplayIntentEdge,
  type GameplayIntentEvidence,
  type GameplayIntentModel,
  uniqueGameplayIntentEvidenceById,
  uniqueGameplayIntentNodesById,
} from "../../../gameplay-intent/src/index.js";
import type { GameplayCausalLink } from "./gameplay-scenario-model.js";

/** One witness rule for both the authored causal link and every impact hop. */
const IMPACT_KINDS = new Set<GameplayIntentEdge["kind"]>([
  "produces", "transitions-to", "recovers-to",
  "wins-by", "loses-by", "requires",
]);

/** Shared admission rule for causal impact navigation, not runtime proof. */
export function isImpactEdgeKind(kind: GameplayIntentEdge["kind"] | undefined): boolean {
  return kind !== undefined && IMPACT_KINDS.has(kind);
}

function implementationIdsFor(
  edge: GameplayIntentEdge,
  selectedIds: ReadonlySet<string>,
  implementationIds: ReadonlySet<string>,
  evidenceById: ReadonlyMap<string, GameplayIntentEvidence>,
): readonly string[] {
  if (edge.status !== "authored" || !isImpactEdgeKind(edge.kind)) return [];
  return [...new Set(edge.evidenceIds.filter(id => {
    const record = evidenceById.get(id);
    return selectedIds.has(id) && implementationIds.has(id) &&
      record?.scope === "selected-artifact" &&
      (record.origin === "source-code" || record.origin === "command") &&
      record.locator.trim().length > 0;
  }))].sort();
}

/** PROVEN here means a source-grounded dependency, not Minecraft execution,
 * satisfied guards, a player-visible effect or a confirmed bug.
 */
export function authoredIntentEdgeStatus(
  edge: GameplayIntentEdge,
  selectedIds: ReadonlySet<string>,
  implementationIds: ReadonlySet<string>,
  evidenceById: ReadonlyMap<string, GameplayIntentEvidence>,
): GameplayCausalLink["status"] {
  if (edge.status !== "authored") return "DETECTION_GAP";
  if (isImpactEdgeKind(edge.kind)) {
    return implementationIdsFor(edge, selectedIds, implementationIds, evidenceById)
      .length > 0 ? "PROVEN" : "DETECTION_GAP";
  }
  // Structural authored relations remain navigable; they cannot be
  // traversed as causal impact paths.
  return edge.evidenceIds.some(id => {
    const record = evidenceById.get(id);
    return selectedIds.has(id) && record?.scope === "selected-artifact" &&
      record.locator.trim().length > 0;
  }) ? "PROVEN" : "DETECTION_GAP";
}

type Path = {
  readonly nodes: readonly string[];
  readonly implementationIds: readonly string[];
};

type ImpactPathSearch = (startId: string, firstEdge?: GameplayIntentEdge) =>
  Pick<GameplayCausalLink, "impactPathComponentIds" | "impactPathEvidenceIds">;

/** Prepare identity and eligible source witnesses once for one immutable
 * Intent compilation. Each requested scenario still builds its own bounded
 * reachability graph; no path result or scope is reused across scenarios.
 */
export function prepareImpactPathSearch(
  intent: GameplayIntentModel,
  selectedIds: ReadonlySet<string>,
  implementationIds: ReadonlySet<string>,
  evidenceById: ReadonlyMap<string, GameplayIntentEvidence>,
): (allowedNodes: ReadonlySet<string>) => ImpactPathSearch {
  const empty = () => ({ impactPathComponentIds: [], impactPathEvidenceIds: [] });
  const uniqueNodes = uniqueGameplayIntentNodesById(intent);
  const uniqueEvidence = uniqueGameplayIntentEvidenceById(intent);
  // A caller lookup can restrict navigation, but cannot substitute a
  // record for the unique current Intent evidence.
  const currentEvidence = new Map([...uniqueEvidence].filter(([id, record]) =>
    evidenceById.get(id) === record));
  const sourceIds = (edge: GameplayIntentEdge) =>
    implementationIdsFor(edge, selectedIds, implementationIds, currentEvidence);
  const uniqueEdges = new Map<string, GameplayIntentEdge>();
  const ambiguousEdges = new Set<string>();
  for (const edge of intent.edges) {
    if (uniqueEdges.has(edge.id)) ambiguousEdges.add(edge.id);
    else uniqueEdges.set(edge.id, edge);
  }
  for (const id of ambiguousEdges) uniqueEdges.delete(id);
  const approvedTerminals = new Map<string, readonly string[]>();
  for (const node of uniqueNodes.values()) {
    if (node.status !== "authored" ||
        (node.kind !== "objective" && node.kind !== "outcome")) continue;
    const approved = [...new Set(node.evidenceIds.filter(id =>
      selectedIds.has(id) &&
      isSelectedArtifactApprovedDesignEvidence(currentEvidence.get(id))
    ))].sort();
    if (approved.length > 0) approvedTerminals.set(node.id, approved);
  }
  if (approvedTerminals.size === 0) return () => empty;

  type Edge = { readonly to: string; readonly id: string; readonly ids: readonly string[] };
  const eligibleOutgoing = new Map<string, Edge[]>();
  for (const edge of uniqueEdges.values()) {
    const from = uniqueNodes.get(edge.from);
    const to = uniqueNodes.get(edge.to);
    if (!from || !to || from.status === "hypothesis" || to.status === "hypothesis" ||
        edge.from === edge.to) continue;
    const ids = sourceIds(edge);
    if (ids.length === 0) continue;
    const list = eligibleOutgoing.get(edge.from) ?? [];
    list.push({ to: edge.to, id: edge.id, ids });
    eligibleOutgoing.set(edge.from, list);
  }

  return allowedNodes => {
    const terminals = new Map<string, readonly string[]>();
    for (const id of allowedNodes) {
      const approved = approvedTerminals.get(id);
      if (approved !== undefined) terminals.set(id, approved);
    }
    if (terminals.size === 0) return empty;

    const forward = new Map<string, Edge[]>();
    const reverse = new Map<string, Set<string>>();
    const sourceIdsByEdge = new Map<string, readonly string[]>();
    for (const from of allowedNodes) {
      for (const edge of eligibleOutgoing.get(from) ?? []) {
        if (!allowedNodes.has(edge.to)) continue;
        sourceIdsByEdge.set(edge.id, edge.ids);
        const list = forward.get(from) ?? [];
        list.push(edge);
        forward.set(from, list);
        const parents = reverse.get(edge.to) ?? new Set<string>();
        parents.add(from);
        reverse.set(edge.to, parents);
      }
    }
    // Reverse graph reachability is used only for search prioritization.
    // It does not itself assert that an authored gameplay edge can execute.
    const distances = new Map<string, number>();
    const queue = [...terminals.keys()].sort();
    for (const id of queue) distances.set(id, 0);
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const current = queue[cursor]!;
      for (const parent of [...(reverse.get(current) ?? [])].sort()) {
        if (distances.has(parent)) continue;
        distances.set(parent, distances.get(current)! + 1);
        queue.push(parent);
      }
    }
    for (const choices of forward.values()) choices.sort((a, b) =>
      (distances.get(a.to) ?? Number.MAX_SAFE_INTEGER) -
        (distances.get(b.to) ?? Number.MAX_SAFE_INTEGER) ||
      a.to.localeCompare(b.to) || a.id.localeCompare(b.id));

    return (startId, firstEdge) => {
      if (!distances.has(startId)) return empty();
      let initial: Path = { nodes: [startId], implementationIds: [] };
      if (firstEdge !== undefined) {
        const owned = uniqueEdges.get(firstEdge.id);
        const ids = sourceIdsByEdge.get(firstEdge.id);
        if (owned !== firstEdge || owned.to !== startId || ids === undefined) return empty();
        initial = { nodes: [owned.from, startId], implementationIds: ids };
      }

      const MAX_PATH_STATES = 1024;
      const MAX_PATH_NODES = 12;
      const stack: Path[] = [initial];
      let examined = 0;
      while (stack.length > 0 && examined < MAX_PATH_STATES) {
        const path = stack.pop()!;
        examined += 1;
        const current = path.nodes[path.nodes.length - 1]!;
        const approved = (terminals.get(current) ?? []).filter(id =>
          hasIndependentApprovedDesignEvidence([
            ...path.implementationIds.map(sourceId => currentEvidence.get(sourceId)),
            currentEvidence.get(id),
          ]));
        if (path.nodes.length > 1 && path.implementationIds.length > 0 &&
            approved.length > 0) {
          return {
            impactPathComponentIds: [...path.nodes],
            impactPathEvidenceIds: [...new Set([
              ...path.implementationIds, ...approved,
            ])].sort(),
          };
        }
        if (path.nodes.length >= MAX_PATH_NODES) continue;
        const relevant = (forward.get(current) ?? []).filter(next => {
          const remaining = distances.get(next.to);
          return remaining !== undefined &&
            path.nodes.length + remaining < MAX_PATH_NODES &&
            !path.nodes.includes(next.to);
        });
        // LIFO: push lower-priority candidates first, then nearest terminals.
        const budget = Math.max(0, MAX_PATH_STATES - stack.length);
        const prioritized = relevant.slice(0, budget);
        for (let i = prioritized.length - 1; i >= 0; i -= 1) {
          const edge = prioritized[i]!;
          stack.push({
            nodes: [...path.nodes, edge.to],
            implementationIds: [...new Set([
              ...path.implementationIds, ...edge.ids,
            ])].sort(),
          });
        }
      }
      return empty();
    };
  };
}

/** Selected-source relevance to an independently approved objective/outcome.
 * Reverse-prune paths without an eligible terminal before spending the bounded
 * search budget. No path is proof of runtime effect or actual player reachability.
 * Search exhaustion means UNKNOWN, not absence.
 */
export function prepareScopedImpactPathSearch(
  allowedNodes: ReadonlySet<string>,
  intent: GameplayIntentModel,
  selectedIds: ReadonlySet<string>,
  implementationIds: ReadonlySet<string>,
  evidenceById: ReadonlyMap<string, GameplayIntentEvidence>,
): ImpactPathSearch {
  return prepareImpactPathSearch(intent, selectedIds, implementationIds, evidenceById)(allowedNodes);
}

/** Standalone callers retain the same entrypoint and proof boundary. */
export function provenImpactPathFrom(
  startId: string,
  allowedNodes: ReadonlySet<string>,
  intent: GameplayIntentModel,
  selectedIds: ReadonlySet<string>,
  firstEdge?: GameplayIntentEdge,
  implementationIds?: ReadonlySet<string>,
  evidenceById?: ReadonlyMap<string, GameplayIntentEvidence>,
): Pick<GameplayCausalLink, "impactPathComponentIds" | "impactPathEvidenceIds"> {
  if (!implementationIds || !evidenceById) {
    return { impactPathComponentIds: [], impactPathEvidenceIds: [] };
  }
  return prepareScopedImpactPathSearch(
    allowedNodes, intent, selectedIds, implementationIds, evidenceById,
  )(startId, firstEdge);
}
