# Workspace

Workspace is map-centric. Open one project folder to find its current repository state.

## Root

```text
workspace/
├── README.md
├── drive-root.json
└── projects/
```

- `README.md` owns the workspace navigation contract.
- `drive-root.json` is the single global Google Drive root binding.
- `projects/` contains every game/map project.
- Do not add global report ledgers, publication folders, or project registries. Global indexes are derived from `projects/**/project.json`.

## Single-level project

Use the shallow form when the project has one independently versioned map:

```text
projects/<project-id>/
├── project.json
├── report/
│   ├── bug-report.json
│   └── developer-notes.json   # only when notes exist
├── output/
│   ├── bug-tracker.html
│   └── bug-tracker.json
└── archive/                    # only when retained older versions exist
    └── vX.Y.Z/
        ├── report/             # only historical canonical material that actually exists
        └── output/             # retained historical derived output
```

## Multi-level project

When one game has multiple independently versioned levels, keep one project identity and separate level scopes:

```text
projects/<project-id>/
├── project.json
└── levels/
    ├── level-1/
    │   ├── report/
    │   │   ├── bug-report.json
    │   │   └── developer-notes.json   # only when needed
    │   └── output/
    │       ├── bug-tracker.html
    │       └── bug-tracker.json
    └── level-2/
        ├── report/
        ├── output/
        └── archive/            # version history belongs to this level
```

Do not create `levels/` for a single-level project. Do not flatten independent levels into separate top-level projects.

## Ownership

`project.json`
: Project/game identity and exact Google Drive artifact binding. It is the repository bridge to Drive.

`report/bug-report.json`
: Canonical approved Bug Report V2 state for that map/level.

`report/developer-notes.json`
: Canonical DEV_NOTE state for that map/level. It remains separate from Bug Report V2.

`output/bug-tracker.html`
: Derived human-facing report. Optimize for reading and retest workflow.

`output/bug-tracker.json`
: Derived complete structured projection for developers, tooling, and AI. It is not a second canonical report.

HTML and JSON output are generated from the same validated projection and must contain the same canonical IDs.

## Document package

Use the same selected project identity for planning and reporting. The existing `project.json` is the identity/Drive owner; do not invent a file ID, version or fingerprint for an unbuilt map. An approved design can be discussed from a brief alone. An unbuilt project uses the same `project.json` with exactly `schemaVersion: 1`, `projectId` and `projectName` (no artifact, revision or publication). The existing project record store owns exclusive creation and identity reads. Map-bound operations reject identity-only records until the first explicitly authorized binding preserves that identity, supplies an exact SHA-256 and initializes the existing revision-one working record.

When an actual private Game Design package is authorized, keep its existing PRD `state/`, `work/` and versioned `output/` together under `projects/<project-id>/design/prd/` (or the matching level scope when the design is independently level-versioned). The package's own version is not the world version. Report uses the existing `report/` and `output/` owners; existing-map technical reports must preserve exact artifact identity, evidence and unknowns. Do not place live project data under the imported Document source tree.

For Game Design production, use the existing `evaluateLanePermission` preflight with permission subject `document`, resource `workspace`, exact repository-relative artifact path, read/write mode and action `document-production` (or `initialize-design-project` for exclusive identity creation). Valid scoped operations return `ask`; all other writes are denied. Verify the actual selected project and level, private storage, resolved path and explicit user intent before acting. Never overwrite project binding or original map data; optional retained private source copies may be stored under the PRD package's `source/`. Technical Report and Bug Report use the scoped presentation permissions and outputs below; QA state writes retain their existing owners.

From the merged repository root, use the existing CLI with its merged workspace guard:

```bash
python document/tools/prd.py --production build workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production deliver workspace/projects/<project-id>/design/prd --preview
# final delivery uses the same command without --preview after accepted Handoff
```

Use the matching level package only if the project record identifies that level uniquely. Build only absent/stale Golden output, and deliver only through the existing acceptance validator. The build's temporary staging remains inside its authorized output version directory. Do not pass arbitrary external output paths; separate browser screenshot evidence requires separate authorization. A selected workspace mount, executable source and supported Python dependencies must actually be available. This is a source-level route, not an executed migration, project creation or blanket write authorization. No project directories are created speculatively.

## Map Documentation

<a id="technical-report"></a>

The historical `technical-report` CLI action and private filename remain compatibility identifiers for Map Documentation, not an additional document type. The reader-facing output uses the approved Map Documentation presentation; the default source projection is internal to the same responsibility.

Existing-map documentation is a derived source projection, not a design requirement, QA finding, or second canonical project state. Use the explicitly selected map or level and its current artifact fingerprint; a pre-build project cannot produce this report. Retain the exact full Map Analysis bytes in an authorized private source location or scratch workspace; the report references their SHA-256 and does not duplicate the full analysis store. Use the existing shared permission evaluator with subject `document`, action `technical-report`, resource `workspace` for the exact identity read and `output/technical-report.html` read/write. The evaluator returns `ask`, not a grant; verify actual user authority and the selected private storage before any write.

When the actual matching runtime and source are available, the existing operator route is:

```text
npm run audit -- <selected-map-archive> --analysis --expected-sha256 <map-sha256>
python document/tools/prd.py --production technical-report workspace/projects/<project-id> --analysis <private-analysis.json> --expected-analysis-sha256 <analysis-sha256> --expected-map-sha256 <map-sha256> --source-commit <engine-commit>
```

The first command emits analysis to stdout; capture those exact JSON bytes only in an authorized private location. For independently versioned levels, select the exact existing level scope instead of the project root. Do not create or change the selected project binding merely to satisfy the report command. The operator must independently verify the actual engine source, acquisition and analysis provenance. A matching digest confirms bytes only.

The renderer reuses the approved Golden shell, existing page/table components and atomic private output; it does not require `ready_for_prd` or change any requirement register. It presents gameplay subjects, mechanic and source-flow candidates, authored values/world observations, coverage, unresolved questions and source evidence. The reader view is bounded to 200 rows per table and explicitly identifies additional rows; preserve the full snapshot and review material omitted or unresolved mechanics when needed. No observed play, whole-map completeness, approved design, QA admission or external publication follows from a successful projection. Only the derived HTML is written. Do not use it as canonical analysis, overwrite the selected source or publish to Drive without separate authorization.

## Bug Report

Document publishes the already approved canonical Bug Report V2 using the existing Bug Tracker renderer. Map Testing and the existing bug-report engine own admission, issue identity, repair proof and canonical ledger updates. The user must actually approve the current report scope and authorize the private output; neither a hash nor rendering implies that approval. Use the shared permission evaluator with subject `document`, action `bug-report`, resource `workspace`, exact selected project/level paths. Read `project.json`, `report/bug-report.json` and optional `report/developer-notes.json`; write only the existing derived `output/bug-tracker.html` and `output/bug-tracker.json`. An exact supported media file under the same current `report/evidence/` scope may be read only with actual user authority, approved visible-issue membership, matching map/ledger and media SHA-256, and resolved private containment. No folder discovery, evidence mutation or direct archive/source access through Document. Map Testing supplies already authorized source excerpts from the selected inspection. The evaluator returns `ask`; it grants no automatic mutation or external publication.

When the matching authorized source runtime is available, the existing tester publisher remains:

```text
npm run bug-report-html -- --production --input workspace/projects/<project-id>/report/bug-report.json --expected-map-sha256 <map-sha256> --expected-report-sha256 <approved-ledger-sha256>
```

Select the exact level path for independently versioned levels. The publisher limits discovery to that project and level, rejects non-canonical paths, unrelated output, symlinked entries and mismatched digests, checks the existing map/Drive binding and uses the original projection and renderer. The expected hashes must come from the independently established selected artifact and approved ledger; the operator must verify actual provenance. It verifies the two derived files after generation; `--check` performs read-only comparison. Existing staging protects each replacement, not the pair as one atomic transaction; a mixed or stale pair fails verification. Do not treat a tester save or the HTML/JSON projection as canonical input. Full Map Audit Report remains a separate evidence scope, not an approved Bug Report. No new report file format or UI. External publication remains separately authorized.

For the explicit **developer reader**, use `publishApprovedDeveloperReport` in `tooling/bug-report-documents/tracker/export.ts` through the existing operator handoff. The caller supplies the exact canonical ledger path, matching output scope, independently selected ledger/map hashes, original authorized media and (when line references exist) Map Testing's ledger-bound source handoff. The programmatic route reads only the selected project record and ledger, plus exact ledger-linked media if authorized and not supplied in memory. It prepares the same pair in memory, checks scope and current inputs again, and uses the existing staged writer and readback verifier. `check: true` is read-only. The caller must obtain actual permission for every selected input and both output files, including replacement of any existing tester report; hashes and the function call are not approval. The existing CLI also supports `--production --developer` for the same exact scope and hashes, with authorized ledger-linked media reads. It refuses precise source-line references without the programmatic Map Testing handoff. No direct archive access, external delivery or change to canonical QA state. Do not persist a second handoff ledger. Source integration is not evidence of an executed publication.

## Versioning and archive

`project.json` owns the current version and exact Drive binding. Current `report/` and `output/` always describe that current version.

When an older version must remain in the repository, move its retained report/output material under:

```text
archive/v<version>/
```

For multi-level projects, archive lives inside the matching level. Never create a project-global archive that mixes independently versioned levels.

Archive rules:

- archive is historical/read-only context, never current authority;
- use exact semantic version directory names such as `v1.0.1`;
- do not use `old`, `backup`, `latest`, `final`, or dates as version aliases when a trusted semantic version exists;
- do not backfill missing historical reports or JSON;
- do not create empty archive directories;
- Git history remains the full revision history; archive exists only for historical artifacts intentionally retained for direct navigation;
- current generator never writes into archive.

## Optional project data

Create additional folders only when real content requires them. Do not pre-create empty architecture.

A project being actively modified may use `map/` for project-local source/working material. Evidence may live under `report/evidence/` when it is useful to the report workflow. These locations never replace the selected current .mcworld as gameplay authority.

## Drive relationship

Google Drive remains the human-facing map/source/version store defined by `docs/system/drive-storage.md`.

GitHub and Drive do not mirror folder-for-folder. They synchronize identity:

```text
project.json
↕
Drive map/level folder
↕
current world file ID + version + fingerprint
```

A mismatched file ID, version, or fingerprint is a synchronization error; do not silently accept it.

## Invariants

- One game = one project folder.
- One independently versioned level = one level scope.
- One fact = one canonical owner.
- Current selected .mcworld remains gameplay authority.
- BUG, DESIGN_MISMATCH, DEV_NOTE, and NEED_VALIDATION semantics do not change because of physical storage.
- Current report/output version must match the current project or level binding.
- Older retained versions belong only under the matching `archive/vX.Y.Z/`.
- Output is derived and never read back as canonical report state.
- Git history is revision history; do not add duplicate history ledgers.
- Optional folders exist only when they contain useful data.
- Prefer the shallowest valid structure.
