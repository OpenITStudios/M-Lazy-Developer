---
id: document.system.document-design-system
class: DOCUMENT
domain: system
role: DOMAIN
authority: CANONICAL
lifecycle: ACTIVE
---

# Document Design System

One visual authority for Game Design, Bug Report and Map Guide: this Document Design System. Document-specific contracts own content, structure and specialized components, not competing visual standards. An authorized shared visual decision applies to all affected readers; source authorization and actual evidence are still required.

## Ownership and scope

Exactly three user-facing types: **Game Design, Bug Report, Map Guide**. The historical `technical-report` command, `technical_report.py`, `render_map_details`, output filename and internal source-projection route are implementation identifiers, not a fourth document type. Game Design retains the PRD schema, renderer and paths. Both existing-map presentation paths use Map Guide as their visible identity; use the approved reader presentation for reader-facing preview, not an additional raw-projection preview. Preserve existing command/path/hash compatibility.

| Document | Content authority | Existing presentation owner |
| --- | --- | --- |
| Game Design | Approved requirements and render data (design intent) | [PRD Golden design contract](../../document/kits/prd-creator/document/DESIGN-CONTRACT.md), [renderer contract](../../document/kits/prd-creator/renderer/CONTRACT.md) |
| Bug Report | Approved Bug Report V2 and exact attributed evidence | [Developer document contract](../../engine/packages/bug-report/DOCUMENT.md), [tracker renderer](../../tooling/bug-report-documents/tracker/render-html.ts) |
| Map Guide | Exact bound existing-map analysis and reviewed reader content (not approved intent or native gameplay proof) | [Map Guide renderer](../../document/kits/prd-creator/renderer/technical_report.py), [workspace contract](../../workspace/README.md#technical-report) |

The existing readers are comparative and regression references. The historical PRD Golden is a regression example and the existing runtime template, not a second visual authority or approval gate. Preserve PRD-specific page/role navigation and Production Assets, Bug Report issue/evidence presentation and Map Guide topic structure. The default tester tracker, mutable retest workspace and isolated Report System Next remain independent consumers; do not silently migrate them.

The three document types are not three new work lanes. Existing renderers, validators, evidence and publication boundaries remain independent. No universal renderer, common semantic schema, new runtime, UI framework or parallel document pipeline.

## Approved alignment direction — 2026-12-09

Work: unified-document-design. Baseline Merge `fedeb7f494dc9c282e883b8f98bc80d85605dbc6`. The seven design checkpoints and concept prototype direction were agreed in chat; source implementation was separately authorized. This records design intent, not browser acceptance or replacement of the existing approved Golden. The synthetic prototype is not a canonical template or actual map evidence.

| Area | Target |
| --- | --- |
| Identity / navigation | Document type, map/project name and applicable version/revision; 252px fixed desktop sidebar, aligned semantic icons and labels, soft-blue selection with left marker, wrapping, direct anchors and expandable groups. Preserve PRD role navigation; retain mobile navigation without hiding essential destinations. |
| Composition | Natural vertical flow; 1160px reference maximum for continuous content, 24–32px content padding, 24–32px section separation, 12–16px component gaps and 4–8px related-item gaps. Aim for 65–80ch prose; allow wider data/diagrams, side-by-side genuinely comparable content, and sequential flow where useful. Preserve useful PRD page/role composition. |
| Typography | Aptos / Segoe UI / Arial; title 28px, section 22px, subsection 18px, topic 16px, body 15px baseline, dense technical/table text 14px, long-form 15–16px, metadata 12px, line height about 1.55–1.65. Sizes are role-based targets, not a blanket override. |
| Color / icons | Approved shared dark screen palette; light print compatibility; semantic colors retain text labels and distinct meaning. Outline SVG with semantic roles, 24-unit viewBox where suitable, about 1.75 stroke; navigation 16px, disclosure 12px, section about 22px. Reuse sound existing shapes; no external assets. |
| Tables / components | Information (label/value), data (comparison), requirement (action and result), analysis (cause/effect). Context, meaningful flow, supporting note, optional disclosure and verified reference/evidence are the supporting patterns; no mandatory containers or new canonical fields. |
| Interaction | Direct anchor navigation and stable reading/selection state distinct from hover; essential content visible, optional detail collapsible; scoped filters only when useful, native controls and offline/no-script readability; preserve viewer attribution, focus and full print content with restoration. PRD Clean Reader stays a single view, not restored theme/view switches. |
| Writing / evidence | Follow the adopted technical-document standard and existing domain copy/content contracts; concise specific reader-first terms, preserve quantities, exceptions, provenance and role-local actionability. Design intent, source-observed implementation and runtime observations remain distinct. Reuse structured-document reading; no additional fact store. |

Implement approved shared changes at the smallest existing owner and all affected consumers, including the internal existing-map source projection. One visual decision and one proportional review; no separate Golden promotion. Keep the legacy tester presentation, isolated Report System Next, existing data contracts and saved outputs independent. Source integration may proceed under existing holds; visual/browser, executable and production evidence remain separate.

## Approved six-checkpoint visual reconciliation — 2026-12-09

Baseline Merge `41ed2ff6c51c3007914daa6859c9deb312c76de9` (actual renderer previews reviewed in chat). This decision supersedes earlier compact-rail and oversized Game Design cover directions, not semantic, source-binding or evidence contracts.

| Checkpoint | Binding design |
| --- | --- |
| Sidebar | Vertical document type → map name → version/revision; fixed 252px desktop sidebar, no Collapse Contents or compact state. Preserve original hierarchy, category disclosure, active marker and mobile navigation. |
| Document header | Type, map title at 28px, revision/version directly below. Game Design retains overview and map category/subtitle but no oversized cover; keep the identity within its first sheet to preserve page/role contracts. |
| Section header | 22px section heading, relevant existing icon or numbered role label, restrained divider. Keep role/page IDs and contextual links. |
| Content | Reuse Game Design gameplay/requirements, Map Guide grouping and Bug Report analysis/evidence; no redundant presentation, no speculative content or universal layout. |
| Table & data | Preserve existing information, data and requirement/analysis families; shared screen palette, typography and padding; retain actual columns, specialized table roles, filters and evidence. |
| Icon & interaction | Preserve existing original shapes, relevant labels and controls. Remove desktop sidebar collapse only; retain category/optional detail disclosure, mobile drawer, keyboard focus, viewer and scoped data behavior. |

The existing shared table and content owners already implement the applicable prior decisions. Do not rewrite their data or duplicate presentation just to change every file. Source integration is distinct from rendered visual approval.

## Accepted visual checkpoint — 2026-12-09

**Status: provisionally approved by maintainer.** Use this checkpoint as the current presentation baseline for Game Design, Bug Report and Map Guide until an explicit new design decision supersedes it.

- Reviewed renderer-derived HTML previews: Merge `cdcd9a54381b36b4ee1d64b780e38ca32f85cdf4`; representative Full HD fixture views, approved in chat. This is visual approval of the shown design, not production-map evidence.
- Accepted follow-up correction: Merge `1b0c748d61ca7ecd3ea4d0b8f917150bc13a47f0`. Bug Report header omits Base Version; preserve its internal metadata and the existing Map Version / conditional Tested Version display. The maintainer approved this corrected direction. The Bug Report sample has now been regenerated using the corrected renderer, whose Git blob matches the committed source; its HTML is byte-identical to the approved preview except for removal of the one Base Version paragraph. The corrected sample has not been reobserved in a browser. Game Design and Map Guide retain the original reviewed preview bytes.
- Binding scope: the six checkpoints above, shared dark screen/light print direction, fixed desktop sidebar, mobile navigation and existing document-specific content and evidence. Preserve all approved elements outside an explicitly authorized design delta. Do not reopen the design, create another template or infer permission from this approval.
- Proof boundary: fixture visual review at the preview revision and source review of the header-only correction; full archive identity, browser interaction, responsive/print acceptance and repository tests remain unverified or held as previously reported. No production release, test authorization or native acceptance.

### Archived approved HTML references

Private Google Drive folder: `Workspace-Github/UI-UX Preview/M-Lazy-Developer/Approved Design Reference - 2026-12-09`.

| File | Source revision of presentation | SHA-256 |
| --- | --- | --- |
| `01-game-design.html` | `cdcd9a54381b36b4ee1d64b780e38ca32f85cdf4` | `2e9635865905457bb7ed7f68848f4fa39ee213fbba48dddafb6bbd804c5f942a` |
| `02-bug-report.html` | `1b0c748d61ca7ecd3ea4d0b8f917150bc13a47f0` (corrected renderer; original fixture) | `33e1326a8d5f38cd7a288c04ab32c46fa623a7a12c1cb25660825a7d913135bb` |
| `03-map-guide.html` | `cdcd9a54381b36b4ee1d64b780e38ca32f85cdf4` | `82267a97f7113802fa2b9625795646936ccb0307922bcada0fe4f50a49fd788b` |

All three uploads were read back through Drive metadata: exact SHA-256 matched and owner-only access was confirmed. Keep the archive private; use the folder path and exact file hashes for authorized retrieval. These fixture HTML files are immutable comparison references, not templates, production data, source code authority, or a separate approval gate. The original renderers and this Document Design System remain authoritative. For a later authorized visual change, compare against the accepted references and update the checkpoint only after actual approval. Do not regenerate or overwrite the archived references merely because the repository HEAD changes.

**STOP:** retain the accepted design; further work requires an actual new request or authorized validation. No automatic polishing or additional visual gate.

## Approved follow-up visual alignment — 2026-12-09

Work: unified-document-design — shared header and content composition. Maintainer agreed the seven design checkpoints and separately authorized source integration. The prior archived HTML remains an immutable comparison reference, not the latest candidate.

- Separate the generated Game Design and internal Map Guide identity from Overview visually on screen; keep one stable Overview page ID and the original page footer/print composition. Use the same 28px title, 14px revision and 24px/30px reader panel geometry as the existing continuous readers. Keep sidebar unchanged.
- Present existing three-fact Overview as a compact label/value layout; use simple separated context and ordinary note rows instead of decorative nested cards. Preserve source values, semantic roles, flow, requirement columns, filters, anchors, evidence, and Production Assets. Semantic warning/severity treatment remains distinct.
- Use the existing shared palette and continuous-reader base: continuous-reader mast metadata uses the same 14px screen scale as the generated Game Design identity. Equivalent production/score table headers and information rows use the existing 14px/1.55 and 10px/11px screen reference. Requirement group headings use the shared active surface rather than amber on screen; semantic QA and warning colors remain distinct. Do not infer numeric-only columns from display strings, alter scoring or QA density, or import broad continuous-reader CSS into Golden merely for reuse: its generic selectors affect the existing role/page and print contracts. Keep equivalent local presentation rules at their existing owner until safe sharing is demonstrated.
- Maintainer follow-up: omit Game Design's standalone Document Scope, Intended Use, Global Gameplay Direction and Transition/Next panels. Retain canonical fields, material rules in their owning sections, actual final gameplay destinations, and existing Material Conservation review; no change to Bug Report or Map Guide. The previous fixture preview and archived reference remain historical.
- Game Design readability follow-up (seven agreed checkpoints): group concept and game facts, number narrative stages, use vertical flow rows, place objective/context and result with package rules, label existing Player Flow action and response, clarify Builder/Developer headings and place spatial layout before Build Requirements. Reuse current requirement groups, list cells and technical tables. Preserve exact schema, category IDs, material role-local rules and notes; only authoring review may remove semantic repetition or move related details. No new mechanics inference, universal renderer, or Map Guide/Bug Report change.
- Source candidate is not a new visual acceptance checkpoint. Review actual renderer-derived HTML, including narrow and print layout, when authorized. Browser and executable verification remain NOT_EXECUTED under existing holds. No archive overwrite or production delivery.

## Approved dark reader direction — 2026-12-09

Dark by default for screen reading, light for print/PDF. Preserve existing layout, typography, hierarchy, navigation, content, renderer boundaries and original evidence. No theme switch, new template, dependency or layout profile. The shared screen palette is: canvas `#11161c`, sidebar `#161d25`, paper `#1c242d`, border `#303c48`, text `#dce3eb`, muted `#a0adb9`, headings `#c6def1`, accent `#83b9e4`, soft surface `#202b35`, active/header `#253647`. QA severity and analysis retain distinct labelled semantic colors. Do not invert or recolor evidence media.

Source status: all three document families (including the internal Map Guide source projection) embed the same screen palette from `reader-palette.css`. PRD-specific dark component rules and Production Assets are screen-scoped; existing light print and source/evidence bindings remain. No new theme control or template. Browser, contrast, print and executable acceptance remain NOT_EXECUTED.

## Approved Game Design reading layout checkpoint — 2026-12-11

**Work:** unified-document-design — Game Design readability. **State:** DESIGN_APPROVED / IMPLEMENTATION_NOT_AUTHORIZED. Baseline Merge `f2dedba10defa6ab4db1f8eeb3316851f1641ea0`. The maintainer explicitly approved the accumulated flat layout, scannable content, corrected table proportions and numbering proposal, and authorized saving this checkpoint. The follow-up at Merge `0ff49447ec762e0fbad35f6e465aa38e4dcd45ba` removes redundant requirement-row numbering and approves consistent page headings and page-position footers; it supersedes the earlier row-number proposal. This records the Game Design visual delta only, not renderer integration or final output acceptance. It supersedes conflicting earlier Game Design width/container/spacing directions within that scope; Bug Report and Map Guide are unchanged.

| Area | Approved direction |
| --- | --- |
| Content width | Use the available desktop main-content width, with consistent left/right padding. Allow full-width technical tables; keep prose at a comfortable reading measure. Remove unnecessary width caps and unused horizontal space. |
| Composition | Flat, document-first layout. Remove unnecessary outer sheet/card borders, nested backgrounds and repeated container framing. Use restrained neutral jobdesk headers and dividers. Retain table borders and useful specialized components. |
| Header hierarchy | Keep compact document identity and existing semantic icons. Render peer document section headings (such as `01. Overview` and `02. Gameplay Flow`) with consistent size, weight, icon treatment and alignment. Do not reduce a peer section heading to a small breadcrumb. Show category context (such as Preparation) and the actual topic title (such as Pairing & Role Selection) at subordinate levels. Distinguish jobdesks with stronger headings; keep the existing semantic icon, numbered jobdesk title, vertical separator and short descriptive subtitle together in one left-aligned header row, for example `02. Builder | Build & Layout`. Do not push the subtitle to the opposite edge. Preserve title prominence and muted subtitle treatment; allow natural wrapping at narrow widths. Distinguish subcategories with clear titles and separators. Space jobdesks farther apart than their internal groups. |
| Page footer | At the end of each logical document page, right-align its actual section/category/topic path, including only applicable levels, and `Page NN / TT` using the actual page order and total. Preserve two-digit minimum formatting and existing page identities. Derive position from the actual rendered logical pages, including conditional pages; do not hardcode sample counts or imply measured physical print pagination. Use one restrained divider above the footer and a compact, right-aligned line containing the section/category/topic path, a vertical separator and page position, for example `Gameplay Flow / Preparation / Pairing & Role Selection | Page 02 / 07`. Avoid an additional bottom divider, excessive vertical whitespace and forced separation of path and page number; allow natural wrapping when needed. The footer is in normal document flow, not a floating overlay. |
| Tables | Give identity/label columns only the width needed; descriptions and technical specifications use the remaining space. The corrected desktop preview uses a 200px label-column reference for simple information tables, not equal-width columns or a universal rule for every table. Keep existing meaningful numeric/configuration columns and readable wrapping; do not add redundant ordinal columns to named requirement rows. Preserve specialized table semantics and narrow-screen safeguards. |
| Scannable content | One idea per short paragraph. Split independent requirements into concise bullets, use existing groups/headings, tables for comparable attributes and configuration, and existing flows for sequences. Preserve all material quantities, conditions, exceptions, dependencies and role-local instructions; shorten wording, not technical meaning. |
| Jobdesk ordinals | Use visible numeric headings in the approved reading order: 01. Gameplay, 02. Builder, 03. Developer, 04. Assets, 05. Expected Outcomes. These are presentation labels, not stable IDs, new workflow stages or permission boundaries. |
| Subcategory ordinals | Within each applicable jobdesk, label consecutive groups A., B., C., etc. |
| Requirement rows and sequence | Named requirement rows (for example Admission, Role Selection and Ready & Start) do not display a redundant sequential No. column. Retain numbering for genuinely ordered process steps and meaningful Level, Round, Wave or configuration values. The earlier added requirement-row ordinal proposal is withdrawn. Preserve canonical row identities and content; this is a presentation decision, not a schema deletion. |

### Approved technical reading order and responsibility split

Maintainer-approved follow-up, saved against Merge `b519e04ff0179855034dda688abe7b8fc7afee42`. Organize each applicable gameplay topic in the following reading order. This is an approved presentation and authoring-organization decision pending separate source implementation, not a new semantic schema, jobdesk workflow, or change to project acceptance authority.

| Jobdesk | Ordered groups and owned information |
| --- | --- |
| 01. Gameplay | Objective, Player Flow, Mechanics & Rules, and progression where applicable. Own the player-facing rules and experience. |
| 02. Builder | A. Area & Layout; B. Build Requirements; C. Objects & Placement; D. Boundaries & Access. Own construction, quantity of physical objects, dimensions, relative placement, material/environment, routes and spatial constraints. Do not repeat a separate Builder Handoff when it only restates these requirements. |
| 03. Developer | A. System Requirements; B. Mechanics & Behavior; C. Configuration & Balancing; D. Integration; E. Reset & Recovery. System Requirements identifies systems and their purpose/scope concisely; behavior owns triggers, guards and effects; configuration owns values; integration owns bindings/activation; recovery owns initialization, cleanup, retained/restored state and interruption. |
| 04. Assets | A. Visual; B. Audio. Visual covers applicable Model, Texture, Animation, UI, HUD, Icon, Text, Particle and Branding requirements. Audio covers applicable Sound Effects, Music, Ambience and Voice. Keep player-facing UI/HUD text in Visual and spoken script requirements in Audio; preserve the existing exact Content and Voice owners. Name concrete outputs, components, variants, known quantities and relevant production constraints. Group coupled deliverables without losing independently actionable work. |
| 05. Expected Outcomes | Observable design acceptance expectations for applicable gameplay, construction, runtime integration and presentation; not repeated implementation instructions or test results. |

Use only applicable groups, in their approved order, with consecutive visible subcategory letters. Use deliverable-first headings below Visual or Audio; asset-type labels identify components within a deliverable, not separate work lists when the components belong together. Keep Visual and Audio separate within Assets; do not mix Audio & Text as a single group. Use the existing table, flow and list patterns according to the information, not a fixed table schema or mandatory empty sections.

**Deliverable-first organization — approved follow-up:** Save the latest maintainer-approved recipient-oriented grouping against Merge `2045117ef8d1cbbb4aca87d4299b0b5abc291838`. Within Visual, organize by the actual named entity, item, model, interface, HUD or other production deliverable, not by a mandatory sequence of asset types. Keep the geometry, required textures/material layers, animations, attached or dedicated effects, relevant icons and text that form one deliverable together, with named components, known quantities, variants, states and constraints in one readable specification. A UI/HUD screen similarly owns its necessary layout, graphics, controls, labels and state variants. Do not scatter a model or screen across unrelated category tables. Preserve Visual/Audio separation: associated sound requirements remain in Audio and refer to the same object/event; Voice retains its existing owner. Genuinely independent or shared resources have one owning specification; reference that owner where reused rather than commissioning duplicates. Keep exact Content, resource IDs and all independently required outputs intact; visual grouping does not imply merging canonical identities or counting components as one asset.

Apply the same receiving-role test throughout the document: group Builder requirements by actual area/structure/placement work and Developer requirements by coherent system and its applicable behavior, configuration, interfaces and recovery. Keep the approved role/group order; do not force every system into a separate duplicated overview or repeat entire rules across roles. Can the intended reader identify what to produce, required inputs and constraints, all necessary components, and where a shared dependency is specified without reconstructing a deliverable from scattered fragments? If not, reorganize the owning content, conserving material meaning. Do not add filler groups, duplicate tables, a second asset manifest or speculative requirements.

**Conservation and ownership:** one primary owner per requirement. Gameplay states the rule; Builder states the spatial/construction need; Developer states behavior, values, data ownership and integration; Visual and Audio specify the creator outputs; Expected Outcomes states the approved observable result. A receiving role includes only the local condition, value or interface needed to act, using consistent names and existing resource identities. Do not repeat entire rules or briefs. Define global/shared requirements and reusable assets once at their existing owner; local sections state only applicability, bindings and exceptions. Distinguish physical placements, runtime instances and unique new/modified/reused asset outputs. Preserve the technical depth of the existing Content, Behavior, Building, Development, Production Assets and Handoff contracts; no invented sample values or artwork. Do not assume that this reading order authorizes a migration of the existing package/page topology, stable IDs or sidebar. Reconcile the actual renderer and affected consumers before implementation.

**Must preserve:** approved sidebar structure, navigation, theme, typography, original icons, existing meaningful content, role identities, Production Assets and acceptance semantics, source bindings, schema, renderer/validator boundaries and print/narrow-screen safeguards. Numbering must not introduce new canonical fields, badges, colors, containers or a second template. Use the existing representation owners. The illustrative combined-jobdesk preview is not authorization for a package/page topology migration; reconcile any differences from the actual current Game Design renderer before implementation.

**Reference and evidence:** the conversation attachment `Signal_Relay_Game_Design_Table_Preview.html` (78,491 bytes; SHA-256 `b5a607725c16b78f7a0309b371c43e3798c6bc32569fa95cba9a2e7dbe966769`) was statically inspected and contains 58 tables, flat layout/readability CSS and the corrected label-width rule. The numeric/alphabetic hierarchy was approved in chat after that attachment. Subsequent conversation previews explored numbering and then removed the added row ordinals. The latest consistent section-header and footer arrangement was approved in chat; this checkpoint does not claim it has been regenerated or browser verified. The synthetic Signal Relay content is not project authority, a production renderer artifact, or a replacement for the approved source-owned template. Latest grouping reference: conversation attachment `Signal_Relay_Game_Design_Organized_Preview.html` (83,159 bytes; SHA-256 `4b0fc5f95d550d290331d7c0adf2f5e851d3f009eb608ec277b73a8ed6306d29`; 54 tables observed in static HTML inspection). The Relay Console groups model, texture and animation, the Result Screen groups layout/text and result icons, and the Shared Signal Symbol Set has one owning specification with reuse references. This is illustrative design evidence, not a production renderer result or approved map requirements. Only decisions and reference identity are saved here; the HTML is not committed or uploaded to Drive.

**Compact header/footer follow-up:** The maintainer approved the adjacent, left-aligned jobdesk title/subtitle and compact single-line page footer at Merge `a9a053acd383cd34b2e6013e9849d7f76efad127` and requested saving the decision. The subsequently generated compact illustrative HTML was archived privately at the maintainer's request: [Signal_Relay_Game_Design_Compact_Preview.html](https://drive.google.com/file/d/1YAfcF2GZ5U4leAIXfDh1V-VGG1sDEyDE/view?usp=drivesdk), under `Workspace-Github/UI-UX Preview/M-Lazy-Developer/`, 84,255 bytes, SHA-256 `4cbdbc9e1cb8be26611ab17dccc1e75c39181dcd97c47bed04dd8fdc2d1857d2`. Drive metadata readback matched the local file SHA-256 and size and confirmed owner-only access. This reference preserves the latest approved design direction; it is illustrative, not production renderer output, browser acceptance or authority to implement. The HTML itself remains outside Git; prior archived references are retained.

**Historical next (superseded by the 2026-12-15 hierarchy checkpoint below):** STOP at this saved design checkpoint. On separately authorized implementation, reconcile actual component owners and affected consumers, apply only the approved Game Design delta, preserve existing semantic/technical checkpoint `f2dedba10defa6ab4db1f8eeb3316851f1641ea0`, and compare actual renderer output with the design decisions. Include dense assets and technical tables, the approved role/group order, separate Visual and Audio, deliverable-first grouping of coupled components, one owner for shared resources, preservation of independently required outputs and absence of empty groups and redundant repeated requirements, jobdesk/subcategory ordinals, absence of redundant row numbering, meaningful configuration and sequence numbers, peer heading consistency, adjacent left-aligned jobdesk title/subtitle, compact right-aligned footer with one divider and correct logical page path/current/total, navigation and responsive/print checks when permitted. No renderer, schema, CSS, HTML generation, browser, repository test, CI or production change in this checkpoint.

## Approved Game Design responsibility-oriented hierarchy — 2026-12-15

**Work:** unified-document-design — Game Design responsibility-oriented hierarchy.
**State:** DESIGN_APPROVED / SOURCE_IMPLEMENTATION_AUTHORIZED / PRODUCTION_HANDOFF_CHECKPOINT.
Baseline Merge `8c3aaede71ce703e05104ca240313288fd6bc156`. The maintainer
approved the new reader hierarchy, naming, and organization per receiving
responsibility, followed by explicit authorization to integrate in Merge.
The [semantic content contract](../../document/kits/prd-creator/document/CONTENT-CONTRACT.md#approved-responsibility-oriented-organization)
owns the complete hierarchy and grouping rules; do not duplicate them here.

- Sidebar and reading order: `01. Overview` → `02. Gameplay Flow` →
  `03. Production`, containing `A. Map Design`, `B. Asset Design`,
  `C. Game Development` in that order. Full gameplay comes before
  production. Existing package/state/resource identities do not become
  display ordinals; do not recreate a package-first set of peer jobdesk
  pages in the sidebar. Preserve semantic icons and accessible navigation.
- Within Production, present area-first map requirements, deliverable-first
  visual/audio specifications, and system-first development requirements.
  Keep relevant Expected Outcomes with the owning behavior or production
  requirement. Preserve canonical package acceptance; no extra reader
  document, forced empty heading or repeated standalone acceptance list.
- Supersedes the preceding 2026-12-11 checkpoint **only** for reader
  hierarchy, package-first organization, peer jobdesk labels/ordinals,
  and acceptance placement. Retain all nonconflicting approved visual
  decisions (flat full-width layout, compact headings/footer, meaningful
  numbering, typography, palette, responsive/print requirements) and
  semantic/technical depth. The archived compact preview remains a
  historical reference for those visual decisions, not evidence of this
  new hierarchy.
- **Current source boundary:** authoring and semantic Handoff align with the
  approved hierarchy. The existing PRD renderer now projects a single
  responsibility-ordered page plan, direct sidebar anchors, conditional
  Asset Design pages, Visual/Audio deliverables and logical page-position
  footers. Exact HTML validation follows the same plan including assets and
  CSS. Existing schema, IDs, source bindings, Golden shell, Map Guide and
  Bug Report remain unchanged. Existing package acceptance remains on the
  relevant developer page. Source-level regression expectations are updated;
  executable tests and visual review have not run.
- **Reader layout integration:** the Game Design-only scoped reader style
  removes the desktop width cap and redundant outer framing, keeps prose
  at a readable measure, and prioritizes technical table width. Named
  Build/Development rows use row headers without synthetic ordinals;
  authored codes, explicit subtitles, group names, and child objects
  remain visible. Simple label/value tables use the approved 200px desktop
  reference and wrap at smaller widths. Preserve meaningful flow steps,
  scoring/configuration values, resource identity and existing table
  content. Asset text uses the existing reader typography floors. The
  browser audit now checks named table header coverage and the actual
  Overview heading structure. Source and authored assertions only; no
  executable or visual acceptance is implied.
- **Continuous Game Design correction (latest):** one HTML digital reader only;
  no print variant, logical page numbering, page header/footer or repeated
  matching package subtitle. Show an icon and domain heading once per
  Gameplay Flow and Production discipline, with a single section boundary.
  Stable section IDs and navigation preserved. No standalone Expected Outcomes
  heading or QA scenarios: author direct rules at the owning system and retain
  the exact internal acceptance trace. Legacy unmatched clauses remain in
  the Development Requirements table pending semantic reconciliation.
  Supersedes conflicting Game Design footer, A4/print and acceptance-list
  decisions above/below; Map Guide and Bug Report unchanged.
- **Reader visual correction:** Game Design screen uses neutral charcoal surfaces,
  grayscale text and functional outline icons for the navigation, asset types
  and copying. Do not show redundant matching section titles, asset IDs as
  reader labels, internal process/disclaimer text or decorative warning styles
  for ordinary design outcomes. Stable IDs remain in source/HTML attributes;
  real production requirements, sizes, exact player text and source-bound
  expected outcomes remain visible. Expected Outcomes uses a single-column
  list without test-status semantics. The Game Design-only palette supersedes
  the shared screen palette for this reader; Map Guide, Bug Report and light
  print remain outside the correction.
- **Production handoff integration:** local system results remain next to
  their requirements under Expected System Result. The full package
  acceptance list is preserved once beside development requirements and
  related technical data, before optional notes and Terms Used. The current
  schema has no per-row acceptance reference, so no matching from titles
  or wording, automatic deduplication or new schema is introduced.
  The existing focused trace also exposes optional Voice Requirements by
  exact owner and moment, without script generation, source-binding proof
  or Voice readiness. Preserve all approval and semantic gates. Regression
  cases are authored; actual rendering and checks remain NOT_EXECUTED.
- **Quality and efficiency source checkpoint:** the Crossroads Campus frozen
  brief is unchanged from the pre-hierarchy baseline (blob
  `58d0ff7b5725eaad1ca25e40f596c43a08f3c1ea`). Source review found that
  an optional missing package narrative could move that package's rules
  after later gameplay; the page and sidebar plan now follows complete
  package chronology, with optional narrative immediately before its rules.
  HTML validation reuses the exact projection plan for page-set checks
  instead of reconstructing it. No new narrative, acceptance rule or
  validation gate. Regression cases authored; NOT_EXECUTED. The existing
  evaluation protocol remains the owner of a matched comparison; freeze
  the exact candidate revision and use the same released input stage as
  baseline. Independent semantic quality and authoring-effort results are
  NOT_MEASURED.
- **Cross-role semantic source checkpoint:** review of the frozen mixed-mode
  brief against the existing contracts found a focused trace coverage gap:
  introductory journey and retained Overview intent were not available in
  the shared review context, and package narrative context was omitted.
  The existing trace now exposes these exact source-projected fields once
  at their applicable owner, with named package/flow context; no inferred
  destination, extra document, dependency claim or semantic PASS.
  The existing role-review tasks explicitly include entry/choice/return
  continuity where relevant. Regression assertions authored, NOT_EXECUTED;
  independent benchmark remains NOT_MEASURED.
- **Next evidence unit:** compare independent authoring/review calibration when
  authorized; measure missed obligations, false blockers, unnecessary
  repetition and authoring effort separately. Compare actual renderer
  output desktop/narrow/print only at the permitted proof level.

## Visual standards

The approved dark screen palette above is authoritative, implemented in `reader-palette.css`. The light values in this table are the continuous-reader print/reference baseline, not an alternate screen theme. Game Design retains its existing document-specific light print rules. The role-based typography and geometry targets above guide authorized alignment, not blanket redesign or a claim of visual parity.

| Token / role | Light print / existing geometry reference |
| --- | --- |
| Primary / headings | #173c56 |
| Accent | #35789a |
| Body text | #26343d |
| Supporting text | #596873 |
| Border | #d8dee1 |
| Soft surface | #f4f6f6 |
| Paper | #ffffff |
| Canvas | #f3f5f7 |
| Sidebar | #f7f9fa |
| Active navigation | #e1edf6 |
| Font | Aptos, Segoe UI, Arial, sans-serif |
| Reader typography (light print reference) | Title 28px; section 21px; subsection 16px; body 14px; metadata 12px |
| Reader sidebar | 252px; label 12px; title 20px; primary link 14px; submenu 13px |
| Reader icons | Section 16px; chevron 12px; stroke 1.7px; outline, semantic use only |
| Suggested spacing scale | 4, 8, 12, 16, 24, 32px according to relationship and density |

Keep document-specific values where not part of the authorized alignment slice (including Game Design role-specific composition, Clean Reader behavior, responsive layout and approved reader geometry). Use the spacing scale for new shared components where suitable; do not round existing values merely for consistency. Colors communicate meaning, not decoration; preserve severity and other domain-specific semantics.

## Screen typography

All three document types retain Aptos / Segoe UI / Arial. The approved role-based scale is applied to equivalent reading roles: continuous-reader mast 28px, chapter 22px, subsection 18px, topic 16px, dense data/table 14px, supporting metadata 12px. Map Guide retains 15px/1.6 body text; Game Design retains its comfortable 16px/1.62 long-form scale and distinct role-specific content; Bug Report retains 14px dense body and monospace code. Preserve specialized labels, role navigation and accessible control text where their established purpose differs. Game Design's existing Journey, note, package headings, metadata and production/score table screen rules use the applicable sizes; Bug Report's overview/testing headings and Map Guide's topic summaries use the corresponding roles. Print typography, table padding, markup, icons, controls, layout and all semantic content remain unchanged. No forced universal title or new typography framework; actual text fit/readability remains unverified.

## Shared component grammar

- Sidebar: identify document and map; show relevant version when known; preserve hierarchical links, stable anchors, wrapping, active/focus states and chevrons only on expandable groups. Retain existing numbering, grouping, interaction and PRD Clean Reader controls; no theme/view switch.
- Header: document type, primary project/map name and only applicable version or revision metadata. Bug Report displays Map Version and, when different and available, Tested Version; Base Version remains internal and must not appear in the visible header. Never conflate map version, PRD revision and tested build. Use the approved compact document identity and preserve role-specific page headers.
- Content: use clear section/subsection hierarchy and dividers. Keep related material together, with spacing driven by meaning; preserve page-based PRD and continuous readers.
- Tables: reuse information (label/value), data (column/row) and analysis (cause/effect) patterns when appropriate. Preserve column meanings, alignment, wrapping, accessibility, density and existing approved QA table composition. Do not force every table into the same geometry.
- Notes and disclosures: present material information directly; use existing supporting-note and optional-detail patterns. Preserve default-open/default-closed behavior, navigation and evidence/Code Viewer functions.
- Media: preserve aspect ratio, original authorized evidence, captions and existing verified attachment rules; no external assets or lossy conversion introduced by the design layer.

## Media and asset handling

Use the adopted [lossless image and attachment standard](../../.agent-standard/core/technical-documentation.md#image-and-attachment-handling--mandatory-lossless) and existing stricter document contracts. Distinguish approved PRD asset requirements (not produced assets), original map resources (source evidence of authored content), and QA evidence (attributed observation or source evidence). An asset ID, file signature or screenshot alone does not establish implementation, runtime behavior or approval.

- Reuse an authorized original asset rather than recapturing, duplicating or recreating it. Preserve exact bytes and applicable artifact/revision and evidence locators. When a presentation derivative is needed, retain its original and verify lossless pixels and meaningful metadata as required by the shared standard; never silently substitute a derivative for original QA evidence.
- Embed only necessary local media, with accurate caption, alt text or equivalent, readable aspect ratio and appropriate evidence attribution. Reject unsupported active content, untrusted SVG, remote asset loading and unauthorized private content. Use trusted static renderer SVG for existing icons and diagrams.
- The developer Bug Report retains its stricter original-byte contract: existing media references, SHA-256, regular-file containment, attribution, supported signatures, inline size limit and original bytes must all agree. Its existing tracker project owner provides one prefix classification for verification and renderer MIME selection and one 32 MiB per-item inline cap. No transcoding, change to evidence identity, silent omission or claim of full decode follows from classification. Previously supported original JPEG/GIF evidence is preserved by that original-byte contract; do not weaken integrity checks to meet a preferred presentation encoding.
- PRD Production Assets remains a resource specification, not a media store. PRD Golden and existing diagram/Voice owners are unchanged. Map Guide's current renderer accepts text and tables only; its authoring standard permits relevant verified visuals, but no automatic media ingestion or new image field exists in the current reader contract. Actual reader media support requires an explicit input/placement and privacy review, then bounded verification through its existing owner.

No shared asset database, persistent media cache, duplicate manifest, new renderer or cross-language runtime bridge is introduced. Full media decoding, pixel equivalence, final readability and size acceptance need actual authorized evidence; byte signatures and hashes alone are insufficient.

## Behavior system

Both continuous readers use the shared link/summary focus outline and print baseline: hide the sidebar, keep headings with following content where supported and avoid splitting rows where supported. Main-content responsive padding uses the shared spacing token but remains in each local 900px media rule; the print margin/padding reset also remains in the final local print rule. Moving these geometry declarations into the earlier shared stylesheet would allow later base layout rules to override them. Preserve cascade order rather than centralizing declarations at the expense of responsive or print behavior. Both continuous readers now use the same inset navigation focus, hover-only treatment, fixed desktop sidebar and narrow drawer CSS. Their mobile controls expose expanded state; no desktop collapse control remains. The drawer closes on navigation or Escape; no-script HTML retains the full sidebar. In enhanced mobile mode the closed drawer is inert; opening moves focus to its first existing navigation control, and narrowing the viewport captures focus ownership before hiding the drawer so the existing toggle can recover focus. Desktop focus and compact behavior remain unchanged. Game Design retains its equivalent existing drawer focus handling. Bug Report keeps code/media viewers, QA detail expansion and its A4 print layout; Map Guide keeps native topic disclosure, table sizing and its own print layout. PRD Golden retains its existing Clean Reader, navigation and print behavior.

Navigation scripts remain local: the developer reader tracks active QA/heading anchors and viewer state, while Map Guide tracks chapters/topics. Both use reading position or explicit anchor selection, not pointer movement; direct links and hash navigation preserve targets. Existing local shell handlers apply the shared fixed-desktop/mobile behavior, with focus recovery and primary group access. Bug Report exposes recorded code excerpts without the viewer enhancement and guards repeated beforeprint events. Both retain native disclosure and print restoration. Do not introduce a universal controller or claim keyboard, browser or printed-page acceptance without actual observation. Use the existing document quality gates; no new test system or runtime dependency.

## Content system

The developer Bug Report and Map Guide share their existing paper surface, default link color, muted footer color and native disclosure pointer cursor through `reader-base.css`. Their section containers retain existing selectors and share a 1160px maximum, 24px vertical separation, 24px/30px padding, restrained border/shadow and 28px mast title. Game Design (and the internal Map Guide source projection) now uses the same 1160px desktop screen reading maximum, 24px section separation and 24px vertical/30px horizontal sheet padding through its existing template rules; the obsolete 1080/1120px desktop caps are no longer needed. Its existing 24px outer horizontal inset and 72ch narrative measure remain, and wider technical tables/diagrams retain their own layouts. Preserve all role composition, page header and footer, component relationships, sidebar geometry, mobile and print rules. Do not force distinct component spacing into identical values when their roles differ. The shared surface covers the existing mast, sheet and chapter families; it is not a universal card component. Rendered fit and visual acceptance remain unverified.

| Content component | Ownership and preservation |
| --- | --- |
| Document header | Existing identity, name and applicable version; common continuous-reader mast/label/title, local applicable metadata and compact Game Design identity |
| Section | Existing heading order, icons, spacing, divider and continuous/page layout |
| Note and analysis | Existing semantic note, expected behavior, fix and must-preserve presentation; no invented note or tone |
| Disclosure | Existing native details/summary state, shared pointer and chevron rotation; local summary layout and behavior |
| Footer and links | Shared base colors; local labels, text sizes, underline, focus, and placement |

Keep Game Design's page grammar, optional Production Assets and footer behavior intact. No common HTML template, note component or disclosure controller is introduced where there is no equivalent existing implementation. New or visually reconciled components require the existing design approval gate.

## Table system

The continuous developer Bug Report and Map Guide readers share the basic table width, collapsed borders by default, left text alignment, top-aligned cells, 14px/1.55 dense table typography, 10px/11px cell padding, natural wrapping and soft-blue column headers through `reader-base.css`. Game Design and the internal Map Guide source projection now align their equivalent production/score table screen cell padding, column-header weight, text treatment and dark header colors through the existing template. Map Guide aligns the neutral alternating screen row surface to the existing Game Design `--soft` token. Keep specialized scoring column widths, information row labels, requirement group semantics and QA table/severity layouts; no universal table geometry or renderer. The Python technical-table helpers, table markup, captions, scroll regions, filters, row data and print declarations are unchanged. Rendered table fit and accessibility remain unverified.

| Table family | Ownership and preservation |
| --- | --- |
| Information | Existing label/value layout, labels, widths, alignment and wrapping |
| Data / technical | Existing column meanings, caption, units, row ordering, scroll region and source-bound values; Map Guide uses a visible native table with one caption in its owning topic |
| Requirements | Game Design retains its approved role-specific requirement columns and action/result meaning; align equivalent screen presentation only, not the table helpers or structure |
| Analysis / QA | Existing severity/issue grouping, separate-border summary override, problem/expected/fix tables, local border and spacing, paired-pane and narrow widths. Total Issues occupies its own full-width row above the breakdown; Testing Information follows Report Summary. |

Retain specialized QA padding, severity/analysis tints, row labels, summary overrides, local borders, active issue styling, responsive and print rules, and the Map Guide scroll wrapper. Map Guide reader input does not distinguish essential and optional tables, so do not guess: render every table directly in its existing topic (open by default), with one native caption and no redundant table disclosure. The topic remains manually collapsible and the existing print expansion stays intact. No new input field or universal table renderer; authoring optional table disclosures would require a separately justified contract change. Preserve verified evidence and code/viewer behavior.

## Sidebar system

The two continuous readers share the desktop sidebar shell (fixed positioning, inset, width token and border), navigation group divider, and the common 680px narrow-layout width/border reset through `reader-base.css`. The developer Bug Report retains its issue/group hierarchy; Map Guide retains its topic hierarchy. Both use a fixed 252px sidebar on desktop and a 680px-or-narrower drawer, with the original non-script narrow layout retained. The continuous readers now share sidebar identity classes, group summary geometry, version tag, and inset active marker; Map Guide uses numbered section labels and its existing semantic section icons. Nested QA grouping and topic links stay local. Native disclosure state and anchor navigation remain owned by the existing markup and scripts; shared CSS controls the fixed-desktop/mobile shell, not domain content.

Game Design and the internal Map Guide source projection now project the same vertical document identity through the existing Python core and template: type, map name and applicable revision/version. Their fixed 252px desktop sidebar has no collapse button or stored compact state. Existing numbered role navigation, grouping, active marker, focus and mobile Menu/scrim remain. The compact document identity is in the existing first sheet; the overview data, role sections and print-oriented page contracts remain. No new template/controller is justified. Rendered fit and behavior remain unverified.

## Icon system

Use the existing approved icon geometry first. The common semantic roles are Overview (document), Gameplay (gamepad), and Disclosure (chevron). Bug Report additionally uses its existing bug, systems/settings, human/AI, code, image and expand roles; Map Guide retains Admin and Map Design. Game Design retains its own numbered navigation, CSS chevrons and sidebar controls; no theme switch. These roles do not imply interchangeable SVG paths.

| Icon concern | Shared standard |
| --- | --- |
| Geometry | Trusted inline SVG, outline where appropriate; reuse an identical approved shape before adding another |
| Reader navigation reference | 16px navigation icon, 12px chevron, 1.7px stroke |
| Screen content reference | 22px section heading icon, approximately 1.75 stroke; 12px disclosure icon. Retain original viewBox and path geometry, so rendered strokes need not be pixel-identical. |
| Color | Use the existing semantic text/accent color; no decorative color or new severity mapping |
| Meaning | One semantic role per use; keep the adjacent text label or accessible control name |
| Disclosure | Preserve native open state, rotate the existing chevron 90 degrees when open |
| Accessibility | Decorative SVG remains aria-hidden; the labeled link/button/summary owns the interaction |

Current source comparison: Bug Report's `READER_ICONS` and Map Guide's `CHEVRON` / `MAP_DETAILS_SECTIONS` contain no identical SVG path strings. Both sidebars already use 16/12px icons and 1.7 stroke. Equivalent screen content roles now use 22px chapter icons and 12px disclosure icons through existing local CSS; Map Guide section strokes use the existing Bug Report outline conventions. Retain their original 24/16-unit view boxes, path data, semantic roles and all other specialized icon sizes. The existing mobile-only sidebar toggle SVG is identical in the two continuous readers, but extracting it across languages does not justify a new asset owner. The identical open-disclosure rotation rule remains shared in `reader-base.css`; markup and scripts are unchanged. Game Design retains original numbered navigation, CSS chevrons and controls without adding SVG or changing disclosure direction. Do not introduce an icon registry, sprite loader or runtime dependency merely to centralize unlike shapes. Actual icon alignment and rendered legibility remain unverified.

## Source reuse and implementation boundary

Shared assets may contain only presentation tokens, proven reusable CSS and trusted static SVG definitions. They cannot know map facts, QA state, source paths, project data or PRD meaning. Each existing renderer owns its own markup, validation, interaction and composition; PRD and Map Guide already reuse Python core helpers. Do not duplicate those helpers.

Current source inventory at Merge 342d2d06d0901e8cfe6dea1a66562ce5cf359b6a:

- The PRD runtime template and its historical sample share ordered CSS, DOM and navigation. Maintain the existing template under this design system, preserving page structure and regression coverage; no alternative template or separate visual authority.
- Map Guide uses MAP_DETAILS_STYLE and MAP_DETAILS_SCRIPT in the existing technical report renderer; its standard technical report path separately uses the PRD Golden shell. Both are affected consumers of a shared asset proposal.
- Developer reader uses READER_CSS, READER_ICONS and READER_JS in the tracker renderer; legacy tester CSS and behavior remain separate. Its publisher checks embedded canonical JSON and HTML coverage. Preserve the existing data placement, exact IDs, evidence and paired output.
- Exact matching light palette values observed across the three sources include ink, navy, blue, line and soft; this is a candidate for source reuse, not proof that all selectors, themes, icons or component behavior are interchangeable. Reader typography is aligned by role; background and geometry retain document-specific requirements.

Use plain static CSS and, only if beneficial, static SVG definitions. Put shared tokens in CSS, not in an additional JSON registry or generator. Load only through existing renderer owners and embed the needed assets into self-contained offline HTML. No CDN, external stylesheet, additional dependency or runtime asset request. Missing required assets must fail clearly; do not substitute an invented theme or rewrite a protected template.

The shared reader asset is [reader-base.css](../../document/kits/prd-creator/renderer/static/reader-base.css), in the existing authorized renderer static directory. The developer Bug Report and Map Guide embed its common reader foundation at generation time, before their own styles. The shared `reader-palette.css` owns screen colors for every reader; the base retains light print tokens, default typography, body/reset rules, 252px desktop sidebar width and the 8/12/16/24px spacing values used in both readers' main layout. Bug Report retains the base font (Aptos/Segoe UI/Arial, 14px/1.55) for dense QA content; Map Guide now uses the same font stack with its existing 15px/1.6 reading size. The continuous readers use the fixed 252px desktop sidebar and retain their existing mobile menu; desktop header, section container and sidebar identity geometry now share their existing CSS owner. Do not add unused spacing tokens or replace local values solely to match the reference scale. Their local CSS, markup, navigation, scripts and icons retain their own owners. The file is resolved from the renderer module location, not the working directory; it is part of the tracked source snapshot. Game Design and the internal Map Guide source projection reuse the existing template; align their visual tokens to this design system without duplicating the template. Legacy tester output does not load the new asset. No new permission, dependency, theme, or CSS generator is introduced.

## Shared document validation

Use the existing validation owner for the selected document. The shared validation boundary specifies what must be established, not an extra validation command, new readiness state or mandatory second pass. Do not repeat checks already performed by the current delivery gate.

| Concern | Game Design | Bug Report | Map Guide |
| --- | --- | --- | --- |
| Identity and input binding | Current approved requirements, canonical content and projection | Exact selected map, approved ledger and attributed evidence | Exact selected map, analysis and optional reader input |
| Mechanical validity | Existing PRD schema, trace, composition and asset checks | Existing ledger/projection validators and reader contract | Existing source-analysis policy, identity, content shape and reference-presence checks |
| Semantic review | Approved rules, conservation, cross-role readiness | Existing QA admission, recorded expected/observed facts and preservation | Material mechanics, applicability, original source locators and unknowns |
| Derived output | Existing exact PRD projection and Handoff gates | Existing HTML/JSON parity and publication readback | Deterministic rendering and exact staged HTML readback |
| Visual and media acceptance | Shared visual standard and applicable asset review | Shared visual standard and verified original evidence | Shared visual standard; text/table renderer only |

Keep these checks distinct: identity and matching bytes establish binding, not semantic correctness; structural checks establish the checked contract, not browser or Minecraft runtime behavior. Actual approval and permission remain independent. For Map Guide, a nonempty sourceRefs list does not authenticate the cited source. For Bug Report, approved issue coverage is not a full native test. Preserve the existing PRD acceptance statuses and QA proof requirements. For an ordinary document-reading question, do not initiate production validation merely for reassurance.

PRD and both internal Map Guide paths use the existing Python delivery owner for exact staged HTML publication/readback, in addition to their existing input and acceptance checks. Bug Report retains its existing pair publisher and verifies exact bytes. A mismatch fails the operation; this is readback verification, not rollback, concurrent-writer exclusion or a semantic/visual certification. See [shared document delivery and versioning](project-lifecycle.md#shared-document-delivery-and-versioning). Do not create a universal HTML validator or embed private evidence in rendered output for validation convenience.

Use the [adopted technical-document standard](../../.agent-standard/core/technical-documentation.md) for actual output review where authorized. Preserve the current test/CI holds and report actual proof, including NOT_EXECUTED for held checks.

## Change and acceptance

Apply the mandatory [Strict design preservation restriction](../../.agent-standard/project-policy.md#strict-design-preservation--mandatory-for-every-system-change-and-preview). In a color-only update, Must Change is palette/contrast/semantic color; Must Preserve is the accepted document types, original SVG/icons, names, hierarchy, layout, spacing, typography, navigation, controls, component markup, evidence and interaction. Compare the actual source delta and affected consumers before commit/delivery; fail closed on unexplained deviations. Existing-document previews must use actual renderer/export output or exact approved source-owned HTML, never a manually reconstructed substitute. No fourth document or reinterpreted icon set. Do not use the earlier reconstructed preview artifacts as design authority.

1. Pin selected source and exact approved references; compare actual matching definitions and all relevant consumers, including packaging and source-snapshot delivery.
2. Extract only genuinely identical rules/assets with a material reuse benefit. Preserve selector scope, order, cascade, themes, markup, anchors, data and interactions; if sharing creates more coupling than it removes, retain the document-specific owner.
3. Integrate through existing renderers and validators. Existing saved HTML remains independent; deterministic generation and current data/output contracts remain intact.
4. Review exact source and affected consumers. Use existing Golden/contract regressions and representative browser comparison when authorized, including long/dense content, navigation, offline rendering and relevant narrow/print behavior. Never treat CSS review, authored tests or hashes as proof of visual parity.
5. Remove duplication only after affected consumers and preservation checks support it. Preserve current holds; no CI/cloud substitution or unapproved local execution.

Normal generation uses the existing renderer and component vocabulary. Obtain one design decision for a material subjective change and explicit source-write authorization; reuse it across affected readers. A proportional source review can integrate an authorized change while browser/tests are held, but cannot establish visual PASS. Preserve document-specific meaning and delivery gates. No separate Golden promotion, alternate template or repeated approval.

Current scope: the six-checkpoint reconciliation supersedes earlier desktop collapse and cover decisions; the eight preceding alignment areas (document identity, color, sidebar, typography, layout/spacing, tables, icons, and interaction) have completed their bounded source integration and review. The interaction review retains the existing per-document navigation, active-state, disclosure, viewer/filter and print owners; only the continuous readers' mobile drawer focus behavior needed alignment in this slice. This is not a claim of full browser or keyboard acceptance. Dark screen integration is source-complete for both continuous readers, Game Design and the internal Map Guide source projection, using one shared palette. Saved HTML is unchanged and may need separately authorized regeneration for current-renderer parity. Preserve all existing content, evidence, source bindings, page/role structure, Production Assets, glossary, coordinate tables, navigation and print behavior. Historical Golden sample and existing structural regressions remain useful, but do not impose an independent visual acceptance or byte-lock promotion. Browser/print/keyboard and executable verification remain held; do not claim final visual acceptance.
