# Bug Report HTML

This tooling renders one self-contained HTML file from either:

- **SelectedMapAuditRun / Map Audit Output V2** → Map Audit Report, using the canonical `mapAuditReport` projection and showing every material `PROVEN` and `NEED_VALIDATION` finding across BUG and DESIGN_MISMATCH;
- **Approved Bug Report V2 + Project Registry + canonical Developer Notes** → Golden Bug Tracker, preserving three parallel lanes: BUGS, DESIGN MISMATCHES, and DEV NOTES.

## Flow

```text
Map Audit Output V2
→ Map Audit Report
→ PROVEN + NEED_VALIDATION remain visible

or

Approved Bug Report V2 JSON
+ Project Registry
+ workspace/developer-notes.json
→ approved-issue + Developer Note projection
→ Golden Bug Tracker HTML
```

HTML is presentation only. It must not invent, promote, hide, or backfill audit facts.

For the existing production publisher, optional V2 artifact/evidence references are checked against the selected project or level before publication or `--check`. Visible issue media must be a regular file below the selected `report/evidence/` directory, match the recorded SHA-256, and match an allowed format by extension and basic signature (PNG, JPEG, GIF, WebP, MP4; UTF-8 text/log/JSON/JSONL for log evidence). Missing or mismatched media fails closed. This is a byte-integrity preflight, not a media decoder, gameplay proof, trusted evidence import, or assurance against concurrent filesystem changes. Legacy unbound reports without media remain valid. The explicit developer reader can consume original media captured during that same verified read; its publication remains held. The legacy output does not embed these media. The developer reader has an in-memory structural and HTML/JSON parity preflight; precise source references remain blocked until actual excerpts are connected. The Document permission evaluator permits only an approval request for a specific supported evidence file under the selected current report scope; it never automatically grants access. Verify actual user authority, exact approved visible issue membership, selected artifact/ledger hashes and media digest before reading. Direct archive reads through Document remain denied; Code Viewer now accepts transient exact line excerpts from Map Testing's approved-report source handoff. It checks the selected artifact, exact SourceRef and source-file digest against the current inspection inventory using already authorized caller-supplied bytes; Document does not open the archive or read the source file. File-only or pointer-only references remain locators. Preflight checks code viewer coverage. The existing publisher exposes an in-memory preparation entry for exact approved ledger bytes, independent ledger/map SHA-256, selected project/level registry identity, original media and the canonical-ledger-bound Map Testing source handoff. The inspection's canonical hash-derived ID and the registry Drive ID are retained separately and must match the same full fingerprint; unrelated IDs are rejected. No private file write, archive read or CLI activation is enabled. The canonical workspace input contract still needs reconciliation; its README is not currently writable by IMPROVE SYSTEM. No actual evidence read is authorized by this source change. Code Viewer retrieval, private production authorization and developer publication remain held.

## Default behavior

For **Map Audit Output V2**, all material findings are shown. NEED_VALIDATION findings are labeled **NEED VALIDATION / UNPROVEN**, include the exact missing proof and validation test, and never receive a final severity.

For **Approved Bug Report V2**, the approved-ledger filters remain: open Blocker/Major issues by default; `--include-minor` and `--include-fixed` broaden only that approved gameplay-finding view. Developer Notes are filtered by project identity, have no gameplay severity, and are always presented in their separate DEV NOTES lane.

## Usage

```bash
npm run bug-report-html -- \
  --input workspace/reports/<Map>-v<Version>-BugReport.json \
  --out output/
```

Include fixed issues:

```bash
npm run bug-report-html -- \
  --input workspace/reports/<Map>-v<Version>-BugReport.json \
  --out output/ \
  --include-fixed
```

Include Minor issues intentionally:

```bash
npm run bug-report-html -- \
  --input workspace/reports/<Map>-v<Version>-BugReport.json \
  --out output/ \
  --include-minor
```

`npm run bug-report-doc` remains as a compatibility alias but now produces the same HTML output.

## Dependencies

No Python, LibreOffice, browser server, Vite publication flow, paid API, SaaS renderer, database, or background process is required.

The generated HTML contains its CSS inline and can be opened directly in any modern browser. Browser Print can be used when a PDF snapshot is needed.

## Reader-first design

Each approved issue is one compact block, grouped under **Bugs** or **Design Mismatches**:

```text
Severity + title
Issue          → what the player experiences
How to Trigger → in-game steps
Result         → observed + expected
Resolution     → only when supported
```

Technical causes stay out of the client-facing Issue field.

## Output naming

```text
Map Audit Output V2
→ <Map Name> v<Map Version> - Map Audit Report.html

Approved Bug Report V2
→ <Map Name> v<Map Version> - Bug Report.html
```

## Ownership

- semantics: `engine/packages/bug-report/`;
- client projection/design: `engine/packages/bug-report/src/document/`;
- HTML file rendering only: `tooling/bug-report-documents/render.ts`.

The renderer must not invent, rewrite, promote, suppress, or backfill finding facts.
