import {
  BUG_FINDER_CATEGORIES,
  BUG_SEVERITIES,
  type BugFinderCategory,
  type BugSeverity,
} from "./vocabulary.js";
import type { BugReportParseIssue } from "./parse.js";
import type { BugTriggerGameplayBasis, BugTriggerStepEvidence } from "./bug-trigger.js";
import { validateSourceRef, type SourceRef, type SourceRange } from "../../project-model/src/project/source-ref.js";

export const BUG_REPORT_V2_SCHEMA = "m-bedrock-bug-report/v2" as const;

/**
 * Canonical persisted-field labels.
 *
 * This is not the tester-facing presentation contract.
 * Reader-facing labels are owned by PREVIEW.md / preview.ts
 * (for example Problem → Issue, Reproduction → Bug Trigger
 * (In-Game), Suggested Fix → Solution, AI Analysis →
 * Technical Analysis).
 */
export const BUG_REPORT_V2_LABELS = {
  mapVersion: "Map Version",
  drive: "Map Drive",
  baseVersion: "Base Version",
  testedVersion: "Tested Version",
  repairBy: "Repair By",
  bugs: "Bugs",
  fixed: "Fixed",
  severity: "Severity",
  category: "Category",
  foundBy: "Found By",
  issueType: "Issue Type",
  problem: "Problem",
  whyThisIsBug: "Why This Is a Bug",
  impact: "Impact",
  expected: "Expected",
  observed: "Observed",
  reproduction: "Reproduction",
  reproductionProvenance: "Reproduction Source Evidence (Unverified Reference)",
  aiAnalysis: "AI Analysis",
  relevantCode: "Relevant Code",
  suggestedFix: "Suggested Fix",
  mustPreserve: "Must Preserve",
} as const;

export const BUG_REPORT_V2_REPAIR_BY_VALUES = [
  "chatgpt",
  "developer",
] as const;

export const BUG_REPORT_V2_FOUND_BY_VALUES = [
  "ai",
  "tester",
] as const;

export type BugReportV2RepairBy =
  (typeof BUG_REPORT_V2_REPAIR_BY_VALUES)[number];
export type BugReportV2FoundBy =
  (typeof BUG_REPORT_V2_FOUND_BY_VALUES)[number];

export const BUG_REPORT_V2_ISSUE_TYPES = [
  "BUG",
  "DESIGN_MISMATCH",
] as const;

export type BugReportV2IssueType =
  (typeof BUG_REPORT_V2_ISSUE_TYPES)[number];

/** Identity reference to the independently selected project artifact. */
export interface BugReportV2Artifact {
  readonly artifactId: string;
  readonly fingerprint: string;
}

export interface BugReportV2TestingInformation {
  readonly human?: {
    readonly date?: string;
    readonly players?: number;
    readonly scope: string;
    readonly evidenceIds: readonly string[];
  };
  readonly ai?: {
    readonly method: "source-inspection" | "runtime-observation" | "source-and-runtime";
    readonly scope: string;
    readonly limitation?: string;
    readonly evidenceIds: readonly string[];
  };
}

export interface BugReportV2Map {
  readonly artifact?: BugReportV2Artifact;
  readonly testing?: BugReportV2TestingInformation;
  readonly name: string;
  readonly mapVersion: string;
  readonly drive: string;
  readonly baseVersion: string;
  readonly testedVersion: string;
}

/** Deterministic and filesystem-safe exported bug-report filename. */
export function buildBugReportFileName(
  map: Pick<BugReportV2Map, "name" | "mapVersion">,
): string {
  const name = map.name.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "Map";
  const version = map.mapVersion.trim()
    .replace(/^v/i, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "unknown";
  return `${name}-v${version}-BugReport.json`;
}

export interface BugReportV2RelevantCode {
  readonly file: string;
  readonly reason: string;
  /** Retained source locator, not independently verified bytes or runtime proof. */
  readonly source?: SourceRef;
}

/** Optional source-bound authoring provenance; NEVER a gameplay test result. */
export interface BugReportV2ReproductionProvenance {
  readonly gameplayBasis: BugTriggerGameplayBasis;
  readonly stepEvidence: BugTriggerStepEvidence;
}

/** Approved reader placement, never inferred by the renderer. */
export interface BugReportV2Placement {
  readonly section: "flow" | "systems";
  readonly key: string;
  readonly label: string;
  readonly order: number;
  readonly evidenceIds: readonly string[];
}

/** Attributed evidence references; not an independently verified test receipt. */
export interface BugReportV2FindingEvidence {
  readonly origin: "tester" | "ai";
  readonly basis: "tester-reproduction" | "authored-contract-violation" | "runtime-observation";
  readonly statement: string;
  readonly evidenceIds: readonly string[];
}

/** Original media stays in the selected report/evidence directory. */
export interface BugReportV2Media {
  readonly evidenceId: string;
  readonly path: string;
  readonly sha256: string;
  readonly kind: "image" | "video" | "log";
  readonly title: string;
  readonly caption: string;
}

export interface BugReportV2Bug {
  readonly findingEvidence?: readonly BugReportV2FindingEvidence[];
  readonly media?: readonly BugReportV2Media[];
  readonly id: string;
  /** Stable report-local alias, not the canonical defect identity. */
  readonly qaNumber?: number;
  readonly placement?: BugReportV2Placement;
  readonly displayCategory?: "code" | "visual-audio";
  readonly fixed: boolean;
  readonly severity: BugSeverity;
  readonly category: BugFinderCategory;
  readonly foundBy: BugReportV2FoundBy;
  readonly issueType?: BugReportV2IssueType;
  readonly title: string;
  readonly problem: string;
  readonly whyThisIsBug?: string;
  readonly impact?: string;
  readonly expected: string;
  readonly observed: string;
  readonly reproduction?: readonly string[];
  readonly reproductionProvenance?: BugReportV2ReproductionProvenance;
  readonly aiAnalysis?: string;
  readonly relevantCode?: readonly BugReportV2RelevantCode[];
  readonly suggestedFix?: string;
  readonly mustPreserve?: readonly string[];
}

export interface BugReportV2 {
  readonly schema: typeof BUG_REPORT_V2_SCHEMA;
  readonly map: BugReportV2Map;
  readonly repairBy: BugReportV2RepairBy;
  readonly bugs: readonly BugReportV2Bug[];
}

export type BugReportV2ParseResult =
  | {
      readonly ok: true;
      readonly report: BugReportV2;
      readonly issues: readonly [];
    }
  | {
      readonly ok: false;
      readonly issues: readonly BugReportParseIssue[];
    };

const categories =
  new Set<BugFinderCategory>(BUG_FINDER_CATEGORIES);

const severities =
  new Set<BugSeverity>(BUG_SEVERITIES);

const repairByValues =
  new Set<BugReportV2RepairBy>(BUG_REPORT_V2_REPAIR_BY_VALUES);

const foundByValues =
  new Set<BugReportV2FoundBy>(BUG_REPORT_V2_FOUND_BY_VALUES);

const issueTypes =
  new Set<BugReportV2IssueType>(BUG_REPORT_V2_ISSUE_TYPES);

function object(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(
  value: unknown,
): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function rejectUnknown(
  value: Record<string, unknown>,
  allowed: readonly string[],
  path: string,
  issues: BugReportParseIssue[],
): void {
  const set = new Set(allowed);
  for (const key of Object.keys(value)) {
    if (!set.has(key)) {
      issues.push({
        code: "unknown-field",
        path: path + "." + key,
        message: "Unknown field is not part of M-Bedrock Bug Report V2.",
      });
    }
  }
}

function requiredText(
  value: Record<string, unknown>,
  key: string,
  path: string,
  issues: BugReportParseIssue[],
): string | undefined {
  if (!text(value[key])) {
    issues.push({
      code: key in value ? "invalid-type" : "missing-field",
      path: path + "." + key,
      message: "Expected a non-empty string.",
    });
    return undefined;
  }
  return value[key];
}

function stringList(
  value: unknown,
  path: string,
  issues: BugReportParseIssue[],
): readonly string[] | undefined {
  if (value === undefined) return undefined;
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.some((item) => !text(item))
  ) {
    issues.push({
      code: "invalid-type",
      path,
      message: "Expected a non-empty array of non-empty strings.",
    });
    return undefined;
  }
  return value;
}

function parseArtifact(value: unknown, issues: BugReportParseIssue[]): BugReportV2Artifact | undefined {
  if (value === undefined) return undefined;
  const path = "map.artifact";
  if (!object(value)) {
    issues.push({ code: "invalid-type", path, message: "Expected a selected artifact reference." });
    return undefined;
  }
  rejectUnknown(value, ["artifactId", "fingerprint"], path, issues);
  const artifactId = requiredText(value, "artifactId", path, issues);
  const fingerprint = requiredText(value, "fingerprint", path, issues);
  if (fingerprint !== undefined && !/^sha256:[a-f0-9]{64}$/.test(fingerprint)) {
    issues.push({ code: "invalid-value", path: path + ".fingerprint", message: "Expected canonical sha256: digest." });
    return undefined;
  }
  return artifactId && fingerprint ? { artifactId, fingerprint } : undefined;
}

function requiredEvidenceIds(value: unknown, path: string, issues: BugReportParseIssue[]): readonly string[] | undefined {
  const ids = stringList(value, path, issues);
  if (!ids || new Set(ids).size !== ids.length) {
    issues.push({ code: "semantic-error", path, message: "Expected nonempty unique evidence IDs." });
    return undefined;
  }
  return ids;
}

function parseTesting(value: unknown, issues: BugReportParseIssue[]): BugReportV2TestingInformation | undefined {
  if (value === undefined) return undefined;
  const path = "map.testing";
  if (!object(value)) {
    issues.push({ code: "invalid-type", path, message: "Expected testing information." });
    return undefined;
  }
  rejectUnknown(value, ["human", "ai"], path, issues);
  let human: BugReportV2TestingInformation["human"];
  let ai: BugReportV2TestingInformation["ai"];
  if (value.human !== undefined) {
    const raw = value.human;
    const p = path + ".human";
    if (!object(raw)) issues.push({ code: "invalid-type", path: p, message: "Expected human playtest context." });
    else {
      rejectUnknown(raw, ["date", "players", "scope", "evidenceIds"], p, issues);
      const scope = requiredText(raw, "scope", p, issues);
      const evidenceIds = requiredEvidenceIds(raw.evidenceIds, p + ".evidenceIds", issues);
      const date = raw.date === undefined ? undefined : requiredText(raw, "date", p, issues);
      if (date !== undefined && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
        issues.push({ code: "invalid-value", path: p + ".date", message: "Expected an actual ISO calendar date." });
      }
      const players = raw.players;
      if (players !== undefined && (typeof players !== "number" || !Number.isSafeInteger(players) || players < 1)) {
        issues.push({ code: "invalid-value", path: p + ".players", message: "Expected a positive player count." });
      }
      if (scope && evidenceIds) human = { scope, evidenceIds, ...(date === undefined ? {} : { date }),
        ...(typeof players === "number" ? { players } : {}) };
    }
  }
  if (value.ai !== undefined) {
    const raw = value.ai;
    const p = path + ".ai";
    if (!object(raw)) issues.push({ code: "invalid-type", path: p, message: "Expected AI checker context." });
    else {
      rejectUnknown(raw, ["method", "scope", "limitation", "evidenceIds"], p, issues);
      const method = raw.method;
      const scope = requiredText(raw, "scope", p, issues);
      const evidenceIds = requiredEvidenceIds(raw.evidenceIds, p + ".evidenceIds", issues);
      const limitation = raw.limitation === undefined ? undefined : requiredText(raw, "limitation", p, issues);
      if (method !== "source-inspection" && method !== "runtime-observation" && method !== "source-and-runtime") {
        issues.push({ code: "invalid-value", path: p + ".method", message: "Unknown AI inspection method." });
      } else if (scope && evidenceIds) ai = { method, scope, evidenceIds, ...(limitation === undefined ? {} : { limitation }) };
    }
  }
  if (!human && !ai) {
    issues.push({ code: "semantic-error", path, message: "Testing information requires at least one supported source." });
    return undefined;
  }
  return { ...(human ? { human } : {}), ...(ai ? { ai } : {}) };
}

function parseMap(
  value: unknown,
  issues: BugReportParseIssue[],
): BugReportV2Map | undefined {
  if (!object(value)) {
    issues.push({
      code: "invalid-type",
      path: "map",
      message: "Expected a map object.",
    });
    return undefined;
  }

  rejectUnknown(
    value,
    ["name", "mapVersion", "drive", "baseVersion", "testedVersion", "artifact", "testing"],
    "map",
    issues,
  );

  const name = requiredText(value, "name", "map", issues);
  const mapVersion = requiredText(value, "mapVersion", "map", issues);
  const drive = requiredText(value, "drive", "map", issues);
  const baseVersion = requiredText(value, "baseVersion", "map", issues);
  const testedVersion = requiredText(value, "testedVersion", "map", issues);
  const artifact = parseArtifact(value.artifact, issues);
  const testing = parseTesting(value.testing, issues);
  if (testing && !artifact) issues.push({ code: "semantic-error", path: "map.testing",
    message: "Testing context requires selected artifact identity." });

  if (
    drive !== undefined &&
    !drive.startsWith("https://drive.google.com/")
  ) {
    issues.push({
      code: "invalid-value",
      path: "map.drive",
      message: "Map drive must be a Google Drive URL.",
    });
  }

  return (
    name &&
    mapVersion &&
    drive &&
    drive.startsWith("https://drive.google.com/") &&
    baseVersion &&
    testedVersion
  )
    ? { name, mapVersion, drive, baseVersion, testedVersion, ...(artifact ? { artifact } : {}), ...(testing ? { testing } : {}) }
    : undefined;
}

function parseRelevantCodeSource(
  value: unknown,
  file: string | undefined,
  path: string,
  issues: BugReportParseIssue[],
): SourceRef | undefined {
  if (value === undefined) return undefined;
  const before = issues.length;
  if (!object(value)) {
    issues.push({ code: "invalid-type", path, message: "Expected a source reference object." });
    return undefined;
  }
  rejectUnknown(value, ["artifactId", "relativePath", "range", "jsonPointer"], path, issues);
  const artifactId = requiredText(value, "artifactId", path, issues);
  const relativePath = requiredText(value, "relativePath", path, issues);
  if (relativePath !== undefined && relativePath !== file) {
    issues.push({ code: "semantic-error", path: path + ".relativePath",
      message: "Source reference must identify the same file as Relevant Code." });
  }
  let range: SourceRange | undefined;
  if (value.range !== undefined) {
    if (!object(value.range)) {
      issues.push({ code: "invalid-type", path: path + ".range", message: "Expected a source range object." });
    } else {
      const keys = ["lineStart", "lineEnd", "columnStart", "columnEnd"] as const;
      rejectUnknown(value.range, keys, path + ".range", issues);
      range = {};
      for (const key of keys) {
        const position = value.range[key];
        if (position === undefined) continue;
        if (typeof position !== "number" || !Number.isSafeInteger(position) || position < 1) {
          issues.push({ code: "invalid-value", path: path + ".range." + key,
            message: "Expected a positive safe integer." });
        } else range[key] = position;
      }
    }
  }
  if (value.jsonPointer !== undefined && typeof value.jsonPointer !== "string") {
    issues.push({ code: "invalid-type", path: path + ".jsonPointer", message: "Expected a JSON pointer string." });
  }
  if (!artifactId || !relativePath || issues.length !== before) return undefined;
  const source: SourceRef = {
    artifactId, relativePath,
    ...(range === undefined ? {} : { range }),
    ...(typeof value.jsonPointer === "string" ? { jsonPointer: value.jsonPointer } : {}),
  };
  for (const message of validateSourceRef(source)) {
    issues.push({ code: "semantic-error", path, message });
  }
  return issues.length === before ? source : undefined;
}

function parseRelevantCode(
  value: unknown,
  path: string,
  issues: BugReportParseIssue[],
): readonly BugReportV2RelevantCode[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length === 0) {
    issues.push({
      code: "invalid-type",
      path,
      message: "Expected a non-empty relevantCode array.",
    });
    return undefined;
  }

  const parsed: BugReportV2RelevantCode[] = [];
  value.forEach((entry, index) => {
    const itemPath = path + "[" + index + "]";
    if (!object(entry)) {
      issues.push({
        code: "invalid-type",
        path: itemPath,
        message: "Expected a relevantCode object.",
      });
      return;
    }
    rejectUnknown(entry, ["file", "reason", "source"], itemPath, issues);
    const file = requiredText(entry, "file", itemPath, issues);
    const reason = requiredText(entry, "reason", itemPath, issues);
    const source = parseRelevantCodeSource(entry.source, file, itemPath + ".source", issues);
    if (file && reason) parsed.push({ file, reason, ...(source === undefined ? {} : { source }) });
  });

  return parsed.length === value.length ? parsed : undefined;
}

function parseReproductionProvenance(
  value: unknown,
  reproduction: readonly string[] | undefined,
  path: string,
  issues: BugReportParseIssue[],
): BugReportV2ReproductionProvenance | undefined {
  if (value === undefined) return undefined;
  if (!object(value)) {
    issues.push({ code: "invalid-type", path, message: "Expected reproduction provenance object." });
    return undefined;
  }
  rejectUnknown(value, ["gameplayBasis", "stepEvidence"], path, issues);
  const gameplayBasis = value.gameplayBasis;
  const basisValid = ["authored-gameplay", "runtime-gameplay", "tester-gameplay"]
    .includes(gameplayBasis as string);
  if (!basisValid) {
    issues.push({ code: "invalid-value", path: path + ".gameplayBasis",
      message: "Unknown gameplay evidence basis." });
  }
  const raw = value.stepEvidence;
  if (!object(raw)) {
    issues.push({ code: "invalid-type", path: path + ".stepEvidence",
      message: "Expected step-by-step source evidence." });
    return undefined;
  }
  rejectUnknown(raw, ["startingCondition", "actions", "observableFailure"],
    path + ".stepEvidence", issues);
  const startingCondition = stringList(raw.startingCondition,
    path + ".stepEvidence.startingCondition", issues);
  const observableFailure = stringList(raw.observableFailure,
    path + ".stepEvidence.observableFailure", issues);
  let actions: readonly (readonly string[])[] | undefined;
  if (!Array.isArray(raw.actions)) {
    issues.push({ code: "invalid-type", path: path + ".stepEvidence.actions",
      message: "Expected one source-evidence list per authored player action." });
  } else {
    const parsed = raw.actions.map((entry, index) =>
      stringList(entry, path + ".stepEvidence.actions[" + index + "]", issues));
    if (parsed.every((entry) => entry !== undefined)) {
      actions = parsed as readonly (readonly string[])[];
    }
  }
  if (reproduction === undefined || reproduction.length < 2 ||
      reproduction.length > 5 || actions?.length !== reproduction.length - 2) {
    issues.push({ code: "semantic-error", path,
      message: "Reproduction evidence must match the setup, actions and outcome of 2-5 reproduction steps." });
  }
  if (!basisValid || !startingCondition || !actions || !observableFailure ||
      reproduction === undefined || reproduction.length < 2 ||
      reproduction.length > 5 || actions.length !== reproduction.length - 2) {
    return undefined;
  }
  return {
    gameplayBasis: gameplayBasis as BugTriggerGameplayBasis,
    stepEvidence: { startingCondition, actions, observableFailure },
  };
}

function parsePlacement(
  value: unknown,
  path: string,
  issues: BugReportParseIssue[],
): BugReportV2Placement | undefined {
  if (value === undefined) return undefined;
  const before = issues.length;
  if (!object(value)) {
    issues.push({ code: "invalid-type", path, message: "Expected a report placement object." });
    return undefined;
  }
  rejectUnknown(value, ["section", "key", "label", "order", "evidenceIds"], path, issues);
  const section = value.section;
  if (section !== "flow" && section !== "systems") {
    issues.push({ code: "invalid-value", path: path + ".section", message: "Expected flow or systems." });
  }
  const key = requiredText(value, "key", path, issues);
  if (key !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) {
    issues.push({ code: "invalid-value", path: path + ".key", message: "Expected a stable lowercase group key." });
  }
  const label = requiredText(value, "label", path, issues);
  const order = value.order;
  if (typeof order !== "number" || !Number.isSafeInteger(order) || order < 0) {
    issues.push({ code: "invalid-value", path: path + ".order", message: "Expected a nonnegative safe integer." });
  }
  const evidenceIds = stringList(value.evidenceIds, path + ".evidenceIds", issues);
  if (!evidenceIds) {
    issues.push({ code: "semantic-error", path: path + ".evidenceIds", message: "Placement requires evidence references." });
  }
  if (issues.length !== before || !key || !label || !evidenceIds ||
      (section !== "flow" && section !== "systems") || typeof order !== "number") return undefined;
  return { section, key, label, order, evidenceIds };
}

function parseFindingEvidence(value: unknown, path: string, issues: BugReportParseIssue[]): readonly BugReportV2FindingEvidence[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length === 0) {
    issues.push({ code: "invalid-type", path, message: "Expected nonempty attributed evidence." });
    return undefined;
  }
  const result: BugReportV2FindingEvidence[] = [];
  value.forEach((raw, i) => {
    const p = path + "[" + i + "]";
    if (!object(raw)) { issues.push({ code: "invalid-type", path: p, message: "Expected attributed finding evidence." }); return; }
    rejectUnknown(raw, ["origin", "basis", "statement", "evidenceIds"], p, issues);
    const { origin, basis } = raw;
    const statement = requiredText(raw, "statement", p, issues);
    const evidenceIds = requiredEvidenceIds(raw.evidenceIds, p + ".evidenceIds", issues);
    if (!((origin === "tester" && basis === "tester-reproduction") ||
      (origin === "ai" && (basis === "authored-contract-violation" || basis === "runtime-observation")))) {
      issues.push({ code: "semantic-error", path: p, message: "Evidence origin and confirmation basis must agree." });
      return;
    }
    if (statement && evidenceIds) result.push({ origin, basis, statement, evidenceIds });
  });
  return result;
}

/** Portable relative path within the selected report's evidence directory. */
export function isBugReportEvidencePath(path: string): boolean {
  return path.startsWith("evidence/") && path.split("/").every(part =>
    part.length > 0 && part !== "." && part !== ".." &&
    !/[\\:%<>"|?*\x00-\x1f\x7f]/.test(part) && !/[. ]$/.test(part) &&
    !/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part));
}

function parseMedia(value: unknown, path: string, issues: BugReportParseIssue[]): readonly BugReportV2Media[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length === 0) {
    issues.push({ code: "invalid-type", path, message: "Expected nonempty media references." });
    return undefined;
  }
  const result: BugReportV2Media[] = [];
  const ids = new Set<string>();
  const hashes = new Set<string>();
  value.forEach((raw, i) => {
    const p = path + "[" + i + "]";
    if (!object(raw)) { issues.push({ code: "invalid-type", path: p, message: "Expected media reference." }); return; }
    rejectUnknown(raw, ["evidenceId", "path", "sha256", "kind", "title", "caption"], p, issues);
    const evidenceId = requiredText(raw, "evidenceId", p, issues);
    const file = requiredText(raw, "path", p, issues);
    const sha256 = requiredText(raw, "sha256", p, issues);
    const title = requiredText(raw, "title", p, issues);
    const caption = requiredText(raw, "caption", p, issues);
    const kind = raw.kind;
    if (file && !isBugReportEvidencePath(file)) {
      issues.push({ code: "invalid-value", path: p + ".path", message: "Expected safe report-relative evidence path." });
    }
    if (sha256 && !/^[a-f0-9]{64}$/.test(sha256)) issues.push({ code: "invalid-value", path: p + ".sha256", message: "Expected SHA-256 digest." });
    if (evidenceId && sha256 && (ids.has(evidenceId) || hashes.has(sha256))) {
      issues.push({ code: "semantic-error", path: p, message: "Duplicate evidence identity or media content within one bug." });
    }
    if (evidenceId) ids.add(evidenceId);
    if (sha256) hashes.add(sha256);
    if (kind !== "image" && kind !== "video" && kind !== "log") {
      issues.push({ code: "invalid-value", path: p + ".kind", message: "Unknown media kind." });
      return;
    }
    if (evidenceId && file && sha256 && title && caption) result.push({ evidenceId, path: file, sha256, kind, title, caption });
  });
  return result;
}

function parseBug(
  value: unknown,
  index: number,
  issues: BugReportParseIssue[],
): BugReportV2Bug | undefined {
  const path = "bugs[" + index + "]";
  if (!object(value)) {
    issues.push({
      code: "invalid-type",
      path,
      message: "Expected a bug object.",
    });
    return undefined;
  }

  rejectUnknown(
    value,
    [
      "id",
      "qaNumber",
      "placement",
      "displayCategory",
      "findingEvidence",
      "media",
      "fixed",
      "severity",
      "category",
      "foundBy",
      "issueType",
      "title",
      "problem",
      "whyThisIsBug",
      "impact",
      "expected",
      "observed",
      "reproduction",
      "reproductionProvenance",
      "aiAnalysis",
      "relevantCode",
      "suggestedFix",
      "mustPreserve",
    ],
    path,
    issues,
  );

  const id = requiredText(value, "id", path, issues);
  const qaNumber = value.qaNumber;
  if (qaNumber !== undefined && (typeof qaNumber !== "number" || !Number.isSafeInteger(qaNumber) || qaNumber < 1)) {
    issues.push({ code: "invalid-value", path: path + ".qaNumber", message: "Expected a positive safe integer." });
  }
  const placement = parsePlacement(value.placement, path + ".placement", issues);
  const findingEvidence = parseFindingEvidence(value.findingEvidence, path + ".findingEvidence", issues);
  const media = parseMedia(value.media, path + ".media", issues);
  if (media) {
    const known = new Set(findingEvidence?.flatMap(item => item.evidenceIds) ?? []);
    for (const item of media) if (!known.has(item.evidenceId)) {
      issues.push({ code: "semantic-error", path: path + ".media", message: "Media must reference evidence attributed to this bug." });
    }
  }
  const displayCategory = value.displayCategory;
  if (displayCategory !== undefined && displayCategory !== "code" && displayCategory !== "visual-audio") {
    issues.push({ code: "invalid-value", path: path + ".displayCategory", message: "Expected code or visual-audio." });
  }
  const title = requiredText(value, "title", path, issues);
  const problem = requiredText(value, "problem", path, issues);
  const whyThisIsBug = value.whyThisIsBug === undefined ? undefined : requiredText(value, "whyThisIsBug", path, issues);
  const impact = value.impact === undefined ? undefined : requiredText(value, "impact", path, issues);
  const expected = requiredText(value, "expected", path, issues);
  const observed = requiredText(value, "observed", path, issues);

  if (typeof value.fixed !== "boolean") {
    issues.push({
      code: "invalid-type",
      path: path + ".fixed",
      message: "Expected true or false.",
    });
  }

  if (!severities.has(value.severity as BugSeverity)) {
    issues.push({
      code: "invalid-value",
      path: path + ".severity",
      message: "Expected blocker, major, or minor.",
    });
  }

  if (!categories.has(value.category as BugFinderCategory)) {
    issues.push({
      code: "invalid-value",
      path: path + ".category",
      message: "Unknown bug category.",
    });
  }

  if (!foundByValues.has(value.foundBy as BugReportV2FoundBy)) {
    issues.push({
      code: "invalid-value",
      path: path + ".foundBy",
      message: "Expected ai or tester.",
    });
  }

  if (
    value.issueType !== undefined &&
    !issueTypes.has(value.issueType as BugReportV2IssueType)
  ) {
    issues.push({
      code: "invalid-value",
      path: path + ".issueType",
      message: "Expected BUG or DESIGN_MISMATCH.",
    });
  }

  const reproduction = stringList(
    value.reproduction,
    path + ".reproduction",
    issues,
  );
  const reproductionProvenance = parseReproductionProvenance(
    value.reproductionProvenance, reproduction,
    path + ".reproductionProvenance", issues,
  );
  const mustPreserve = stringList(
    value.mustPreserve,
    path + ".mustPreserve",
    issues,
  );
  const relevantCode = parseRelevantCode(
    value.relevantCode,
    path + ".relevantCode",
    issues,
  );

  const aiAnalysis =
    value.aiAnalysis === undefined
      ? undefined
      : requiredText(value, "aiAnalysis", path, issues);
  const suggestedFix =
    value.suggestedFix === undefined
      ? undefined
      : requiredText(value, "suggestedFix", path, issues);

  if (
    !id ||
    typeof value.fixed !== "boolean" ||
    !severities.has(value.severity as BugSeverity) ||
    !categories.has(value.category as BugFinderCategory) ||
    !foundByValues.has(value.foundBy as BugReportV2FoundBy) ||
    !title ||
    !problem ||
    !expected ||
    !observed
  ) {
    return undefined;
  }

  return {
    id,
    ...(typeof qaNumber === "number" ? { qaNumber } : {}),
    ...(placement === undefined ? {} : { placement }),
    ...(findingEvidence === undefined ? {} : { findingEvidence }),
    ...(media === undefined ? {} : { media }),
    ...(displayCategory === "code" || displayCategory === "visual-audio" ? { displayCategory } : {}),
    fixed: value.fixed,
    severity: value.severity as BugSeverity,
    category: value.category as BugFinderCategory,
    foundBy: value.foundBy as BugReportV2FoundBy,
    issueType:
      value.issueType === undefined
        ? "BUG"
        : value.issueType as BugReportV2IssueType,
    title,
    problem,
    ...(whyThisIsBug === undefined ? {} : { whyThisIsBug }),
    ...(impact === undefined ? {} : { impact }),
    expected,
    observed,
    ...(reproduction === undefined ? {} : { reproduction }),
    ...(reproductionProvenance === undefined ? {} : { reproductionProvenance }),
    ...(aiAnalysis === undefined ? {} : { aiAnalysis }),
    ...(relevantCode === undefined ? {} : { relevantCode }),
    ...(suggestedFix === undefined ? {} : { suggestedFix }),
    ...(mustPreserve === undefined ? {} : { mustPreserve }),
  };
}

export function parseBugReportV2(
  value: unknown,
): BugReportV2ParseResult {
  const issues: BugReportParseIssue[] = [];

  if (!object(value)) {
    return {
      ok: false,
      issues: [{
        code: "invalid-type",
        path: "$",
        message: "Bug report must be an object.",
      }],
    };
  }

  rejectUnknown(
    value,
    ["schema", "map", "repairBy", "bugs"],
    "$",
    issues,
  );

  if (value.schema !== BUG_REPORT_V2_SCHEMA) {
    issues.push({
      code: "invalid-value",
      path: "$.schema",
      message: "Expected " + BUG_REPORT_V2_SCHEMA + ".",
    });
  }

  if (!repairByValues.has(value.repairBy as BugReportV2RepairBy)) {
    issues.push({
      code: "invalid-value",
      path: "$.repairBy",
      message: "Expected chatgpt or developer.",
    });
  }

  const map = parseMap(value.map, issues);

  if (!Array.isArray(value.bugs) || value.bugs.length === 0) {
    issues.push({
      code: "invalid-type",
      path: "$.bugs",
      message: "Expected at least one confirmed bug.",
    });
  }

  const parsedBugs =
    Array.isArray(value.bugs)
      ? value.bugs.flatMap((entry, index) => {
          const parsed = parseBug(entry, index, issues);
          return parsed ? [parsed] : [];
        })
      : [];

  const ids = new Set<string>();
  const qaNumbers = new Set<number>();
  const groups = new Map<string, BugReportV2Placement>();
  parsedBugs.forEach((bug, index) => {
    if (ids.has(bug.id)) {
      issues.push({
        code: "semantic-error",
        path: "bugs[" + index + "].id",
        message: "Bug ids must be unique within one report.",
      });
    }
    ids.add(bug.id);
    if ((bug.findingEvidence || bug.media) && !map?.artifact) {
      issues.push({ code: "semantic-error", path: "bugs[" + index + "]", message: "Attributed evidence requires selected artifact identity." });
    }
    if (map?.artifact && bug.relevantCode?.some(code => code.source && code.source.artifactId !== map.artifact!.artifactId)) {
      issues.push({ code: "semantic-error", path: "bugs[" + index + "].relevantCode", message: "Source locator belongs to a different artifact." });
    }
    if (bug.qaNumber !== undefined) {
      if (qaNumbers.has(bug.qaNumber)) {
        issues.push({ code: "semantic-error", path: "bugs[" + index + "].qaNumber",
          message: "QA numbers must be unique within the report, including fixed issues." });
      }
      qaNumbers.add(bug.qaNumber);
    }
    if (bug.placement) {
      const group = bug.placement;
      const key = group.section + ":" + group.key;
      const prior = groups.get(key);
      if (prior && (prior.label !== group.label || prior.order !== group.order)) {
        issues.push({ code: "semantic-error", path: "bugs[" + index + "].placement",
          message: "The same report group must have consistent label and order." });
      }
      groups.set(key, group);
    }
  });

  if (
    issues.length > 0 ||
    !map ||
    !repairByValues.has(value.repairBy as BugReportV2RepairBy) ||
    !Array.isArray(value.bugs) ||
    parsedBugs.length !== value.bugs.length
  ) {
    return { ok: false, issues };
  }

  return {
    ok: true,
    report: {
      schema: BUG_REPORT_V2_SCHEMA,
      map,
      repairBy: value.repairBy as BugReportV2RepairBy,
      bugs: parsedBugs,
    },
    issues: [],
  };
}

export function parseBugReportV2Json(
  source: string,
): BugReportV2ParseResult {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    return {
      ok: false,
      issues: [{
        code: "invalid-json",
        path: "$",
        message: "Input is not valid JSON.",
      }],
    };
  }
  return parseBugReportV2(value);
}

const severityRank: Readonly<Record<BugSeverity, number>> = {
  blocker: 0,
  major: 1,
  minor: 2,
};

export function normalizeBugReportV2(
  report: BugReportV2,
): BugReportV2 {
  return {
    ...report,
    bugs: [...report.bugs].sort((left, right) => {
      const severity = severityRank[left.severity] - severityRank[right.severity];
      if (severity !== 0) return severity;
      return left.id.localeCompare(right.id);
    }),
  };
}

export function serializeBugReportV2(
  report: BugReportV2,
): BugReportV2ParseResult & { readonly json?: string } {
  const parsed = parseBugReportV2(report);
  if (!parsed.ok) return parsed;
  const normalized = normalizeBugReportV2(parsed.report);
  return {
    ok: true,
    report: normalized,
    json: JSON.stringify(normalized, null, 2) + "\n",
    issues: [],
  };
}

export function bugReportV2IssueType(
  bug: BugReportV2Bug,
): BugReportV2IssueType {
  return bug.issueType ?? "BUG";
}

export function bugReportV2Progress(
  report: BugReportV2,
): {
  readonly fixed: number;
  readonly total: number;
  readonly allFixed: boolean;
} {
  const fixed = report.bugs.filter((bug) => bug.fixed).length;
  return {
    fixed,
    total: report.bugs.length,
    allFixed: fixed === report.bugs.length,
  };
}
