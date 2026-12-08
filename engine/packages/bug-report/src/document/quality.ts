import type {
  BugReportClientDocument,
} from "./model.js";
import { deriveBugReportDeveloperOrganization } from "./project.js";

export type BugReportClientDocumentQualityIssueCode =
  | "summary-count-mismatch"
  | "summary-severity-mismatch"
  | "missing-title"
  | "missing-issue"
  | "missing-reproduction"
  | "missing-observed"
  | "missing-expected"
  | "duplicate-visible-number"
  | "duplicate-visible-title"
  | "developer-context-mismatch"
  | "developer-artifact-missing"
  | "developer-placement-missing"
  | "developer-category-missing"
  | "developer-identity-conflict"
  | "developer-organization-mismatch";

export interface BugReportClientDocumentQualityIssue {
  readonly code:
    BugReportClientDocumentQualityIssueCode;
  readonly path: string;
  readonly message: string;
}

function hasText(value: string): boolean {
  return value.trim().length > 0;
}

export function reviewBugReportClientDocument(
  document: BugReportClientDocument,
): readonly BugReportClientDocumentQualityIssue[] {
  const issues:
    BugReportClientDocumentQualityIssue[] = [];

  if (
    document.summary.visibleIssues !==
    document.issues.length
  ) {
    issues.push({
      code: "summary-count-mismatch",
      path: "summary.visibleIssues",
      message:
        "Visible issue count must match rendered issue detail count.",
    });
  }

  const severityCounts = {
    blocker: document.issues.filter(
      (issue) => issue.severity === "blocker",
    ).length,
    major: document.issues.filter(
      (issue) => issue.severity === "major",
    ).length,
    minor: document.issues.filter(
      (issue) => issue.severity === "minor",
    ).length,
  };

  if (
    document.summary.blocker !== severityCounts.blocker ||
    document.summary.major !== severityCounts.major ||
    document.summary.minor !== severityCounts.minor
  ) {
    issues.push({
      code: "summary-severity-mismatch",
      path: "summary",
      message:
        "Severity summary must match the visible issue set.",
    });
  }

  const numbers = new Set<number>();
  const titles = new Set<string>();

  document.issues.forEach(
    (issue, index) => {
      const path = "issues[" + index + "]";

      if (numbers.has(issue.number)) {
        issues.push({
          code: "duplicate-visible-number",
          path: path + ".number",
          message:
            "Client-visible issue numbers must be unique.",
        });
      }
      numbers.add(issue.number);

      const titleKey =
        issue.title.trim().toLowerCase();
      if (titles.has(titleKey)) {
        issues.push({
          code: "duplicate-visible-title",
          path: path + ".title",
          message:
            "Client-visible issue titles should not duplicate each other.",
        });
      }
      titles.add(titleKey);

      if (!hasText(issue.title)) {
        issues.push({
          code: "missing-title",
          path: path + ".title",
          message:
            "Client issue requires a clear plain-language title.",
        });
      }
      if (!hasText(issue.issue)) {
        issues.push({
          code: "missing-issue",
          path: path + ".issue",
          message:
            "Client issue requires a concise gameplay problem and impact.",
        });
      }
      if (
        issue.reproduction.length === 0 ||
        issue.reproduction.some(
          (step) => !hasText(step),
        )
      ) {
        issues.push({
          code: "missing-reproduction",
          path: path + ".reproduction",
          message:
            "Client issue requires clear in-game reproduction steps.",
        });
      }
      if (!hasText(issue.observed)) {
        issues.push({
          code: "missing-observed",
          path: path + ".observed",
          message:
            "Client issue requires the observed wrong result.",
        });
      }
      if (!hasText(issue.expected)) {
        issues.push({
          code: "missing-expected",
          path: path + ".expected",
          message:
            "Client issue requires the expected result.",
        });
      }
    },
  );

  if (document.developer) {
    const context = document.developer;
    const add = (code: BugReportClientDocumentQualityIssueCode, path: string, message: string) =>
      issues.push({ code, path, message });
    if (!context.artifact) add("developer-artifact-missing", "developer.artifact",
      "Developer report requires independently selected artifact context before publication.");
    if (document.summary.openIssues !== document.issues.length || document.summary.fixedIssues !== 0) {
      add("developer-context-mismatch", "summary", "Developer summary must describe only the open approved bug population.");
    }
    const ids = new Set<string>();
    const aliases = new Set<number>();
    for (const issue of document.issues) {
      const path = "issues." + issue.id;
      const reader = issue.developer;
      if (issue.status !== "open" || issue.issueType !== "BUG" || !reader) {
        add("developer-context-mismatch", path, "Developer report must contain open approved bugs with retained reader context.");
      }
      if (ids.has(issue.id)) add("developer-identity-conflict", path, "Duplicate canonical bug identity.");
      ids.add(issue.id);
      if (reader?.qaNumber !== undefined) {
        if (!Number.isSafeInteger(reader.qaNumber) || reader.qaNumber < 1 || aliases.has(reader.qaNumber)) {
          add("developer-identity-conflict", path + ".qaNumber", "Invalid or duplicate stable QA number.");
        }
        aliases.add(reader.qaNumber);
      }
      const placement = reader?.placement;
      if (!placement) {
        add("developer-placement-missing", path + ".placement", "Review placement before publishing; do not omit or guess this bug.");
      } else {
        const group = context.groups.find(item => item.section === placement.section && item.key === placement.key);
        if (!group || group.label !== placement.label || group.order !== placement.order) {
          add("developer-organization-mismatch", path + ".placement", "Issue placement conflicts with its navigation group.");
        }
      }
      if (reader?.displayCategory !== "code" && reader?.displayCategory !== "visual-audio") {
        add("developer-category-missing", path + ".displayCategory", "Review the display category before publishing.");
      }
    }
    const expected = deriveBugReportDeveloperOrganization(document.issues);
    const actual = context.categories;
    const categoryMismatch = actual.code !== expected.categories.code ||
      actual.visualAudio !== expected.categories.visualAudio ||
      actual.unclassified !== expected.categories.unclassified;
    const groupsMismatch = context.groups.length !== expected.groups.length ||
      expected.groups.some((group, index) => {
        const actual = context.groups[index];
        return !actual || actual.section !== group.section || actual.key !== group.key ||
          actual.label !== group.label || actual.order !== group.order ||
          actual.issueIds.length !== group.issueIds.length ||
          group.issueIds.some((id, i) => actual.issueIds[i] !== id);
      });
    if (categoryMismatch || groupsMismatch) add("developer-organization-mismatch", "developer",
      "Navigation and category counts must match the single visible bug population.");
  } else if (document.issues.some(issue => issue.developer !== undefined)) {
    issues.push({ code: "developer-context-mismatch", path: "developer",
      message: "Developer issue context requires an explicit developer document." });
  }

  return issues;
}
