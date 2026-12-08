import { createHash } from "node:crypto";
import { artifactIdFromFingerprint, normalizeArtifactSha256 } from "../../../engine/packages/artifact/src/fingerprint.js";
import { isCanonicalProjectId, parseProjectLevelDirectory } from "../../../engine/packages/project-model/src/project/project-lifecycle.js";
import { constants } from "node:fs";
import { lstat, open, realpath } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";
import { TextDecoder } from "node:util";
import { isBugReportEvidencePath, type BugReportV2, type BugReportV2Media, type BugReportV2Artifact } from "../../../engine/packages/bug-report/src/v2.js";
import type { BugReportClientDocument } from "../../../engine/packages/bug-report/src/document/model.js";
import { reviewBugReportClientDocument } from "../../../engine/packages/bug-report/src/document/quality.js";
import type { BugTrackerDocument, TrackerDeveloperNote, TrackerGame, TrackerIssue, TrackerSourceBinding } from "./model.js";

interface RegistryProject {
  readonly projectId: string;
  readonly projectName: string;
  readonly artifact: { readonly artifactId: string; readonly artifactFingerprint: string; readonly version: string };
  readonly knowledge?: { readonly bugReportPath?: string };
  readonly publication?: { readonly drive?: { readonly mapFolder?: { readonly folderId: string }; readonly currentWorld?: { readonly fileId: string; readonly fileName: string; readonly version: string; readonly artifactFingerprint?: string } } };
}

export interface ProjectRegistry { readonly projects: readonly RegistryProject[] }

/** Production projection uses one exact private project/level, not a name search. */
export async function resolveDocumentReportScope(projectsRoot: string, input: string, outDir: string) {
  const root = resolve(projectsRoot);
  const parts = relative(root, resolve(input)).split(sep);
  const projectId = parts[0] ?? "";
  const level = parts.length === 5 && parts[1] === "levels"
    ? parseProjectLevelDirectory(parts[2] ?? "") : undefined;
  if (!isCanonicalProjectId(projectId) ||
      (parts.length !== 3 && level === undefined) ||
      parts.slice(-2).join("/") !== "report/bug-report.json") {
    throw new Error("Document requires the canonical project or level report/bug-report.json.");
  }
  const scopeParts = parts.slice(0, -2);
  const reportRoot = resolve(root, ...scopeParts, "report");
  const output = resolve(root, ...scopeParts, "output");
  if (resolve(outDir) !== output) throw new Error("Document output must stay in the selected scope.");
  async function check(path: string, kind: "file" | "directory", optional = false): Promise<void> {
    try {
      const info = await lstat(path);
      if (info.isSymbolicLink() || !(kind === "file" ? info.isFile() : info.isDirectory())) {
        throw new Error("Document requires a regular " + kind + " without symbolic links: " + path);
      }
    } catch (error) {
      if (optional && (error as NodeJS.ErrnoException).code === "ENOENT") return;
      throw error;
    }
  }
  for (let i = 1; i <= scopeParts.length; i++) {
    await check(resolve(root, ...scopeParts.slice(0, i)), "directory");
  }
  await check(resolve(root, projectId, "project.json"), "file");
  await check(reportRoot, "directory");
  await check(resolve(input), "file");
  await check(resolve(reportRoot, "developer-notes.json"), "file", true);
  await check(output, "directory", true);
  for (const name of ["bug-tracker.html", "bug-tracker.json"]) {
    await check(resolve(output, name), "file", true);
  }
  return { projectId, level, reportRoot };
}

export function assertDocumentReportFingerprint(actual: unknown, expected: unknown, label: string): void {
  let matches = false;
  try {
    matches = normalizeArtifactSha256(actual) === normalizeArtifactSha256(expected);
  } catch {
    // Preserve the document-specific failure message for invalid digests.
  }
  if (!matches) {
    throw new Error(label + " SHA-256 does not match the independently selected value.");
  }
}

/** The inspection ID is derived from the full selected archive digest;
 * the registry ID identifies the Drive file. Keep both identities intact.
 * This is a binding check, not an independent acquisition receipt.
 */
export function assertDeveloperArtifactBinding(artifact: BugReportV2Artifact | undefined, source: TrackerSourceBinding): void {
  if (!artifact) throw new Error("Developer document artifact identity mismatch.");
  assertDocumentReportFingerprint(artifact.fingerprint, source.artifactFingerprint, "Developer document artifact");
  const digest = normalizeArtifactSha256(artifact.fingerprint);
  if (artifact.artifactId !== source.artifactId &&
      artifact.artifactId !== artifactIdFromFingerprint(digest)) {
    throw new Error("Developer document artifact identity mismatch.");
  }
}

/**
 * Check the actual bytes of approved media references, not their gameplay
 * meaning. The caller supplies the selected report scope and independently
 * pinned artifact binding. Nothing is imported, copied or embedded here.
 */
/** Original bytes captured during the same scoped integrity read, never from a second path lookup. */
export interface VerifiedDocumentMedia {
  readonly issueId: string;
  readonly reference: BugReportV2Media;
  readonly bytes: Buffer;
}

export async function verifyDocumentReportEvidence(
  report: BugReportV2,
  source: TrackerSourceBinding,
  reportRoot: string,
  visibleIssueIds: readonly string[],
  capture?: (media: VerifiedDocumentMedia) => void,
): Promise<void> {
  const visible = new Set(visibleIssueIds);
  if (report.map.artifact) {
    assertDeveloperArtifactBinding(report.map.artifact, source);
  }
  for (const bug of report.bugs) {
    if (!visible.has(bug.id)) continue;
    if (bug.relevantCode?.some(code => code.source && code.source.artifactId !== (report.map.artifact?.artifactId ?? source.artifactId))) {
      throw new Error("Relevant Code locator belongs to a different selected artifact: " + bug.id);
    }
    if (!bug.media?.length) continue;
    if (!report.map.artifact) throw new Error("Report media requires selected artifact identity.");
    for (const media of bug.media) {
      if (!bug.findingEvidence?.some(item => item.evidenceIds.includes(media.evidenceId))) {
        throw new Error("Media reference is not attributed to its bug: " + bug.id);
      }
      const bytes = await verifyMediaBytes(reportRoot, media, capture !== undefined);
      if (capture && bytes) capture({ issueId: bug.id, reference: media, bytes });
    }
  }
}

/** Shared inline limit for verified original evidence, not an image quality target. */
export const INLINE_EVIDENCE_MAX_BYTES = 32 * 1024 * 1024;

/** Classify allowed declared media by extension and exact signature prefix.
 * This is not a full decode, integrity check, or evidence admission.
 */
export function evidenceMediaTypeFromPrefix(media: Pick<BugReportV2Media, "path" | "kind">, prefix: Buffer): string | undefined {
  const extension = extname(media.path).toLowerCase();
  const tag = (start: number, end: number) => prefix.subarray(start, end).toString("latin1");
  if (media.kind === "image") {
    if (extension === ".png" && prefix.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
    if ((extension === ".jpg" || extension === ".jpeg") && prefix.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "image/jpeg";
    if (extension === ".gif" && (tag(0, 6) === "GIF87a" || tag(0, 6) === "GIF89a")) return "image/gif";
    if (extension === ".webp" && tag(0, 4) === "RIFF" && tag(8, 12) === "WEBP") return "image/webp";
    return undefined;
  }
  if (media.kind === "video") return extension === ".mp4" && tag(4, 8) === "ftyp" ? "video/mp4" : undefined;
  if (media.kind === "log" && [".log", ".txt", ".json", ".jsonl"].includes(extension)) return "text/plain";
  return undefined;
}

export function mediaSignatureMatches(media: BugReportV2Media, prefix: Buffer): boolean {
  return evidenceMediaTypeFromPrefix(media, prefix) !== undefined;
}

async function verifyMediaBytes(reportRoot: string, media: BugReportV2Media, capture: boolean): Promise<Buffer | undefined> {
  if (!isBugReportEvidencePath(media.path) || !/^[a-f0-9]{64}$/.test(media.sha256)) {
    throw new Error("Invalid evidence path or SHA-256 reference.");
  }
  const root = resolve(reportRoot);
  const rootInfo = await lstat(root);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    throw new Error("Evidence requires a regular selected report directory.");
  }
  const realRoot = await realpath(root);
  const parts = media.path.split("/");
  let current = root;
  for (let i = 0; i < parts.length; i++) {
    current = resolve(current, parts[i]!);
    const info = await lstat(current);
    if (info.isSymbolicLink() || !(i === parts.length - 1 ? info.isFile() : info.isDirectory())) {
      throw new Error("Evidence must be a regular file within the selected scope, without symbolic links: " + media.path);
    }
  }
  const file = current;
  const expectedReal = resolve(realRoot, ...parts);
  if (await realpath(file) !== expectedReal) {
    throw new Error("Evidence path resolves outside its selected location: " + media.path);
  }
  const before = await lstat(file);
  const handle = await open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const initial = await handle.stat();
    if (!initial.isFile() || initial.dev !== before.dev || initial.ino !== before.ino || initial.size === 0) {
      throw new Error("Evidence file is empty or changed during selection: " + media.path);
    }
    // The legacy preflight remains streaming. Capture only on explicit reader demand.
    // Refuse oversized inline payloads instead of truncating or silently dropping evidence.
    if (capture && initial.size > INLINE_EVIDENCE_MAX_BYTES) {
      throw new Error("Evidence is too large for the inline report: " + media.path);
    }
    const captured = capture ? Buffer.alloc(initial.size) : undefined;
    const hash = createHash("sha256");
    const buffer = Buffer.alloc(64 * 1024);
    let prefix = Buffer.alloc(0);
    let bytes = 0;
    const decoder = media.kind === "log" ? new TextDecoder("utf-8", { fatal: true }) : undefined;
    const checkText = (value: string): void => {
      if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) {
        throw new Error("Evidence log contains binary control characters: " + media.path);
      }
    };
    while (bytes < initial.size) {
      const { bytesRead } = await handle.read(buffer, 0, Math.min(buffer.length, initial.size - bytes), bytes);
      if (bytesRead === 0) break;
      const chunk = buffer.subarray(0, bytesRead);
      if (bytes === 0) prefix = Buffer.from(chunk.subarray(0, 16));
      hash.update(chunk);
      if (captured) chunk.copy(captured, bytes);
      if (decoder) checkText(decoder.decode(chunk, { stream: true }));
      bytes += bytesRead;
    }
    if (decoder) checkText(decoder.decode());
    const after = await handle.stat();
    const named = await lstat(file);
    if (bytes !== initial.size || after.size !== initial.size ||
        after.mtimeMs !== initial.mtimeMs || after.ctimeMs !== initial.ctimeMs ||
        named.isSymbolicLink() || named.dev !== initial.dev || named.ino !== initial.ino ||
        named.size !== after.size || named.mtimeMs !== after.mtimeMs || named.ctimeMs !== after.ctimeMs ||
        await realpath(file) !== expectedReal) {
      throw new Error("Evidence changed while being checked: " + media.path);
    }
    if (hash.digest("hex") !== media.sha256) throw new Error("Evidence SHA-256 mismatch: " + media.path);
    if (!mediaSignatureMatches(media, prefix)) throw new Error("Unsupported or mismatched evidence media type: " + media.path);
    return captured;
  } finally {
    await handle.close();
  }
}

/** A report's stored Drive locator must not contradict the selected project.
 * Identity comparison only: a folder/open link or matching file ID does not
 * attest immutable bytes, approval, or actual gameplay. */
export function assertDocumentReportDrive(value: string, source: TrackerSourceBinding): void {
  function reference(raw: string): { kind: "file" | "folder" | "open"; id: string } | undefined {
    let url: URL;
    try { url = new URL(raw); } catch { return undefined; }
    if (url.origin !== "https://drive.google.com" || url.username || url.password) return undefined;
    const file = /^\/file\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]+)(?:\/(?:view|edit|preview))?\/?$/.exec(url.pathname);
    if (file) return { kind: "file", id: file[1]! };
    const folder = /^\/drive\/(?:u\/\d+\/)?folders\/([A-Za-z0-9_-]+)\/?$/.exec(url.pathname);
    if (folder) return { kind: "folder", id: folder[1]! };
    if (url.pathname === "/open" || url.pathname === "/uc") {
      const ids = url.searchParams.getAll("id");
      if (ids.length === 1 && /^[A-Za-z0-9_-]+$/.test(ids[0]!)) {
        return { kind: url.pathname === "/uc" ? "file" : "open", id: ids[0]! };
      }
    }
    return undefined;
  }
  const actual = reference(value);
  const file = reference(source.worldFile);
  const folder = reference(source.driveFolder);
  if (!actual || !file || !folder ||
      !((actual.kind !== "folder" && actual.id === file.id) ||
        (actual.kind !== "file" && actual.id === folder.id))) {
    throw new Error("Approved Bug Report Map Drive does not identify the selected map file or its bound map folder.");
  }
}

export interface DeveloperNoteRegistry {
  readonly schema: "m-bedrock-dev-notes/v1";
  readonly notes: readonly TrackerDeveloperNoteSource[];
}

interface TrackerDeveloperNoteSource {
  readonly id: string;
  readonly projectId?: string;
  readonly type: "DEV_NOTE";
  readonly title: string;
  readonly problem: string;
  readonly action: string;
  readonly evidence: Readonly<Record<string, unknown>>;
  readonly severity: null;
}

function driveUrl(id: string): string { return "https://drive.google.com/drive/folders/" + id; }
function fileUrl(id: string): string { return "https://drive.google.com/file/d/" + id + "/view"; }

export function validateDeveloperNoteRegistry(registry: DeveloperNoteRegistry): void {
  const errors: string[] = [];
  if (registry.schema !== "m-bedrock-dev-notes/v1") {
    errors.push("Invalid Developer Note registry schema.");
  }
  const ids = registry.notes.map((note) => note.id);
  if (new Set(ids).size !== ids.length) {
    errors.push("Duplicate Developer Note ID.");
  }
  for (const note of registry.notes) {
    if (note.type !== "DEV_NOTE") errors.push(note.id + ": invalid Developer Note type.");
    if (note.severity !== null) errors.push(note.id + ": Developer Note severity must be null.");
    if (!note.id.trim() || !note.title.trim() || !note.problem.trim() || !note.action.trim()) {
      errors.push((note.id || "<missing-id>") + ": incomplete Developer Note authority record.");
    }
    if (note.evidence === null || typeof note.evidence !== "object" || Array.isArray(note.evidence)) {
      errors.push(note.id + ": Developer Note evidence must be an object.");
    }
  }
  if (errors.length > 0) {
    throw new Error("Developer Note registry validation failed:\n- " + errors.join("\n- "));
  }
}

export function resolveSourceBinding(registry: ProjectRegistry, mapName: string, version: string): TrackerSourceBinding {
  const exact = registry.projects.filter((p) => p.projectName === mapName && p.artifact.version === version);
  if (exact.length !== 1) throw new Error("Expected exactly one project-registry binding for " + mapName + " v" + version + ".");
  const p = exact[0]!;
  const drive = p.publication?.drive;
  if (!drive?.mapFolder?.folderId || !drive.currentWorld?.fileId || !drive.currentWorld.fileName) {
    throw new Error("Incomplete Drive binding for " + mapName + " v" + version + ".");
  }
  if (drive.currentWorld.version !== p.artifact.version) {
    throw new Error("Project Registry version binding mismatch for " + mapName + ".");
  }
  if (p.artifact.artifactId !== "drive:" + drive.currentWorld.fileId) {
    throw new Error("Project Registry artifact binding mismatch for " + mapName + ".");
  }
  if (drive.currentWorld.artifactFingerprint && drive.currentWorld.artifactFingerprint !== p.artifact.artifactFingerprint) {
    // Only exact SHA-256 values may be equivalent despite representation differences.
    // Older non-SHA identifiers still require the original exact equality.
    assertDocumentReportFingerprint(drive.currentWorld.artifactFingerprint, p.artifact.artifactFingerprint,
      "Project Registry fingerprint binding mismatch for " + mapName);
  }
  return {
    projectId: p.projectId,
    artifactId: p.artifact.artifactId,
    artifactFingerprint: p.artifact.artifactFingerprint,
    version: p.artifact.version,
    driveFolder: driveUrl(drive.mapFolder.folderId),
    worldFile: fileUrl(drive.currentWorld.fileId),
    worldFilename: drive.currentWorld.fileName,
    ...(p.knowledge?.bugReportPath ? { bugReportPath: p.knowledge.bugReportPath } : {}),
  };
}

function issueFromClient(issue: BugReportClientDocument["issues"][number]): TrackerIssue {
  return {
    id: issue.id,
    ...(issue.developer === undefined ? {} : { developer: issue.developer }),
    type: issue.issueType,
    severity: issue.severity.toUpperCase() as TrackerIssue["severity"],
    verification: "VERIFIED",
    title: issue.title,
    issue: issue.issue,
    ...(issue.whyThisIsBug ? { whyThisIsBug: issue.whyThisIsBug } : {}),
    ...(issue.impact ? { impact: issue.impact } : {}),
    reproduction: issue.reproduction,
    observed: issue.observed,
    expected: issue.expected,
    ...(issue.recommendedResolution ? { resolution: issue.recommendedResolution } : {}),
    ...(issue.technicalAnalysis ? { technicalAnalysis: issue.technicalAnalysis } : {}),
    ...(issue.relevantCode ? { relevantCode: issue.relevantCode } : {}),
    ...(issue.mustPreserve ? { mustPreserve: issue.mustPreserve } : {}),
  };
}

function developerNotesForProject(
  registry: DeveloperNoteRegistry,
  projectId: string,
): TrackerDeveloperNote[] {
  const hasScopedNotes = registry.notes.some((note) => note.projectId !== undefined);
  return registry.notes
    .filter((note) => hasScopedNotes ? note.projectId === projectId : true)
    .map((note) => ({
      id: note.id,
      type: note.type,
      title: note.title,
      problem: note.problem,
      action: note.action,
      evidence: note.evidence,
      severity: note.severity,
    }));
}

export function projectClientDocumentToTracker(
  document: BugReportClientDocument,
  registry: ProjectRegistry,
  developerNotes: DeveloperNoteRegistry,
): BugTrackerDocument {
  validateDeveloperNoteRegistry(developerNotes);
  const knownProjectIds = new Set(registry.projects.map((project) => project.projectId));
  const orphanNote = developerNotes.notes.find((note) => note.projectId !== undefined && !knownProjectIds.has(note.projectId));
  if (orphanNote) {
    throw new Error("Developer Note references unknown Project Registry project: " + orphanNote.id + " -> " + orphanNote.projectId + ".");
  }
  const source = resolveSourceBinding(registry, document.map.name, document.map.mapVersion);
  if (document.developer) {
    const issues = reviewBugReportClientDocument(document);
    if (issues.length > 0) throw new Error("Developer document is not render-ready: " + issues.map(issue => issue.message).join("; "));
    assertDeveloperArtifactBinding(document.developer.artifact, source);
  }
  const game: TrackerGame = {
    name: document.map.name,
    levels: [{
      level: null, version: document.map.mapVersion, source, issues: document.issues.map(issueFromClient),
      ...(document.developer === undefined ? {} : { developer: { ...document.developer, testedVersion: document.map.testedVersion } }),
      devNotes: document.developer ? [] : developerNotesForProject(developerNotes, source.projectId),
    }],
  };
  return { schema: "m-bedrock-bug-tracker/v1", title: "Bug Tracker Report", games: [game] };
}
