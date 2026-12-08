import { createHash } from "node:crypto";
import { TextDecoder } from "node:util";
import { bugReportV2IssueType, type BugReportV2 } from "../../../bug-report/src/v2.js";
import { validateSourceRef, type FileInventoryEntry } from "../../../project-model/src/index.js";
import type {
  ConfirmedDefectSourceEvidence,
} from "../../../bug-report/src/index.js";
import type {
  SourceRef,
} from "../../../project-model/src/index.js";
import type {
  ExecutionRegion,
  SemanticIr,
} from "../../../semantic-ir/src/index.js";

function normalizedPath(value: string): string {
  return value.replaceAll("\\", "/");
}

function rangeContains(
  outer: SourceRef["range"],
  inner: SourceRef["range"],
): boolean {
  if (
    outer?.lineStart === undefined ||
    outer.lineEnd === undefined ||
    inner?.lineStart === undefined ||
    inner.lineEnd === undefined
  ) {
    return false;
  }

  return (
    outer.lineStart <= inner.lineStart &&
    outer.lineEnd >= inner.lineEnd
  );
}

function rangeOverlaps(
  left: SourceRef["range"],
  right: SourceRef["range"],
): boolean {
  if (
    left?.lineStart === undefined ||
    left.lineEnd === undefined ||
    right?.lineStart === undefined ||
    right.lineEnd === undefined
  ) {
    return false;
  }

  return (
    left.lineStart <= right.lineEnd &&
    right.lineStart <= left.lineEnd
  );
}

function regionMatchRank(
  evidence: SourceRef,
  region: ExecutionRegion,
): number {
  const source = region.source;
  if (!source) return 0;
  if (
    normalizedPath(source.relativePath) !==
    normalizedPath(evidence.relativePath)
  ) {
    return 0;
  }

  if (
    source.jsonPointer !== undefined &&
    evidence.jsonPointer !== undefined &&
    source.jsonPointer === evidence.jsonPointer
  ) {
    return 4;
  }

  if (rangeContains(source.range, evidence.range)) {
    return 3;
  }

  if (rangeContains(evidence.range, source.range)) {
    return 2;
  }

  if (rangeOverlaps(source.range, evidence.range)) {
    return 1;
  }

  return 0;
}

interface SemanticOwnerCandidate {
  readonly ownerId: string;
  readonly score: number;
}

function sourceMatchRank(
  evidence: SourceRef,
  source: SourceRef | undefined,
): number {
  if (!source) return 0;

  return regionMatchRank(
    evidence,
    {
      id: "source-match",
      kind: "script-module",
      ownerId: "source-match",
      label: "source-match",
      source,
    },
  );
}

function bestOwner(
  candidates: readonly SemanticOwnerCandidate[],
): string | undefined {
  if (candidates.length === 0) {
    return undefined;
  }

  const byOwner = new Map<string, number>();
  for (const candidate of candidates) {
    byOwner.set(
      candidate.ownerId,
      Math.max(
        byOwner.get(candidate.ownerId) ?? 0,
        candidate.score,
      ),
    );
  }

  const ranked = [...byOwner.entries()]
    .map(([ownerId, score]) => ({
      ownerId,
      score,
    }))
    .sort((a, b) =>
      b.score - a.score ||
      a.ownerId.localeCompare(b.ownerId)
    );

  if (
    ranked.length > 1 &&
    ranked[0]!.score === ranked[1]!.score
  ) {
    return undefined;
  }

  return ranked[0]!.ownerId;
}

export function resolveSourceSemanticOwner(
  source: SourceRef,
  semanticIr: SemanticIr,
): string | undefined {
  const candidates: SemanticOwnerCandidate[] = [];

  for (const operation of semanticIr.state.operations) {
    const rank = sourceMatchRank(
      source,
      operation.source,
    );
    if (rank > 0) {
      candidates.push({
        ownerId: operation.executionRegionId,
        score: 40 + rank,
      });
    }
  }

  for (const edge of semanticIr.execution.edges) {
    const rank = sourceMatchRank(
      source,
      edge.source,
    );
    if (rank > 0) {
      candidates.push({
        ownerId: edge.from,
        score: 30 + rank,
      });
    }
  }

  for (const relation of semanticIr.temporal.relations) {
    const rank = sourceMatchRank(
      source,
      relation.source,
    );
    if (rank > 0) {
      candidates.push({
        ownerId: relation.from,
        score: 20 + rank,
      });
    }
  }

  for (const region of semanticIr.execution.regions) {
    const rank = regionMatchRank(source, region);
    if (rank > 0) {
      candidates.push({
        ownerId: region.id,
        score: 10 + rank,
      });
    }
  }

  return bestOwner(candidates);
}

export function bindSourceEvidenceSemanticOwners(
  evidence:
    readonly ConfirmedDefectSourceEvidence[] | undefined,
  semanticIr: SemanticIr | undefined,
): readonly ConfirmedDefectSourceEvidence[] | undefined {
  if (!evidence || evidence.length === 0) {
    return evidence;
  }
  if (!semanticIr) return evidence;

  return evidence.map((item) => {
    if (item.semanticOwnerId !== undefined) {
      return item;
    }

    const semanticOwnerId =
      resolveSourceSemanticOwner(
        item.source,
        semanticIr,
      );

    return semanticOwnerId === undefined
      ? item
      : {
          ...item,
          semanticOwnerId,
        };
  });
}


/** Transient reader evidence, not another persisted report or proof authority. */
export interface ApprovedReportSourceExcerpt {
  readonly issueId: string;
  readonly referenceIndex: number;
  readonly source: SourceRef;
  readonly artifactFingerprint: string;
  readonly fileSha256: string;
  readonly firstLine: number;
  readonly lines: readonly string[];
}

/**
 * Map Testing owns the selected inventory and authorized source acquisition.
 * This function only consumes caller-supplied bytes from that inspection;
 * it has no filesystem/network access and creates no new artifact permission.
 * The caller must already hold the approved ledger and matching inspection.
 */
export function projectApprovedReportSourceExcerpts(
  report: BugReportV2,
  selected: { readonly artifactId: string; readonly fingerprint: string; readonly fileInventory: readonly FileInventoryEntry[] },
  sourceBytes: ReadonlyMap<string, Uint8Array>,
): readonly ApprovedReportSourceExcerpt[] {
  const digest = selected.fingerprint.replace(/^sha256:/i, "").toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(digest) || report.map.artifact?.artifactId !== selected.artifactId ||
      report.map.artifact.fingerprint !== "sha256:" + digest) {
    throw new Error("Source excerpt selected artifact mismatch.");
  }
  const requests = report.bugs.filter(bug => !bug.fixed && bugReportV2IssueType(bug) === "BUG")
    .flatMap(bug => (bug.relevantCode ?? []).flatMap((entry, referenceIndex) => {
      const source = entry.source;
      if (!source) return [];
      if (source.artifactId !== selected.artifactId || source.relativePath !== entry.file ||
          validateSourceRef(source).length) throw new Error("Invalid source reference: " + bug.id);
      if (source.range?.lineStart === undefined) {
        if (source.range?.lineEnd !== undefined) throw new Error("Source excerpt lacks a start line.");
        return [];
      }
      return [{ issueId: bug.id, referenceIndex, source }];
    }));
  const files = new Map<string, FileInventoryEntry | null>();
  const requestedPaths = new Set(requests.map(item => item.source.relativePath));
  for (const file of selected.fileInventory) {
    if (requestedPaths.has(file.relativePath)) {
      files.set(file.relativePath, files.has(file.relativePath) ? null : file);
    }
  }
  const texts = new Map<string, { sha: string; lines: string[] }>();
  let totalBytes = 0;
  for (const path of requestedPaths) {
    const file = files.get(path);
    const bytes = sourceBytes.get(path);
    if (!file || !bytes || !/^[a-f0-9]{64}$/.test(file.contentHash ?? "") ||
        bytes.byteLength !== file.size || bytes.byteLength > 4 * 1024 * 1024 ||
        totalBytes + bytes.byteLength > 16 * 1024 * 1024) {
      throw new Error("Missing, ambiguous or oversized selected source: " + path);
    }
    const sha = createHash("sha256").update(bytes).digest("hex");
    if (sha !== file.contentHash) throw new Error("Selected source file SHA-256 mismatch: " + path);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text)) throw new Error("Source excerpt requires plain text: " + path);
    texts.set(path, { sha, lines: text.split(/\r\n|\n|\r/) });
    totalBytes += bytes.byteLength;
  }
  let excerptBytes = 0;
  return requests.map(request => {
    const text = texts.get(request.source.relativePath)!;
    const first = request.source.range!.lineStart!;
    const last = request.source.range!.lineEnd ?? first;
    if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || last < first ||
        last > text.lines.length || last - first + 1 > 120) {
      throw new Error("Selected source range unavailable or oversized: " + request.source.relativePath);
    }
    // Only the approved referenced lines, not adjacent unrelated code.
    const lines = text.lines.slice(first - 1, last);
    const size = Buffer.byteLength(lines.join("\n"), "utf8");
    excerptBytes += size;
    if (size > 64 * 1024 || excerptBytes > 2 * 1024 * 1024) throw new Error("Source excerpt exceeds presentation budget.");
    return { ...request, artifactFingerprint: digest, fileSha256: text.sha, firstLine: first, lines };
  });
}
