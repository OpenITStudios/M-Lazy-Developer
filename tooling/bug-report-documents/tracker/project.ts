import { lstat } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import type { BugReportClientDocument } from "../../../engine/packages/bug-report/src/document/model.js";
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
    ? /^level-([1-9]\d*)$/.exec(parts[2] ?? "") : null;
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(projectId) ||
      (parts.length !== 3 && !level) ||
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
  return { projectId, level: level ? Number(level[1]) : undefined, reportRoot };
}

export function assertDocumentReportFingerprint(actual: unknown, expected: unknown, label: string): void {
  const normalize = (value: unknown) => typeof value === "string"
    ? value.replace(/^sha256:/i, "").toLowerCase() : "";
  const wanted = normalize(expected);
  if (!/^[a-f0-9]{64}$/.test(wanted) || normalize(actual) !== wanted) {
    throw new Error(label + " SHA-256 does not match the independently selected value.");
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
    throw new Error("Project Registry fingerprint binding mismatch for " + mapName + ".");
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
  const game: TrackerGame = {
    name: document.map.name,
    levels: [{ level: null, version: document.map.mapVersion, source, issues: document.issues.map(issueFromClient), devNotes: developerNotesForProject(developerNotes, source.projectId) }],
  };
  return { schema: "m-bedrock-bug-tracker/v1", title: "Bug Tracker Report", games: [game] };
}
