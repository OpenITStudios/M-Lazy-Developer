import {
  compareBugReportPreviewOrder,
} from "../preview.js";
import {
  shouldIncludeInDefaultBugReport,
} from "../decision.js";
import {
  bugFinderCategoryLabel,
} from "../vocabulary.js";
import {
  bugReportV2IssueType,
  type BugReportV2,
  type BugReportV2Bug,
} from "../v2.js";
import {
  BUG_REPORT_CLIENT_DOCUMENT_SCHEMA,
  type BugReportClientDocument,
  type BugReportClientIssue,
  type BugReportClientIssueStatus,
  type BugReportDeveloperGroup,
  type BugReportDeveloperOrganization,
} from "./model.js";

export interface ProjectBugReportClientDocumentOptions {
  readonly includeFixed?: boolean;
  readonly includeMinor?: boolean;
  /** Explicit reader purpose. Omission preserves existing tester behavior. */
  readonly purpose?: "developer" | "tester";
}

const severityLegend =
  [
    {
      severity: "blocker",
      label: "Blocker",
      meaning:
        "Stops normal progression, prevents the objective, or leaves no normal in-game recovery.",
    },
    {
      severity: "major",
      label: "Major",
      meaning:
        "Materially breaks core gameplay, important player state, or fairness while play can still continue or recover.",
    },
    {
      severity: "minor",
      label: "Minor",
      meaning:
        "Limited player-visible issue that does not materially affect core gameplay.",
    },
  ] as const;

function status(
  bug: BugReportV2Bug,
): BugReportClientIssueStatus {
  return bug.fixed ? "fixed" : "open";
}

export function deriveBugReportWorkChecklist(
  bug: BugReportV2Bug,
): readonly string[] {
  const items: string[] = [];

  items.push(
    bug.suggestedFix?.trim()
      ? "Apply the approved Resolution."
      : "Implement the smallest fix that removes the observed defect while preserving the expected gameplay contract.",
    "Retest using every How to Reproduce step and confirm the observed wrong result no longer occurs.",
    "Confirm the Expected result is reached on the same trigger path.",
  );

  for (const preserve of bug.mustPreserve ?? []) {
    items.push(
      "Verify preserved behavior: " + preserve,
    );
  }

  return items;
}

function projectIssue(
  bug: BugReportV2Bug,
  number: number,
  developer: boolean,
): BugReportClientIssue {
  return {
    number,
    ...(developer ? { developer: {
      foundBy: bug.foundBy,
      ...(bug.qaNumber === undefined ? {} : { qaNumber: bug.qaNumber }),
      ...(bug.placement === undefined ? {} : { placement: bug.placement }),
      ...(bug.displayCategory === undefined ? {} : { displayCategory: bug.displayCategory }),
      ...(bug.findingEvidence === undefined ? {} : { findingEvidence: bug.findingEvidence }),
      ...(bug.media === undefined ? {} : { media: bug.media }),
      ...(bug.reproductionProvenance === undefined ? {} : { reproductionProvenance: bug.reproductionProvenance }),
    } } : {}),
    id: bug.id,
    issueType: bugReportV2IssueType(bug),
    severity: bug.severity,
    status: status(bug),
    category: bugFinderCategoryLabel(bug.category),
    title: bug.title,
    issue: bug.problem,
    ...(bug.whyThisIsBug === undefined ? {} : { whyThisIsBug: bug.whyThisIsBug }),
    ...(bug.impact === undefined ? {} : { impact: bug.impact }),
    reproduction: [...(bug.reproduction ?? [])],
    observed: bug.observed,
    expected: bug.expected,
    ...(bug.suggestedFix === undefined
      ? {}
      : {
          recommendedResolution:
            bug.suggestedFix,
        }),
    ...(bug.aiAnalysis === undefined
      ? {}
      : {
          technicalAnalysis:
            bug.aiAnalysis,
        }),
    ...(bug.relevantCode === undefined
      ? {}
      : {
          relevantCode:
            bug.relevantCode,
        }),
    ...(bug.mustPreserve === undefined
      ? {}
      : {
          mustPreserve:
            bug.mustPreserve,
        }),
  };
}

/** Derive navigation and category counts from the single visible issue collection. */
export function deriveBugReportDeveloperOrganization(
  issues: readonly BugReportClientIssue[],
): BugReportDeveloperOrganization {
  const categories = { code: 0, visualAudio: 0, unclassified: 0 };
  const groups = new Map<string, BugReportDeveloperGroup & { issueIds: string[] }>();
  for (const issue of [...issues].sort(compareBugReportPreviewOrder)) {
    const context = issue.developer;
    if (context?.displayCategory === "code") categories.code++;
    else if (context?.displayCategory === "visual-audio") categories.visualAudio++;
    else categories.unclassified++;
    const placement = context?.placement;
    if (!placement) continue;
    const { section, key, label, order } = placement;
    const identity = section + ":" + key;
    let group = groups.get(identity);
    if (!group) {
      group = { section, key, label, order, issueIds: [] };
      groups.set(identity, group);
    }
    group.issueIds.push(issue.id);
  }
  return {
    categories,
    groups: [...groups.values()].sort((a, b) =>
      (a.section === b.section ? 0 : a.section === "flow" ? -1 : 1) ||
      a.order - b.order || a.key.localeCompare(b.key)),
  };
}

export function projectBugReportClientDocument(
  report: BugReportV2,
  options:
    ProjectBugReportClientDocumentOptions = {},
): BugReportClientDocument {
  const developer = options.purpose === "developer";
  if (developer && (options.includeFixed === true || options.includeMinor === false)) {
    throw new Error("Developer report uses all open approved bugs, including Minor.");
  }
  const includeFixed = developer ? false : options.includeFixed ?? false;
  const includeMinor = developer ? true : options.includeMinor ?? true;

  const population = developer
    ? report.bugs.filter(bug => !bug.fixed && bugReportV2IssueType(bug) === "BUG")
    : report.bugs;
  const visible = population
    .filter((bug) =>
      (includeFixed || !bug.fixed) &&
      (
        includeMinor ||
        shouldIncludeInDefaultBugReport(bug.severity)
      )
    )
    .slice()
    .sort(compareBugReportPreviewOrder);

  const openIssues =
    population.filter((bug) =>
      !bug.fixed &&
      (
        includeMinor ||
        shouldIncludeInDefaultBugReport(bug.severity)
      )
    ).length;
  const fixedIssues =
    population.filter((bug) =>
      bug.fixed &&
      (
        includeMinor ||
        shouldIncludeInDefaultBugReport(bug.severity)
      )
    ).length;

  const issues = visible.map(
    (bug, index) =>
      projectIssue(bug, index + 1, developer),
  );

  const blocker =
    visible.filter(
      (bug) => bug.severity === "blocker",
    ).length;
  const major =
    visible.filter(
      (bug) => bug.severity === "major",
    ).length;
  const minor =
    visible.filter(
      (bug) => bug.severity === "minor",
    ).length;

  const statement =
    issues.length === 0
      ? developer
        ? "No open approved bugs are recorded. This does not establish test coverage or a passed map."
        : "No open findings are recorded for this report."
      : (
          String(issues.length) +
          " open finding" +
          (issues.length === 1 ? "" : "s") +
          " are included in this report."
        );

  return {
    schema:
      BUG_REPORT_CLIENT_DOCUMENT_SCHEMA,
    title:
      report.map.name + " — Bug Report",
    subtitle: developer ? "Current approved open bugs" : "Current approved gameplay and design findings",
    map: {
      name: report.map.name,
      mapVersion: report.map.mapVersion,
      testedVersion:
        report.map.testedVersion,
    },
    summary: {
      visibleIssues: issues.length,
      openIssues,
      fixedIssues,
      blocker,
      major,
      minor,
      statement,
    },
    severityLegend:
      includeMinor
        ? severityLegend
        : severityLegend.filter(
            (entry) => entry.severity !== "minor",
          ),
    issues,
    ...(developer ? { developer: {
      baseVersion: report.map.baseVersion,
      ...(report.map.artifact === undefined ? {} : { artifact: report.map.artifact }),
      ...(report.map.testing === undefined ? {} : { testing: report.map.testing }),
      ...deriveBugReportDeveloperOrganization(issues),
    } } : {}),
  };
}
