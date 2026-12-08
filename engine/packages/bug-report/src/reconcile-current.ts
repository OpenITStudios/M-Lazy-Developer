import { reviewBugReportCopy } from "./copy-quality.js";
import { reviewBugReportReadiness } from "./report-readiness.js";
import {
  parseBugReportV2,
  type BugReportV2,
  type BugReportV2Bug,
} from "./v2.js";

export type CanonicalReportReconcileIssueCode =
  | "map-name-mismatch"
  | "map-version-mismatch"
  | "source-artifact-mismatch"
  | "base-version-mismatch"
  | "test-scope-mismatch"
  | "bug-id-semantic-conflict"
  | "source-reference-conflict"
  | "qa-number-conflict"
  | "evidence-context-conflict";

export interface CanonicalReportReconcileIssue {
  readonly code: CanonicalReportReconcileIssueCode;
  readonly bugId?: string;
  readonly message: string;
}

export type ReconcileCanonicalBugReportResult =
  | {
      readonly ok: true;
      readonly report: BugReportV2;
      readonly issues: readonly [];
    }
  | {
      readonly ok: false;
      readonly issues: readonly CanonicalReportReconcileIssue[];
    };

function sameBugIdentityMeaning(
  existing: BugReportV2Bug,
  incoming: BugReportV2Bug,
): boolean {
  return (
    existing.id === incoming.id &&
    existing.category === incoming.category
  );
}

/**
 * Reconcile a refreshed current-version audit into canonical report state.
 *
 * Safety rules:
 * - never cross map/version, Drive artifact, base-version or tested-scope boundaries;
 * - incoming content may refresh descriptive fields;
 * - generic reconciliation never changes an existing bug's fixed state;
 * - newly discovered bugs always start fixed=false;
 * - bugs omitted by a refreshed audit are retained instead of silently deleted;
 * - the same stable bug ID cannot be reused for a different semantic category.
 *
 * Verified repair completion is intentionally outside this function.
 */
export function reconcileCanonicalBugReport(
  existing: BugReportV2,
  incoming: BugReportV2,
): ReconcileCanonicalBugReportResult {
  const issues: CanonicalReportReconcileIssue[] = [];

  if (existing.map.name !== incoming.map.name) {
    issues.push({
      code: "map-name-mismatch",
      message:
        "Canonical reconciliation cannot cross map identity boundaries.",
    });
  }

  if (existing.map.mapVersion !== incoming.map.mapVersion) {
    issues.push({
      code: "map-version-mismatch",
      message:
        "Canonical reconciliation is current-version scoped and cannot merge different map versions.",
    });
  }

  // A repeated report of the same named map/version may still describe
  // a different world file or tested environment. Preserve fixed state only
  // within the same exact recorded source and test context.
  if (existing.map.drive !== incoming.map.drive) {
    issues.push({
      code: "source-artifact-mismatch",
      message:
        "Canonical reconciliation cannot carry a previous report's fixed state to another selected Drive artifact.",
    });
  }
  // A newly supplied or missing binding is not proof of identity continuity.
  if (existing.map.artifact?.artifactId !== incoming.map.artifact?.artifactId ||
      existing.map.artifact?.fingerprint !== incoming.map.artifact?.fingerprint) {
    issues.push({ code: "source-artifact-mismatch", message: "Selected artifact binding changed; explicit review is required." });
  }
  if (existing.map.baseVersion !== incoming.map.baseVersion) {
    issues.push({
      code: "base-version-mismatch",
      message:
        "Canonical reconciliation cannot silently carry fixed state across different base-version contexts.",
    });
  }
  if (existing.map.testedVersion !== incoming.map.testedVersion) {
    issues.push({
      code: "test-scope-mismatch",
      message:
        "Canonical reconciliation cannot silently carry fixed state across different tested-version or audit-scope records.",
    });
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  const existingById = new Map(
    existing.bugs.map((bug) => [bug.id, bug] as const),
  );

  for (const bug of incoming.bugs) {
    const previous = existingById.get(bug.id);
    if (
      previous !== undefined &&
      !sameBugIdentityMeaning(previous, bug)
    ) {
      issues.push({
        code: "bug-id-semantic-conflict",
        bugId: bug.id,
        message:
          "Stable Bug ID cannot be reused for a different canonical bug category.",
      });
    }
  }

  for (const bug of incoming.bugs) {
    const previous = existingById.get(bug.id);
    if (previous?.findingEvidence || previous?.media) {
      // Compare the parsed record values, not the input object's key ordering.
      const same = (a: unknown, b: unknown): boolean => {
        const stable = (value: unknown): unknown => Array.isArray(value) ? value.map(stable) :
          value !== null && typeof value === "object"
            ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, stable(v)]))
            : value;
        return JSON.stringify(stable(a)) === JSON.stringify(stable(b));
      };
      if ((previous.findingEvidence && !previous.findingEvidence.every(prior => bug.findingEvidence?.some(next => same(prior, next)))) ||
          (previous.media && !previous.media.every(prior => bug.media?.some(next => same(prior, next))))) {
        issues.push({ code: "evidence-context-conflict", bugId: bug.id,
          message: "Previously attributed evidence or media is absent or changed; review before refreshing." });
      }
      if (previous.foundBy !== bug.foundBy) {
        issues.push({ code: "evidence-context-conflict", bugId: bug.id,
          message: "Refresh cannot rewrite documented discovery origin." });
      }
    }
    if (previous?.qaNumber !== undefined && bug.qaNumber !== undefined && previous.qaNumber !== bug.qaNumber) {
      issues.push({ code: "qa-number-conflict", bugId: bug.id,
        message: "An assigned QA number cannot be changed by report refresh." });
    }
  }

  // An incoming narrative must not silently discard an already retained source
  // locator. A changed locator needs an explicit evidence reconciliation.
  for (const bug of incoming.bugs) {
    const previous = existingById.get(bug.id);
    for (const prior of previous?.relevantCode ?? []) {
      if (prior.source === undefined) continue;
      const source = prior.source;
      const retained = bug.relevantCode?.some(next => next.file === prior.file &&
        next.source?.artifactId === source.artifactId &&
        next.source.relativePath === source.relativePath &&
        next.source.jsonPointer === source.jsonPointer &&
        next.source.range?.lineStart === source.range?.lineStart &&
        next.source.range?.lineEnd === source.range?.lineEnd &&
        next.source.range?.columnStart === source.range?.columnStart &&
        next.source.range?.columnEnd === source.range?.columnEnd);
      if (!retained) {
        issues.push({
          code: "source-reference-conflict",
          bugId: bug.id,
          message: "Previously recorded source locator is absent or changed; review the evidence before refreshing the report.",
        });
      }
    }
  }
  if (issues.length > 0) {
    return { ok: false, issues };
  }

  const incomingIds = new Set(incoming.bugs.map((bug) => bug.id));

  const refreshed = incoming.bugs.map((bug) => {
    const previous = existingById.get(bug.id);
    return {
      ...bug,
      ...(previous?.qaNumber !== undefined ? { qaNumber: previous.qaNumber } : {}),
      ...(bug.placement === undefined && previous?.placement !== undefined ? { placement: previous.placement } : {}),
      ...(bug.displayCategory === undefined && previous?.displayCategory !== undefined ? { displayCategory: previous.displayCategory } : {}),
      fixed: previous?.fixed ?? false,
    };
  });

  const retained = existing.bugs.filter(
    (bug) => !incomingIds.has(bug.id),
  );

  const candidate: BugReportV2 = {
    schema: incoming.schema,
    map: {
      ...incoming.map,
      ...(existing.map.testing || incoming.map.testing ? { testing: { ...existing.map.testing, ...incoming.map.testing } } : {}),
    },
    repairBy: incoming.repairBy,
    bugs: [
      ...refreshed,
      ...retained,
    ],
  };

  const parsed = parseBugReportV2(candidate);
  if (!parsed.ok) {
    return {
      ok: false,
      issues: [{
        code: "bug-id-semantic-conflict",
        message:
          "Reconciled canonical report failed V2 validation: " +
          parsed.issues
            .map((issue) => issue.path + ": " + issue.message)
            .join("; "),
      }],
    };
  }

  const readiness = reviewBugReportReadiness(parsed.report.bugs);
  const copy = reviewBugReportCopy(parsed.report.bugs);
  if (readiness.length > 0 || copy.length > 0) {
    return {
      ok: false,
      issues: [{
        code: "bug-id-semantic-conflict",
        message:
          "Reconciled canonical report failed report-quality validation.",
      }],
    };
  }

  return {
    ok: true,
    report: parsed.report,
    issues: [],
  };
}
