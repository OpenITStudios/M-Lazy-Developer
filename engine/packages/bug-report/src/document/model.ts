import type {
  BugSeverity,
} from "../vocabulary.js";
import type {
  BugReportV2Bug,
  BugReportV2IssueType,
  BugReportV2Map,
  BugReportV2Placement,
  BugReportV2RelevantCode,
} from "../v2.js";

export const BUG_REPORT_CLIENT_DOCUMENT_SCHEMA =
  "m-bedrock-bug-report-client-document/v1" as const;

export type BugReportClientIssueStatus =
  | "open"
  | "fixed";

export interface BugReportClientDocumentMap {
  readonly name: string;
  readonly mapVersion: string;
  readonly testedVersion: string;
}

export interface BugReportClientDocumentSummary {
  readonly visibleIssues: number;
  readonly openIssues: number;
  readonly fixedIssues: number;
  readonly blocker: number;
  readonly major: number;
  readonly minor: number;
  readonly statement: string;
}

export interface BugReportClientSeverityLegendItem {
  readonly severity: BugSeverity;
  readonly label: string;
  readonly meaning: string;
}

/** Optional developer-facing facts, copied from the approved ledger only. */
export type BugReportDeveloperIssueContext = Pick<BugReportV2Bug,
  "foundBy" | "qaNumber" | "placement" | "displayCategory" |
  "findingEvidence" | "media" | "reproductionProvenance">;

export interface BugReportDeveloperGroup extends Pick<BugReportV2Placement, "section" | "key" | "label" | "order"> {
  /** Navigation references, never a duplicate issue collection. */
  readonly issueIds: readonly string[];
}

export interface BugReportDeveloperOrganization {
  readonly groups: readonly BugReportDeveloperGroup[];
  readonly categories: {
    readonly code: number;
    readonly visualAudio: number;
    readonly unclassified: number;
  };
}

export interface BugReportDeveloperContext extends BugReportDeveloperOrganization, Pick<BugReportV2Map, "baseVersion" | "artifact" | "testing"> {}

export interface BugReportClientIssue {
  readonly developer?: BugReportDeveloperIssueContext;
  readonly number: number;
  readonly id: string;
  readonly issueType: BugReportV2IssueType;
  readonly severity: BugSeverity;
  readonly status: BugReportClientIssueStatus;
  readonly category: string;
  readonly title: string;
  readonly issue: string;
  readonly whyThisIsBug?: string;
  readonly impact?: string;
  readonly reproduction: readonly string[];
  readonly observed: string;
  readonly expected: string;
  readonly recommendedResolution?: string;
  readonly technicalAnalysis?: string;
  readonly relevantCode?: readonly BugReportV2RelevantCode[];
  readonly mustPreserve?: readonly string[];
}

export interface BugReportClientDocument {
  readonly schema:
    typeof BUG_REPORT_CLIENT_DOCUMENT_SCHEMA;
  readonly title: string;
  readonly subtitle: string;
  readonly map: BugReportClientDocumentMap;
  readonly summary: BugReportClientDocumentSummary;
  readonly severityLegend:
    readonly BugReportClientSeverityLegendItem[];
  readonly issues: readonly BugReportClientIssue[];
  readonly developer?: BugReportDeveloperContext;
}
