import {
  classifyBugSeverity,
  shouldIncludeInDefaultBugReport,
} from "./decision.js";
import {
  validateConfirmedDefect,
  type ConfirmedDefect,
} from "./confirmed-defect.js";
import {
  buildBugReportFromConfirmedDefects,
} from "./project-confirmed-defect.js";
import type {
  ConfirmedDefectGroupResolution,
} from "./resolve-confirmed-defect-group.js";
import type {
  PromoteConfirmedBugsResult,
} from "./promote-v2.js";
import {
  parseBugReportV2,
  type BugReportV2,
  type BugReportV2Bug,
  type BugReportV2Map,
  type BugReportV2Placement,
  type BugReportV2RepairBy,
} from "./v2.js";
import { reconcileCanonicalBugReport } from "./reconcile-current.js";
import type {
  BugSeverity,
} from "./vocabulary.js";

export type ProposedBugReviewDecision =
  | "approve"
  | "reject"
  | "needs-discussion";

export interface ProposedBugReviewItem {
  readonly semanticKey: string;
  readonly severity: BugSeverity;
  readonly title: string;
  readonly issue: string;
  readonly expected: string;
  readonly reproduction: readonly string[];
}

export interface ProposedBugSet {
  readonly map: BugReportV2Map;
  /** Explicit opt-in for the developer report; absent preserves tester scope. */
  readonly includeMinor?: true;
  readonly items: readonly ProposedBugReviewItem[];
}

export interface ProposedBugDecision {
  readonly semanticKey: string;
  readonly decision: ProposedBugReviewDecision;
  readonly reason?: string;
}

/** Reviewed placement for one final canonical defect ID, after group resolution. */
export interface ApprovedQaPlacement {
  readonly bugId: string;
  readonly placement: BugReportV2Placement;
  readonly displayCategory: NonNullable<BugReportV2Bug["displayCategory"]>;
}

export interface ApprovedBugSet {
  readonly map: BugReportV2Map;
  /** Explicit reader metadata approved for the final promoted subset. */
  readonly readerPlacement?: readonly ApprovedQaPlacement[];
  readonly includeMinor?: true;
  readonly approvedSemanticKeys: readonly string[];
  readonly rejectedSemanticKeys: readonly string[];
  readonly decisions: readonly ProposedBugDecision[];
}

export type ApplyProposedBugReviewResult =
  | {
      readonly ok: true;
      readonly approved: ApprovedBugSet;
      readonly issues: readonly [];
    }
  | {
      readonly ok: false;
      readonly issues: readonly string[];
    };

export function projectProposedBugSet(
  map: BugReportV2Map,
  defects: readonly ConfirmedDefect[],
  options: { readonly includeMinor?: true } = {},
): ProposedBugSet {
  const items = defects
    .filter((defect) => {
      if (validateConfirmedDefect(defect).length > 0) {
        return false;
      }
      return options.includeMinor === true || shouldIncludeInDefaultBugReport(
        classifyBugSeverity(defect.impact),
      );
    })
    .map((defect) => ({
      semanticKey: defect.semanticKey,
      severity: classifyBugSeverity(defect.impact),
      title: defect.title,
      issue: defect.problem,
      expected: defect.expected.statement,
      reproduction: [...(defect.reproduction ?? [])],
    }))
    .sort((left, right) => {
      const rank: Readonly<Record<BugSeverity, number>> = {
        blocker: 0,
        major: 1,
        minor: 2,
      };
      const severity = rank[left.severity] - rank[right.severity];
      if (severity !== 0) return severity;
      return left.semanticKey.localeCompare(right.semanticKey);
    });

  return {
    map,
    ...(options.includeMinor === true ? { includeMinor: true as const } : {}),
    items,
  };
}

export function applyProposedBugReview(
  proposed: ProposedBugSet,
  decisions: readonly ProposedBugDecision[],
  readerPlacement?: readonly ApprovedQaPlacement[],
): ApplyProposedBugReviewResult {
  const issues: string[] = [];
  const itemKeys = new Set(
    proposed.items.map((item) => item.semanticKey),
  );
  const seen = new Set<string>();

  for (const decision of decisions) {
    if (seen.has(decision.semanticKey)) {
      issues.push(
        "Duplicate review decision for " +
          decision.semanticKey +
          ".",
      );
      continue;
    }
    seen.add(decision.semanticKey);

    if (!itemKeys.has(decision.semanticKey)) {
      issues.push(
        "Review decision does not match a proposed bug: " +
          decision.semanticKey +
          ".",
      );
    }

    if (
      decision.decision !== "approve" &&
      (!decision.reason || decision.reason.trim().length === 0)
    ) {
      issues.push(
        "Rejected or unresolved proposed bugs require a concise reason: " +
          decision.semanticKey +
          ".",
      );
    }
  }

  for (const item of proposed.items) {
    if (!seen.has(item.semanticKey)) {
      issues.push(
        "Proposed bug has no chat review decision: " +
          item.semanticKey +
          ".",
      );
    }
  }

  const unresolved = decisions.filter(
    (decision) =>
      itemKeys.has(decision.semanticKey) &&
      decision.decision === "needs-discussion",
  );
  if (unresolved.length > 0) {
    issues.push(
      "Proposed bug review still contains unresolved discussion items: " +
        unresolved
          .map((item) => item.semanticKey)
          .sort()
          .join(", ") +
        ".",
    );
  }

  if (issues.length > 0) {
    return {
      ok: false,
      issues,
    };
  }

  const approvedSemanticKeys = decisions
    .filter((item) => item.decision === "approve")
    .map((item) => item.semanticKey)
    .sort();
  const rejectedSemanticKeys = decisions
    .filter((item) => item.decision === "reject")
    .map((item) => item.semanticKey)
    .sort();

  return {
    ok: true,
    approved: {
      map: proposed.map,
      ...(readerPlacement === undefined ? {} : { readerPlacement }),
      ...(proposed.includeMinor === true ? { includeMinor: true as const } : {}),
      approvedSemanticKeys,
      rejectedSemanticKeys,
      decisions: [...decisions].sort((left, right) =>
        left.semanticKey.localeCompare(right.semanticKey)
      ),
    },
    issues: [],
  };
}

export function validateApprovedBugSet(
  approved: ApprovedBugSet,
): readonly string[] {
  const issues: string[] = [];
  const approvedKeys = new Set(approved.approvedSemanticKeys);
  const rejectedKeys = new Set(approved.rejectedSemanticKeys);
  const decisions = new Map<string, ProposedBugReviewDecision>();

  if (approvedKeys.size !== approved.approvedSemanticKeys.length) {
    issues.push("Approved semantic keys must be unique.");
  }
  if (rejectedKeys.size !== approved.rejectedSemanticKeys.length) {
    issues.push("Rejected semantic keys must be unique.");
  }

  for (const key of approvedKeys) {
    if (rejectedKeys.has(key)) {
      issues.push(
        "A proposed bug cannot be both approved and rejected: " +
          key +
          ".",
      );
    }
  }

  for (const item of approved.decisions) {
    if (decisions.has(item.semanticKey)) {
      issues.push(
        "Duplicate approved-set decision: " +
          item.semanticKey +
          ".",
      );
      continue;
    }
    decisions.set(item.semanticKey, item.decision);

    if (item.decision === "reject" && (!item.reason || item.reason.trim().length === 0)) {
      issues.push("Rejected approved-set decision requires a reason: " + item.semanticKey + ".");
    }

    if (item.decision === "needs-discussion") {
      issues.push(
        "Approved Bug Set cannot contain unresolved discussion: " +
          item.semanticKey +
          ".",
      );
    }
  }

  for (const key of approvedKeys) {
    if (decisions.get(key) !== "approve") {
      issues.push(
        "Approved semantic key lacks a matching approve decision: " +
          key +
          ".",
      );
    }
  }

  for (const key of rejectedKeys) {
    if (decisions.get(key) !== "reject") {
      issues.push(
        "Rejected semantic key lacks a matching reject decision: " +
          key +
          ".",
      );
    }
  }

  for (const [key, decision] of decisions) {
    if (
      decision === "approve" &&
      !approvedKeys.has(key)
    ) {
      issues.push(
        "Approve decision is missing from approvedSemanticKeys: " +
          key +
          ".",
      );
    }
    if (
      decision === "reject" &&
      !rejectedKeys.has(key)
    ) {
      issues.push(
        "Reject decision is missing from rejectedSemanticKeys: " +
          key +
          ".",
      );
    }
  }

  return issues;
}

/**
 * Assign aliases only on the complete, approved current ledger after any
 * reconciliation. Unselected legacy issues remain without an invented alias.
 * Placement/category are supplied by the reviewed workflow, not inferred here.
 */
export function assignApprovedQaNumbers(
  report: BugReportV2,
  selectedIds: readonly string[],
): BugReportV2 {
  const selected = new Set(selectedIds);
  const known = new Set(report.bugs.map(bug => bug.id));
  if (selected.size !== selectedIds.length || selectedIds.some(id => !known.has(id))) {
    throw new Error("QA assignment requires unique IDs from the complete approved ledger.");
  }
  let highest = 0;
  const used = new Set<number>();
  for (const bug of report.bugs) {
    if (bug.qaNumber === undefined) continue;
    if (!Number.isSafeInteger(bug.qaNumber) || bug.qaNumber < 1 || used.has(bug.qaNumber)) {
      throw new Error("Invalid existing QA number in approved ledger.");
    }
    used.add(bug.qaNumber);
    highest = Math.max(highest, bug.qaNumber);
  }
  const allocated = new Map<string, number>();
  for (const id of selectedIds) {
    const bug = report.bugs.find(item => item.id === id)!;
    if (bug.qaNumber !== undefined) continue;
    if ((bug.issueType ?? "BUG") !== "BUG" || bug.fixed) {
      throw new Error("Only open approved bugs can receive a new QA number.");
    }
    if (highest === Number.MAX_SAFE_INTEGER) throw new Error("QA number range exhausted.");
    allocated.set(id, ++highest);
  }
  return {
    ...report,
    bugs: report.bugs.map(bug => {
      const qaNumber = allocated.get(bug.id);
      return qaNumber === undefined ? bug : { ...bug, qaNumber };
    }),
  };
}

/**
 * Finish the existing approved build with explicit reader placement and the
 * complete current ledger. This operation never writes files. The authorized
 * caller must establish whether a previous ledger exists and pass its exact
 * current contents; null is only for an independently established first report.
 */
function finalizeApprovedReaderReport(
  promoted: PromoteConfirmedBugsResult,
  approved: ApprovedBugSet,
  previousReport: BugReportV2 | null | undefined,
): PromoteConfirmedBugsResult {
  if (!promoted.ok) return promoted;
  const invalid = (message: string): PromoteConfirmedBugsResult => ({
    ok: false, issues: [{ code: "invalid-confirmed-defect", message }],
  });
  const placement = approved.readerPlacement;
  if (placement === undefined) {
    return previousReport === undefined ? promoted : invalid("Previous ledger requires explicit approved reader placement.");
  }
  if (previousReport === undefined || !promoted.report.map.artifact) {
    return invalid("Reader report requires selected artifact identity and explicit previous-ledger context.");
  }
  if (!Array.isArray(placement)) return invalid("Expected reviewed reader placement records.");
  const byId = new Map<string, ApprovedQaPlacement>();
  const promotedIds = new Set(promoted.report.bugs.map(bug => bug.id));
  for (const item of placement) {
    if (!item || typeof item.bugId !== "string" || byId.has(item.bugId) || !promotedIds.has(item.bugId)) {
      return invalid("Reader placement must identify each final promoted bug exactly once.");
    }
    if (!item.placement || (item.displayCategory !== "code" && item.displayCategory !== "visual-audio")) {
      return invalid("Reader placement and display category must be explicitly supplied.");
    }
    byId.set(item.bugId, item);
  }
  if (byId.size !== promotedIds.size) return invalid("Every promoted bug requires reviewed reader placement.");
  const placed = parseBugReportV2({
    ...promoted.report,
    bugs: promoted.report.bugs.map(bug => {
      const item = byId.get(bug.id)!;
      return { ...bug, placement: item.placement, displayCategory: item.displayCategory };
    }),
  });
  if (!placed.ok) return invalid("Invalid reader placement: " + placed.issues.map(item => item.message).join("; "));
  for (const bug of placed.report.bugs) {
    const trace = bug.reproductionProvenance?.stepEvidence;
    const known = new Set([
      ...(bug.findingEvidence ?? []).flatMap(item => item.evidenceIds),
      ...(trace ? [...trace.startingCondition, ...trace.actions.flat(), ...trace.observableFailure] : []),
    ]);
    if (!bug.placement || bug.placement.evidenceIds.some(id => !known.has(id))) {
      return invalid("Reader placement cites evidence outside the promoted defect: " + bug.id);
    }
  }
  let complete = placed.report;
  if (previousReport !== null) {
    const previous = parseBugReportV2(previousReport);
    if (!previous.ok) return invalid("Previous ledger is not valid Bug Report V2.");
    const reconciled = reconcileCanonicalBugReport(previous.report, complete);
    if (!reconciled.ok) return invalid("Reader ledger reconciliation failed: " + reconciled.issues.map(item => item.message).join("; "));
    complete = reconciled.report;
  }
  // Never allocate from the fresh subset: retained and fixed issues reserve their
  // aliases. Sort only the new assignment requests, not existing aliases.
  const selected = complete.bugs.filter(bug => promotedIds.has(bug.id) && !bug.fixed &&
    (bug.issueType ?? "BUG") === "BUG").map(bug => bug.id).sort();
  try {
    const numbered = parseBugReportV2(assignApprovedQaNumbers(complete, selected));
    return numbered.ok ? { ok: true, report: numbered.report, issues: [] } :
      invalid("Numbered ledger failed V2 validation: " + numbered.issues.map(item => item.message).join("; "));
  } catch (error) {
    return invalid(error instanceof Error ? error.message : String(error));
  }
}

export function buildBugReportFromApprovedBugSet(
  input: {
    readonly approved: ApprovedBugSet;
    readonly repairBy: BugReportV2RepairBy;
    readonly defects: readonly ConfirmedDefect[];
    /** Explicit complete current ledger, or null for an established first report. */
    readonly previousReport?: BugReportV2 | null;
    readonly groupResolutions?:
      readonly ConfirmedDefectGroupResolution[];
  },
): PromoteConfirmedBugsResult {
  const approvalIssues =
    validateApprovedBugSet(input.approved);
  if (approvalIssues.length > 0) {
    return {
      ok: false,
      issues: approvalIssues.map((message) => ({
        code: "invalid-confirmed-defect" as const,
        message,
      })),
    };
  }

  const currentProposedKeys = new Set(
    projectProposedBugSet(input.approved.map, input.defects, {
      ...(input.approved.includeMinor === true ? { includeMinor: true as const } : {}),
    })
      .items.map((item) => item.semanticKey),
  );
  const reviewDecisionKeys = new Set(
    input.approved.decisions.map((item) => item.semanticKey),
  );
  const missingDecisions = [...currentProposedKeys]
    .filter((key) => !reviewDecisionKeys.has(key));
  const staleDecisions = [...reviewDecisionKeys]
    .filter((key) => !currentProposedKeys.has(key));
  if (missingDecisions.length > 0 || staleDecisions.length > 0) {
    return {
      ok: false,
      issues: [{
        code: "invalid-confirmed-defect" as const,
        message:
          "Approved review decisions no longer match the current proposed defect set." +
          (missingDecisions.length > 0
            ? " Missing decisions: " + missingDecisions.sort().join(", ") + "."
            : "") +
          (staleDecisions.length > 0
            ? " Stale decisions: " + staleDecisions.sort().join(", ") + "."
            : ""),
      }],
    };
  }

  const approvedKeys = new Set(
    input.approved.approvedSemanticKeys,
  );
  const defectByKey = new Map(
    input.defects.map((defect) => [
      defect.semanticKey,
      defect,
    ]),
  );

  const missing = [...approvedKeys].filter(
    (key) => !defectByKey.has(key),
  );
  if (missing.length > 0) {
    return {
      ok: false,
      issues: missing.map((key) => ({
        code: "invalid-confirmed-defect" as const,
        message:
          "Approved proposed bug no longer exists in current confirmed defects: " +
          key +
          ".",
      })),
    };
  }

  const defects = input.approved.approvedSemanticKeys
    .map((key) => defectByKey.get(key)!)
    .filter(Boolean);

  if (defects.length === 0) {
    return {
      ok: false,
      issues: [{
        code: "no-confirmed-bugs",
        message:
          "No approved gameplay bugs remain after chat review; do not generate a bug-report artifact.",
      }],
    };
  }

  return finalizeApprovedReaderReport(buildBugReportFromConfirmedDefects({
    map: input.approved.map,
    repairBy: input.repairBy,
    defects,
    ...(input.groupResolutions === undefined
      ? {}
      : { groupResolutions: input.groupResolutions }),
  }), input.approved, input.previousReport);
}
