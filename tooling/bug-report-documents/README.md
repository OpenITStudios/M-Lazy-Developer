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

For production, original evidence must belong to a visible approved issue in the selected current report scope and match the recorded SHA-256, allowed media type and resolved private containment. The Document evaluator returns ask for an exact supported evidence file, not automatic access. Legacy output does not embed these media. The developer reader consumes original authorized media and transient exact source excerpts from Map Testing; it does not open map archives or source files. File/JSON-pointer-only references stay locators. Inspection and Drive identities remain separate and must match the selected full fingerprint.

The explicit developer route is `publishApprovedDeveloperReport` in `tracker/export.ts`. It accepts the exact current ledger path, canonical output directory, independent ledger/map SHA-256 values, authorized media and Map Testing handoff when needed. It reuses the existing projection, renderer, HTML/JSON parity checks, staged writer and readback; `check: true` only verifies. The operator must obtain actual authorization for selected private inputs and both output files (including replacement of an existing tester report). See [workspace contract](../../workspace/README.md#bug-report). The existing CLI accepts explicit `--production --developer` for ledgers without precise code line references; it captures only authorized ledger-linked media using the scoped verifier. Reports with precise references require the programmatic Map Testing handoff; the CLI fails closed rather than accepting unverified excerpts. No new evidence store, archive acquisition, automatic permission or external publication. Source implementation does not establish runtime acceptance.

## Default behavior

For **Map Audit Output V2**, all material findings are shown. NEED_VALIDATION findings are labeled **NEED VALIDATION / UNPROVEN**, include the exact missing proof and validation test, and never receive a final severity.

For **Approved Bug Report V2**, the existing tester CLI includes all open severities by default (`--include-minor` is compatible; `--include-fixed` additionally includes fixed findings). Developer Notes are filtered by project identity and remain in their separate DEV NOTES lane. The explicit developer reader includes all approved open BUG records, including Minor, but excludes fixed records, DESIGN_MISMATCH and DEV_NOTE. Recorded Trigger presents the existing path with its provenance/limit, not a retest control.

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
