import { describe, expect, it } from "vitest";
import {
  normalizeProjectRecord,
  normalizeProjectIdentity,
  isCanonicalProjectId,
  parseProjectLevelDirectory,
  selectRecordedProjectLevel,
  normalizeProjectRegistry,
  projectLifecycleStatus,
} from "../src/project/project-lifecycle.js";

function record(): any {
  return {
    schemaVersion: 1,
    projectId: "defense-v2",
    projectName: "Defense V2",
    taskClass: "DIAGNOSE",
    revision: 1,
    artifact: {
      artifactId: "map:defense-v2",
      artifactFingerprint:
        "sha256:map",
    },
    work: {},
    knowledge: {},
    publication: {},
  };
}

describe("project lifecycle contracts", () => {
  it("uses the canonical project ID and identity-only contract", () => {
    for (const value of ["demo", "defense-v2", "multi-level-2"]) {
      expect(isCanonicalProjectId(value)).toBe(true);
      expect(normalizeProjectIdentity({schemaVersion:1,projectId:value,projectName:" Demo "}).projectName).toBe("Demo");
    }
    for (const value of ["../demo", "Demo", "demo--map", "demo-", " demo", "demo\n", "", null]) {
      expect(isCanonicalProjectId(value)).toBe(false);
      expect(() => normalizeProjectIdentity({schemaVersion:1,projectId:value,projectName:"Demo"})).toThrow(/Project identity/);
    }
  });
  it("selects only one exact safe recorded map level", () => {
    const selected = {level: 2, levelName: "Second", artifact: {artifactId: "map:second"}};
    expect(parseProjectLevelDirectory("level-2")).toBe(2);
    expect(parseProjectLevelDirectory("level-9007199254740991")).toBe(Number.MAX_SAFE_INTEGER);
    for (const invalid of ["level-0", "level-02", "level--2", "level-2.5", "level-9007199254740992", "level-2\n"]) {
      expect(parseProjectLevelDirectory(invalid)).toBeUndefined();
    }
    expect(selectRecordedProjectLevel([null, {level: 1}, selected], 2)).toBe(selected);
    for (const levels of [null, [], [{level:"2"}], [selected, selected]]) {
      expect(() => selectRecordedProjectLevel(levels, 2)).toThrow(/exactly one recorded map level/);
    }
    expect(() => selectRecordedProjectLevel([selected], Number.MAX_SAFE_INTEGER + 1)).toThrow(/recorded map level/);
  });

  it("rejects legacy persisted lifecycle status", () => {
    expect(() =>
      normalizeProjectRecord({
        ...record(),
        status: "approved",
      })
    ).toThrow(
      "Project record contains unsupported or legacy fields.",
    );
  });

  it("requires approval proof before publication proof", () => {
    expect(() =>
      normalizeProjectRecord({
        ...record(),
        publication: {
          drivePublishReceiptFingerprint:
            "sha256:publish",
        },
      })
    ).toThrow(
      "Drive publication proof requires approvalSnapshotFingerprint.",
    );
  });

  it("derives lifecycle from proof fingerprints", () => {
    expect(
      projectLifecycleStatus(
        normalizeProjectRecord(
          record(),
        ),
      ),
    ).toBe("working");

    expect(
      projectLifecycleStatus(
        normalizeProjectRecord({
          ...record(),
          publication: {
            approvalSnapshotFingerprint:
              "sha256:approval",
          },
        }),
      ),
    ).toBe("approved");

    expect(
      projectLifecycleStatus(
        normalizeProjectRecord({
          ...record(),
          publication: {
            approvalSnapshotFingerprint:
              "sha256:approval",
            drivePublishReceiptFingerprint:
              "sha256:publish",
          },
        }),
      ),
    ).toBe("drive-published");
  });

  it("rejects duplicate project ids in registry", () => {
    expect(() =>
      normalizeProjectRegistry({
        schemaVersion: 1,
        projects: [
          record(),
          record(),
        ],
      })
    ).toThrow(
      "Project registry contains duplicate projectId",
    );
  });

  it("rejects different project ids bound to the same artifact", () => {
    expect(() =>
      normalizeProjectRegistry({
        schemaVersion: 1,
        projects: [
          record(),
          {
            ...record(),
            projectId: "defense-alias",
          },
        ],
      })
    ).toThrow(
      "duplicate artifactId",
    );
  });

  it("rejects different projects bound to the same current Drive world", () => {
    const withDrive = {
      ...record(),
      publication: {
        drive: {
          schemaVersion: 1,
          projectId: "defense-v2",
          mapFolder: {
            folderId: "folder:a",
          },
          currentWorld: {
            fileId: "drive:world",
            fileName: "world.mcworld",
            artifactFingerprint:
              "sha256:map",
            version: "1.0.0",
          },
        },
      },
    };
    expect(() =>
      normalizeProjectRegistry({
        schemaVersion: 1,
        projects: [
          withDrive,
          {
            ...withDrive,
            projectId: "other",
            artifact: {
              artifactId: "map:other",
              artifactFingerprint:
                "sha256:other",
            },
            publication: {
              drive: {
                ...withDrive.publication.drive,
                projectId: "other",
              },
            },
          },
        ],
      })
    ).toThrow(
      "duplicate current-world Drive file",
    );
  });

  it("rejects one canonical report path owned by multiple projects", () => {
    const withReport = {
      ...record(),
      knowledge: {
        bugReportPath:
          "workspace/reports/shared.json",
      },
    };
    expect(() =>
      normalizeProjectRegistry({
        schemaVersion: 1,
        projects: [
          withReport,
          {
            ...withReport,
            projectId: "other",
            artifact: {
              artifactId: "map:other",
              artifactFingerprint:
                "sha256:other",
            },
          },
        ],
      })
    ).toThrow(
      "duplicate canonical Bug Report path",
    );
  });
});
