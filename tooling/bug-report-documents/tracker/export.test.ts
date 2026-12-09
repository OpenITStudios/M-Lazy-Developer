// Source-preserving tracker feature suite; original cases in isolated blocks.
import { mkdtemp, mkdir, readFile, readdir, realpath, rm, stat, symlink, utimes, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { BugTrackerDocument, TrackerIssue } from "./model.js";
import { exportBugTracker, verifyPublishedBugTracker, verifyDeveloperReaderContract, prepareApprovedDeveloperPublication, publishApprovedDeveloperReport } from "./export.js";
import { serializeBugReportV2 } from "../../../engine/packages/bug-report/src/v2.js";
import { artifactIdFromFingerprint } from "../../../engine/packages/artifact/src/fingerprint.js";
import { renderBugTrackerHtml } from "./render-html.js";
import { projectApprovedReportSourceExcerpts } from "../../../engine/packages/orchestrator/src/reporting/report-source-owner.js";
import type { BugReportClientDocument } from "../../../engine/packages/bug-report/src/document/model.js";
import { projectClientDocumentToTracker, resolveSourceBinding, validateDeveloperNoteRegistry, resolveDocumentReportScope, assertDocumentReportFingerprint, assertDocumentReportDrive, verifyDocumentReportEvidence, evidenceMediaTypeFromPrefix } from "./project.js";
import type { DeveloperNoteRegistry, ProjectRegistry } from "./project.js";
import { trackerIssueIds, validateBugTrackerDocument } from "./validate.js";
import { auditBugTrackerInformation } from "./quality.js";
import { parseBugReportV2Json, projectBugReportClientDocument, reviewBugReportClientDocument } from "../../../engine/packages/bug-report/src/index.js";
import { Script, runInNewContext } from "node:vm";
import { validateWorkspaceVersions } from "./workspace-version.js";

// Original tooling/bug-report-documents/tracker/export.test.ts; blob 417783b7c7d82be8dd9a4c13ec28eae1be87cb0d
{
const fixture: BugTrackerDocument = {
  schema: "m-bedrock-bug-tracker/v1",
  title: "Bug Tracker Report",
  games: [{
    name: "Export Fixture",
    levels: [{
      level: null,
      version: "1.0.0",
      source: {
        projectId: "export-fixture",
        artifactId: "drive:fixture",
        artifactFingerprint: "sha256:fixture",
        version: "1.0.0",
        driveFolder: "https://drive.google.com/drive/folders/folder",
        worldFile: "https://drive.google.com/file/d/fixture/view",
        worldFilename: "Export Fixture v1.0.0.mcworld",
      },
      issues: [{
        id: "BUG-EXPORT-001",
        type: "BUG",
        severity: "MAJOR",
        verification: "VERIFIED",
        title: "Export issue",
        issue: "The export fixture has one gameplay issue.",
        reproduction: ["Trigger the export fixture."],
        observed: "The wrong result appears.",
        expected: "The expected result appears.",
      }],
      devNotes: [{
        id: "DEV-EXPORT-001",
        type: "DEV_NOTE",
        title: "Export developer note",
        problem: "A concrete release condition needs attention.",
        action: "Correct the existing release owner.",
        evidence: { source: "fixture" },
        severity: null,
      }],
    }],
  }],
};

describe("Bug Tracker export boundary", () => {
  it("writes JSON and HTML with exactly the same canonical IDs", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-export-"));
    try {
      await exportBugTracker(fixture, dir, renderBugTrackerHtml);
      const [json, html] = await Promise.all([
        readFile(join(dir, "bug-tracker.json"), "utf8"),
        readFile(join(dir, "bug-tracker.html"), "utf8"),
      ]);
      expect(json).toContain('"BUG-EXPORT-001"');
      expect(json).toContain('"DEV-EXPORT-001"');
      expect(html).toContain('data-issue-id="BUG-EXPORT-001"');
      expect(html).toContain('data-issue-id="DEV-EXPORT-001"');
      expect(html).toContain('id="saveHtml"');
      expect(html).toContain('id="saveJson"');
      expect(html).toContain('id="importJson"');
      expect(html).toContain('id="resetData"');
      expect(html).toContain('id="workspace-snapshot"');
      expect(html).toContain('class="files"');
      expect(html).toContain('class="pics"');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("publishes complete files from staging and removes staging artifacts", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-staged-"));
    try {
      await writeFile(join(dir, "bug-tracker.json"), "outdated json", "utf8");
      await writeFile(join(dir, "bug-tracker.html"), "outdated html", "utf8");
      await exportBugTracker(fixture, dir, renderBugTrackerHtml);
      await expect(
        verifyPublishedBugTracker(fixture, dir, renderBugTrackerHtml),
      ).resolves.toBeUndefined();
      const entries = await readdir(dir);
      expect(entries.sort()).toEqual(["bug-tracker.html", "bug-tracker.json"]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("recovers a missing or stale member without replacing a matching sibling", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-recover-"));
    try {
      await exportBugTracker(fixture, dir, renderBugTrackerHtml);
      const jsonPath = join(dir, "bug-tracker.json");
      const htmlPath = join(dir, "bug-tracker.html");
      const originalJson = await readFile(jsonPath);
      const marker = new Date("2000-01-01T00:00:00Z");
      await utimes(jsonPath, marker, marker);
      const before = (await stat(jsonPath)).mtimeMs;
      await rm(htmlPath);
      await exportBugTracker(fixture, dir, renderBugTrackerHtml);
      expect((await stat(jsonPath)).mtimeMs).toBe(before);
      expect(await readFile(jsonPath)).toEqual(originalJson);
      await writeFile(htmlPath, "stale", "utf8");
      await exportBugTracker(fixture, dir, renderBugTrackerHtml);
      expect((await stat(jsonPath)).mtimeMs).toBe(before);
      await utimes(htmlPath, marker, marker);
      const htmlBefore = (await stat(htmlPath)).mtimeMs;
      await exportBugTracker(fixture, dir, renderBugTrackerHtml);
      expect((await stat(jsonPath)).mtimeMs).toBe(before);
      expect((await stat(htmlPath)).mtimeMs).toBe(htmlBefore);
      await expect(verifyPublishedBugTracker(fixture, dir, renderBugTrackerHtml)).resolves.toBeUndefined();
      expect((await readdir(dir)).sort()).toEqual(["bug-tracker.html", "bug-tracker.json"]);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("rejects a nonregular sibling before replacing any output", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-invalid-target-"));
    try {
      await writeFile(join(dir, "bug-tracker.json"), "previous json", "utf8");
      await mkdir(join(dir, "bug-tracker.html"));
      await expect(exportBugTracker(fixture, dir, renderBugTrackerHtml))
        .rejects.toThrow(/regular file/);
      expect(await readFile(join(dir, "bug-tracker.json"), "utf8")).toBe("previous json");
      expect((await readdir(dir)).sort()).toEqual(["bug-tracker.html", "bug-tracker.json"]);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });

  it("rejects invalid nested JSON shapes before changing published files", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-malformed-"));
    try {
      await writeFile(join(dir, "bug-tracker.json"), "original json", "utf8");
      await writeFile(join(dir, "bug-tracker.html"), "original html", "utf8");
      const level = fixture.games[0]!.levels[0]!;
      const badSource: BugTrackerDocument = {
        ...fixture,
        games: [{ ...fixture.games[0]!, levels: [{
          ...level, source: { ...level.source, artifactFingerprint: "" },
        }] }],
      };
      await expect(exportBugTracker(badSource, dir, renderBugTrackerHtml))
        .rejects.toThrow(/source.artifactFingerprint is required/);
      const badSteps: BugTrackerDocument = {
        ...fixture,
        games: [{ ...fixture.games[0]!, levels: [{
          ...level, issues: [{
            ...level.issues[0]!, reproduction: "not a list" as unknown as string[],
          }],
        }] }],
      };
      await expect(exportBugTracker(badSteps, dir, renderBugTrackerHtml))
        .rejects.toThrow(/reproduction must be a list/);
      const badNote: BugTrackerDocument = {
        ...fixture,
        games: [{ ...fixture.games[0]!, levels: [{
          ...level, devNotes: [{
            ...level.devNotes[0]!, evidence: [] as unknown as Record<string, unknown>,
          }],
        }] }],
      };
      await expect(exportBugTracker(badNote, dir, renderBugTrackerHtml))
        .rejects.toThrow(/evidence must be an object/);
      const empty: BugTrackerDocument = {
        ...fixture, games: [],
      };
      await expect(exportBugTracker(empty, dir, renderBugTrackerHtml))
        .rejects.toThrow(/At least one game/);
      expect(await readFile(join(dir, "bug-tracker.json"), "utf8")).toBe("original json");
      expect(await readFile(join(dir, "bug-tracker.html"), "utf8")).toBe("original html");
      expect((await readdir(dir)).sort()).toEqual(["bug-tracker.html", "bug-tracker.json"]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("rejects loss of new tester result and finding-filter controls", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-filter-contract-"));
    try {
      await expect(exportBugTracker(
        fixture, dir,
        document => renderBugTrackerHtml(document)
          .replace('id="findingSearch"', 'id="missingFindingSearch"'),
      )).rejects.toThrow(/functional contract/);
      await expect(exportBugTracker(
        fixture, dir,
        document => renderBugTrackerHtml(document)
          .replace('id="retestPassed"', 'id="missingRetestPassed"'),
      )).rejects.toThrow(/functional contract/);
      await expect(readdir(dir)).resolves.toEqual([]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("checks the entire embedded canonical report instead of accepting matching IDs alone", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-parity-"));
    try {
      await expect(exportBugTracker(
        fixture, dir,
        (document) => renderBugTrackerHtml(document)
          .replace('"title":"Export issue"', '"title":"Outdated issue title"'),
      )).rejects.toThrow(/HTML\/JSON document parity/);
      await expect(readFile(join(dir, "bug-tracker.json"), "utf8"))
        .rejects.toThrow();
      await expect(readFile(join(dir, "bug-tracker.html"), "utf8"))
        .rejects.toThrow();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("rejects inconsistent report and source artifact versions before writing", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-version-"));
    try {
      const source = fixture.games[0]!.levels[0]!;
      const mismatched: BugTrackerDocument = {
        ...fixture,
        games: [{
          ...fixture.games[0]!,
          levels: [{
            ...source,
            source: { ...source.source, version: "9.9.9" },
          }],
        }],
      };
      await expect(
        exportBugTracker(mismatched, dir, renderBugTrackerHtml),
      ).rejects.toThrow(/does not match source artifact version/);
      await expect(readFile(join(dir, "bug-tracker.json"), "utf8"))
        .rejects.toThrow();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("checks saved HTML and JSON against the current canonical renderer without writing", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-current-"));
    try {
      await exportBugTracker(fixture, dir, renderBugTrackerHtml);
      const htmlPath = join(dir, "bug-tracker.html");
      const jsonPath = join(dir, "bug-tracker.json");
      const html = await readFile(htmlPath, "utf8");
      const json = await readFile(jsonPath, "utf8");
      await expect(
        verifyPublishedBugTracker(fixture, dir, renderBugTrackerHtml),
      ).resolves.toBeUndefined();

      // Old HTML still has the same canonical issue IDs and map version.
      await writeFile(htmlPath, html.replace('class="lane-nav"', 'class="old-lane-nav"'), "utf8");
      await expect(
        verifyPublishedBugTracker(fixture, dir, renderBugTrackerHtml),
      ).rejects.toThrow(/bug-tracker\.html/);
      expect(await readFile(htmlPath, "utf8")).toContain("old-lane-nav");
      expect(await readFile(jsonPath, "utf8")).toBe(json);

      await writeFile(htmlPath, html, "utf8");
      await writeFile(jsonPath, json.replace('"Export issue"', '"Old Export issue"'), "utf8");
      await expect(
        verifyPublishedBugTracker(fixture, dir, renderBugTrackerHtml),
      ).rejects.toThrow(/bug-tracker\.json/);
      expect(await readFile(jsonPath, "utf8")).toContain("Old Export issue");

      // A changed canonical source also invalidates previously published bytes.
      await writeFile(jsonPath, json, "utf8");
      const changed: BugTrackerDocument = {
        ...fixture,
        games: [{
          ...fixture.games[0]!,
          levels: [{
            ...fixture.games[0]!.levels[0]!,
            issues: fixture.games[0]!.levels[0]!.issues.map(
              issue => ({ ...issue, issue: "Updated expected provenance statement." }),
            ),
          }],
        }],
      };
      await expect(
        verifyPublishedBugTracker(changed, dir, renderBugTrackerHtml),
      ).rejects.toThrow(/stale or inconsistent/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("rejects invalid UTF-8 bytes even when decoded replacement text would match", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-bytes-"));
    try {
      const renderer = (document: BugTrackerDocument) => renderBugTrackerHtml(document) + "\uFFFD";
      await exportBugTracker(fixture, dir, renderer);
      const path = join(dir, "bug-tracker.html");
      const bytes = await readFile(path);
      expect(bytes.subarray(-3)).toEqual(Buffer.from("\uFFFD", "utf8"));
      await writeFile(path, Buffer.concat([bytes.subarray(0, -3), Buffer.from([0xff])]));
      await expect(verifyPublishedBugTracker(fixture, dir, renderer)).rejects.toThrow(/bug-tracker\.html/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("reports missing publication outputs without creating any files", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-incomplete-"));
    try {
      await expect(
        verifyPublishedBugTracker(fixture, dir, renderBugTrackerHtml),
      ).rejects.toThrow(/publication is incomplete/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("rejects a renderer that drops a canonical UI capability", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-export-"));
    try {
      await expect(
        exportBugTracker(
          fixture,
          dir,
          (document) => renderBugTrackerHtml(document).replace('id="saveHtml"', 'id="missingSaveHtml"'),
        ),
      ).rejects.toThrow(/functional contract/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("rejects a renderer that drops a canonical ID", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-export-"));
    try {
      await expect(
        exportBugTracker(
          fixture,
          dir,
          (document) => renderBugTrackerHtml(document).replace(
            'data-issue-id="DEV-EXPORT-001"',
            'data-dropped-id="DEV-EXPORT-001"',
          ),
        ),
      ).rejects.toThrow(/issue-ID parity/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("rejects a renderer that invents an extra ID", async () => {
    const dir = await mkdtemp(join(tmpdir(), "bug-tracker-export-"));
    try {
      await expect(
        exportBugTracker(
          fixture,
          dir,
          (document) => renderBugTrackerHtml(document) + '<div data-issue-id="INVENTED"></div>',
        ),
      ).rejects.toThrow(/issue-ID parity/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
}

// Original tooling/bug-report-documents/tracker/project.test.ts; blob 906888a05f76233ada552ecadfec0b6cb156457a
{
const registry: ProjectRegistry = { projects: [{
  projectId: "fixture-map",
  projectName: "Fixture Map",
  artifact: { artifactId: "drive:fixture-world", artifactFingerprint: "sha256:fixture", version: "1.0.0" },
  knowledge: { bugReportPath: "workspace/reports/Fixture-Map-v1.0.0-BugReport.json" },
  publication: { drive: { mapFolder: { folderId: "fixture-folder" }, currentWorld: { fileId: "fixture-world", fileName: "Fixture Map v1.0.0.mcworld", version: "1.0.0" } } },
}] };

const developerNotes: DeveloperNoteRegistry = {
  schema: "m-bedrock-dev-notes/v1",
  notes: [{
    id: "DEV-FIXTURE-001",
    projectId: "fixture-map",
    type: "DEV_NOTE",
    title: "Fixture Developer Note",
    problem: "A concrete release condition needs developer attention.",
    action: "Correct the existing release owner.",
    evidence: { source: "fixture" },
    severity: null,
  }],
};

const client: BugReportClientDocument = {
  schema: "m-bedrock-bug-report-client-document/v1",
  title: "Fixture Map — Bug Report",
  subtitle: "fixture",
  map: { name: "Fixture Map", mapVersion: "1.0.0", testedVersion: "fixture" },
  summary: { visibleIssues: 1, openIssues: 1, fixedIssues: 0, blocker: 0, major: 1, minor: 0, statement: "fixture" },
  severityLegend: [],
  issues: [{
    number: 1, id: "BUG-FIXTURE-001", issueType: "BUG", severity: "major", status: "open", category: "player-state",
    title: "Fixture issue", issue: "A visible player-state failure occurs.",
    reproduction: ["Enter the fixture.", "Confirm the wrong result."],
    observed: "The wrong result is visible.", expected: "The expected result is visible.",
    recommendedResolution: "Restore the expected state.",
  }],
};

describe("Bug Tracker integration", () => {
  it("binds report facts to Project Registry source authority", () => {
    const source = resolveSourceBinding(registry, "Fixture Map", "1.0.0");
    expect(source.worldFilename).toBe("Fixture Map v1.0.0.mcworld");
    expect(source.bugReportPath).toContain("Fixture-Map");
  });
  it("projects and renders the same unique issue IDs", () => {
    const tracker = projectClientDocumentToTracker(client, registry, developerNotes);
    validateBugTrackerDocument(tracker);
    expect(trackerIssueIds(tracker)).toEqual(["BUG-FIXTURE-001", "DEV-FIXTURE-001"]);
    expect(renderBugTrackerHtml(tracker)).toContain('data-issue-id="BUG-FIXTURE-001"');
    expect(renderBugTrackerHtml(tracker)).toContain('data-issue-id="DEV-FIXTURE-001"');
    expect(renderBugTrackerHtml(tracker)).toContain("DEV NOTES");
  });
  it("fails closed when registry identity is ambiguous", () => {
    const ambiguous: ProjectRegistry = { projects: [...registry.projects, registry.projects[0]!] };
    expect(() => resolveSourceBinding(ambiguous, "Fixture Map", "1.0.0")).toThrow(/exactly one/);
  });

  it("fails closed when Project Registry current-world version disagrees with artifact authority", () => {
    const broken: ProjectRegistry = {
      projects: [{
        ...registry.projects[0]!,
        publication: {
          drive: {
            mapFolder: { folderId: "fixture-folder" },
            currentWorld: { fileId: "fixture-world", fileName: "Fixture Map v0.9.0.mcworld", version: "0.9.0" },
          },
        },
      }],
    };
    expect(() => resolveSourceBinding(broken, "Fixture Map", "1.0.0")).toThrow(/version binding mismatch/);
  });

  it("fails closed when Project Registry current-world file disagrees with artifact authority", () => {
    const broken: ProjectRegistry = {
      projects: [{
        ...registry.projects[0]!,
        publication: {
          drive: {
            mapFolder: { folderId: "fixture-folder" },
            currentWorld: { fileId: "other-world", fileName: "Fixture Map v1.0.0.mcworld", version: "1.0.0" },
          },
        },
      }],
    };
    expect(() => resolveSourceBinding(broken, "Fixture Map", "1.0.0")).toThrow(/artifact binding mismatch/);
  });

  it("rejects malformed Developer Note authority before projection", () => {
    const duplicate: DeveloperNoteRegistry = {
      ...developerNotes,
      notes: [...developerNotes.notes, developerNotes.notes[0]!],
    };
    expect(() => validateDeveloperNoteRegistry(duplicate)).toThrow(/Duplicate Developer Note ID/);

    const wrongSeverity = {
      ...developerNotes,
      notes: [{ ...developerNotes.notes[0]!, severity: "major" }],
    } as unknown as DeveloperNoteRegistry;
    expect(() => validateDeveloperNoteRegistry(wrongSeverity)).toThrow(/severity must be null/);
  });

  it("rejects Developer Notes bound to an unknown project", () => {
    const orphan: DeveloperNoteRegistry = {
      ...developerNotes,
      notes: [{ ...developerNotes.notes[0]!, projectId: "missing-project" }],
    };
    expect(() => projectClientDocumentToTracker(client, registry, orphan)).toThrow(/unknown Project Registry project/);
  });
});
}

// Original tooling/bug-report-documents/tracker/quality.test.ts; blob 8ef6d49bf5c4da1dfbd73bbe28ef341e9c3f4914
{
const baseIssue: TrackerIssue = {
  id: "BUG-QUALITY-001",
  type: "BUG",
  severity: "MAJOR",
  verification: "VERIFIED",
  title: "Quality fixture",
  issue: "A player-visible problem exists.",
  reproduction: ["Perform the in-game action.", "Observe the resulting state."],
  observed: "The resulting state is wrong because the owned runtime path does not reconcile it.",
  expected: "The resulting state is correct.",
  resolution: "Reconcile the state in the existing owner.",
  technicalAnalysis: "The existing owner omits the required reconciliation.",
};

function document(issue: TrackerIssue): BugTrackerDocument {
  return {
    schema: "m-bedrock-bug-tracker/v1",
    title: "Bug Tracker Report",
    games: [{
      name: "Quality Fixture",
      levels: [{
        level: null,
        version: "1.0.0",
        source: {
          projectId: "quality-fixture",
          artifactId: "drive:fixture",
          artifactFingerprint: "sha256:fixture",
          version: "1.0.0",
          driveFolder: "https://drive.google.com/drive/folders/folder",
          worldFile: "https://drive.google.com/file/d/file/view",
          worldFilename: "Quality Fixture v1.0.0.mcworld",
        },
        issues: [issue],
        devNotes: [],
      }],
    }],
  };
}

describe("Bug Tracker information quality", () => {
  it("accepts a concise actionable issue without requiring extra ceremony", () => {
    expect(auditBugTrackerInformation(document(baseIssue))).toEqual([]);
  });

  it("reports missing information without inventing replacements", () => {
    const sparse: TrackerIssue = {
      id: baseIssue.id,
      type: baseIssue.type,
      severity: baseIssue.severity,
      verification: baseIssue.verification,
      title: baseIssue.title,
      issue: baseIssue.issue,
      reproduction: [],
      observed: "",
      expected: "",
    };
    expect(auditBugTrackerInformation(document(sparse)).map((x) => x.code)).toEqual([
      "NO_TEST_STEPS",
      "NO_EXPECTED",
      "NO_TECHNICAL_EXPLANATION",
      "NO_RECOMMENDED_FIX",
    ]);
  });

  it("flags self-confirming reproduction wording", () => {
    const issue = {
      ...baseIssue,
      reproduction: ["Start the match.", "Confirm the bug still happens."],
    };
    expect(auditBugTrackerInformation(document(issue)).map((x) => x.code))
      .toContain("SELF_CONFIRMING_TEST_STEP");
  });
});
}

// Original tooling/bug-report-documents/tracker/real-reports.test.ts; blob 199dbbb214cce0f868d9f4fc02059789560a0e09
{
const cases = [
  "attack-challenge",
  "defense-challenge",
  "composite-challenge",
  "the-circuit",
  "build-and-decode",
] as const;

describe("Golden Tracker real approved-report parity", () => {
  for (const testCase of cases) {
    it(testCase, async () => {
      const projectRoot = resolve("workspace/projects", testCase);
      const [source, projectSource] = await Promise.all([
        readFile(resolve(projectRoot, "report/bug-report.json"), "utf8"),
        readFile(resolve(projectRoot, "project.json"), "utf8"),
      ]);
      let developerNotesSource = '{"schema":"m-bedrock-dev-notes/v1","notes":[]}';
      try {
        developerNotesSource = await readFile(
          resolve(projectRoot, "report/developer-notes.json"),
          "utf8",
        );
      } catch {}
      const localDeveloperNotes = JSON.parse(developerNotesSource) as {
        schema: "m-bedrock-dev-notes/v1";
        notes: readonly Omit<DeveloperNoteRegistry["notes"][number], "projectId">[];
      };
      const parsed = parseBugReportV2Json(source);
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) return;

      const client = projectBugReportClientDocument(parsed.report, {
        includeFixed: true,
        includeMinor: true,
      });
      expect(reviewBugReportClientDocument(client)).toEqual([]);

      const tracker = projectClientDocumentToTracker(
        client,
        { projects: [JSON.parse(projectSource)] } as ProjectRegistry,
        {
          schema: localDeveloperNotes.schema,
          notes: localDeveloperNotes.notes.map((note) => ({
            ...note,
            projectId: testCase,
          })),
        } as DeveloperNoteRegistry,
      );
      validateBugTrackerDocument(tracker);
      const ids = trackerIssueIds(tracker);
      const html = renderBugTrackerHtml(tracker);

      expect(ids.length).toBe(client.issues.length + tracker.games.flatMap((game) => game.levels.flatMap((level) => level.devNotes)).length);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) {
        expect(html).toContain('data-issue-id="' + id + '"');
      }
      expect(html).toContain("Drive Folder ↗");
      expect(html).toContain("World File ↗");
      expect(html).not.toContain('<details class="map" open');
      expect(html).toContain("Save as HTML");
      expect(html).toContain('id="workspace-snapshot"');
      expect(html).toContain('class="files"');

      // Real approved project input → canonical tracker → published HTML/JSON.
      // Runtime acceptance only if this actual Vitest case executes.
      const publicationDir = await mkdtemp(join(tmpdir(), "real-tracker-"));
      try {
        await exportBugTracker(tracker, publicationDir, renderBugTrackerHtml);
        await expect(
          verifyPublishedBugTracker(tracker, publicationDir, renderBugTrackerHtml),
        ).resolves.toBeUndefined();
        const [publishedJson, publishedHtml] = await Promise.all([
          readFile(join(publicationDir, "bug-tracker.json"), "utf8"),
          readFile(join(publicationDir, "bug-tracker.html"), "utf8"),
        ]);
        expect(JSON.parse(publishedJson)).toEqual(tracker);
        const embedded = publishedHtml.match(
          /<script id="report-data" type="application\/json">([\s\S]*?)<\/script>/,
        );
        expect(embedded).not.toBeNull();
        expect(JSON.parse(embedded![1]!)).toEqual(tracker);
        expect(publishedHtml).toContain('id="saveHtml" type="button" class="save-primary"');
        expect(publishedHtml).toContain('id="findingSearch"');
        expect(publishedHtml).toContain('id="retestPassed"');
      } finally {
        await rm(publicationDir, { recursive: true, force: true });
      }

      const developerNoteCount = tracker.games.flatMap((game) =>
        game.levels.flatMap((level) => level.devNotes),
      ).length;

      // Derive source parity from the current canonical Developer Notes.
      // A new, valid note must not cause a stale hard-coded count failure
      // or disappear from the tester/developer handoff.
      const authoredNoteIds = localDeveloperNotes.notes.map((note) => note.id).sort();
      const projectedNoteIds = tracker.games.flatMap((game) =>
        game.levels.flatMap((level) => level.devNotes.map((note) => note.id)),
      ).sort();
      expect(developerNoteCount).toBe(authoredNoteIds.length);
      expect(projectedNoteIds).toEqual(authoredNoteIds);

      if (testCase === "the-circuit") {
        expect(html).toContain("DEV-CIR-FORTIFY-WAVE-PREVIEW");
        expect(html).toContain("DEV-CIR-BLOCK-BREAK-FEEDBACK");
        expect(html).toContain("DEV NOTE");
        expect(html).toContain("REFERENCE");
        const noteStart = html.indexOf('data-issue-id="DEV-CIR-FORTIFY-WAVE-PREVIEW"');
        const noteEnd = html.indexOf("</article>", noteStart);
        expect(noteStart).toBeGreaterThanOrEqual(0);
        expect(noteEnd).toBeGreaterThan(noteStart);
        expect(html.slice(noteStart, noteEnd)).not.toContain("Mark fixed");
      }

      if (testCase === "defense-challenge") {
        expect(html).toContain("<h3>DEVELOPER NOTES");
        expect(client.issues.every((issue) => issue.whyThisIsBug?.trim())).toBe(true);
        expect(client.issues.every((issue) => issue.impact?.trim())).toBe(true);
        expect(html).toContain("WHY THIS IS A BUG");
        expect(html).toContain("IMPACT");
        expect(html).toContain("<dt>Artifact Version</dt>");
        expect(html).toContain("<dt>Source</dt>");
        expect(html).toContain("<dt>Finding</dt>");
        expect(html).toContain("Action Required");
      }

      if (testCase === "build-and-decode") {
        expect(client.issues.length).toBe(2);
        expect(client.issues.every((issue) => issue.issueType === "DESIGN_MISMATCH")).toBe(true);
        expect(client.issues.every((issue) => issue.severity === "minor")).toBe(true);
        expect(html).toContain("BUG-BAD-FINAL-RESULT-PRESENTATION");
        expect(html).toContain("BUG-BAD-LAST-ROUND-NEXT-ROUND");
      }
    });
  }
});
}

// Original tooling/bug-report-documents/tracker/render-html.test.ts; blob 6bfdeb47466ca596644c623a1b1594a1a8a4bcbd
{
const fixture: BugTrackerDocument = {
  schema: "m-bedrock-bug-tracker/v1",
  title: "Bug Tracker Report",
  games: [{
    name: "Golden Fixture",
    levels: [{
      level: 1,
      version: "1.0.0",
      source: {
        projectId: "golden-fixture",
        artifactId: "drive:file",
        artifactFingerprint: "sha256:fixture",
        version: "1.0.0",
        driveFolder: "https://drive.google.com/drive/folders/folder",
        worldFile: "https://drive.google.com/file/d/file/view",
        worldFilename: "Golden Fixture v1.0.0.mcworld",
      },
      devNotes: [{
        id: "DEV-GOLDEN-001",
        type: "DEV_NOTE",
        title: "Fixture developer note",
        problem: "The fixture preserves the Developer Notes lane.",
        action: "Keep the Developer Notes lane after gameplay findings.",
        evidence: { source: "fixture" },
        severity: null,
      }],
      issues: [{
        id: "BUG-GOLDEN-001",
        type: "BUG",
        severity: "MAJOR",
        verification: "NEEDS_VERIFY",
        title: "Fixture issue",
        issue: "The fixture demonstrates the locked issue-card hierarchy.",
        whyThisIsBug: "The fixture intentionally violates its expected visible-result contract.",
        impact: "A reader can see how the defect changes the fixture result.",
        reproduction: ["Enter the fixture.", "Observe the wrong visible result."],
        observed: "The wrong result remains visible.",
        expected: "The expected result should be visible.",
        resolution: "Restore the expected fixture result.",
      }],
    }],
  }],
};

describe("Golden Bug Tracker renderer", () => {
  it("renders the locked hierarchy and mandatory source controls", () => {
    validateBugTrackerDocument(fixture);
    const html = renderBugTrackerHtml(fixture);
    expect(html).toContain("Bug Tracker Report");
    expect(html).toContain("MAP REPORT");
    expect(html).not.toContain(">Maps<");
    expect(html).not.toContain("Expand Map ↓");
    expect(html).toContain("Needs Validation");
    expect(html).toContain("DEVELOPER NOTES");
    expect(html).toContain("LEVEL 1");
    expect(html).toContain('id="map-level-1"');
    expect(html).toContain('<nav class="lane-nav" aria-label="Finding sections">');
    expect(html).toContain('href="#map-level-1-bugs"');
    expect(html).toContain('href="#map-level-1-notes"');
    expect(html).not.toContain('href="#map-level-1-design"');
    expect(html).toContain("Drive Folder ↗");
    expect(html).toContain("World File ↗");
    expect(html).toContain("Test / Details ↓");
    expect(html).toContain("Collapse ↑");
    expect(html).toContain("NEEDS VALIDATION");
    expect(html).toContain("WHY THIS IS A BUG");
    expect(html).toContain("IMPACT");
    expect(html).toContain("The fixture intentionally violates its expected visible-result contract.");
    expect(html).toContain("A reader can see how the defect changes the fixture result.");
    expect(html).toContain("TEST IN-GAME");
    expect(html).toContain("EXPECTED");
    expect(html).toContain("Technical Details ↓");
    expect(html).toContain("Technical Analysis");
    expect(html).not.toContain("Why It Happens / Technical Analysis");
    expect(html).toContain("OBSERVED / EVIDENCE");
    expect(html).toContain('class="behavior-comparison" aria-label="Expected and recorded observation"');
    expect(html).toContain("Recorded evidence; not a live tester result.");
    expect(html).toContain("After-Fix Retest Results");
    expect(html).toContain('id="findingSearch"');
    expect(html).toContain('id="severityFilter"');
    expect(html).toContain('id="resultFilter"');
    expect(html).toContain("Finding evidence still needs validation");
    expect(html).toContain("<dt>Source</dt>");
    expect(html).toContain("<dd>fixture</dd>");
    expect(html).toContain("Action Required");
    expect(html).toContain("Recommended Fix");
    expect(html).toContain("TEST RESULT");
    expect(html).toContain("Needs Validation: 1 · Retest Ready: 0 · No Guided Procedure: 0");
    expect(html).toContain("VALIDATE EVIDENCE FIRST");
    expect(html).toContain('data-test-ready="false"');
    expect(html).toContain("Passed means Expected behavior is restored");
    expect(html).toContain('data-result="SUCCESS" disabled aria-disabled="true"');
    expect(html).toContain("✓ PASSED");
    expect(html).toContain("✕ FAILED");
    expect(html).toContain("Tester Notes");
    expect(html).toContain("Save as HTML");
    expect(html).toContain("Save JSON");
    expect(html).not.toContain("Export");
    expect(html).toContain("Evidence <span>· Optional</span>");
    expect(html).toContain("Optional notes");
    expect(html.indexOf("TEST RESULT")).toBeLessThan(html.indexOf("Technical Details ↓"));
    expect(html).not.toContain("Mark fixed");
    expect(html).toContain('data-issue-id="BUG-GOLDEN-001"');
    expect(html).not.toContain("<details class=\"map\"");
    expect(html.indexOf("BUGS")).toBeLessThan(html.indexOf("DEVELOPER NOTES"));
  });

  it("emits JavaScript that browsers can parse for tester controls and Load JSON", () => {
    const html = renderBugTrackerHtml(fixture);
    const interactiveScript = html.split("<script>").at(-1)?.split("</script>")[0];
    expect(interactiveScript).toBeDefined();
    expect(() => new Script(interactiveScript!)).not.toThrow();
    expect(interactiveScript).toContain('const reader = new FileReader();');
    expect(html).toContain('<button id="saveHtml" type="button" class="save-primary">Save as HTML</button>');
    expect(html).toContain('<button id="saveButton" type="button" aria-expanded="false"');
    expect(interactiveScript).toContain('snapshot.dataset.copyId =');
    expect(interactiveScript).toContain('location.pathname + ":" + COPY_ID');
  });

  it("escapes exported snapshots and isolates each saved HTML copy", () => {
    const html = renderBugTrackerHtml(fixture);
    const script = html.split("<script>").at(-1)?.split("</script>")[0];
    expect(script).toBeDefined();
    const helper = script!.match(/function serializeWorkspace\(value\) \{[\s\S]*?\n\}/)?.[0];
    expect(helper).toBeDefined();
    const notes = "</ScRiPt><script>unsafe()</script>";
    const portable = runInNewContext(
      helper + "\nserializeWorkspace({ 'BUG-GOLDEN-001': { notes } })",
      { notes },
    ) as string;
    expect(portable.toLowerCase()).not.toContain("</script>");
    expect(JSON.parse(portable)["BUG-GOLDEN-001"].notes).toBe(notes);
    expect(script).toContain("entry.fixed === true");
    expect(script).toContain("localStorage.setItem(KEY, JSON.stringify(WS))");
    expect(script).toContain("const cached = localStorage.getItem(KEY)");
    expect(script).toContain("const next = Object.hasOwn(imported, id)");
    expect(script).toContain("const persisted = save(); // Keep an explicit empty override");
    expect(script).not.toContain("location.reload()");
  });

  it("preserves exact canonical report text when embedded HTML contains script-like data", () => {
    const level = fixture.games[0]!.levels[0]!;
    const malicious = "</ScRiPt><script>alert(1)</script>";
    const document: BugTrackerDocument = {
      ...fixture,
      games: [{
        ...fixture.games[0]!,
        levels: [{
          ...level,
          issues: [{ ...level.issues[0]!, issue: malicious }],
        }],
      }],
    };
    const html = renderBugTrackerHtml(document);
    expect(html).not.toContain(malicious);
    const embedded = html.match(/<script id="report-data" type="application\/json">([\s\S]*?)<\/script>/);
    expect(embedded).toBeDefined();
    const recovered = JSON.parse(embedded![1]!);
    expect(recovered.games[0].levels[0].issues[0].issue).toBe(malicious);
  });

  it("validates imported tester results and screenshots without changing issue authority", () => {
    const script = renderBugTrackerHtml(fixture).split("<script>").at(-1)?.split("</script>")[0];
    expect(script).toBeDefined();
    const source = script!.split("function normalizeTesterState(value) {")[1]?.split("\nlet WS =")[0];
    expect(source).toBeDefined();
    const normalize = runInNewContext(
      "(function normalizeTesterState(value) {" + source + ")",
      { IDS: new Set(["BUG-GOLDEN-001", "DEV-GOLDEN-001"]), NOTE_IDS: new Set(["DEV-GOLDEN-001"]) },
    ) as (input: unknown) => Record<string, unknown>;
    expect(JSON.parse(JSON.stringify(normalize({
      "BUG-GOLDEN-001": { fixed: true, notes: "old tester", attachments: [] },
    })))["BUG-GOLDEN-001"]).toEqual({ result: "SUCCESS", notes: "old tester", attachments: [] });
    expect(() => normalize({ "OTHER-MAP": { result: "FAILED" } })).toThrow();
    expect(() => normalize({ "DEV-GOLDEN-001": { result: "SUCCESS" } })).toThrow();
    expect(() => normalize({ "BUG-GOLDEN-001": {
      notes: "evidence", attachments: [{
        name: "invalid.svg", type: "image/svg+xml", data: "data:image/svg+xml;base64,PHN2Zz4=",
      }],
    } })).toThrow();
  });

  it("renders a combined briefing with column-major map navigation", () => {
    const second = {
      ...fixture.games[0]!,
      name: "Second Fixture",
      levels: fixture.games[0]!.levels.map((level) => ({
        ...level,
        source: { ...level.source, projectId: "second-fixture", artifactId: "drive:second" },
        issues: level.issues.map((issue) => ({ ...issue, id: "BUG-SECOND-001" })),
        devNotes: level.devNotes.map((note) => ({ ...note, id: "DEV-SECOND-001" })),
      })),
    };
    const combined: BugTrackerDocument = { ...fixture, games: [fixture.games[0]!, second] };
    const html = renderBugTrackerHtml(combined);
    expect(html).toContain(">Maps<");
    expect(html).toContain("Expand Map ↓");
    expect(html).toContain("grid-auto-flow:column");
    expect(html).toContain('id="game-1-level-1-bugs"');
    expect(html).toContain('id="game-2-level-1-bugs"');
    expect(html).toContain('href="#game-1-level-1-notes"');
    expect(html).toContain('href="#game-2-level-1-notes"');
    expect(html).toContain("data-map-link=\"1\"");
    expect(html).toContain("data-map-link=\"2\"");
  });

  it("navigates single-map levels and nonempty finding lanes without synthetic level IDs", () => {
    const first = fixture.games[0]!.levels[0]!;
    const second = {
      ...first,
      level: 3,
      version: "1.0.0",
      issues: [{
        ...first.issues[0]!,
        id: "DM-LEVEL-3",
        type: "DESIGN_MISMATCH" as const,
      }],
      devNotes: [],
      source: {
        ...first.source,
        projectId: "level-3",
        artifactId: "drive:level-3",
      },
    };
    const doc: BugTrackerDocument = {
      ...fixture,
      games: [{ ...fixture.games[0]!, levels: [first, second] }],
    };
    const html = renderBugTrackerHtml(doc);
    expect(html).toContain('<nav class="level-nav" aria-label="Levels">');
    expect(html).toContain('href="#map-level-1">Level 1</a>');
    expect(html).toContain('href="#map-level-2">Level 3</a>');
    expect(html).toContain('href="#map-level-1-bugs"');
    expect(html).toContain('href="#map-level-1-notes"');
    expect(html).not.toContain('href="#map-level-1-design"');
    expect(html).toContain('href="#map-level-2-design"');
    expect(html).not.toContain('href="#map-level-2-bugs"');
    expect(html).not.toContain(">Maps<");
    expect(html).not.toContain('id="game-1-level-1"');
    expect(html).toContain('data-issue-id="BUG-GOLDEN-001"');
    expect(html).toContain('data-issue-id="DM-LEVEL-3"');
    expect(html).toContain('data-issue-id="DEV-GOLDEN-001"');
    expect(html).toContain("@media(max-width:700px)");
    expect(html).toContain(".problem{font-size:14px");
    expect(html).toContain(".issue h4,.devnote h4{font-size:17px");
    expect(html).toContain("a:focus-visible");
  });

  it("does not display null level as a numbered level or fabricate section links", () => {
    const level = fixture.games[0]!.levels[0]!;
    const map: BugTrackerDocument = {
      ...fixture,
      games: [{ ...fixture.games[0]!, levels: [{
        ...level, level: null, issues: [], devNotes: [],
      }] }],
    };
    const html = renderBugTrackerHtml(map);
    expect(html).toContain('<span class="level-badge">MAP</span>');
    expect(html).not.toContain("LEVEL null");
    expect(html).not.toContain('class="lane-nav"');
    expect(html).not.toContain('class="level-nav"');
    expect(html).not.toContain(">Maps<");
    expect(html).not.toContain('data-issue-id="BUG-GOLDEN-001"');
  });

  it("uses the authored level ID, not display position, for sparse levels", () => {
    const level = fixture.games[0]!.levels[0]!;
    const sparse: BugTrackerDocument = {
      ...fixture,
      games: [{
        ...fixture.games[0]!,
        levels: [{ ...level, level: 3 }],
      }],
    };
    const html = renderBugTrackerHtml(sparse);
    expect(html).toContain("LEVEL 3");
    expect(html).not.toContain("LEVEL 1");
  });

  it("preserves unknown information as absent UI instead of inventing content", () => {
    const level = fixture.games[0]!.levels[0]!;
    const sparseIssue = {
      ...level.issues[0]!,
      reproduction: [],
      observed: "",
      expected: "",
    };
    delete sparseIssue.resolution;
    const sparse: BugTrackerDocument = {
      ...fixture,
      games: [{
        ...fixture.games[0]!,
        levels: [{
          ...level,
          issues: [sparseIssue],
        }],
      }],
    };
    const html = renderBugTrackerHtml(sparse);
    expect(html).not.toContain("TEST IN-GAME");
    expect(html).not.toContain("EXPECTED");
    expect(html).not.toContain("Recommended Fix");
    expect(html).toContain('data-test-ready="false"');
    expect(html).toContain("VALIDATE EVIDENCE FIRST");
    expect(html).toContain("Guided retest unavailable");
    expect(html).toContain('data-result="SUCCESS" disabled aria-disabled="true"');
    expect(html).toContain('data-result="FAILED" disabled aria-disabled="true"');
  });

  it("separates mismatch rationale, unavailable retest, and browser-save failure", () => {
    const level = fixture.games[0]!.levels[0]!;
    const mismatch = {
      ...level.issues[0]!,
      id: "DM-GOLDEN-NO-TEST",
      type: "DESIGN_MISMATCH" as const,
      verification: "VERIFIED" as const,
      reproduction: [],
      expected: "",
    };
    const modified: BugTrackerDocument = {
      ...fixture,
      games: [{ ...fixture.games[0]!, levels: [{ ...level, issues: [mismatch] }] }],
    };
    const html = renderBugTrackerHtml(modified);
    expect(html).toContain("WHY THIS IS A MISMATCH");
    expect(html).toContain("RETEST PROCEDURE NOT READY");
    expect(html).toContain('data-test-ready="false"');
    expect(html).toContain('data-result="SUCCESS" disabled aria-disabled="true"');
    expect(html).toContain("This tester result never marks a canonical bug Fixed");
    expect(html).toContain("Not yet saved locally");
    const script = html.split("<script>").at(-1)?.split("</script>")[0];
    expect(script).toBeDefined();
    expect(script).toContain("localStorage.setItem(KEY, JSON.stringify(WS))");
    expect(script).toContain("markSaveFailed();");
    expect(script).toContain("Invalid or different-map Bug Tracker JSON");
    expect(script).toContain("Screenshot held in memory");
  });

  it("uses shared copy-quality rules for legacy HTML guided retest readiness", () => {
    const level = fixture.games[0]!.levels[0]!;
    const correct = { ...level.issues[0]!, verification: "VERIFIED" as const };
    const rejected = [
      { ...correct, id: "BUG-GOLDEN-CODE",
        reproduction: ["Inspect the session function.", "Confirm the gate remains closed."] },
      { ...correct, id: "BUG-GOLDEN-VAGUE",
        reproduction: ["Join the arena with 2 players.", "Confirm the bug is visible."] },
      { ...correct, id: "BUG-GOLDEN-BLANK",
        reproduction: ["", "Confirm the gate remains closed."] },
    ];
    const changed: BugTrackerDocument = {
      ...fixture,
      games: [{ ...fixture.games[0]!, levels: [{ ...level, issues: [correct, ...rejected] }] }],
    };
    const html = renderBugTrackerHtml(changed);
    expect(html).toContain("Needs Validation: 0 · Retest Ready: 1 · No Guided Procedure: 3");
    for (const item of rejected) {
      const start = html.indexOf('data-issue-id="' + item.id + '"');
      const finish = html.indexOf("</article>", start);
      expect(start, item.id).toBeGreaterThanOrEqual(0);
      const card = html.slice(start, finish);
      expect(card).toContain('data-test-ready="false"');
      expect(card).toContain("RETEST PROCEDURE NOT READY");
      expect(card).toContain("Guided retest unavailable");
      expect(card).toContain('data-result="SUCCESS" disabled aria-disabled="true"');
      expect(card).toContain('data-result="FAILED" disabled aria-disabled="true"');
    }
    const goodStart = html.indexOf('data-issue-id="' + correct.id + '"');
    const goodEnd = html.indexOf("</article>", goodStart);
    expect(html.slice(goodStart, goodEnd)).toContain('data-test-ready="true"');
    expect(html).toContain("Test In-Game must describe player actions");
    expect(html).toContain("Test In-Game must describe a concrete action");
  });

  it("keeps validation, after-fix retest, and missing instructions separate", () => {
    const level = fixture.games[0]!.levels[0]!;
    const pending = level.issues[0]!;
    const verified = { ...pending, verification: "VERIFIED" as const, id: "BUG-VALID-01" };
    const noSteps = { ...verified, id: "BUG-VALID-02", reproduction: [] };
    const noObservation = { ...verified, id: "BUG-VALID-03", observed: "" };
    const report: BugTrackerDocument = {
      ...fixture,
      games: [{ ...fixture.games[0]!, levels: [
        { ...level, issues: [pending, verified, noSteps, noObservation] },
      ] }],
    };
    const html = renderBugTrackerHtml(report);
    expect(html).toContain("Needs Validation: 1 · Retest Ready: 1 · No Guided Procedure: 2");
    const card = (id: string) => {
      const i = html.indexOf('data-issue-id="' + id + '"');
      expect(i).toBeGreaterThanOrEqual(0);
      return html.slice(i, html.indexOf("</article>", i));
    };
    expect(card(pending.id)).toContain("VALIDATE EVIDENCE FIRST");
    expect(card(pending.id)).toContain('data-result="SUCCESS" disabled');
    expect(card(pending.id)).toContain("Record observations in Tester Notes");
    expect(card(verified.id)).toContain('data-test-ready="true"');
    expect(card(verified.id)).not.toContain('data-result="SUCCESS" disabled');
    expect(card(noSteps.id)).toContain("RETEST PROCEDURE NOT READY");
    expect(card(noSteps.id)).toContain("Test In-Game requires a concrete tester-visible route");
    expect(card(noObservation.id)).toContain("Observed failure evidence has not been provided.");
    expect(html).not.toContain("SOURCE-ONLY");
    expect(html).toContain('data-issue-id="DEV-GOLDEN-001"');
  });

  it("renders precise developer evidence without implying a proven fix", () => {
    const level = fixture.games[0]!.levels[0]!;
    const issue = {
      ...level.issues[0]!,
      id: "BUG-DEV-CONTEXT",
      verification: "VERIFIED" as const,
      technicalAnalysis: "Source suggests a possible cause; runtime settlement is unobserved.",
      relevantCode: [{ file: "BP/<entities>/mob.json", reason: "Inspect terminal behavior." }],
      mustPreserve: ["Arena identity"],
    };
    const note = { ...level.devNotes[0]!,
      evidence: {
        artifactVersion: "1.0.0",
        source: "BP/scripts/<loader>.js",
        finding: "Only the selected source contains this hook.",
        nestedState: { enabled: false, count: 2 },
      },
    };
    const report: BugTrackerDocument = { ...fixture,
      games: [{ ...fixture.games[0]!, levels: [{ ...level, issues: [issue], devNotes: [note] }] }],
    };
    const html = renderBugTrackerHtml(report);
    const beginning = html.indexOf('data-issue-id="BUG-DEV-CONTEXT"');
    const card = html.slice(beginning, html.indexOf("</article>", beginning));
    expect(card).toContain("Technical Analysis");
    expect(card).toContain("Recommended Fix");
    expect(card).toContain("Must Preserve");
    expect(card).toContain("Technical Analysis explains the recorded evidence");
    expect(card).not.toContain("Why It Happens / Technical Analysis");
    expect(card).toContain('<ul class="source-list">');
    expect(card).toContain("&lt;entities&gt;");
    expect(card).not.toContain("<entities>");
    const devStart = html.indexOf('data-issue-id="DEV-GOLDEN-001"');
    const dev = html.slice(devStart, html.indexOf("</article>", devStart));
    expect(dev).toContain("<dt>Artifact Version</dt>");
    expect(dev).toContain("<dt>Source</dt>");
    expect(dev).toContain("<dt>Finding</dt>");
    expect(dev).toContain("<dt>Nested State</dt>");
    expect(dev).toContain("&lt;loader&gt;");
    expect(dev).toContain("Action Required");
    expect(dev).not.toContain('data-result="SUCCESS"');
  });

  it("isolates tester workspace per exact map artifact and version", () => {
    const html = renderBugTrackerHtml(fixture);
    expect(html).toContain("const SCOPE = scopeOf(REPORT);");
    expect(html).toContain('const KEY = "m-bedrock-bug-tracker-workspace-v1:" + SCOPE');
    expect(html).toContain('location.pathname + ":" + COPY_ID');
    expect(html).toContain("JSON.stringify(payload.canonical) !== JSON.stringify(REPORT)");
    expect(html).toContain("level.source.artifactFingerprint");
    expect(html).toContain("level.source.version");
  });

  it("keeps tester outcomes distinct from verification and derives progress from workspace", () => {
    const level = fixture.games[0]!.levels[0]!;
    const report: BugTrackerDocument = {
      ...fixture,
      games: [{ ...fixture.games[0]!, levels: [{
        ...level,
        issues: [{
          ...level.issues[0]!, id: "BUG-READY-001",
          verification: "VERIFIED" as const,
        }, level.issues[0]!],
      }] }],
    };
    const html = renderBugTrackerHtml(report);
    expect(html).toContain('id="retestPassed">0</b>');
    expect(html).toContain('id="retestFailed">0</b>');
    expect(html).toContain('id="retestUntested">0</b>');
    expect(html).toContain('data-issue-id="BUG-READY-001"');
    expect(html).toContain('data-test-ready="true"');
    expect(html).toContain("Tester results only · Not a canonical Fixed status");
    const script = html.split("<script>").at(-1)?.split("</script>")[0];
    expect(script).toContain('const ready = testerCards.filter(card => card.dataset.testReady === "true")');
    expect(script).toContain('state(card.dataset.issueId).result === "SUCCESS"');
    expect(script).toContain('state(card.dataset.issueId).result === "FAILED"');
    expect(script).toContain("testerCards.length - ready.length");
    expect(script).toContain("refreshPresentation();");
    expect(script).toContain('if (active && !game.hidden) game.querySelector(".map").open = true');
    expect(script).toContain('result === "all" || (!developerNote && result === outcome)');
    expect(script).toContain('group.hidden = ![...group.querySelectorAll(".issue")]');
    expect(script).not.toContain("REPORT.games[0].levels[0].issues[0].verification =");
  });

  it("puts source-observed evidence beside expected without duplicating it", () => {
    const html = renderBugTrackerHtml(fixture);
    const start = html.indexOf('data-issue-id="BUG-GOLDEN-001"');
    const card = html.slice(start, html.indexOf("</article>", start));
    expect(card.indexOf("TEST IN-GAME")).toBeLessThan(card.indexOf("EXPECTED"));
    expect(card.indexOf("EXPECTED")).toBeLessThan(card.indexOf("OBSERVED / EVIDENCE"));
    expect(card.indexOf("OBSERVED / EVIDENCE")).toBeLessThan(card.indexOf("TEST RESULT"));
    expect(card.indexOf("TEST RESULT")).toBeLessThan(card.indexOf("Technical Details ↓"));
    expect(card.match(/The wrong result remains visible\./g)).toHaveLength(1);
    expect(card).toContain("Recommended Fix");
    expect(html).toContain('id="clearFilters"');
    expect(html).toContain('id="noFilterMatches"');
    expect(html).toContain("No findings match the current search or filters.");
  });

  it("rejects duplicate issue IDs before rendering", () => {
    const duplicate: BugTrackerDocument = {
      ...fixture,
      games: [...fixture.games, fixture.games[0]!],
    };
    expect(() => validateBugTrackerDocument(duplicate)).toThrow(/Duplicate issue ID/);
  });

  it("rejects missing Drive bindings", () => {
    const level = fixture.games[0]!.levels[0]!;
    const broken: BugTrackerDocument = {
      ...fixture,
      games: [{
        ...fixture.games[0]!,
        levels: [{
          ...level,
          source: { ...level.source, driveFolder: "" },
        }],
      }],
    };
    expect(() => validateBugTrackerDocument(broken)).toThrow(/Drive Folder is required/);
  });
});
}

// Original tooling/bug-report-documents/tracker/workspace-version.test.ts; blob bf428596f165174304362e6a77253c3496708885
{
describe("workspace version layout", () => {
  it("keeps current reports aligned with project and level bindings", async () => {
    await expect(validateWorkspaceVersions()).resolves.toBeUndefined();
  });
});
}

describe("Document approved Bug Report production boundary", () => {
  it("selects one canonical level scope and refuses unrelated output or input", async () => {
    const root = await mkdtemp(join(tmpdir(), "document-bug-report-"));
    const project = join(root, "demo");
    const scope = join(project, "levels", "level-2");
    const report = join(scope, "report", "bug-report.json");
    const output = join(scope, "output");
    try {
      await mkdir(join(scope, "report"), { recursive: true });
      await writeFile(join(project, "project.json"), "{}");
      await writeFile(report, "{}");
      await expect(resolveDocumentReportScope(root, report, output)).resolves.toEqual({
        projectId: "demo", level: 2, reportRoot: join(scope, "report"),
      });
      await expect(resolveDocumentReportScope(root, report, join(project, "output"))).rejects.toThrow(/selected scope/);
      await expect(resolveDocumentReportScope(root, join(root, "copy.json"), output)).rejects.toThrow(/canonical project/);
      const unsafeScope = join(project, "levels", "level-9007199254740992");
      await expect(resolveDocumentReportScope(root, join(unsafeScope, "report", "bug-report.json"), join(unsafeScope, "output"))).rejects.toThrow(/canonical project/);
      await mkdir(output);
      await mkdir(join(output, "bug-tracker.html"));
      await expect(resolveDocumentReportScope(root, report, output)).rejects.toThrow(/regular file/);
    } finally { await rm(root, { recursive: true, force: true }); }
  });
  it("rejects a ledger Drive reference from another map even when name and version match", () => {
    const source = {
      projectId: "demo-level-2",
      artifactId: "drive:world-current",
      artifactFingerprint: "a".repeat(64),
      version: "1.0.0",
      driveFolder: "https://drive.google.com/drive/folders/level-folder",
      worldFile: "https://drive.google.com/file/d/world-current/view",
      worldFilename: "Demo v1.0.0.mcworld",
    };
    for (const url of [
      source.worldFile,
      source.worldFile + "?usp=sharing&resourcekey=0-example",
      "https://drive.google.com/file/u/2/d/world-current/view",
      "https://drive.google.com/open?id=world-current",
      "https://drive.google.com/uc?id=world-current&export=download",
      source.driveFolder,
      "https://drive.google.com/drive/u/2/folders/level-folder?usp=sharing",
      "https://drive.google.com/open?id=level-folder",
    ]) {
      expect(() => assertDocumentReportDrive(url, source)).not.toThrow();
    }
    for (const url of [
      "https://drive.google.com/file/d/world-previous/view",
      "https://drive.google.com/file/d/world-current-extra/view",
      "https://drive.google.com/drive/folders/other-level",
      "https://drive.google.com/file/d/level-folder/view",
      "https://drive.google.com/drive/folders/world-current",
      "https://drive.google.com/open?id=world-current&id=world-previous",
      "https://drive.google.com/uc?id=level-folder",
      "https://drive.google.com.example/file/d/world-current/view",
      "https://other.example/file/d/world-current/view",
      "https://drive.google.com/unknown",
    ]) {
      expect(() => assertDocumentReportDrive(url, source)).toThrow(/Map Drive/);
    }
  });
  it("requires independently pinned SHA-256, not a placeholder or stale value", () => {
    const sha = "a".repeat(64);
    expect(() => assertDocumentReportFingerprint("sha256:" + sha, sha, "Report")).not.toThrow();
    expect(() => assertDocumentReportFingerprint("SHA256:" + sha.toUpperCase(), sha, "Report")).not.toThrow();
    for (const invalid of [sha + "\n", " " + sha, "sha256:sha256:" + sha, null]) {
      expect(() => assertDocumentReportFingerprint(invalid, sha, "Report")).toThrow(/SHA-256/);
    }
    expect(() => assertDocumentReportFingerprint("sha256:fixture", "sha256:fixture", "Report")).toThrow(/SHA-256/);
    expect(() => assertDocumentReportFingerprint(sha, "b".repeat(64), "Map")).toThrow(/SHA-256/);
  });
});

describe("selected report evidence byte verification", () => {
  it("uses the same exact signature classification for allowed evidence and its inline type", () => {
    const cases = [
      ["image", "entry.PNG", Buffer.from([137,80,78,71,13,10,26,10]), "image/png"],
      ["image", "entry.jpg", Buffer.from([255,216,255]), "image/jpeg"],
      ["image", "entry.jpeg", Buffer.from([255,216,255]), "image/jpeg"],
      ["image", "entry.gif", Buffer.from("GIF87a"), "image/gif"],
      ["image", "entry.gif", Buffer.from("GIF89a"), "image/gif"],
      ["image", "entry.webp", Buffer.from("RIFF0000WEBP"), "image/webp"],
      ["video", "entry.mp4", Buffer.from("0000ftyp"), "video/mp4"],
      ["log", "entry.jsonl", Buffer.from("{}"), "text/plain"],
    ] as const;
    for (const [kind, path, prefix, expected] of cases) {
      expect(evidenceMediaTypeFromPrefix({kind,path}, prefix)).toBe(expected);
    }
    expect(evidenceMediaTypeFromPrefix({kind:"image",path:"entry.png"}, Buffer.from("GIF89a"))).toBeUndefined();
    expect(evidenceMediaTypeFromPrefix({kind:"image",path:"entry.gif"}, Buffer.from([0xc7,0x49,0x46,0x38,0x39,0x61]))).toBeUndefined();
    expect(evidenceMediaTypeFromPrefix({kind:"image",path:"entry.svg"}, Buffer.from("<svg>"))).toBeUndefined();
    expect(evidenceMediaTypeFromPrefix({kind:"video",path:"entry.mp4"}, Buffer.from("0000"))).toBeUndefined();
    expect(evidenceMediaTypeFromPrefix({kind:"log",path:"entry.exe"}, Buffer.from("text"))).toBeUndefined();
  });
  const bytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=", "base64");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const fingerprint = "sha256:" + "a".repeat(64);
  const source = { projectId: "example", artifactId: "drive:map", artifactFingerprint: fingerprint, version: "1.0.0",
    driveFolder: "https://drive.google.com/drive/folders/folder", worldFile: "https://drive.google.com/file/d/map/view", worldFilename: "Example.mcworld" };
  const media = { evidenceId: "E1", path: "evidence/entry.png", sha256, kind: "image" as const, title: "Entry", caption: "Entry remains blocked." };
  const report: import("../../../engine/packages/bug-report/src/v2.js").BugReportV2 = {
    schema: "m-bedrock-bug-report/v2", map: { name: "Example", mapVersion: "1.0.0", drive: source.worldFile, baseVersion: "1", testedVersion: "1",
      artifact: { artifactId: source.artifactId, fingerprint } }, repairBy: "developer",
    bugs: [{ id: "BUG-A", fixed: false, severity: "major", category: "game-flow", foundBy: "tester", title: "Entry blocked",
      problem: "Players cannot enter.", expected: "Players can enter.", observed: "Entry remains blocked.",
      findingEvidence: [{ origin: "tester", basis: "tester-reproduction", statement: "Entry remains blocked.", evidenceIds: ["E1"] }], media: [media] }],
  };
  it("checks matching original bytes and rejects changed bytes and mismatched type", async () => {
    const dir = await mkdtemp(join(tmpdir(), "report-evidence-"));
    try {
      await mkdir(join(dir, "evidence"));
      const file = join(dir, media.path);
      await writeFile(file, bytes);
      await expect(verifyDocumentReportEvidence(report, source, dir, ["BUG-A"])).resolves.toBeUndefined();
      const inspectedId=artifactIdFromFingerprint("a".repeat(64));
      const inspected={...report,map:{...report.map,artifact:{artifactId:inspectedId,fingerprint}},bugs:[{...report.bugs[0]!,relevantCode:[{file:"behavior_packs/demo/scripts/main.js",reason:"Recorded source",source:{artifactId:inspectedId,relativePath:"behavior_packs/demo/scripts/main.js"}}]}]};
      await expect(verifyDocumentReportEvidence(inspected,source,dir,["BUG-A"])).resolves.toBeUndefined();
      await expect(verifyDocumentReportEvidence({...inspected,map:{...inspected.map,artifact:{artifactId:"drive:other",fingerprint}}},source,dir,["BUG-A"])).rejects.toThrow(/artifact identity mismatch/);
      await expect(verifyDocumentReportEvidence({...inspected,bugs:[{...inspected.bugs[0]!,relevantCode:[{file:"other.js",reason:"Wrong source",source:{artifactId:"drive:other",relativePath:"other.js"}}]}]},source,dir,["BUG-A"])).rejects.toThrow(/different selected artifact/);
      await expect(verifyDocumentReportEvidence(report, { ...source, artifactFingerprint: "b".repeat(64) }, dir, ["BUG-A"])).rejects.toThrow(/SHA-256/);
      const text = Buffer.from("Not an image.");
      await writeFile(file, text);
      await expect(verifyDocumentReportEvidence(report, source, dir, ["BUG-A"])).rejects.toThrow(/SHA-256/);
      const wrongType = { ...report, bugs: [{ ...report.bugs[0]!, media: [{ ...media, sha256: createHash("sha256").update(text).digest("hex") }] }] };
      await expect(verifyDocumentReportEvidence(wrongType, source, dir, ["BUG-A"])).rejects.toThrow(/media type/);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  it("does not read hidden issue media and rejects traversal and missing visible media", async () => {
    const dir = await mkdtemp(join(tmpdir(), "report-evidence-scope-"));
    try {
      await expect(verifyDocumentReportEvidence(report, source, dir, [])).resolves.toBeUndefined();
      await expect(verifyDocumentReportEvidence(report, source, dir, ["BUG-A"])).rejects.toThrow();
      const traversal = { ...report, bugs: [{ ...report.bugs[0]!, media: [{ ...media, path: "evidence/../entry.png" }] }] };
      await expect(verifyDocumentReportEvidence(traversal, source, dir, ["BUG-A"])).rejects.toThrow(/path/);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  it("rejects a symbolic-link evidence directory, including a Windows junction", async () => {
    const dir = await mkdtemp(join(tmpdir(), "report-evidence-link-"));
    try {
      const outside = join(dir, "outside");
      const root = join(dir, "report");
      await mkdir(outside);
      await mkdir(root);
      await writeFile(join(outside, "entry.png"), bytes);
      await symlink(outside, join(root, "evidence"), process.platform === "win32" ? "junction" : "dir");
      await expect(verifyDocumentReportEvidence(report, source, root, ["BUG-A"])).rejects.toThrow(/symbolic links/);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});

describe("developer reader projection handoff", () => {
  const artifactId = "drive:world";
  const fingerprint = "sha256:" + "a".repeat(64);
  const registry: ProjectRegistry = { projects: [{ projectId: "demo", projectName: "Demo", artifact: { artifactId, artifactFingerprint: fingerprint, version: "1.0.0" },
    publication: { drive: { mapFolder: { folderId: "folder" }, currentWorld: { fileId: "world", fileName: "Demo.mcworld", version: "1.0.0" } } } }] };
  const report: import("../../../engine/packages/bug-report/src/v2.js").BugReportV2 = {
    schema: "m-bedrock-bug-report/v2", map: { name: "Demo", mapVersion: "1.0.0", baseVersion: "1", testedVersion: "1.26.32",
      drive: "https://drive.google.com/file/d/world/view", artifact: { artifactId, fingerprint } }, repairBy: "developer",
    bugs: [{ id: "BUG-A", qaNumber: 5, fixed: false, severity: "minor", category: "ui-feedback", foundBy: "tester",
      placement: { section: "systems", key: "scoring", label: "Scoring", order: 0, evidenceIds: ["E1"] }, displayCategory: "visual-audio",
      title: "Score display is stale", problem: "The score display is stale.", expected: "The display matches the score.", observed: "The display is stale.",
      reproduction: ["Complete an objective.", "Look at the score display."],
      findingEvidence: [{ origin: "tester", basis: "tester-reproduction", statement: "The displayed score did not update.", evidenceIds: ["E1"] }] }],
  };
  const notes: DeveloperNoteRegistry = { schema: "m-bedrock-dev-notes/v1", notes: [] };
  it("preserves approved context in the existing tracker without activating the legacy renderer", async () => {
    const client = projectBugReportClientDocument(report, { purpose: "developer" });
    const tracker = projectClientDocumentToTracker(client, registry, notes);
    expect(tracker.games[0]?.levels[0]?.developer).toMatchObject({ testedVersion: report.map.testedVersion, categories: { visualAudio: 1 } });
    expect(tracker.games[0]?.levels[0]?.issues[0]?.developer).toMatchObject({ qaNumber: 5, foundBy: "tester" });
    const dir = await mkdtemp(join(tmpdir(), "developer-report-held-"));
    try {
      await expect(exportBugTracker(tracker, dir, renderBugTrackerHtml)).rejects.toThrow(/Developer report export is held/);
      await expect(readdir(dir)).resolves.toEqual([]);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  it("renders the explicit reader population without legacy retest controls", () => {
    const tracker = projectClientDocumentToTracker(projectBugReportClientDocument(report,{purpose:"developer"}),registry,notes);
    const html=renderBugTrackerHtml(tracker);
    expect(html).toContain('class="developer-reader"');
    expect(html).toContain("<strong>Map Version:</strong> 1.0.0");
    expect(html).toContain("<strong>Tested Version:</strong> 1.26.32");
    expect(html).not.toContain("<strong>Base Version:</strong>");
    expect(html).toContain("01. Overview");
    expect(html).toContain("02. Bug List");
    expect(html).not.toContain("03. Gameplay Systems");
    expect(html).toContain('class="summary-totals"');
    expect(html).toContain(".sheet>h3:not(.bug-category-heading){font-size:18px}");
    expect(html).toContain(".testing-pair>section>h4{font-size:16px}");
    expect(html).toContain(".chapter-head .section-icon{width:22px;height:22px}");
    expect(html).toContain(".qa>summary>.fold-icon{width:12px;height:12px;flex-basis:12px}");
    expect(html.match(/<strong>Total Issues<\/strong>/g)).toHaveLength(1);
    expect(html).toContain('<div class="summary-top"><div class="reader-total">');
    expect(html).toContain(".summary-top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));");
    expect(html).toContain(".reader-total{grid-column:1/-1;border-bottom:1px solid var(--line)}");
    expect(html).toContain(".reader-total+.severity-stat{border-left:0}");
    expect(html).toContain(".summary-top>.severity-stat:last-child{grid-column:1/-1;border-left:0;border-top:1px solid var(--line)}");
    expect(html.indexOf("<h3>Report Summary</h3>")).toBeLessThan(html.indexOf('<div class="reader-total">'));
    expect(html.indexOf('<div class="reader-total">')).toBeLessThan(html.indexOf("<h3>Testing Information</h3>"));
    expect(html).toContain('class="severity-table summary-list minor"');
    expect(html).toContain("Overview | Page 1 / 2");
    expect(html).toContain("Bug List | Page 2 / 2");
    expect(html).not.toContain('class="pane-toggle"');
    expect(html).toContain("QA-05");
    expect(html).toContain(' Human Playtest</h5>');
    expect(html).toContain("Recorded Trigger");
    expect(html).toContain("Path origin not recorded; not a retest result.");
    expect(html).toContain("<li>Complete an objective.</li>");
    expect(html).not.toContain(' AI Findings</h5>');
    expect(html).not.toContain('id="retestPassed"');
    expect(html.match(/data-issue-id="BUG-A"/g)).toHaveLength(1);
    const baseCss = readFileSync(new URL("../../../document/kits/prd-creator/renderer/static/reader-base.css", import.meta.url), "utf8");
    expect(html).toContain("<style>" + baseCss);
    expect(html.match(/\*\{box-sizing:border-box\}/g)).toHaveLength(1);
    expect(baseCss).toContain("--muted:#596873;--canvas:#f3f5f7;--sidebar-bg:#f7f9fa;--active-nav:#e1edf6");
    const palette = readFileSync(new URL("../../../document/kits/prd-creator/renderer/static/reader-palette.css", import.meta.url), "utf8");
    expect(html).toContain("<style>" + baseCss + palette);
    expect(palette).toContain("@media screen{\n  :root{\n    color-scheme:dark;");
    expect(palette).toContain("--muted:#a0adb9;--canvas:#11161c;--sidebar-bg:#161d25;--active-nav:#253647");
    expect(baseCss).toContain(".version-tag,thead th{background:var(--active-nav)}");
    expect(html).toContain(".blocker,.problem{--tone:#f0a6a6;--tint:#39262b}");
    expect(html).toContain(".reader-issue.is-active{--qa-fill:var(--soft);--qa-accent:var(--blue)}");
    expect(html).toContain(".source-line{background:#382e22;border-left-color:#e9c28a}");
    expect(html).toContain(".sidebar{overflow-y:auto;background:var(--sidebar-bg);");
    expect(baseCss).toContain('--font:"Aptos","Segoe UI",Arial,sans-serif;--body-size:14px;--body-line-height:1.55');
    expect(baseCss).toContain("--sidebar:252px");
    expect(baseCss).toContain("a:focus-visible,summary:focus-visible{outline:2px solid var(--blue);outline-offset:3px}");
    expect(html).toContain("@media(max-width:900px){:root{--sidebar:220px}.main{padding:var(--space-16)}");
    expect(baseCss).toContain("@media print{.sidebar,.reader-nav-toggle{display:none!important}h2,h3,summary{break-after:avoid}tr{break-inside:avoid}}");
    expect(html).toContain("button:focus-visible{outline:2px solid var(--blue);outline-offset:3px}");
    expect(baseCss).toContain(".sidebar a:focus-visible,.sidebar summary:focus-visible{outline:2px solid var(--blue);outline-offset:-2px}");
    expect(html).toContain("@media print{@page{size:A4;margin:14mm}body{background:white}dialog,.view-image{display:none!important}.main{margin:0;padding:0}");
    expect(html).toContain('window.addEventListener("beforeprint"');
    expect(html).toContain('window.addEventListener("afterprint"');
    expect(baseCss).toContain("a{color:var(--navy)}");
    expect(baseCss).toContain(".mast,.sheet,.chapter{background:var(--paper);max-width:1160px;margin:0 auto 24px;padding:24px 30px;");
    expect(baseCss).toContain(".sidebar-title{font-size:20px;");
    expect(baseCss).toContain("summary{cursor:pointer}");
    expect(baseCss).toContain(".mast{border-top:4px solid var(--navy)}");
    expect(html).toContain(".qa>summary{display:flex;align-items:flex-start;gap:8px;list-style:none}");
    expect(baseCss).toContain("footer{color:var(--muted);text-align:right;border-top:1px solid var(--line);padding-top:10px;margin-top:22px;font-size:12px}");
    expect(baseCss).toContain("table{width:100%;border-collapse:collapse;text-align:left;font-size:14px;line-height:1.55}");
    expect(baseCss).toContain("th,td{vertical-align:top;padding:10px 11px;overflow-wrap:anywhere;word-break:normal}");
    expect(baseCss).toContain("thead th{background:#e4edf3;color:var(--navy);font-weight:650}");
    expect(html).toContain("table{table-layout:auto;margin:0}th,td{border:1px solid var(--line)}");
    expect(html).toContain(".summary-list{width:100%;table-layout:fixed;border-collapse:separate;");
    expect(html).toContain(".reader-table th{width:112px}.paired .reader-table th{width:92px}");
    expect(baseCss).toContain(".sidebar{position:fixed;inset:0 auto 0 0;width:var(--sidebar);border-right:1px solid var(--line)}");
    expect(baseCss).toContain(".nav-group{border-top:1px solid var(--line);padding:4px 0}");
    expect(baseCss).toContain("@media(max-width:680px){.sidebar{width:auto;max-height:none;border-right:0;border-bottom:1px solid var(--line)}}");
    expect(html).toContain("@media(max-width:680px){.sidebar{position:relative}");
    expect(baseCss).not.toContain("reader-compact");
    expect(html).not.toContain("Collapse contents");
    expect(baseCss).toContain(".reader-enhanced .sidebar{display:none;position:fixed;inset:48px auto 0 0;");
    expect(html).toContain('class="reader-nav-toggle" type="button" aria-expanded="true" aria-controls="bug-report-sidebar"');
    expect(html).toContain('<a class="nav-list-overview" href="#bug-list">Section overview</a>');
    expect(html).toContain("function closeMobile()");
    expect(html).toContain("nav.inert=narrow&&!mobileOpen;");
    expect(html).toContain('if(mobileOpen)nav.querySelector("a[href],summary")?.focus();');
    expect(html).toContain("const focusWasInside=nav.contains(document.activeElement);");
    expect(html).toContain("if(mobile.matches&&focusWasInside)toggle.focus();");
    expect(html).toContain("if(mobile.matches){");
    expect(html).toContain("readingHash=hash;applyNavigation(readingHash)");
    expect(html).not.toContain('pointerHash');
    expect(html).not.toContain('addEventListener("pointermove"');
    expect(html).toContain("@media screen{.reader-viewers .code-entry>.source-excerpt{display:none}}");
    expect(html).toContain("@media print{.view-code{display:none!important}.code-entry>.source-excerpt{display:block;max-height:none;overflow:visible}");
    expect(html).toContain('if(printClosed!==null)return;');
    expect(baseCss).toContain('.sidebar a[aria-current="location"]{background:var(--active-nav);color:var(--navy);box-shadow:inset 3px 0 var(--blue)}');
    expect(html).toContain('.nav-sub>ul a.nav-issue-link[aria-current="location"]{color:var(--navy)}');
    expect(baseCss).toContain("details[open]>summary>.fold-icon,details[open]>summary>.chevron{transform:rotate(90deg)}");
    expect(html.match(/transform:rotate\(90deg\)/g)).toHaveLength(1);
    expect(html).toContain('viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/>');
    expect(baseCss).toContain("--space-8:8px;--space-12:12px;--space-16:16px;--space-24:24px");
    expect(html).toContain("font:var(--body-size)/var(--body-line-height) var(--font)");
    expect(html).toContain(".main{margin-left:var(--sidebar);padding:var(--space-24) 26px 55px");
    expect(html).toContain("@media(max-width:900px){.main{padding:var(--space-16)}");
    expect(html).not.toContain("--sidebar:220px");
    expect(html).toContain(".main{margin:0;padding:var(--space-12) var(--space-8) 30px}");
    expect(html).not.toContain('rel="stylesheet"');
    expect(renderBugTrackerHtml(tracker)).toBe(html);
    const dataStart = html.indexOf('<script id="report-data" type="application/json">');
    expect(dataStart).toBeGreaterThan(html.indexOf("<head>"));
    expect(html.indexOf("</script>", dataStart)).toBeLessThan(html.indexOf("<style>"));
    expect(html.indexOf("<style>")).toBeLessThan(html.indexOf("</head>"));
    expect(JSON.parse(html.match(/<script id="report-data" type="application\/json">([\s\S]*?)<\/script>/)![1]!)).toEqual(tracker);
    const level=tracker.games[0]!.levels[0]!;
    expect(()=>renderBugTrackerHtml({...tracker,games:[{...tracker.games[0]!,levels:[{...level,developer:{...level.developer!,categories:{code:1,visualAudio:0,unclassified:0}}}]}]})).toThrow(/category totals/);
  });
  it("groups the approved issue population and restarts sidebar numbering per area without changing QA identity", () => {
    const first=report.bugs[0]!;
    const second={...first,id:"BUG-B",qaNumber:7,title:"Score label is hidden"};
    const third={...first,id:"BUG-C",qaNumber:9,title:"Match cannot start",severity:"blocker" as const,
      placement:{...first.placement!,section:"flow" as const,key:"entry",label:"Entry",order:0}};
    const tracker=projectClientDocumentToTracker(projectBugReportClientDocument(
      {...report,bugs:[first,second,third]},{purpose:"developer"}),registry,notes);
    const html=renderBugTrackerHtml(tracker);
    const sidebar=html.match(/<nav class="sidebar"[\s\S]*?<\/nav>/)![0];
    expect([...sidebar.matchAll(/class="nav-issue-number" aria-hidden="true">(\d+)\./g)].map(m=>m[1])).toEqual(["1","1","2"]);
    expect([...html.matchAll(/class="summary-title" href="([^"]+)"/g)]).toHaveLength(3);
    expect(html.match(/data-issue-id="BUG-A"/g)).toHaveLength(1);
    expect(sidebar).toContain('aria-label="QA-05:');
    expect(sidebar).toContain('aria-label="QA-07:');
    expect(sidebar).toContain('aria-label="QA-09:');
    expect(sidebar).not.toContain('class="num"');
    expect(()=>verifyDeveloperReaderContract(tracker,renderBugTrackerHtml)).not.toThrow();
  });
  it("conserves actionable canonical fields in developer report-data without synthesizing missing actions", () => {
    const bug = {
      ...report.bugs[0]!,
      whyThisIsBug: "The score display contradicts the recorded score.",
      impact: "Players cannot see the updated score.",
      aiAnalysis: "The display update is missing in the recorded path.",
      suggestedFix: "Refresh the display after the score changes.",
      mustPreserve: ["Keep the score calculation unchanged."],
      relevantCode: [{file:"behavior_packs/demo/scripts/main.js",reason:"Recorded display update locator"}],
    };
    const tracker = projectClientDocumentToTracker(projectBugReportClientDocument(
      {...report,bugs:[bug]},{purpose:"developer"}),registry,notes);
    const html = renderBugTrackerHtml(tracker);
    const embedded = JSON.parse(html.match(/<script id="report-data" type="application\/json">([\s\S]*?)<\/script>/)![1]!);
    expect(embedded.games[0].levels[0].issues[0]).toMatchObject({
      id:bug.id, title:bug.title, issue:bug.problem, whyThisIsBug:bug.whyThisIsBug,
      impact:bug.impact, observed:bug.observed, expected:bug.expected, reproduction:bug.reproduction,
      technicalAnalysis:bug.aiAnalysis, resolution:bug.suggestedFix,
      mustPreserve:bug.mustPreserve, relevantCode:bug.relevantCode,
      developer:{qaNumber:bug.qaNumber,foundBy:bug.foundBy,placement:bug.placement,
        displayCategory:bug.displayCategory,findingEvidence:bug.findingEvidence},
    });
    const sparse = projectClientDocumentToTracker(projectBugReportClientDocument(report,{purpose:"developer"}),registry,notes);
    const sparseIssue = sparse.games[0]!.levels[0]!.issues[0]!;
    for (const field of ["resolution","technicalAnalysis","mustPreserve","relevantCode","impact"] as const) {
      expect(sparseIssue).not.toHaveProperty(field);
    }
  });
  it("retains the canonical observed result and distinct attributed findings in visible HTML", () => {
    const first=report.bugs[0]!;
    const observed="Canonical result: the score remains unchanged after the objective.";
    const fact={origin:"tester" as const,basis:"tester-reproduction" as const,statement:"The HUD label did not update.",evidenceIds:["E1"]};
    const aiFact={origin:"ai" as const,basis:"authored-contract-violation" as const,statement:"The recorded update path omits the display.",evidenceIds:["E2"]};
    const renderArticle=(bug:typeof first)=>{
      const tracker=projectClientDocumentToTracker(projectBugReportClientDocument({...report,bugs:[bug]},{purpose:"developer"}),registry,notes);
      return renderBugTrackerHtml(tracker).match(/<article class="reader-issue"[\s\S]*?<\/article>/)![0];
    };
    for(const findings of [[fact],[fact,aiFact]]) {
      const article=renderArticle({...first,observed,findingEvidence:findings});
      expect(article).toContain(observed);
      expect(article).toContain(fact.statement);
      expect(article).toContain("Human-reported playtest");
      if(findings.length===2) expect(article).toContain(aiFact.statement);
    }
    const identical=renderArticle({...first,observed,findingEvidence:[{...fact,statement:observed}]});
    expect(identical.split(observed)).toHaveLength(2);
    expect(identical).toContain("Human-reported playtest");
    expect(renderArticle({...first,observed,findingEvidence:[]})).toContain(observed);
  });
  it("preserves multiline technical analysis as escaped visible text without changing JSON", () => {
    const first=report.bugs[0]!;
    const analysis="Root Cause: <display>\r\nConstraint: retain scoring\n\nVerification: compare the label.";
    const tracker=projectClientDocumentToTracker(projectBugReportClientDocument({...report,bugs:[{...first,aiAnalysis:analysis}]},{purpose:"developer"}),registry,notes);
    const html=renderBugTrackerHtml(tracker);
    const article=html.match(/<article class="reader-issue"[\s\S]*?<\/article>/)![0];
    expect(article).toContain("Root Cause: &lt;display&gt;<br>Constraint: retain scoring<br><br>Verification: compare the label.");
    const embedded=JSON.parse(html.match(/<script id="report-data" type="application\/json">([\s\S]*?)<\/script>/)![1]!);
    expect(embedded.games[0].levels[0].issues[0].technicalAnalysis).toBe(analysis);
  });
  it("keeps mixed-origin trigger attribution and natural header/body reading order", () => {
    const mixed:typeof report={...report,bugs:[{...report.bugs[0]!,findingEvidence:[
      ...report.bugs[0]!.findingEvidence!,
      {origin:"ai",basis:"authored-contract-violation",statement:"The source omits the display update.",evidenceIds:["E2"]},
    ]}]};
    const tracker=projectClientDocumentToTracker(projectBugReportClientDocument(mixed,{purpose:"developer"}),registry,notes);
    const html=renderBugTrackerHtml(tracker);
    const article=html.match(/<article class="reader-issue"[\s\S]*?<\/article>/)![0];
    expect(article.match(/Recorded Trigger/g)).toHaveLength(1);
    expect(article.indexOf("Human Playtest")).toBeLessThan(article.indexOf('class="pane-body"'));
    expect(article.indexOf('class="pane-body"')).toBeLessThan(article.indexOf("AI Findings"));
    expect(article.indexOf("AI Findings")).toBeLessThan(article.indexOf("Recorded Trigger"));
    expect(article).toContain("Path origin not recorded; not a retest result.");
    expect(html).toContain(".reader-panes.paired{grid-template-columns:repeat(2,minmax(0,1fr))}");
    expect(html).not.toContain('class="pane-toggle"');
    expect(html).not.toContain("grid-row:3");
  });
  it("requires verified original evidence bytes and preserves image identity", async () => {
    const dir=await mkdtemp(join(tmpdir(),"developer-reader-media-"));
    try {
      const bytes=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=","base64");
      const m={evidenceId:"E1",path:"evidence/entry.png",sha256:createHash("sha256").update(bytes).digest("hex"),kind:"image" as const,title:"<Entry>",caption:"Recorded screenshot."};
      const withMedia={...report,bugs:[{...report.bugs[0]!,media:[m]}]};
      const tracker=projectClientDocumentToTracker(projectBugReportClientDocument(withMedia,{purpose:"developer"}),registry,notes);
      expect(()=>renderBugTrackerHtml(tracker)).toThrow(/evidence byte set/);
      await mkdir(join(dir,"evidence"));
      await writeFile(join(dir,m.path),bytes);
      const captured: import("./project.js").VerifiedDocumentMedia[]=[];
      await verifyDocumentReportEvidence(withMedia,tracker.games[0]!.levels[0]!.source,dir,["BUG-A"],m=>captured.push(m));
      const html=renderBugTrackerHtml(tracker,captured);
      expect(html).toContain("data:image/png;base64,"+bytes.toString("base64"));
      expect(html).toContain("&lt;Entry&gt;");
      expect(html).toContain("View Full Image");
      expect(html).toContain('class="media-entry image-entry" data-evidence-id="E1"');
      expect(()=>verifyDeveloperReaderContract(tracker,doc=>renderBugTrackerHtml(doc,captured))).not.toThrow();
      expect(()=>verifyDeveloperReaderContract(tracker,doc=>renderBugTrackerHtml(doc,captured)
        .replace('data-evidence-id="E1"','data-evidence-id="OTHER"'))).toThrow(/media identity parity/);
      expect(()=>renderBugTrackerHtml(tracker,[{...captured[0]!,bytes:Buffer.from("changed")}])).toThrow(/Verified original evidence/);
    } finally { await rm(dir,{recursive:true,force:true}); }
  });
  it("checks the developer reader pair in memory without unlocking the writer", async () => {
    const tracker = projectClientDocumentToTracker(projectBugReportClientDocument(report,{purpose:"developer"}),registry,notes);
    expect(()=>verifyDeveloperReaderContract(tracker,renderBugTrackerHtml)).not.toThrow();
    expect(()=>verifyDeveloperReaderContract(tracker,doc=>renderBugTrackerHtml(doc)
      .replace('class="summary-title" href="#qa-4255472d41"','class="summary-title" href="#missing"'))).toThrow(/navigation parity/);
    expect(()=>verifyDeveloperReaderContract(tracker,doc=>renderBugTrackerHtml(doc)
      .replace('class="nav-issue-link" href="#qa-4255472d41"','class="nav-issue-link" href="#missing"'))).toThrow(/navigation parity/);
    expect(()=>verifyDeveloperReaderContract(tracker,doc=>renderBugTrackerHtml(doc)
      .replace('class="nav-issue-number" aria-hidden="true">1.','class="nav-issue-number" aria-hidden="true">2.'))).toThrow(/navigation parity/);
    // Preserve every payload byte and visible issue, but move the payload
    // after the visible document: parity alone must not accept this regression.
    expect(()=>verifyDeveloperReaderContract(tracker,doc=>{
      const html=renderBugTrackerHtml(doc);
      const payload=html.match(/<script id="report-data" type="application\/json">([\s\S]*?)<\/script>/)![0];
      return html.replace(payload, "").replace("</body>", ()=>payload+"</body>");
    })).toThrow(/data access contract/);
    expect(()=>verifyDeveloperReaderContract(tracker,doc=>renderBugTrackerHtml(doc).replace('id="viewer-next"','id="missing-viewer-next"'))).toThrow(/functional contract/);
    expect(()=>verifyDeveloperReaderContract(tracker,doc=>renderBugTrackerHtml(doc).replace('data-issue-id="BUG-A"','data-issue-id="OTHER"'))).toThrow(/issue-ID parity/);
    const level=tracker.games[0]!.levels[0]!;
    const withCode: BugTrackerDocument={...tracker,games:[{...tracker.games[0]!,levels:[{...level,issues:[{...level.issues[0]!,relevantCode:[{file:"behavior_packs/demo/scripts/main.js",reason:"Recorded source",source:{artifactId,relativePath:"behavior_packs/demo/scripts/main.js",range:{lineStart:2}}}]}]}]}]};
    expect(()=>verifyDeveloperReaderContract(withCode,renderBugTrackerHtml)).toThrow(/code evidence is held/);
    const dir=await mkdtemp(join(tmpdir(),"developer-reader-preflight-"));
    try {
      await expect(exportBugTracker(tracker,dir,renderBugTrackerHtml)).rejects.toThrow(/Developer report export is held/);
      expect(await readdir(dir)).toEqual([]);
    } finally { await rm(dir,{recursive:true,force:true}); }
  });
  it("uses only inventory-bound selected source excerpts for the code viewer", () => {
    const path="behavior_packs/demo/scripts/main.js";
    const source={artifactId,relativePath:path,range:{lineStart:2,lineEnd:2}};
    const bytes=Buffer.from('const before = 1;\nconst message = "<script>";\nconst after = 2;\n');
    const fileSha256=createHash("sha256").update(bytes).digest("hex");
    const selected={artifactId,fingerprint,fileInventory:[{relativePath:path,size:bytes.length,contentHash:fileSha256}]};
    const withCode={...report,bugs:[{...report.bugs[0]!,relevantCode:[{file:path,reason:"Recorded source",source}]}]};
    const tracker=projectClientDocumentToTracker(projectBugReportClientDocument(withCode,{purpose:"developer"}),registry,notes);
    const excerpts=projectApprovedReportSourceExcerpts(withCode,selected,new Map([[path,bytes]]));
    expect(excerpts).toEqual([{issueId:"BUG-A",referenceIndex:0,source,artifactFingerprint:"a".repeat(64),fileSha256,firstLine:2,lines:['const message = "<script>";']}]);
    const render=(doc:BugTrackerDocument)=>renderBugTrackerHtml(doc,[],excerpts);
    const html=render(tracker);
    expect(html).toContain('class="view-code" data-code-ref="0"');
    expect(html).toContain('class="line-number">2</span>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('const before = 1;');
    expect(html).not.toContain('const after = 2;');
    expect(()=>verifyDeveloperReaderContract(tracker,render)).not.toThrow();
    expect(()=>verifyDeveloperReaderContract(tracker,doc=>render(doc).replace('class="view-code" data-code-ref="0"','class="missing-view-code"'))).toThrow(/code evidence is held/);
    expect(()=>projectApprovedReportSourceExcerpts(withCode,selected,new Map())).toThrow(/Missing, ambiguous/);
    expect(()=>projectApprovedReportSourceExcerpts(withCode,selected,new Map([[path,Buffer.from(bytes.toString().replace("before","change"))]]))).toThrow(/SHA-256 mismatch/);
    expect(()=>projectApprovedReportSourceExcerpts(withCode,{...selected,fingerprint:"b".repeat(64)},new Map([[path,bytes]]))).toThrow(/artifact mismatch/);
    expect(()=>projectApprovedReportSourceExcerpts(withCode,{...selected,fileInventory:[...selected.fileInventory,...selected.fileInventory]},new Map([[path,bytes]]))).toThrow(/Missing, ambiguous/);
    expect(()=>renderBugTrackerHtml(tracker,[],[{...excerpts[0]!,firstLine:1}])).toThrow(/recorded reference/);
    expect(()=>renderBugTrackerHtml(tracker,[],[...excerpts,...excerpts])).toThrow(/recorded reference/);
    const locatorOnly={...report,bugs:[{...report.bugs[0]!,relevantCode:[{file:path,reason:"Recorded file",source:{artifactId,relativePath:path}}]}]};
    expect(projectApprovedReportSourceExcerpts(locatorOnly,selected,new Map())).toEqual([]);
    const locatorTracker=projectClientDocumentToTracker(projectBugReportClientDocument(locatorOnly,{purpose:"developer"}),registry,notes);
    expect(renderBugTrackerHtml(locatorTracker)).toContain("Recorded locator only; no exact line range.");
    expect(renderBugTrackerHtml(locatorTracker)).toContain('class="code-entry" data-source-ref-index="0"');
    expect(()=>verifyDeveloperReaderContract(locatorTracker,doc=>renderBugTrackerHtml(doc)
      .replace('data-source-ref-index="0"','data-source-ref-index="1"'))).toThrow(/source locator identity parity/);
    expect(()=>verifyDeveloperReaderContract(locatorTracker,renderBugTrackerHtml)).not.toThrow();
  });
  it("prepares the existing report pair from exact ledger bytes and the selected inspection handoff", () => {
    const inspectedId=artifactIdFromFingerprint("a".repeat(64));
    const path="behavior_packs/demo/scripts/main.js";
    const bytes=Buffer.from("const before = 1;\nconst selected = 2;\n");
    const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=","base64");
    const media={evidenceId:"E1",path:"evidence/entry.png",sha256:createHash("sha256").update(image).digest("hex"),kind:"image" as const,title:"Entry",caption:"Recorded image."};
    const source={artifactId:inspectedId,relativePath:path,range:{lineStart:2,lineEnd:2}};
    const ledger={...report,map:{...report.map,artifact:{artifactId:inspectedId,fingerprint}},
      bugs:[{...report.bugs[0]!,media:[media],relevantCode:[{file:path,reason:"Recorded source",source}]}]};
    const canonical=serializeBugReportV2(ledger);
    if (!canonical.ok || canonical.json===undefined) throw new Error("Invalid test ledger");
    const approvedLedgerBytes=Buffer.from(JSON.stringify(ledger));
    const sourceHandoff={canonicalReportSha256:createHash("sha256").update(canonical.json).digest("hex"),
      excerpts:projectApprovedReportSourceExcerpts(canonical.report,{artifactId:inspectedId,fingerprint,fileInventory:[
        {relativePath:path,size:bytes.length,contentHash:createHash("sha256").update(bytes).digest("hex")},
      ]},new Map([[path,bytes]]))};
    const input={approvedLedgerBytes,expectedLedgerSha256:createHash("sha256").update(approvedLedgerBytes).digest("hex"),
      expectedMapSha256:fingerprint,sourceProjectId:"demo",registry,media:[{issueId:"BUG-A",reference:media,bytes:image}],sourceHandoff};
    const pair=prepareApprovedDeveloperPublication(input);
    const document=JSON.parse(pair.json) as BugTrackerDocument;
    expect(document.games[0]?.levels[0]?.source.artifactId).toBe("drive:world");
    expect(document.games[0]?.levels[0]?.developer?.artifact?.artifactId).toBe(inspectedId);
    expect(document.games[0]?.levels[0]?.issues[0]?.relevantCode?.[0]?.source?.artifactId).toBe(inspectedId);
    expect(pair.html).toContain("const selected = 2;");
    expect(pair.html).not.toContain("const before = 1;");
    expect(pair.html).toContain("data:image/png;base64,"+image.toString("base64"));
    expect(()=>prepareApprovedDeveloperPublication({...input,expectedLedgerSha256:"b".repeat(64)})).toThrow(/Approved Bug Report SHA-256/);
    expect(()=>prepareApprovedDeveloperPublication({...input,expectedMapSha256:"b".repeat(64)})).toThrow(/Selected map SHA-256/);
    expect(()=>prepareApprovedDeveloperPublication({...input,sourceProjectId:"wrong"})).toThrow(/exact selected project/);
    expect(()=>prepareApprovedDeveloperPublication({...input,media:[]})).toThrow(/evidence byte set/);
    const {sourceHandoff: _sourceHandoff,...withoutHandoff}=input;
    expect(()=>prepareApprovedDeveloperPublication(withoutHandoff)).toThrow(/code evidence is held/);
    const changed=Buffer.from(JSON.stringify({...ledger,bugs:[{...ledger.bugs[0]!,title:"Changed approved title"}]}));
    expect(()=>prepareApprovedDeveloperPublication({...input,approvedLedgerBytes:changed,expectedLedgerSha256:createHash("sha256").update(changed).digest("hex")})).toThrow(/Source handoff approved ledger SHA-256/);
    const wrongDrive=Buffer.from(JSON.stringify({...ledger,map:{...ledger.map,drive:"https://drive.google.com/file/d/other/view"}}));
    expect(()=>prepareApprovedDeveloperPublication({...input,approvedLedgerBytes:wrongDrive,expectedLedgerSha256:createHash("sha256").update(wrongDrive).digest("hex")})).toThrow(/Map Drive/);
  });
  it("publishes and checks only the explicitly selected canonical project or level", async () => {
    const temporary=await mkdtemp(join(tmpdir(),"developer-publication-"));
    const root=await realpath(temporary);
    try {
      for (const independentLevel of [false,true]) {
        const projectId=independentLevel?"multi":"demo";
        const projectRoot=join(root,"workspace","projects",projectId);
        const scopeRoot=independentLevel?join(projectRoot,"levels","level-2"):projectRoot;
        const ledgerPath=join(scopeRoot,"report","bug-report.json");
        const outDir=join(scopeRoot,"output");
        await mkdir(join(scopeRoot,"report"),{recursive:true});
        const binding=registry.projects[0]!;
        const project=independentLevel?{schemaVersion:1,projectId,projectName:"Multi",levels:[
          {level:1,levelName:"Unselected",artifact:{...binding.artifact,version:"9.0.0"}},
          {level:2,levelName:binding.projectName,artifact:binding.artifact,drive:binding.publication?.drive},
        ]}:{schemaVersion:1,...binding};
        await writeFile(join(projectRoot,"project.json"),JSON.stringify(project));
        const approvedLedgerBytes=Buffer.from(JSON.stringify(report));
        await writeFile(ledgerPath,approvedLedgerBytes);
        const input={repositoryRoot:root,ledgerPath,outDir,expectedLedgerSha256:createHash("sha256").update(approvedLedgerBytes).digest("hex"),
          expectedMapSha256:fingerprint,media:[]};
        await writeFile(join(projectRoot,"project.json"),JSON.stringify({...project,projectName:" "}));
        await expect(publishApprovedDeveloperReport(input)).rejects.toThrow(/Project identity/);
        expect(await readdir(scopeRoot)).not.toContain("output");
        if (independentLevel && "levels" in project && project.levels) {
          const selectedLevel=project.levels[1]!;
          for (const invalidLevels of [[project.levels[0]], [...project.levels, selectedLevel]]) {
            await writeFile(join(projectRoot,"project.json"),JSON.stringify({...project,levels:invalidLevels}));
            await expect(publishApprovedDeveloperReport(input)).rejects.toThrow(/exactly one recorded map level/);
          }
          await writeFile(join(projectRoot,"project.json"),JSON.stringify({...project,levels:[project.levels[0],{...selectedLevel,levelName:" "}]}));
          await expect(publishApprovedDeveloperReport(input)).rejects.toThrow(/nonempty levelName/);
          expect(await readdir(scopeRoot)).not.toContain("output");
        }
        await writeFile(join(projectRoot,"project.json"),JSON.stringify(project));
        await expect(publishApprovedDeveloperReport({...input,check:true})).rejects.toThrow(/publication is incomplete/);
        expect(await readdir(scopeRoot)).not.toContain("output");
        await expect(publishApprovedDeveloperReport({...input,outDir:join(projectRoot,"other-output")})).rejects.toThrow(/selected scope/);
        await expect(publishApprovedDeveloperReport({...input,expectedLedgerSha256:"b".repeat(64)})).rejects.toThrow(/Approved Bug Report SHA-256/);
        expect(await readdir(scopeRoot)).not.toContain("output");
        await publishApprovedDeveloperReport(input);
        expect((await readdir(outDir)).sort()).toEqual(["bug-tracker.html","bug-tracker.json"]);
        const original=await readFile(join(outDir,"bug-tracker.html"),"utf8");
        expect(original).toContain('class="developer-reader"');
        const saved=JSON.parse(await readFile(join(outDir,"bug-tracker.json"),"utf8")) as BugTrackerDocument;
        expect(saved.games[0]?.levels[0]?.source.projectId).toBe(independentLevel?"multi-level-2":"demo");
        await publishApprovedDeveloperReport({...input,check:true});
        await writeFile(join(outDir,"bug-tracker.html"),"stale");
        await expect(publishApprovedDeveloperReport({...input,check:true})).rejects.toThrow(/stale or inconsistent/);
        expect(await readFile(join(outDir,"bug-tracker.html"),"utf8")).toBe("stale");
        await publishApprovedDeveloperReport(input);
        expect(await readFile(join(outDir,"bug-tracker.html"),"utf8")).toBe(original);
        expect(await readFile(ledgerPath)).toEqual(approvedLedgerBytes);
        if (independentLevel) expect(await readdir(projectRoot)).not.toContain("output");
        const {media:_media,...scopedRead}=input;
        const image=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jP1sAAAAASUVORK5CYII=","base64");
        const inspectedId=artifactIdFromFingerprint("a".repeat(64));
        const withMedia={...report,map:{...report.map,artifact:{artifactId:inspectedId,fingerprint}},
          bugs:[{...report.bugs[0]!,media:[{evidenceId:"E1",path:"evidence/entry.png",kind:"image" as const,
            sha256:createHash("sha256").update(image).digest("hex"),title:"Entry",caption:"Recorded screenshot."}]}]};
        const mediaLedger=Buffer.from(JSON.stringify(withMedia));
        await writeFile(ledgerPath,mediaLedger);
        const mediaInput={...scopedRead,expectedLedgerSha256:createHash("sha256").update(mediaLedger).digest("hex")};
        await expect(publishApprovedDeveloperReport(mediaInput)).rejects.toThrow();
        expect(await readFile(join(outDir,"bug-tracker.html"),"utf8")).toBe(original);
        await mkdir(join(scopeRoot,"report","evidence"));
        await writeFile(join(scopeRoot,"report","evidence","entry.png"),image);
        await publishApprovedDeveloperReport(mediaInput);
        expect(await readFile(join(outDir,"bug-tracker.html"),"utf8")).toContain("data:image/png;base64,"+image.toString("base64"));
        await publishApprovedDeveloperReport({...mediaInput,check:true});
        const codeLedger=Buffer.from(JSON.stringify({...withMedia,bugs:[{...withMedia.bugs[0]!,relevantCode:[{
          file:"main.js",reason:"Recorded source",source:{artifactId:inspectedId,relativePath:"main.js",range:{lineStart:2}}
        }]}]}));
        await writeFile(ledgerPath,codeLedger);
        const before=await readFile(join(outDir,"bug-tracker.html"));
        await expect(publishApprovedDeveloperReport({...mediaInput,expectedLedgerSha256:createHash("sha256").update(codeLedger).digest("hex")})).rejects.toThrow(/code evidence is held/);
        expect(await readFile(join(outDir,"bug-tracker.html"))).toEqual(before);
      }
    } finally { await rm(root,{recursive:true,force:true}); }
  });
  it("rejects a developer document bound to another artifact", () => {
    const client = projectBugReportClientDocument({ ...report, map: { ...report.map, artifact: { artifactId: "drive:other", fingerprint } } }, { purpose: "developer" });
    expect(() => projectClientDocumentToTracker(client, registry, notes)).toThrow(/artifact identity mismatch/);
  });
});
