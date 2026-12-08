import { createHash } from "node:crypto";
import { normalizeProjectIdentity, selectRecordedProjectLevel } from "../../../engine/packages/project-model/src/project/project-lifecycle.js";
import { TextDecoder } from "node:util";
import { bugReportV2IssueType, parseBugReportV2Json, serializeBugReportV2 } from "../../../engine/packages/bug-report/src/v2.js";
import { projectBugReportClientDocument } from "../../../engine/packages/bug-report/src/document/project.js";
import type { ApprovedReportSourceHandoff } from "../../../engine/packages/orchestrator/src/map-audit-pipeline.js";
import { assertDocumentReportFingerprint, assertDocumentReportDrive, projectClientDocumentToTracker, resolveDocumentReportScope, resolveSourceBinding, verifyDocumentReportEvidence, type ProjectRegistry, type VerifiedDocumentMedia } from "./project.js";
import { renderBugTrackerHtml } from "./render-html.js";
import { lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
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
  // Developer HTML exposes the same inert payload before CSS and embedded
  // media, so a raw-file reader can stop after the structured data block.
  if (purpose === "developer") {
    const start = embedded[0]!.index!;
    const end = start + embedded[0]![0].length;
    const headStart = html.indexOf("<head>");
    const headEnd = html.indexOf("</head>");
    const styleStart = html.indexOf("<style>");
    if (headStart < 0 || start < headStart + "<head>".length ||
        headEnd < end || styleStart < end || styleStart >= headEnd) {
      throw new Error("Developer reader data access contract failed: report-data must precede styles in head.");
    }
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
  const required = ['class="developer-reader"', 'id="overview"', 'id="bug-list"', 'id="flow"', 'id="systems"', 'Overview | Page 1 / 2', 'Bug List | Page 2 / 2',
    'id="reader-viewer"', 'id="viewer-close"', 'id="viewer-prev"', 'id="viewer-next"'];
  const forbidden = ['id="workspace-snapshot"', 'id="retestPassed"', 'id="saveButton"', 'id="importJson"', 'class="pane-toggle"'];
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
    if (issue.relevantCode?.some(ref=>ref.source?.range?.lineEnd!==undefined && ref.source.range.lineStart===undefined)) {
      throw new Error("Developer reader code evidence is held: source range lacks a start line.");
    }
    const expected = (issue.relevantCode ?? []).flatMap((ref, index) => ref.source?.range?.lineStart === undefined ? [] : [index]);
    const card = articles.get(issue.id);
    if (card === undefined) continue; // exact issue-ID parity remains checked below
    // Match the existing JSON references within their owning issue, not
    // captions or filenames (which are not unique evidence identities).
    const expectedMedia = (issue.developer?.media ?? []).map(m => m.evidenceId).sort();
    const actualMedia = [...card.matchAll(/<div class="media-entry(?: image-entry)?" data-evidence-id="([^"]+)">/g)]
      .map(match => match[1]!.replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&")).sort();
    if (actualMedia.length !== expectedMedia.length ||
        new Set(actualMedia).size !== actualMedia.length ||
        actualMedia.some((id, index) => id !== expectedMedia[index])) {
      throw new Error("Developer reader media identity parity failed: " + issue.id);
    }
    const locators = [...card.matchAll(/<div class="code-entry" data-source-ref-index="(\d+)">/g)]
      .map(match => Number(match[1]));
    if (locators.length !== (issue.relevantCode ?? []).length || locators.some((index, i) => index !== i)) {
      throw new Error("Developer reader source locator identity parity failed: " + issue.id);
    }
    const actual = [...card.matchAll(/class="view-code" data-code-ref="(\d+)"/g)].map(match => Number(match[1]));
    if (actual.length !== expected.length || actual.some((index, i) => index !== expected[i])) {
      throw new Error("Developer reader code evidence is held until exact source excerpts are connected.");
    }
  }
  // The same canonical issue must be reachable from both human navigation
  // surfaces. Keep these links separate from the unique detail data-issue-id.
  const issueAnchors = level.issues.map(issue => "qa-" + Buffer.from(issue.id, "utf8").toString("hex"));
  const expectedAnchorSet = new Set(issueAnchors);
  const detailAnchors = [...html.matchAll(/<article class="reader-issue" id="([^"]+)" data-issue-id="[^"]+">/g)].map(m=>m[1]!);
  const summaryAnchors = [...html.matchAll(/<a class="summary-title" href="#([^"]+)"/g)].map(m=>m[1]!);
  const sidebarEntries = [...html.matchAll(/<a class="nav-issue-link" href="#([^"]+)" aria-label="[^"]*"><span class="nav-issue-number" aria-hidden="true">(\d+)\.<\/span>/g)];
  const sidebarAnchors = sidebarEntries.map(m=>m[1]!);
  const coversExactly = (values: readonly string[]) => values.length === issueAnchors.length &&
    new Set(values).size === values.length && values.every(value=>expectedAnchorSet.has(value));
  const expectedSidebar = (["flow","systems"] as const).flatMap(section =>
    level.developer!.groups.filter(group=>group.section===section).flatMap(group=>
      group.issueIds.map((id,index)=>["qa-"+Buffer.from(id,"utf8").toString("hex"),String(index+1)])));
  if (![detailAnchors,summaryAnchors,sidebarAnchors].every(coversExactly) ||
      sidebarEntries.length!==expectedSidebar.length ||
      sidebarEntries.some((m,index)=>m[1]!==expectedSidebar[index]?.[0] || m[2]!==expectedSidebar[index]?.[1])) {
    throw new Error("Developer reader navigation parity failed.");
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
  const pair = prepareBugTrackerPublication(document, renderHtml);
  await writePublicationPair(pair, outDir);
  await verifyPublicationPair(pair, outDir);
}

async function writePublicationPair({json,html}: {readonly json:string;readonly html:string}, outDir:string): Promise<void> {
  const members = [
    { name: "bug-tracker.json", content: json },
    { name: "bug-tracker.html", content: html },
  ] as const;
  const pending: (typeof members)[number][] = [];
  // Reconcile both outputs before touching either. An unreadable or nonregular
  // existing target is not a missing file and must not trigger replacement.
  for (const member of members) {
    const target = join(outDir, member.name);
    try {
      const info = await lstat(target);
      if (info.isSymbolicLink() || !info.isFile()) {
        throw new Error("Bug Tracker publication target must be a regular file: " + member.name);
      }
      if ((await readFile(target)).equals(Buffer.from(member.content, "utf8"))) continue;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    pending.push(member);
  }
  if (pending.length === 0) return;
  // Finish every required staging write before replacing any output. Sequential
  // writes avoid cleaning the staging directory while a sibling write is active.
  const staged = await mkdtemp(join(outDir, ".bug-tracker-stage-"));
  try {
    for (const member of pending) {
      await writeFile(join(staged, member.name), member.content, "utf8");
    }
    for (const member of pending) {
      await rename(join(staged, member.name), join(outDir, member.name));
    }
  } finally {
    await rm(staged, { recursive: true, force: true });
  }
  // Each rename is individual; caller verifies the complete pair. No rollback,
  // concurrent-writer protection or automatic retry is implied.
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
  await verifyPublicationPair(prepareBugTrackerPublication(document, renderHtml), outDir);
}

async function verifyPublicationPair(expected: {readonly json:string;readonly html:string}, outDir:string): Promise<void> {
  let actualJson: Buffer;
  let actualHtml: Buffer;
  try {
    [actualJson, actualHtml] = await Promise.all([
      readFile(join(outDir, "bug-tracker.json")),
      readFile(join(outDir, "bug-tracker.html")),
    ]);
  } catch {
    throw new Error("Bug Tracker publication is incomplete: both HTML and JSON must exist and be readable.");
  }
  const stale = [
    ...(actualJson.equals(Buffer.from(expected.json, "utf8")) ? [] : ["bug-tracker.json"]),
    ...(actualHtml.equals(Buffer.from(expected.html, "utf8")) ? [] : ["bug-tracker.html"]),
  ];
  if (stale.length > 0) {
    throw new Error(
      "Bug Tracker publication is stale or inconsistent with the current source/renderer: " +
        stale.join(", ") + ". Regenerate using the canonical publisher.",
    );
  }
}


/** Operator-facing integration of the already approved private reader.
 * This function is not an authorization service. The caller must verify
 * user intent, selected project/level, actual private storage and permission
 * for the precise read/write operations (including replacement of output).
 * Never acquire map source here. Original media may come from the authorized
 * in-memory handoff or the exact approved ledger-linked scoped read.
 */
export async function publishApprovedDeveloperReport(input: {
  readonly repositoryRoot: string;
  readonly ledgerPath: string;
  readonly outDir: string;
  readonly expectedLedgerSha256: string;
  readonly expectedMapSha256: string;
  /** Omit only for authorized scoped reads of ledger-linked media. */
  readonly media?: readonly VerifiedDocumentMedia[];
  readonly sourceHandoff?: ApprovedReportSourceHandoff;
  readonly check?: boolean;
}): Promise<void> {
  const root = resolve(input.repositoryRoot);
  const projectsRoot = resolve(root,"workspace","projects");
  for (const directory of [root,resolve(root,"workspace"),projectsRoot]) {
    const info=await lstat(directory);
    if (!info.isDirectory() || info.isSymbolicLink() || await realpath(directory)!==directory) {
      throw new Error("Developer publication requires a real private workspace directory.");
    }
  }
  const ledgerPath=resolve(input.ledgerPath);
  const outDir=resolve(input.outDir);
  const scope=await resolveDocumentReportScope(projectsRoot,ledgerPath,outDir);
  const projectPath=join(projectsRoot,scope.projectId,"project.json");
  const projectBytes=await readFile(projectPath);
  const approvedLedgerBytes=await readFile(ledgerPath);
  const project=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(projectBytes)) as
    ProjectRegistry["projects"][number] & {
      readonly schemaVersion?: number;
      readonly levels?: readonly {
        readonly level:number;
        readonly levelName:string;
        readonly artifact:ProjectRegistry["projects"][number]["artifact"];
        readonly drive?:NonNullable<ProjectRegistry["projects"][number]["publication"]>["drive"];
      }[];
    };
  if (normalizeProjectIdentity(project).projectId!==scope.projectId) {
    throw new Error("Selected project.json identity mismatch.");
  }
  let selected:ProjectRegistry["projects"][number];
  if (scope.level===undefined) {
    if (project.levels!==undefined || !project.artifact) throw new Error("Select the exact map level or a bound single-level project.");
    selected=project;
  } else {
    const level=selectRecordedProjectLevel(project.levels,scope.level) as unknown as NonNullable<typeof project.levels>[number];
    if (typeof level.levelName!=="string" || !level.levelName.trim()) {
      throw new Error("Selected map level requires a nonempty levelName.");
    }
    // Preserve the existing derived report alias. Canonical scope stays projectId + level.
    selected={projectId:scope.projectId+"-level-"+scope.level,projectName:level.levelName,artifact:level.artifact,
      ...(level.drive===undefined?{}:{publication:{drive:level.drive}})};
  }
  if (selected.knowledge?.bugReportPath && resolve(selected.knowledge.bugReportPath)!==ledgerPath) {
    throw new Error("Current project Bug Report reference differs from the selected ledger.");
  }
  // Validate exact approved inputs before any optional scoped media read.
  assertDocumentReportFingerprint(createHash("sha256").update(approvedLedgerBytes).digest("hex"),input.expectedLedgerSha256,"Approved Bug Report");
  assertDocumentReportFingerprint(selected.artifact?.artifactFingerprint,input.expectedMapSha256,"Selected map");
  const currentWorld=selected.publication?.drive?.currentWorld;
  if (currentWorld?.artifactFingerprint!==undefined) {
    assertDocumentReportFingerprint(currentWorld.artifactFingerprint,input.expectedMapSha256,"Current Drive world");
  }
  const parsed=parseBugReportV2Json(new TextDecoder("utf-8",{fatal:true}).decode(approvedLedgerBytes));
  if (!parsed.ok) throw new Error("Approved Bug Report is invalid: "+parsed.issues.map(i=>i.path+": "+i.message).join("; "));
  const ledger=parsed.report;
  assertDocumentReportFingerprint(ledger.map.artifact?.fingerprint,input.expectedMapSha256,"Selected report artifact");
  const visible=ledger.bugs.filter(bug=>!bug.fixed&&bugReportV2IssueType(bug)==="BUG");
  if (visible.some(bug=>bug.relevantCode?.some(ref=>ref.source?.range?.lineStart!==undefined||ref.source?.range?.lineEnd!==undefined)) && !input.sourceHandoff) {
    throw new Error("Developer reader code evidence is held: use the Map Testing programmatic source handoff.");
  }
  let media=input.media;
  if (media===undefined) {
    const binding=resolveSourceBinding({projects:[selected]},ledger.map.name,ledger.map.mapVersion);
    assertDocumentReportDrive(ledger.map.drive,binding);
    // No discovery: only media declared by the visible approved ledger.
    const captured:VerifiedDocumentMedia[]=[];
    await verifyDocumentReportEvidence(ledger,binding,scope.reportRoot,visible.map(bug=>bug.id),item=>captured.push(item));
    media=captured;
  }
  const pair=prepareApprovedDeveloperPublication({
    approvedLedgerBytes,expectedLedgerSha256:input.expectedLedgerSha256,expectedMapSha256:input.expectedMapSha256,
    sourceProjectId:selected.projectId,registry:{projects:[selected]},media,
    ...(input.sourceHandoff===undefined?{}:{sourceHandoff:input.sourceHandoff}),
  });
  // Recheck canonical inputs and scope before writing. A concurrent edit
  // remains an operator-level exclusion requirement, not a pair transaction.
  async function assertCurrent():Promise<void> {
    await resolveDocumentReportScope(projectsRoot,ledgerPath,outDir);
    if (!(await readFile(projectPath)).equals(projectBytes) ||
        !(await readFile(ledgerPath)).equals(approvedLedgerBytes)) {
      throw new Error("Selected project or approved ledger changed during publication.");
    }
  }
  await assertCurrent();
  if (!input.check) {
    await mkdir(outDir,{recursive:true});
    await assertCurrent();
    await writePublicationPair(pair,outDir);
  }
  await assertCurrent();
  await verifyPublicationPair(pair,outDir);
}
