# Rendering Contract

`../document/CONTENT-CONTRACT.md` owns PRD meaning. `../document/DESIGN-CONTRACT.md` owns approved page/component grammar. `../production-assets/CONTRACT.md` owns Production Assets meaning. This file owns deterministic projection, Golden-shell adaptation, Production Assets composition, and delivery publication.

## Authority chain

```text
approved Project Requirements revision
+ work/content.md
→ strict work/render-data.json
→ DESIGN-CONTRACT
→ exact Golden shell through TemplateAdapter
→ PRD core HTML
→ optional Asset Design projection in the same ordered reader plan and TemplateAdapter
→ atomic versioned HTML delivery
```

The renderer may represent accepted data. It may not invent project/resource/Voice meaning.

## Shared machine contracts

```text
intake.py         Project Requirements source/state
state.py          duplicate-safe YAML loading + diagnostics
paths.py          safe persisted paths
handoff.py        strict PRD Handoff state
acceptance.py     acceptance/SHA primitives
render_schema.py  strict render-data vocabulary
localization.py   English-only output language policy
assets.py         Production Assets Owner/Moment/Asset grammar
voice.py          Voice Requirements/Production grammar
lifecycle.py      Voice state vocabulary
topology.py       canonical Production Assets Owner topology
issues.py         structured validation issues
```

## Strict projection

`work/render-data.json` has one supported vocabulary and must bind both current approved Project Requirements bytes and exact current `content.md` bytes through:

```text
approved_requirement_sha256
canonical_content_sha256
```

Renderer behavior:

```text
validate strict projection
→ map already-resolved values to approved components
→ preserve semantic cardinality
→ escape/localize
→ render
```

No renderer path may recover historical aliases, infer missing meaning from another field/role, choose scoring/completion semantics, fill missing semantic content, or copy reference-project facts.
The required `overview.project_context` and `overview.main_experience` remain visible together in Game Concept; source document type and three original facts remain visible in Game Information. Preserve supplied context, objective, result, numbered stage descriptions and package action/response values. Do not infer a structured mechanic from free text, automatically remove repeated material, or migrate notes to guessed owners. Existing strict schema and category IDs/titles remain unchanged.
Retain the existing `document_scope`, `intended_use`, `main_systems` and
`gameplay_flow.next_destination` input fields and validation. They no longer
emit standalone reader blocks. Canonical content authors must ensure that
material meaning is visible in the existing owning sections before delivery;
the renderer must not invent or redistribute meaning. Actual shared policy
pages remain independently conditional and source-backed.

The same `developer.scoring` branch supports timed and untimed scoring.
`timer_start` and `timer_stop` are both omitted when timing is not
source-backed, or both provided with validated non-empty meaning when it is.
`telemetry_export` is likewise optional for both scored and completion-only
outcomes. The renderer displays only supplied optional values, never
manufactures a timed result, an export policy or placeholder labels.

### Optional technical tables

The existing Level Design, Developer and Global Development owners may
provide `technical_tables` as a list of objects requiring `title`,
`columns` and `rows`, with optional `filter_columns` and `collapsed`. Titles and column labels must be non-empty text
and unique within their respective scopes. Each table requires at least two
columns and one row; every row has exactly one non-empty text cell per
column. Use strings for exact values, including zero, signed coordinates,
units, and explicit source-backed exceptions. Existing English text objects
are also accepted. Missing fields, arbitrary markup objects, ragged rows,
and duplicate labels are invalid. An omitted or empty list adds no content.

Example (synthetic projection, not a project rule):

```json
{"technical_tables":[{"title":"Instance translation","columns":["Instance","X (blocks)","Z (blocks)"],"rows":[["Alpha","0","0"],["Beta","80","-16"]]}]}
```

Author the meaning in canonical content first; the renderer escapes and
displays the projection with the existing production-table grammar. The
same exact HTML reconstruction check covers the added tables. Focused
trace exposes role tables for comparison, not semantic verification.
The renderer never computes approved gameplay values or treats table
shape validation as complete configuration coverage.

`filter_columns` lists distinct zero-based column indices. Options come
only from supplied cell values and combine by exact text equality.
`collapsed` is a boolean (default false) for supporting technical data only.
Absent both fields, the existing table presentation is unchanged. No
filter invents a level, wave, instance, profile, or configuration.
The optional native disclosure starts open in the HTML for no-script use;
the scoped runtime closes it when available. All rows remain in the
document. The runtime is embedded once only when needed and verified
against the exact canonical script by HTML validation.

### Optional waypoint layouts

The same three role owners may provide `spatial_layouts`. Each layout
requires `title`, `coordinate_space`, `points` (unique stable `id`,
`label`, numeric `xyz`), and `routes` (unique `label`, ordered
`points` referencing those IDs; an empty route list is valid for
point-only layouts). Optional `translations` contains unique named
`instance` records and numeric `offset` XYZ triples. Example:

```json
{"spatial_layouts":[{"title":"Entry route","coordinate_space":"Reference instance; world XYZ, entity feet","points":[{"id":"entry","label":"Entry","xyz":[0,64,-16]},{"id":"exit","label":"Exit","xyz":[20,65,-16]}],"routes":[{"label":"Main route","points":["entry","exit"]}],"translations":[{"instance":"Beta","offset":[80,0,0]}]}]}
```

Numbers must be finite and within the safe integer range (absolute value at
most 2^53 − 1), excluding booleans; decimal coordinates are supported.
This is a projection limit, not a native world limit. Unknown references,
empty point sets, consecutive repeated route IDs and extra fields are
rejected. No point, route or translation is inferred.

One deterministic renderer projects X/Z with a common scale, preserves XYZ
values in the point table, and derives route and translation tables directly.
Apply only supplied translations; the visible baseline plus exact offsets
defines translated coordinates without storing duplicate canonical point
datasets. The renderer precomputes each selectable XYZ value using decimal
addition of the accepted numeric string representations. One coordinate
table switches display values; the source reference and offsets stay
available. Without script the complete reference and offsets are visible.
Print exposes the full reference dataset and restores the interactive
view afterward. Filtering technical tables does not change spatial routes.
Rotated/mirrored instances or different geometry require their own explicit
layout; do not represent them as translations. An empty/omitted layout
list adds nothing. Existing exact HTML reconstruction and role trace review
cover this projection. Semantic coverage and actual in-world navigation
remain independently unverified.

## Runtime template boundary

`template/golden-reference.html` remains the single tracked runtime template and regression example. The Document Design System owns shared visual decisions; no separate Golden promotion. Only `renderer/template_adapter.py` may mutate the temporary project-specific shell.

`production_assets_compositor.py` may compute/render Production Assets content, but shell mutation still goes through `TemplateAdapter`.

## PRD identity

Retained page IDs and Golden component families remain stable. A source-driven
page set contains Overview, at least one journey page, three role pages per
package, and zero to four justified shared pages after the packages.
An optional `journey-begins` retains `flow-start`; a package journey retains
`flow-<id>` even if first. No empty page/section or dangling navigation.

The existing `package.acceptance` list remains internal. Exact text already projected in a development requirement, completion or reset row is not repeated; unmatched legacy obligations remain as additional system requirements in that same table. The historic acceptance fragment targets the requirements table without a separate sidebar entry. Authoring and semantic review reconcile legacy clauses at their owning system; no semantic inference or QA proof.
Generated document ordinals are not workflow names.

## Production Assets composition

```text
accepted PRD Owner topology
+ optional work/asset-requirements.md
+ optional work/voice-requirements.md
+ optional work/voice-production.md
→ merge by Owner ID + Moment ID
→ deterministic Visual / Audio deliverable ordering (Moment ID kept on each item)
→ Asset Design pages within Production
```

Identity hierarchy:

```text
Owner ID → Moment ID → AST-... | VO-...
```

Display titles never perform machine joins.

The compositor embeds exact source bindings when present:

```text
asset-requirements-sha256
voice-requirements-sha256
voice-production-sha256
```

Preparation may present unresolved Voice selection as `Voice selection pending`. `voice_delivery_ready` must not publish unresolved cast selection/profile.

Non-Voice production briefs retain the existing single-line representation.
Explicit indented detail bullets parsed by the asset owner render as an
escaped list in the same brief block. Preserve authored ordering and text;
do not infer component labels, quantities or variants, or alter literal
Content and Voice projection. No new page, navigation group, or count widget
is introduced.

Production Assets CSS/JavaScript live under `renderer/static/` and are inlined during rendering.

## One project HTML

`output/v<document.version>/prd.html` remains the single human-facing project document. The approved visual navigation shows Overview, Gameplay Flow, and Production (Map Design / Asset Design / Game Development). Page order and sidebar use the same ReaderPage plan. A single continuous digital reader has one domain heading per transition, no page header/footer or logical page numbers, and no separate print deliverable.

Asset Design may not rewrite accepted PRD-core meaning/page identity; logical footer positions may change when optional pages are present. Exact validation compares the entire ordered page and navigation projection and inlined reader resources.

## Versioned delivery

```bash
python document/tools/prd.py --production build workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production deliver workspace/projects/<project-id>/design/prd --preview  # or final deliver after acceptance
```

produces one deliverable:

```text
output/v<version>/prd.html
```

Build stages and publishes this single HTML. Deliver releases its path only
after the relevant validator passes. The HTML is the reader-facing artifact,
not independent acceptance evidence. The existing internal source, render
projection and acceptance remain authoritative. AI uses existing HTML page
anchors, package/role identity and relevant shared sections; within the workspace
it may read the current canonical sources directly. No generated Markdown,
index or output README is required. Voice production details retain the
applicable Type, Necessity and Channel in the existing resource card.

Publication uses the existing shared single-file delivery owner and a
same-filesystem atomic replacement of the current HTML after successful
staging. Identical bytes skip replacement; successful replacement requires
exact byte readback. A failure before replacement leaves the previous HTML
intact; a readback failure after replacement is detected, not rolled back.
Existing unrelated files, older versions and historical sidecars are not
deleted or used as current delivery authority. See [shared document delivery
and versioning](../../../../docs/system/project-lifecycle.md#shared-document-delivery-and-versioning).

## English-only documents

Only English output is supported (`document.languages: ["en"]` or omission). Source briefs can be written in Indonesian or another language, but accepted meaning is authored in English before rendering. The renderer does not perform implicit translation, emit EN/ID controls or hide technical requirements behind language modes.

## Freshness

Generated HTML binds exact Render Data bytes and, when present, exact Production Assets and Voice source bytes. PRD Handoff authorizes exact PRD + Production Assets bytes. Voice Delivery authorizes exact Voice Production bytes.

## Economy

```text
approved meaning
→ one strict projection
→ one deterministic full-file render
→ optional Production Assets composition
→ one atomic HTML publish
```

The default build reads Render Data once, derives its SHA from those exact bytes,
and uses that projection for metadata, strict validation, core rendering and
optional Production Assets composition. Golden adaptation stays in memory;
there is no persisted cache or alternate template. Independent invocations
read and validate current source again.

A full deterministic build stages the HTML and compares its bytes with
the existing versioned HTML before replacing it. No auxiliary context or
index generation, navigation reconstruction or duplicated status projection
is needed. This is not a cache or a shortcut around validation.

For an approved requirement revision, reconcile canonical meaning first.
Update only affected semantic fields in the existing
`work/render-data.json` projection, preserving unrelated stable IDs,
packages, result modes and content. Refresh the two existing SHA bindings
only after Project Requirements approval and current canonical content;
then invoke the single HTML build once. Derived `prd.html` is never hand-edited.
Rerendering never authenticates a new PRD Handoff.

Do not add page caches, partial renderers, generic registries, compatibility aliases, a second default HTML, or alternate workflow naming layers without a concrete defect.
