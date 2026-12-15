# PRD Presentation Contract

This file owns **how accepted PRD-core meaning is presented**. Semantic completeness is owned by [CONTENT-CONTRACT.md](CONTENT-CONTRACT.md).

The [Document Design System](../../../../docs/system/document-design-system.md) is the sole visual authority. This contract owns PRD-specific page, component and semantic placement. Shared visual decisions apply here without a second approval; source-write authority and actual evidence remain required.

## Core separation

```text
CONTENT-CONTRACT.md
→ what must be communicated

DESIGN-CONTRACT.md
→ where/how that meaning is presented
```

The retained reference project demonstrates component behavior, not project facts or required cardinality.

## Runtime template and regression reference

Use the existing `template/golden-reference.html` as the single runtime template and structural regression example. Do not create an alternate runtime/template or reconstruct the shell. The historical approved blob `44778ec63e9a7d5c8210e0cfcc85eccf0119d228` remains available in Git history; it is not a permanent style lock. Keep stable page/component/DOM contracts, material detail and reference sample content. TemplateAdapter remains the only project-specific projection boundary.

## Single desktop format

Deliver one English HTML PRD. Full HD (1920 × 1080 CSS pixels at 100% scale) is the representative desktop review target, not a fixed-height canvas. Use a single continuous digital reader with responsive compatibility; no separate print variant, logical page footer or numbering. Preserve semantic completeness and mechanical validation.

## Shared design changes

Use the Document Design System change process once. An explicit user visual decision plus authorized source scope permits coherent source integration across affected readers. Compare representative affected pages, including dense roles, Production Assets and Technical Report for shared theme/shell changes, when actual browser verification is permitted. No separate Golden approval or promotion; no visual PASS from source review or authored assertions. Existing project semantic, material conservation, handoff, asset and proof gates remain unchanged. Do not add new layouts, controls or templates outside the authorized change.

## Approved reader organization — integration target

Use the [responsibility-oriented content hierarchy](CONTENT-CONTRACT.md#approved-responsibility-oriented-organization)
as the approved target, with existing reader components and one runtime
template. The [Document Design System checkpoint](../../../../docs/system/document-design-system.md#approved-game-design-responsibility-oriented-hierarchy--2026-12-15)
owns the presentation delta and current integration status. This design
supersedes the prior package-first and jobdesk-numbering direction for
Game Design only. Preserve source IDs, meaningful content and links;
determine grouping from approved source, never heading-name similarity.
The current reader implements the responsibility-ordered page plan; fine-grained content and visual calibration remain pending.

## Fixed design system — current renderer compatibility

The following component constraints remain after the responsibility-oriented page-plan integration:

- PRD-core component families, with page presence and reading order driven by source-backed content;
- section/page naming for 01 Overview, 02 Gameplay Flow and 03 Production (Map Design / Asset Design / Game Development);
- stable retained page IDs and navigation-group names (with optional pages and an in-page QA link);
- page header/footer, typography, spacing and interaction language;
- Overview fact component and its three named semantic facts;
- Gameplay Overview's three context-card roles;
- Gameplay Information's source-backed named rows;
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

Order:

```text
document identity
→ 01. Overview
→ custom specification subtitle (only if meaningful)
→ Game Concept
→ Game Information (Game Type, Session Model, Target Playtime, Game Structure)
→ Gameplay Journey
```

Game Concept presents the existing project context and main experience together.
Keep all substantive meaning; authors remove redundant prose at the source.
Game Type uses the existing document type, not a newly inferred gameplay category.
The screen journey uses the existing numbered items in vertical reading order.
Do not render separate Document Scope, Intended Use or Global Gameplay Direction
blocks. Keep material scope and rules in their owning content as before.

### 02 Gameplay Flow

Use the existing flow title, applicable source context and numbered story stages.
Use short source-authored action and game-response descriptions when meaningful,
and describe alternative conditions at the owning stage. No renderer inference,
mandatory two-field schema, or separate Transition/Next panel. Preserve the
final destination in the final beat when material and retain the source field
for review. Terms Used remains optional. Stable flow IDs and adaptive stage
counts are unchanged.

### 03 Production / C. Shared / Global Development (conditional)

Source-justified categories may appear in this order:

1. Development Overview — cross-package topology and handoff.
2. Game System — truly shared gameplay policies.
3. Data and Reset — shared state, persistence and reset invariants.
4. Gameplay Development — integration and cross-package interfaces.

Do not generate global pages or filler rows when no applicable approved policy
requires them. Keep existing category IDs, titles and navigation compatibility;
use the actual named shared systems in the existing requirement group headings,
not an inferred new taxonomy. A retained page uses its existing Overview,
System Flow, Requirements and Notes components. Empty subsections
are omitted; a single global page needs no tab strip.

Development Requirements columns:
`Setup | Development Requirements | System Result`

### Gameplay Overview

Order remains:

```text
package title + subtitle
→ Objective (existing objective and gameplay context)
→ Gameplay Information (including actual result)
→ Player Flow (explicit Player Action and Game Response)
→ Terms Used when present
```

Gameplay Information rows remain:

```text
Game Purpose
Gameplay Time
Starting Condition
End Condition
Fail Condition
Scoring Criteria / Completion Criteria
Result
```

Keep the existing Player Flow while it conveys distinct package-level behavior.
Author its entries by recognizable action/mechanic, with explicit action and
response; remove repetition in canonical content only after material review.
Do not relabel chronological steps as independent mechanics or infer a new
Gameplay Mechanics data model.

### Level Design

Order remains:

```text
package title + subtitle
→ Design Overview
→ Level Design Flow
→ Spatial Layout when supplied
→ Build Requirements
→ Technical Tables when supplied
→ Important Build Notes when applicable
```

The approved Golden sample has no dedicated role-specific glossary here. The current generated reader retains the existing collapsed package Terms Used block for direct role access when package terms exist; it reuses the same package definitions, not a separate Level Design glossary.

Build Requirements columns remain:

```text
Object | Area Size | Build and Visual Requirements | Gameplay Function
```

Design Flow has source-driven steps. Important Build Notes are optional: when no substantive notes exist, omit both the heading and grid instead of leaving an empty section or inventing filler.

### Developer

Order remains:

```text
package title + subtitle
→ System Overview
→ System Flow
→ Development Requirements
→ Spatial Layout / Technical Tables when supplied
→ Important Development Notes and Terms Used when applicable
```

The approved Golden sample has no dedicated role-specific glossary here. The current generated reader retains the existing collapsed package Terms Used block for direct role access when package terms exist; it reuses the same package definitions, not a separate Developer glossary.

Development Requirements columns remain:

```text
Setup | Development Requirements | System Result
```

Development Flow has source-driven steps. Important Development Notes are optional: when no substantive notes exist, omit both the heading and grid. Local System Result cells preserve the result of each system requirement. Package acceptance is internal; each direct rule belongs in its owning development requirement.

The Developer scoring/completion component family is universal, but its
subcontent reflects the actual approved result rules: timer start/stop appear
as a pair only for timed scoring; Telemetry / Export appears only when the
source establishes its behavior or an explicit exclusion. Core result,
duplicate prevention, player-facing feedback and applicable reset remain
visible. Do not show empty timer/export labels or add a separate document
for different game scenarios.

### System behavior and internal acceptance

Use direct declarative requirements in the owning Game Development system
row. Keep exact canonical acceptance clauses in the source for trace and
review; do not show a separate Expected Outcomes heading or navigation item.
An exact occurrence in the existing development requirements, completion or
reset table satisfies the display obligation. Legacy unmatched clauses
remain in the same table as additional system requirements until reviewed
and reconciled, never silently removed or rewritten. Retain the internal
`#dev-<package-id>-acceptance` fragment at the requirements table.

## Optional technical data tables

For approved comparable configurations that cannot be read efficiently as
ordinary requirement rows, reuse the existing production-table and section
heading families within the owning Level Design, Developer or Global
Development page. Place named tables after that page's requirements and
before notes. Keep the semantic requirement columns and stable page IDs.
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

Generated navigation shows Overview, grouped Gameplay Flow (narrative and rules in journey order), and grouped Production (Map Design, optional Asset Design, Game Development). Shared systems follow local development pages. Each page has one direct sidebar destination. The QA subsection link must not compete with page-level `aria-current` tracking. Absent pages create no empty menu items or dangling anchors; all content remains in one reader, not another display mode.

Complete Gameplay Journey has adaptive child cardinality. Render data may supply a bounded CSS custom property for desktop track count and a count marker; the Golden CSS must determine actual responsive grid tracks. Never inline grid-template-columns, which defeats media rules.

The former Overview / Full Detail switch is removed. Previously stored view-mode preferences cannot hide technical pages; readers navigate to Overview using the sidebar when a summary is needed.

## Reading quality and accessible table semantics

A generated document is a readable technical specification, not a control dashboard. Screen reading uses a comfortable 16px base, long narrative lines around 72ch, and legible table/body text with clear headings. Small uppercase labels are secondary; material rules, quantities, negations and results must remain readable without zooming. Print layout retains its separately tuned A4 typography.

Overview uses semantic h1 → h2 (Overview) → h3 (Game Concept, Game Information, Gameplay Journey) headings. The separate Global Gameplay Direction block is not rendered. Keep the historical Golden sample, stable component families and project data unchanged.

Generated Development and Build tables retain all source content but omit the redundant generated ordinal column. Explicit source `code` values remain with their named row; group headings span the full table, and child objects are visually indented. Gameplay Information and Scoring/Completion retain their semantic columns and values. Provide a concise English non-visual caption and explicit scope="col" for column headers; the two-column Gameplay Information key/value table instead uses scope="row" on each label. Browser verification must require applicable direct table headers, inspect all generated Gameplay Information rows under the current table classes, and reject missing row-header coverage rather than accepting an empty selector. Check all present Build and Development tables for visibility and usable horizontal scrolling. A single desktop Build screenshot represents the table with the most rows; it is not visual evidence for every table. These checks support screen readers without adding visible badges, buttons or repeated copy. Preserve horizontal scrolling *inside* wide tables where truly needed on narrow screens rather than shrinking text to fit.

New global visual controls are not part of this change. Minimize clutter by improving existing reading surfaces, not inventing reader settings, new schemas or layout profiles. For contextual technical disclosures, check whole-document horizontal overflow with the panels open as well as closed at the Full HD target; wide data may scroll within its own table wrapper, not widen the page.

## Mobile keyboard navigation

The existing mobile document sidebar must be inert and excluded from keyboard focus when closed, not merely translated off-screen or marked aria-hidden. Opening it moves focus to the first document-navigation link; Escape or dismissal restores focus to the visible Menu control when focus was within the drawer. Desktop navigation remains fully operable, and the document/page IDs and visible controls remain unchanged.

This is a bounded accessibility repair, not a second navigation system, new control, or layout profile. Keep this existing compatibility behavior; mobile-specific review is only needed for an explicitly requested mobile defect.

## Clean Reader controls

The approved reader has one complete view. No theme, reader-mode or language switch appears in the Golden shell. Direct sidebar navigation and the mobile Menu action remain; repeated package tabs are retired in the Game Design reader. Desktop sidebar is fixed open at 252px; no Collapse Contents control or compact state. The shared vertical document identity and compact 28px map title supersede the oversized cover and horizontal brand mark. Every future generated document is English-only, regardless of the source brief language.

Removing controls must never remove or hide Gameplay, Map Design, Game Development, Scoring or Asset Design meaning. TemplateAdapter retains the existing section/navigation binding only; generated pages contain English text without Indonesian metadata or runtime language switching.

## English-only output

Future PRD, Production Assets and other human-facing delivery text must be authored in professional English. Original briefs may be in Indonesian or another language, but approved project meaning must be resolved into English upstream of rendering. The renderer does not invent translations. `document.languages` accepts only `["en"]` or omission (English by default).

Generated HTML has no language selector and no alternate-language attributes in rendered document content. Historical approved outputs are not rewritten. The phase-aware glossary remains available using English terms and definitions.

## Desktop-first reading refinement

Full HD desktop is the sole standard preview and visual review target. Existing responsive safeguards stay intact without separate acceptance requirements. Initial Overview navigation shows only two collapsed group headings. Entering another document family opens its active navigation group and closes unrelated groups; manually expanded groups are not forcibly reset on every scroll event.

Desktop sidebar links, package labels and wide requirement tables use readable text and preserve keyboard focus indicators. Glossary inline buttons appear only on the first use of each stable term per document sheet; later occurrences remain ordinary text, with complete definitions still available in the existing Terms Used area.

Production Assets Copy reports "Copied" only on confirmed clipboard success. If both the modern API and legacy fallback fail, it visibly says "Copy failed" and returns to the original label; copied source bytes are never changed. No new toolbar, mode, search, export or document-schema feature is introduced.

## Continuous digital reading

Game Design is one continuous HTML reader, not paginated sheets or a separate print version. Use one icon and domain heading on entering Gameplay Flow or a Production discipline; retain the actual subsection names without duplicate title or footer chrome. Stable section IDs remain navigation targets; preserve source values and semantic table columns. Game Design uses available desktop width with a restrained prose measure and a 200px reference for simple label/value layouts; retain local scrolling for genuinely wide technical tables.

Named requirement rows use scoped row headers and retain explicit source codes without inventing row ordinals. Requirement group rows use a full-span header for their existing group title (including a single Map Design group). Visual grouping remains quiet and readable, while desktop row hover may aid tracking across multi-column tables. This is a presentation/semantic correction, not an added requirement field or an alternate card layout. Use the existing group disclosure runtime with one direct sidebar destination per page; do not add another expansion engine.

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

Browser-level claims require actual rendered/browser evidence. Static tests prove structure and projection behavior only. Shared design changes follow the single proportional review in the Document Design System.
