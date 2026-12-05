import { findNegativeSpace, type NegativeSpaceSignal } from "../../../diagnostic-reasoning/src/index.js";
import type {
  SemanticIr,
} from "../../../semantic-ir/src/index.js";

export interface SharedResourceOwnershipRecord {
  readonly surfaceId: string;
  readonly readerRegionIds: readonly string[];
  readonly writerRegionIds: readonly string[];
  readonly clearerRegionIds: readonly string[];
  readonly deferredWriterRegionIds: readonly string[];
  readonly authorityBound: boolean;
  readonly highOrderInteraction: boolean;
  readonly evidenceIds: readonly string[];
}

export interface SharedResourceOwnershipSignal {
  readonly id: string;
  readonly kind:
    | "multi-writer-without-authority"
    | "deferred-writer-without-generation-proof"
    | "higher-order-shared-resource";
  readonly surfaceId: string;
  readonly regionIds: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly reason: string;
}

/** Collect source-reachable deferred mutation routes without enumerating
 * execution paths. Each unguarded scheduling site remains distinguishable
 * even if several callbacks converge on the same synchronous helper.
 */
function deferredWriterRoutes(ir: SemanticIr) {
  const knownRegions = new Set(ir.execution.regions.map(region => region.id));
  const roots = new Map<string, Set<string>>();
  for (const relation of ir.temporal.relations) {
    if ((relation.kind !== "deferred" && relation.kind !== "periodic") ||
        relation.resolution !== "resolved" || relation.to === undefined ||
        relation.guardEvidence === "explicit-generation-check" ||
        !knownRegions.has(relation.from) || !knownRegions.has(relation.to)) continue;
    const witnesses = roots.get(relation.to) ?? new Set<string>();
    witnesses.add(relation.id);
    roots.set(relation.to, witnesses);
  }
  const incoming = new Map<string, { from: string; evidenceId: string }[]>();
  const reached = new Set(roots.keys());
  if (reached.size === 0) return { roots, incoming, reached };

  const outgoing = new Map<string, SemanticIr["execution"]["edges"][number][]>();
  for (const edge of ir.execution.edges) {
    if (edge.kind !== "synchronous-call" || edge.controlFlow === "deferred" ||
        edge.resolution !== "resolved" || edge.to === undefined ||
        !knownRegions.has(edge.from) || !knownRegions.has(edge.to)) continue;
    const list = outgoing.get(edge.from) ?? [];
    list.push(edge);
    outgoing.set(edge.from, list);
  }
  const queue = [...reached];
  // Visit each reachable region once, but retain incoming edges even when
  // the target was already visited. This conserves converging routes and
  // handles cyclic helpers without repeating path combinations.
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const from = queue[cursor]!;
    for (const edge of outgoing.get(from) ?? []) {
      const to = edge.to!;
      const predecessors = incoming.get(to) ?? [];
      predecessors.push({ from, evidenceId: edge.id });
      incoming.set(to, predecessors);
      if (!reached.has(to)) {
        reached.add(to);
        queue.push(to);
      }
    }
  }
  return { roots, incoming, reached };
}

/**
 * Reverse resource index: resource -> every reader/writer/clearer/deferred
 * writer. This exposes bugs that are healthy inside each subsystem but broken
 * when several owners converge on the same state.
 */
export function analyzeSharedResourceOwnership(
  ir: SemanticIr,
): {
  readonly records: readonly SharedResourceOwnershipRecord[];
  readonly signals: readonly SharedResourceOwnershipSignal[];
  readonly negativeSpace: readonly NegativeSpaceSignal[];
} {
  const bySurface = new Map<
    string,
    {
      readers: Set<string>;
      hasValueWrite: boolean;
      writers: Set<string>;
      clearers: Set<string>;
      evidence: Set<string>;
      mutationEvidenceByRegion: Map<string, Set<string>>;
    }
  >();

  for (const operation of ir.state.operations) {
    const current = bySurface.get(operation.surfaceId) ?? {
      readers: new Set<string>(),
      hasValueWrite: false,
      writers: new Set<string>(),
      clearers: new Set<string>(),
      evidence: new Set<string>(),
      mutationEvidenceByRegion: new Map<string, Set<string>>(),
    };
    if (
      operation.operation === "read" ||
      operation.operation === "enumerate" ||
      operation.operation === "size"
    ) {
      current.readers.add(operation.executionRegionId);
    }
    if (operation.operation === "write") current.hasValueWrite = true;
    if (
      operation.operation === "write" ||
      operation.operation === "clear" ||
      operation.operation === "delete"
    ) {
      current.writers.add(operation.executionRegionId);
      const mutations = current.mutationEvidenceByRegion.get(operation.executionRegionId) ?? new Set<string>();
      mutations.add(operation.id);
      current.mutationEvidenceByRegion.set(operation.executionRegionId, mutations);
    }
    if (
      operation.operation === "clear" ||
      operation.operation === "delete"
    ) {
      current.clearers.add(operation.executionRegionId);
    }
    current.evidence.add(operation.id);
    bySurface.set(operation.surfaceId, current);
  }

  const deferredRoutes = deferredWriterRoutes(ir);
  const authoritySurfaces = new Set(
    ir.state.authorityBindings.map(
      (binding) => binding.authoritySurfaceId,
    ),
  );

  const records: SharedResourceOwnershipRecord[] = [];
  const signals: SharedResourceOwnershipSignal[] = [];
  const negativeSpace: NegativeSpaceSignal[] = [];

  for (const [surfaceId, state] of bySurface) {
    const deferredWriters = [...state.writers].filter(regionId =>
      deferredRoutes.reached.has(regionId)).sort();
    const allRegions = new Set([
      ...state.readers,
      ...state.writers,
      ...state.clearers,
    ]);
    const authorityBound = authoritySurfaces.has(surfaceId);
    const highOrderInteraction =
      allRegions.size >= 3 &&
      state.writers.size >= 2;

    const record: SharedResourceOwnershipRecord = {
      surfaceId,
      readerRegionIds: [...state.readers].sort(),
      writerRegionIds: [...state.writers].sort(),
      clearerRegionIds: [...state.clearers].sort(),
      deferredWriterRegionIds: deferredWriters.sort(),
      authorityBound,
      highOrderInteraction,
      evidenceIds: [...state.evidence].sort(),
    };
    records.push(record);
    // A destructive mutation is a writer for ownership but cannot produce
    // a value. A separate write does not establish a restored baseline or
    // a reachable producer; only a missing write is a source gap here.
    negativeSpace.push(...findNegativeSpace({
      subjectId: surfaceId,
      hasProducer: state.hasValueWrite,
      hasConsumer: state.readers.size > 0,
      hasReset: state.clearers.size > 0,
      ...(state.clearers.size > 0 && !state.hasValueWrite
        ? { hasBaselineRestore: false } : {}),
      evidenceIds: record.evidenceIds,
    }));

    // Keep exact mutation witnesses separate from the full resource inventory.
    // A reader in another region must not stand in for a competing write.
    const mutationEvidence = (regions: Iterable<string>) => new Set(
      [...regions].flatMap(id => [...(state.mutationEvidenceByRegion.get(id) ?? [])]),
    );

    if (state.writers.size > 1 && !authorityBound) {
      signals.push({
        id: "shared-resource:multi-writer:" + surfaceId,
        kind: "multi-writer-without-authority",
        surfaceId,
        regionIds: [...state.writers].sort(),
        evidenceIds: [...mutationEvidence(state.writers)].sort(),
        reason:
          "Multiple execution regions can write the same state surface without an explicit authority binding. Mutual exclusion, generation scope, and lifecycle ownership require proof.",
      });
    }

    if (deferredWriters.length > 0) {
      const evidenceIds = mutationEvidence(deferredWriters);
      // Reverse-trace only regions that are reachable from an unguarded
      // scheduling root AND can reach this resource's writer. Each region
      // is visited once per resource, including shared or cyclic helpers.
      const visited = new Set(deferredWriters);
      const pending = [...deferredWriters];
      for (let cursor = 0; cursor < pending.length; cursor++) {
        const region = pending[cursor]!;
        for (const id of deferredRoutes.roots.get(region) ?? []) evidenceIds.add(id);
        for (const predecessor of deferredRoutes.incoming.get(region) ?? []) {
          evidenceIds.add(predecessor.evidenceId);
          if (!visited.has(predecessor.from)) {
            visited.add(predecessor.from);
            pending.push(predecessor.from);
          }
        }
      }
      signals.push({
        id: "shared-resource:deferred-writer:" + surfaceId,
        kind: "deferred-writer-without-generation-proof",
        surfaceId,
        regionIds: deferredWriters,
        evidenceIds: [...evidenceIds].sort(),
        reason:
          "A resolved deferred/periodic source route reaches a mutation of this resource without an explicit generation-check marker at its scheduling relation. Verify actual activation, guard placement, and owner generation before concluding a defect.",
      });
    }

    if (highOrderInteraction) {
      signals.push({
        id: "shared-resource:higher-order:" + surfaceId,
        kind: "higher-order-shared-resource",
        surfaceId,
        regionIds: [...allRegions].sort(),
        evidenceIds: record.evidenceIds,
        reason:
          "Three or more execution regions converge on one shared resource with multiple writers. Explore interleavings around lifecycle boundaries instead of only pairwise subsystem checks.",
      });
    }
  }

  return {
    records: records.sort((a, b) =>
      a.surfaceId.localeCompare(b.surfaceId)
    ),
    signals: signals.sort((a, b) =>
      a.id.localeCompare(b.id)
    ),
    negativeSpace,
  };
}
