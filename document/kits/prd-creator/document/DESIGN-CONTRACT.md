# PRD Design & Golden Contract

This file owns **how accepted PRD-core meaning is presented**. Semantic completeness is owned by [CONTENT-CONTRACT.md](CONTENT-CONTRACT.md).

For cross-document presentation maintenance, use the [Document Design System](../../../../docs/system/document-design-system.md). The approved PRD Golden and this contract remain authoritative for PRD-specific layout, components and interaction; shared standards do not authorize a visual change.

## Core separation

```text
CONTENT-CONTRACT.md
→ what must be communicated

DESIGN-CONTRACT.md
→ where/how that meaning is presented
```

The approved Golden Reference remains the canonical design reference, but **reference-project cardinality is not automatically semantic truth for every project**.

## Golden artifact identity

The repository retains one canonical Golden artifact:

```text
template/golden-reference.html
```

It is both approved design evidence and the default runtime source. Current approved Git blob remains:

```text
44778ec63e9a7d5c8210e0cfcc85eccf0119d228
```

Do not clean, reconstruct, normalize, or replace those bytes merely to make implementation easier. A separate checked-in runtime-template alias is intentionally not maintained.

The renderer may prepare a temporary project-specific runtime copy through `TemplateAdapter`; that temporary representation never becomes a second Golden authority.

The Golden example remains evidence for visual language and component behavior. Its project facts never become another project's facts.

## Single desktop format

Deliver one English HTML PRD using the approved Golden. The sole visual
design and acceptance target is a desktop Full HD viewport (1920 × 1080
CSS pixels at 100% scale). This is a viewing target, not a fixed-height
canvas or a paper page. Content flows vertically; use the existing
comfortable reading width, typography and scrollable technical tables.
Do not produce alternate device layouts, print/PDF formats or browser
matrices as routine deliverables or acceptance requirements.
Retain existing responsive and print behavior as incidental compatibility;
only a separately requested defect or format needs additional review.
Semantic completeness and mechanical validation remain unchanged.

## Golden design evolution

The existing approved Golden remains the only design authority until an explicitly requested redesign or a browser-proven design-system defect justifies changing it. Do not create a second template, visual profile, experimental Golden branch, or per-project design system.

### Entry boundary

A Golden/design-system change is justified only when one of these is true:

```text
user explicitly requests a visual/design-system change
→ Development

actual browser evidence shows the approved component/page family cannot present valid meaning acceptably
→ Development
```

Ordinary project-specific density, wording, or content variation does not by itself justify redesign. First use the current component family, adaptive cardinality, wording/grouping, and natural wrapping behavior.

### Efficient design loop

Use the smallest visual surface that can settle the design decision:

```text
current approved Golden
→ define exact visual problem + affected component/page family
→ edit the smallest design/runtime owner needed for a temporary prototype
→ render one representative/high-risk page
→ user visual review when subjective style/taste changes
→ revise the same bounded prototype if needed
→ approval
→ apply the coherent canonical Golden/design/renderer/test change
→ post-approval regression proportional to design reach
→ STOP
```

Do not regenerate or manually inspect the whole document on every visual iteration. Use the single Full HD desktop target for the affected representative content.

Exploration output is temporary evidence only. It does not become a tracked alternate template or project authority. The current approved Golden remains canonical until the replacement direction is approved and the canonical change is sufficiently proven.

### Visual approval boundary

User review is required when the change alters subjective design choices such as hierarchy, spacing language, visual density, typography feel, component appearance, or interaction presentation. This approval applies to the design-system change, not to every downstream PRD that reuses the approved Golden.

No extra approval is needed for a behavior-preserving technical repair when the intended approved visual result is already unambiguous and browser evidence can prove it.

### Post-approval proof economy

After visual approval, proof scales with the actual reach of the design change:

| Change reach | Required browser/design proof before claiming the design change complete |
|---|---|
| one local component or one page family | affected representative page(s) at Full HD + relevant short/long/dense content case |
| shared component used by several page families | representative affected page families at Full HD |
| shared typography, spacing tokens, sidebar, global CSS, shell, navigation, theme/language/runtime behavior | representative cross-family pages at Full HD |
| canonical Golden shell/JS/global composition change | Golden regression + representative cross-family Full HD review + repository/integration proof required by the changed contract |

The number of representative pages follows the changed component reach, not the number of devices. Do not infer full-document visual proof from one screenshot.

When the canonical Golden itself changes, update the Golden artifact, this design contract when its grammar changes, affected renderer/runtime owners, and required tests as one coherent logical change. Do not promote a new Golden while tests or docs still describe the old approved grammar.

## Fixed design system

The following remain stable unless explicitly redesigned:

- PRD-core component families, with page presence and reading order driven by source-backed content;
- section/page naming for 01 Overview, 02 Gameplay Flow and 03 Development;
- stable retained page IDs and navigation-group names (with optional pages and an in-page QA link);
- page header/footer, typography, spacing and interaction language;
- Overview fact component and its three named semantic facts;
- Gameplay Overview's three context-card roles;
- Gameplay Information's six named rows;
- Build Requirements and Development Requirements table column meanings;
- Terms Used placement;
- Golden component families and DOM vocabulary used by CSS/runtime;
- one Gameplay Overview / Level Design / Developer set per gameplay package.

For `N` gameplay packages, `F` source-justified journey pages and `G` genuinely shared pages, the core contains `1 + F + 3N + G` pages (`F >= 1`, `0 <= G <= 4`). The former fixed `6 + 4N` arrangement remains a valid legacy input, not a required content count. Retained page IDs remain stable.

## Adaptive design surfaces

The following use the Golden **component family** but their item count follows approved project meaning:

- Complete Gameplay Journey cards: package/journey driven;
- Gameplay Flow story sections/paragraphs: data-driven;
- Global Development Flow cards: data-driven;
- Global Important Development Notes: data-driven;
- package Gameplay Flow steps: data-driven;
- Level Design Flow cards: data-driven;
- Important Build Notes: data-driven;
- Developer Flow cards: data-driven;
- Important Development Notes: data-driven;
- requirement groups/rows: data-driven;
- glossary entries: data-driven, with one owner per term in the applicable phase. Package journey and role pages reuse package terms; shared/global pages must not conflict on a shared glossary key. `flow` and `system` are reserved phase IDs.

A generated PRD may therefore contain three, five, six, seven, or another justified count inside the same approved surface.

### No sample-count coercion

Do not:

- invent filler stages merely to reach four/five items;
- merge distinct semantic rules merely to reduce to four/five items;
- reject otherwise valid project meaning because its natural sequence count differs from AFTERSHOCK;
- treat exact article counts in the Golden artifact as universal project requirements.

The exact counts in `tests/test_prd_golden_reference.py` prove what the retained reference artifact contains. They are **reference evidence**, not universal authoring cardinality.

## Visible page composition

### 01 Overview

Order remains:

```text
page header
→ eyebrow / project type
→ project title
→ specification subtitle
→ project-context lead
→ Main Experience (source-backed player-facing purpose)
→ Session Model / Target Playtime / Game Structure
→ Complete Gameplay Journey
→ Document Scope / Intended Use
→ Global Gameplay Direction only when substantive source-backed items exist
→ page footer
```

Main Experience uses the existing context-block family; Document Scope and
Intended Use use existing concise context cards. They expose already-required
Overview content rather than creating additional gameplay rules or a second
document. When `overview.main_systems` is empty, omit the heading and list,
not the actual core experience or approved constraints. No extra
document-control/status/acceptance panels are added by default.

### 02 Gameplay Flow

Order remains:

```text
page header
→ title / eyebrow / intro
→ chronological story-flow sections
→ transition
→ Terms Used when present
→ page footer
```

Story-flow section count is adaptive. The optional `journey-begins` introduction retains `flow-start`; any package journey retains `flow-<package-id>` even if it is first. A consolidated journey page is valid for a simple project. The title `The Journey Begins` is no longer mandatory.

### 03 Shared / Global Development (conditional)

Source-justified categories may appear in this order:

1. Development Overview — cross-package topology and handoff.
2. Game System — truly shared gameplay policies.
3. Data and Reset — shared state, persistence and reset invariants.
4. Gameplay Development — integration and cross-package interfaces.

Do not generate global pages or filler rows when no applicable approved policy
requires them. A retained page uses its stable Golden ID and the relevant
existing Overview, Flow, Requirements and Notes components. Empty subsections
are omitted; a single global page needs no tab strip.

Development Requirements columns stay:
`No. | Setup | Development Requirements | System Result`

### Gameplay Overview

Order remains:

```text
package title + subtitle
→ Gameplay Overview / Level Design / Developer tabs
→ Gameplay Context / Main Objective / Result
→ Gameplay Information
→ Gameplay Flow
→ Terms Used when present
```

Gameplay Information rows remain:

```text
Game Purpose
Gameplay Time
Starting Condition
End Condition
Fail Condition
Scoring Criteria
```

Gameplay Flow item count is adaptive.

### Level Design

Order remains:

```text
package title + subtitle
→ package tabs
→ Level Design Overview
→ Design Flow
→ Build Requirements
→ Important Build Notes when applicable
```

The approved Golden sample has no dedicated role-specific glossary here. The current generated reader retains the existing collapsed package Terms Used block for direct role access when package terms exist; it reuses the same package definitions, not a separate Level Design glossary.

Build Requirements columns remain:

```text
No. | Object | Area Size | Build and Visual Requirements | Gameplay Function
```

Design Flow has source-driven steps. Important Build Notes are optional: when no substantive notes exist, omit both the heading and grid instead of leaving an empty section or inventing filler.

### Developer

Order remains:

```text
package title + subtitle
→ package tabs
→ Developer Overview
→ Development Flow
→ Development Requirements
→ Important Development Notes when applicable
→ Expected Outcomes / Acceptance in the same Developer page
```

The approved Golden sample has no dedicated role-specific glossary here. The current generated reader retains the existing collapsed package Terms Used block for direct role access when package terms exist; it reuses the same package definitions, not a separate Developer glossary.

Development Requirements columns remain:

```text
No. | Setup | Development Requirements | Gameplay Function
```

Development Flow has source-driven steps. Important Development Notes are optional: when no substantive notes exist, omit both the heading and grid. Expected Outcomes remain present from the existing package acceptance list.

The Developer scoring/completion component family is universal, but its
subcontent reflects the actual approved result rules: timer start/stop appear
as a pair only for timed scoring; Telemetry / Export appears only when the
source establishes its behavior or an explicit exclusion. Core result,
duplicate prevention, player-facing feedback and applicable reset remain
visible. Do not show empty timer/export labels or add a separate document
for different game scenarios.

### Package Expected Outcomes / Acceptance

Display the existing source-backed `package.acceptance` list on the owning
Developer page, with a native `#dev-<package-id>-acceptance` QA anchor.
This is not a new page, source of meaning, or evidence of completed testing.

## Optional technical data tables

For approved comparable configurations that cannot be read efficiently as
ordinary requirement rows, reuse the existing production-table and section
heading families within the owning Level Design, Developer or Global
Development page. Place named tables after that page's requirements and
before notes. Keep the original requirement columns and page order unchanged.
Use actual parameter labels and units, a caption, scoped column headers,
and the existing scroll wrapper. One table represents one coherent comparison
or dataset. Display only supplied cells; do not infer missing values. Omit
the surface when no tables are supplied. Optional contextual filtering and
technical disclosure follow the bounded rules below; no new style tokens,
navigation groups, reader mode or additional pages are introduced.

## Optional waypoint layouts

An approved coordinate-backed layout may use the existing role page's
section heading, context block and production tables, with a functional
top-down X/Z SVG schematic before the exact point and ordered route tables.
All three use the same supplied points. X+ points right and Z+ down;
source-facing names stay in point and route labels. Keep the coordinate
space explicit. Group nearby display labels without moving the plotted
points; all exact XYZ records remain available. Lines and arrows represent
only declared waypoint sequences, not walkable geometry. Where segments
overlap or are too short to distinguish, the ordered table remains definitive.
An optional translation table supplies explicit per-instance XYZ offsets,
not duplicated diagrams or inferred orientation. Do not introduce a map
skin, assumed structure footprint, terrain, route, clearance, or default
coordinate. This is a functional projection, not a new Golden shell or
reader mode. Visual acceptance remains subject to browser review.

## Contextual technical details

Use optional column filters only for a genuinely dense, source-backed table
with meaningful selection dimensions (for example level, player profile,
wave or arena). Initially show all rows. Filters combine within that table
only and never change requirements, other tables, route activation or source
data. An empty selection result is explicit. Optional collapsed technical
tables reuse the existing Terms Used disclosure appearance, not its glossary
identity. Keep essential rules, exclusions, outcomes and summary quantities
outside closed details. Do not use disclosure for ordinary prose or small
tables.

A translated waypoint layout shows a single schematic, reference point
table, ordered routes and explicit offsets. Keep a compact marker key
with every point label and stable point ID visible next to the schematic,
outside the coordinate disclosure. Group the key by the actual display
marker; do not repeat XYZ values there. Point-only or untranslated layouts
with an already visible point table do not need a duplicate key. Its coordinate disclosure
allows selection of a named supplied instance; selected XYZ values are
derived by adding the exact offsets. Route geometry and identity do not
change under translation. Without the enhancement, all table rows and
reference coordinates plus offsets remain visible. Print resets filters,
uses reference coordinates, expands technical disclosures and retains
the offset table; restore the user's temporary view afterward. No global
reader settings, new page families or inferred selection semantics.

## Stable DOM/navigation vocabulary

Preserve the current Golden runtime vocabulary needed by the existing CSS/JS and validators, including:

```text
flow-start
development-overview
shared-systems
shared-data-reset
phase-development
phase-navigation
phase-nav-item
phase-nav-main
phase-page-list
phase-page-link professional-nav-item
phase-context-grid
quarry-development-flow
quarry-design-flow
quarry-dev-table
quarry-overview-table
quarry-build-table
quarry-development-table
quarry-sequence
quarry-note-grid
quarry-score-summary
```

Adaptive cardinality changes the number of children inside these components, not their semantic identity.

## Runtime projection allowance

The renderer may make only bounded project-specific runtime changes required for deterministic projection, including:

- remove sample identity metadata in generated output;
- namespace localStorage keys;
- bind project title/description/version metadata, including the PRD revision in the existing generated sidebar brand metadata (separate from map release identity);
- replace navigation and document main content;
- replace glossary data;
- bind source/render freshness metadata;
- render data-driven item counts inside the approved component families.

This does not authorize arbitrary new visual component types.

## Reader-first navigation and responsive journey

Generated navigation retains Overview, grouped Gameplay Flow and grouped Development, but shows package Gameplay / Level Design / Developer before optional shared categories. The QA subsection link must not compete with page-level `aria-current` tracking. Absent pages create no empty menu items or dangling anchors; all content remains in one reader, not another display mode.

Complete Gameplay Journey has adaptive child cardinality. Render data may supply a bounded CSS custom property for desktop track count and a count marker; the Golden CSS must determine actual responsive grid tracks. Never inline grid-template-columns, which defeats media rules.

The former Overview / Full Detail switch is removed. Previously stored view-mode preferences cannot hide technical pages; readers navigate to Overview using the sidebar when a summary is needed.

## Reading quality and accessible table semantics

A generated document is a readable technical specification, not a control dashboard. Screen reading uses a comfortable 16px base, long narrative lines around 72ch, and legible table/body text with clear headings. Small uppercase labels are secondary; material rules, quantities, negations and results must remain readable without zooming. Print layout retains its separately tuned A4 typography.

Overview uses semantic h1 → h2 headings for Complete Gameplay Journey and, only when substantive global direction exists, Global Gameplay Direction. An omitted optional section is not a heading failure; if rendered, its heading must be h2. The existing Golden families and project data are unchanged.

All generated Development, Gameplay Information, Build and Scoring/Completion tables keep their current columns and row content. Provide a concise English non-visual caption and explicit scope="col" for column headers; the two-column Gameplay Information key/value table instead uses scope="row" on each label. Browser verification must require applicable direct table headers, inspect all generated Gameplay Information rows under the current table classes, and reject missing row-header coverage rather than accepting an empty selector. Check all present Build and Development tables for visibility and usable horizontal scrolling. A single desktop Build screenshot represents the table with the most rows; it is not visual evidence for every table. These checks support screen readers without adding visible badges, buttons or repeated copy. Preserve horizontal scrolling *inside* wide tables where truly needed on narrow screens rather than shrinking text to fit.

New global visual controls are not part of this change. Minimize clutter by improving existing reading surfaces, not inventing reader settings, new schemas or layout profiles. For contextual technical disclosures, check whole-document horizontal overflow with the panels open as well as closed at the Full HD target; wide data may scroll within its own table wrapper, not widen the page.

## Mobile keyboard navigation

The existing mobile document sidebar must be inert and excluded from keyboard focus when closed, not merely translated off-screen or marked aria-hidden. Opening it moves focus to the first document-navigation link; Escape or dismissal restores focus to the visible Menu control when focus was within the drawer. Desktop navigation remains fully operable, and the document/page IDs and visible controls remain unchanged.

This is a bounded accessibility repair, not a second navigation system, new control, or layout profile. Keep this existing compatibility behavior; mobile-specific review is only needed for an explicitly requested mobile defect.

## Clean Reader controls

The approved reader has one complete view. No theme, reader-mode or language switch appears in the Golden shell. Navigation, contextual package tabs and the desktop sidebar-collapse/mobile Menu actions remain because they provide access to document content. Every future generated document is English-only, regardless of the source brief language.

Removing controls must never remove, reorder or hide Gameplay, Level Design, Developer, Scoring or Production Assets meaning. TemplateAdapter retains active sidebar state only; generated pages contain English text without Indonesian metadata or runtime language switching.

## English-only output

Future PRD, Production Assets and other human-facing delivery text must be authored in professional English. Original briefs may be in Indonesian or another language, but approved project meaning must be resolved into English upstream of rendering. The renderer does not invent translations. `document.languages` accepts only `["en"]` or omission (English by default).

Generated HTML has no language selector and no alternate-language attributes in rendered document content. Historical approved outputs are not rewritten. The phase-aware glossary remains available using English terms and definitions.

## Desktop-first reading refinement

Full HD desktop is the sole standard preview and visual review target. Existing responsive safeguards stay intact without separate acceptance requirements. Initial Overview navigation shows only two collapsed group headings. Entering another document family opens its active navigation group and closes unrelated groups; manually expanded groups are not forcibly reset on every scroll event.

Desktop sidebar links, package labels and wide requirement tables use readable text and preserve keyboard focus indicators. Glossary inline buttons appear only on the first use of each stable term per document sheet; later occurrences remain ordinary text, with complete definitions still available in the existing Terms Used area.

Production Assets Copy reports "Copied" only on confirmed clipboard success. If both the modern API and legacy fallback fail, it visibly says "Copy failed" and returns to the original label; copied source bytes are never changed. No new toolbar, mode, search, export or document-schema feature is introduced.

## Desktop reading versus A4 print framing

Desktop screen reading is content-driven, not forced into A4-height sheets. Retain each section's modest page header for orientation but hide repeated printer-style footers on screen. Do not hide footers in print media; A4 page size, accepted page order, page IDs, source values and existing table columns remain unchanged.

Requirement group rows use a scoped row header for their existing group title. Visual grouping remains quiet and readable, while desktop row hover may aid tracking across multi-column tables. This is a presentation/semantic correction, not an added requirement field or an alternate card layout. Retain the existing behavior where only the current gameplay package exposes its role navigation; do not add another expansion engine.

## Reader-facing density and spatial graphics

For content-only readability work, preserve the existing Golden HTML, CSS,
labels, layout, navigation, typography, table grammar and component behavior.
Apply the [existing component writing guidance](CONTENT-CONTRACT.md#use-the-existing-golden-components-well)
upstream; do not create a visual alternative or new disclosure control to
solve wording, grouping or unnecessary repetition.

For source-backed dense level/placement information, prioritize the actual
reader's task: understand the objective, progression, entity types, quantities
and location before implementation-only details. Keep the approved Golden
page families and controls; this is composition guidance, not authorization
for a new component, dashboard, mode or schema.

- Use one concise entity distribution representation instead of repeating
  roster, composition and area totals in separate cards. Use the clearest
  supported diagram when location matters. Include a compact legend naming
  every symbol; distinguish categories by shape and tier labels as well as
  color when applicable. For example square melee / circle ranged and Roman
  numerals can distinguish approved tiers without relying on color alone.
- Maintain one explicit viewpoint and directional zone labels. Use actual
  source imagery or calibrated geometry where available; label a schematic
  as schematic. Do not draw invented obstacles or reposition markers merely
  for appearance. Group nearby same-type markers only within the appropriate
  local zone; show counts and retain exact individual positions in the
  technical representation. Never obscure the objective, zone labels or
  markers with overlapping symbols; use space, grouping or an existing
  detail surface instead of shrinking type.
- Put technical coordinate/ID tables in the existing Developer responsibility
  or an approved contextual disclosure where available. If a disclosure is
  approved, default it closed and keep it closed when changing level/profile
  unless the reader explicitly opens it. Keep one arena/profile context per
  coordinate table; do not stack repeated instance coordinates in every row.
  Preserve a readable, machine-accessible canonical projection even when
  technical detail is not immediately displayed. No new global reader mode.
- Keep vital rules, exclusions, timers, outcomes, quantities and scoring
  explanations visible in their semantic owner; progressive disclosure is
  not permission to conceal material gameplay. Use simple consistent labels,
  compact tables, restrained visual hierarchy and whitespace rather than
  decorative cards, redundant headings or unexplained abbreviations.

## Visual quality rule

Adaptive cardinality does not mean unlimited density. If a surface becomes unreadable:

1. confirm the semantic items are genuinely distinct;
2. improve wording/grouping without deleting meaning;
3. use the existing component's natural wrapping/row behavior;
4. collect actual browser evidence;
5. change the design system only when browser evidence proves a real presentation defect.

Do not solve visual pressure by deleting semantic rules.

## Proof

Two independent questions remain:

```text
Semantic proof
→ does current project meaning satisfy CONTENT-CONTRACT.md?

Design proof
→ is that meaning projected into the approved component/page grammar here?
```

Browser-level claims require actual rendered/browser evidence. Static tests prove structure and projection behavior only. Golden evolution additionally follows the bounded prototype → approval → proportional post-approval proof contract above.
