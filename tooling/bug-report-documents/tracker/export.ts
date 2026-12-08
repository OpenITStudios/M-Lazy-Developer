import { createHash } from "node:crypto";
import { TextDecoder } from "node:util";
import { parseBugReportV2Json, serializeBugReportV2 } from "../../../engine/packages/bug-report/src/v2.js";
import { projectBugReportClientDocument } from "../../../engine/packages/bug-report/src/document/project.js";
import type { ApprovedReportSourceHandoff } from "../../../engine/packages/orchestrator/src/map-audit-pipeline.js";
import { assertDocumentReportFingerprint, assertDocumentReportDrive, projectClientDocumentToTracker, type ProjectRegistry, type VerifiedDocumentMedia } from "./project.js";
import { renderBugTrackerHtml } from "./render-html.js";
import { mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { BugTrackerDocument } from "./model.js";
import { trackerIssueIds, validateBugTrackerDocument } from "./validate.js";

export interface TrackerRenderer {
  (document: BugTrackerDocument): string;
}


function assertHtmlFunctionalContract(html: string): void {
  const required = [
    'id="saveButton"',
    'id="saveHtml" type="button" class="save-primary"',
    'id="saveJson"',
    'id="findingSearch"',
    'id="severityFilter"',
    'id="resultFilter"',
    'id="clearFilters"',
    'id="retestPassed"',
    'id="retestFailed"',
    'id="retestUntested"',
    'id="retestUnavailable"',
    'id="importJson"',
    'id="resetData"',
    'id="workspace-snapshot"',
    'class="files"',
    'class="pics"',
    'data-result="SUCCESS"',
    'data-result="FAILED"',
    'Save as HTML',
    'After-Fix Retest Results',
    'Save JSON',
    'Load JSON',
    'Reset Tester Data',
  ];
  const missing = required.filter((token) => !html.includes(token));
  if (missing.length > 0) {
    throw new Error(
      "HTML functional contract failed; missing canonical renderer capabilities: " +
        missing.join(", "),
    );
  }
  const forbidden = [
    "Mark fixed",
    "Export HTML Snapshot",
    "Export JSON",
  ];
  const stale = forbidden.filter((token) => html.includes(token));
  if (stale.length > 0) {
    throw new Error(
      "HTML functional contract failed; stale presentation returned: " +
        stale.join(", "),
    );
  }
}

function prepareBugTrackerPublication(
  document: BugTrackerDocument,
  renderHtml: TrackerRenderer,
  purpose: "tester" | "developer" = "tester",
): { readonly json: string; readonly html: string } {
  validateBugTrackerDocument(document);
  const developer = document.games.some(game => game.levels.some(level => level.developer || level.issues.some(issue => issue.developer)));
  if (developer && purpose !== "developer") {
    throw new Error("Developer report export is held pending source evidence and scoped production authorization.");
  }
  if (!developer && purpose === "developer") throw new Error("Explicit developer document required.");
  const json = JSON.stringify(document, null, 2) + "\n";
  const html = renderHtml(document);
  if (purpose === "developer") assertDeveloperReaderContract(document, html);
  else assertHtmlFunctionalContract(html);

  // Exact IDs alone cannot protect a reader from stale titles, incorrect
  // source versions or rewritten evidence in the HTML's embedded JSON.
  const embedded = [...html.matchAll(
    /<script id="report-data" type="application\/json">([\s\S]*?)<\/script>/g,
  )];
  if (embedded.length !== 1) {
    throw new Error("HTML/JSON document parity failed: expected one embedded report-data document.");
  }
  let htmlDocument: unknown;
  try {
    htmlDocument = JSON.parse(embedded[0]![1]!);
  } catch {
    throw new Error("HTML/JSON document parity failed: embedded report-data JSON is invalid.");
  }
  if (JSON.stringify(htmlDocument) !== JSON.stringify(document)) {
    throw new Error("HTML/JSON document parity failed: embedded report differs from the canonical document.");
  }
  const ids = trackerIssueIds(document);
  const renderedIds = [...html.matchAll(/data-issue-id="([^"]+)"/g)].map((match) =>
    match[1]!
      .replaceAll("&quot;", '"')
      .replaceAll("&amp;", "&"),
  );
  const canonicalIds = new Set(ids);
  const renderedIdSet = new Set(renderedIds);
  if (
    renderedIds.length !== ids.length ||
    renderedIdSet.size !== renderedIds.length ||
    canonicalIds.size !== renderedIdSet.size ||
    ids.some((id) => !renderedIdSet.has(id))
  ) {
    throw new Error("HTML/JSON issue-ID parity failed.");
  }
  return { json, html };
}

/** Structural preflight only; not browser acceptance or a permission grant. */
function assertDeveloperReaderContract(document: BugTrackerDocument, html: string): void {
  const level = document.games[0]?.levels[0];
  if (document.games.length !== 1 || document.games[0]?.levels.length !== 1 ||
      !level?.developer || level.devNotes.length || level.issues.some(i => !i.developer || i.type !== "BUG")) {
    throw new Error("Developer reader requires one selected approved bug population.");
  }
  const required = ['class="developer-reader"', 'id="overview"', 'id="flow"', 'id="systems"',
    'id="reader-viewer"', 'id="viewer-close"', 'id="viewer-prev"', 'id="viewer-next"'];
  const forbidden = ['id="workspace-snapshot"', 'id="retestPassed"', 'id="saveButton"', 'id="importJson"'];
  const images = level.issues.flatMap(i => i.developer?.media ?? []).filter(m => m.kind === "image").length;
  if (required.some(token => !html.includes(token)) || forbidden.some(token => html.includes(token)) ||
      [...html.matchAll(/class="view-image"/g)].length !== images) {
    throw new Error("Developer reader functional contract failed; presentation or image coverage differs.");
  }
  // A precise locator is not sufficient: the approved reader must include
  // its actual excerpt. This is a structural check, not independent source
  // authentication; the Map Testing handoff owns the bytes and provenance.
  const articles = new Map([...html.matchAll(/<article class="reader-issue" id="[^"]+" data-issue-id="([^"]+)">([\s\S]*?)<\/article>/g)]
    .map(match => [match[1]!.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"), match[2]!]));
  for (const issue of level.issues) {
    const expected = (issue.relevantCode ?? []).flatMap((ref, index) => ref.source?.range?.lineStart === undefined ? [] : [index]);
    const card = articles.get(issue.id);
    if (card === undefined) continue; // exact issue-ID parity remains checked below
    const actual = [...card.matchAll(/class="view-code" data-code-ref="(\d+)"/g)].map(match => Number(match[1]));
    if (actual.length !== expected.length || actual.some((index, i) => index !== expected[i])) {
      throw new Error("Developer reader code evidence is held until exact source excerpts are connected.");
    }
  }
  const expectedCount = level.issues.flatMap(i => (i.relevantCode ?? []).filter(c => c.source?.range?.lineStart !== undefined)).length;
  if ([...html.matchAll(/class="view-code" data-code-ref="\d+"/g)].length !== expectedCount ||
      !html.includes('id="reader-code-viewer"') || !html.includes('id="code-viewer-close"')) {
    throw new Error("Developer reader code evidence is held until exact source excerpts are connected.");
  }
}

/** Check the existing derived HTML/JSON pair in memory. No writes, activation,
 * or publication permissions; both readers use the same exact parity check. */
export function verifyDeveloperReaderContract(document: BugTrackerDocument, renderHtml: TrackerRenderer): void {
  prepareBugTrackerPublication(document, renderHtml, "developer");
}

/** Caller-owned, already authorized inputs. No discovery or read/write
 * permission follows from these fields or their hashes.
 */
export interface ApprovedDeveloperPublicationInput {
  readonly approvedLedgerBytes: Uint8Array;
  readonly expectedLedgerSha256: string;
  readonly expectedMapSha256: string;
  /** Exact selected project or existing project-level registry identity. */
  readonly sourceProjectId: string;
  readonly registry: ProjectRegistry;
  readonly media: readonly VerifiedDocumentMedia[];
  readonly sourceHandoff?: ApprovedReportSourceHandoff;
}

/** Assemble the existing derived pair from the exact selected approved ledger.
 * The operator owns actual private acquisition, approval and delivery scope.
 * No file reads, writes, automatic permissions or CLI activation.
 */
export function prepareApprovedDeveloperPublication(input: ApprovedDeveloperPublicationInput): {
  readonly json: string; readonly html: string;
} {
  assertDocumentReportFingerprint(createHash("sha256").update(input.approvedLedgerBytes).digest("hex"),
    input.expectedLedgerSha256, "Approved Bug Report");
  const parsed = parseBugReportV2Json(new TextDecoder("utf-8", { fatal: true }).decode(input.approvedLedgerBytes));
  if (!parsed.ok) throw new Error("Approved Bug Report is invalid: " + parsed.issues.map(i=>i.path+": "+i.message).join("; "));
  const ledger = parsed.report;
  const projects = input.registry.projects.filter(p=>p.projectId===input.sourceProjectId);
  if (projects.length !== 1) throw new Error("Expected one exact selected project/level binding.");
  assertDocumentReportFingerprint(projects[0]!.artifact.artifactFingerprint,input.expectedMapSha256,"Selected map");
  assertDocumentReportFingerprint(ledger.map.artifact?.fingerprint,input.expectedMapSha256,"Selected report artifact");
  const document = projectBugReportClientDocument(ledger,{purpose:"developer"});
  const tracker = projectClientDocumentToTracker(document,{projects},{schema:"m-bedrock-dev-notes/v1",notes:[]});
  const source = tracker.games[0]!.levels[0]!.source;
  assertDocumentReportDrive(ledger.map.drive,source);
  if (input.sourceHandoff !== undefined) {
    const canonical = serializeBugReportV2(ledger);
    if (!canonical.ok || canonical.json === undefined) throw new Error("Invalid canonical source handoff ledger.");
    assertDocumentReportFingerprint(createHash("sha256").update(canonical.json,"utf8").digest("hex"),
      input.sourceHandoff.canonicalReportSha256,"Source handoff approved ledger");
  }
  return prepareBugTrackerPublication(tracker,
    doc=>renderBugTrackerHtml(doc,input.media,input.sourceHandoff?.excerpts ?? []),"developer");
}

export async function exportBugTracker(
  document: BugTrackerDocument,
  outDir: string,
  renderHtml: TrackerRenderer,
): Promise<void> {
  const { json, html } = prepareBugTrackerPublication(document, renderHtml);
  // Stage BOTH complete render artifacts before touching current published files.
  // Each rename replaces one file, not the pair as a single transaction. A
  // failure between renames is still caught by verifyPublishedBugTracker().
  const staged = await mkdtemp(join(outDir, ".bug-tracker-stage-"));
  try {
    await Promise.all([
      writeFile(join(staged, "bug-tracker.json"), json, "utf8"),
      writeFile(join(staged, "bug-tracker.html"), html, "utf8"),
    ]);
    await rename(join(staged, "bug-tracker.json"), join(outDir, "bug-tracker.json"));
    await rename(join(staged, "bug-tracker.html"), join(outDir, "bug-tracker.html"));
  } finally {
    await rm(staged, { recursive: true, force: true });
  }
}

/**
 * Read-only publication inspection against the current canonical inputs and
 * current renderer. Detects old output snapshots even when canonical issue
 * IDs and map version have not changed. Never writes or upgrades files.
 */
export async function verifyPublishedBugTracker(
  document: BugTrackerDocument,
  outDir: string,
  renderHtml: TrackerRenderer,
): Promise<void> {
  const expected = prepareBugTrackerPublication(document, renderHtml);
  let actualJson: string;
  let actualHtml: string;
  try {
    [actualJson, actualHtml] = await Promise.all([
      readFile(join(outDir, "bug-tracker.json"), "utf8"),
      readFile(join(outDir, "bug-tracker.html"), "utf8"),
    ]);
  } catch {
    throw new Error("Bug Tracker publication is incomplete: both HTML and JSON must exist and be readable.");
  }
  const stale = [
    ...(actualJson === expected.json ? [] : ["bug-tracker.json"]),
    ...(actualHtml === expected.html ? [] : ["bug-tracker.html"]),
  ];
  if (stale.length > 0) {
    throw new Error(
      "Bug Tracker publication is stale or inconsistent with the current source/renderer: " +
        stale.join(", ") + ". Regenerate using the canonical publisher.",
    );
  }
}
