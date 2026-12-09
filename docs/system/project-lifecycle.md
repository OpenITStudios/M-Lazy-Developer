---
id: document.system.project-lifecycle
class: DOCUMENT
domain: system
role: CONTRACT
authority: CANONICAL
lifecycle: ACTIVE
---

# Project Lifecycle and Publication

## Authority

Project identity, current version, and exact Drive binding belong to `workspace/projects/<project-id>/project.json`. There is no global project registry. Before a map exists, the same file may contain only `schemaVersion: 1`, `projectId`, and `projectName`. This is project identity, not a map-bound publication record. The project record store reads identity without asserting a map, exclusively creates identity-only records, and requires the same identity, exact artifact SHA-256 and revision-one working state on initial map binding. An identity-only record cannot enter map audit publication; malformed partial records and multi-level records remain fail-closed for the existing single-level publication API.

The legacy TypeScript publication flow must update that existing per-project file rather than creating `workspace/project-registry.json`. It may hydrate omitted fields from an existing single-level record without altering the selected world identity. A multi-level record requires explicit level-scoped routing; until that adapter exists the legacy publication flow must fail closed rather than flatten levels or create another project owner. See [Workspace](../../workspace/README.md) for the canonical single-level and multi-level directory contracts.

| Concern | Canonical owner |
|---|---|
| Project identity, current version, Drive artifact binding | `workspace/projects/<project-id>/project.json` |
| Current confirmed approved bugs | Project or level `report/bug-report.json` |
| Current Developer Notes | Matching `report/developer-notes.json`, only when notes exist |
| Human-facing report and structured export | Matching `output/bug-tracker.html` and `output/bug-tracker.json` (derived) |
| Historical retained versions | Matching `archive/vX.Y.Z/`, only when intentionally retained |
| Selected-map audit execution state | `SelectedMapAuditRun`; not derived HTML or a global report ledger |
| Historical approved issue incidents | `engine/reliability/catalogs/regressions.json` |
| Reusable failure patterns | `engine/reliability/catalogs/failure-patterns.json` |
| Per-map reliability knowledge | `engine/reliability/catalogs/map-knowledge/` |
| Approved map/source delivery | Version-bound Google Drive destination |

## One project, one scope

A single independently versioned map uses the shallow project `report/`, `output/`, and optional `archive/` directories. Multi-level games keep one `project.json` with each independently versioned map in `levels/<level-id>/`. Do not flatten levels, invent a global report path, or create empty optional folders.

`project.json` is the current identity/Drive binding. It does not become a duplicate Bug Report, audit finding store, or activity log. Current reports are not authoritative for older map versions. Replacing the selected artifact requires a new full audit and version-bound reconciliation.

## Shared document identity boundary

The existing [project-model lifecycle owner](../../engine/packages/project-model/src/project/project-lifecycle.ts) defines canonical project ID and identity validation. The record store and scoped developer Bug Report publisher reuse it; the Python PRD/Map Guide CLI enforces the corresponding project ID, nonempty project name, schema version and selected path locally without a cross-language runtime call. The [artifact owner](../../engine/packages/artifact/src/fingerprint.ts) normalizes exact SHA-256 for developer publication comparisons: optional case-insensitive `sha256:` prefix, exactly 64 hex characters, lowercase comparison, no whitespace or placeholder. The existing Python Technical Report digest uses the same comparison grammar. Compare the selected map against independently pinned SHA-256; compare recorded current-world digest when supplied. Do not normalize unrelated legacy proof identifiers, rewrite persisted records or equate artifact IDs solely by a display name. Existing source-specific version, file ID, Drive and authorization checks remain in force.

An identity-only design is not a map-bound record. Map-bound reads select the existing project/level and validate the operation-specific artifact. For explicit level scope, the existing project-model owner parses the canonical `level-N` directory (positive safe integer, no leading zero) and selects exactly one matching recorded level object. The Python CLI preserves its integer-only record check and enforces the same safe numeric boundary; neither consumer may fall back to a sibling or root artifact. Developer publication additionally requires the selected level's actual name and its existing artifact/Drive checks. Existing developer report level projection aliases remain a compatibility boundary, not new canonical projects; migration of those aliases or the legacy single-level publication API is a separate affected-consumer decision. Preserve separate design revision, map version and tested version. No schema bump, new registry, permission or production execution follows from this integration.

## Audit, approval, and publication

```text
exact current selected map
→ canonical SelectedMapAuditRun / Map Audit Report
→ explicit review of proven BUG items
→ approved Bug Report V2 under the matching project/level report/
→ validated Bug Tracker document
→ matching HTML + JSON projections under output/
→ separately authorized publication to bound Drive destination
```

Map Audit Report includes `PROVEN` and `NEED_VALIDATION` for both `BUG` and `DESIGN_MISMATCH`; Approved Bug Report V2 is only the approved proven BUG subset. Developer Notes remain separate. Neither HTML nor its JSON projection is a second persisted issue authority.

Approval must be explicit. Apply [decision and approval continuity](skill-routing.md#decision-and-approval-continuity) to avoid repeating settled decisions while preserving each separate authority. An audit finding alone cannot authorize repair. Correcting a bug requires approved repair authority and preservation proof before marking it fixed; an intentional design change requires its own approval.

A portable HTML tester save records tester interaction only; it must not overwrite canonical report state. Publication projections are regenerated from canonical inputs and must preserve issue IDs. The matching Drive destination is resolved through the project binding, not an invented global folder ledger.

## Shared document delivery and versioning

Reuse the existing selected workspace and publication owners. PRD's design version is independent of the selected map version; report scope is bound to the current map artifact, not merely a matching version label. Tested and base versions remain distinct observations. A new renderer revision can also make a derived document stale without changing its source version.

| Document | Current output | Delivery boundary |
| --- | --- | --- |
| PRD | `design/prd/output/v<document.version>/prd.html` under the selected project or level | Existing build, exact projection and preview/final Handoff gates; preserve historical design versions |
| Bug Report | Matching `output/bug-tracker.html` + `output/bug-tracker.json` | Reconcile both files, stage all missing/stale members before replacement, verify both exact UTF-8 byte sequences against the current approved projection; no pair-atomic guarantee |
| Map Guide (internal source projection and reader) | Matching `output/technical-report.html` | Existing explicit presentation selection and exact input binding; same private derived output slot |

The Python [delivery owner](../../document/kits/prd-creator/renderer/delivery.py) shares single-file staging publication between PRD and Map Guide (internal source projection and reader): reject empty or nonregular staged output, preserve unchanged bytes, replace only the selected file on the same filesystem, and verify exact published bytes before reporting success. Existing caller-side path, source, approval and version checks remain in force. Bug Tracker retains its own TypeScript pair publisher and exact readback, including the existing legacy export path. An interrupted pair replacement may leave mixed outputs; refuse current-pair acceptance until existing verification succeeds. On a separately authorized regeneration, keep exact matching members, reject unreadable or nonregular targets, and replace only missing/stale members after all required staging writes finish. This preserves completed output rather than restarting or rewriting the entire project. This is detection, not rollback, a multi-file transaction or concurrent-writer protection.

Retain only intentionally preserved historical artifacts under the [existing workspace archive contract](../../workspace/README.md#versioning-and-archive); never rewrite an archive to make an old document current. Regenerate only the affected derived output, with actual selected scope and separate production permission. Do not auto-bump a version, migrate private data, create a release, publish to Drive or regenerate existing HTML as part of source maintenance. No new version registry, transaction journal, output directory or runtime bridge.

## Durable evidence and continuity

Historical issue evidence may be projected into the existing reliability catalog only after approved/current-version admission. It is search pressure for later maps, not current gameplay proof. Keep operational continuity in the actual owning project and existing work-session contracts only when execution genuinely persists them; do not invent `workspace/project-registry.json`, global report files, session ledgers, or publication snapshots as prerequisites.

For exact publication contracts see [Bug Report Ownership](./bug-report-ownership.md), [Bug Tracker UI](./bug-tracker-ui.md), and [Drive Storage](./drive-storage.md). For the production audit flow see [Master Selected-Map Audit Workflow](../analysis/master-selected-map-audit-workflow.md).

## STOP

Stop after the requested report, authorized repair, or publication outcome is saved to its canonical owner with proportionate proof. Unresolved runtime behavior stays an explicit proof boundary; it does not justify another state store or parallel workflow.
