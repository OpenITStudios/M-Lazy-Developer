---
id: document.system.document-design-system
class: DOCUMENT
domain: system
role: DOMAIN
authority: CANONICAL
lifecycle: ACTIVE
---

# Document Design System

One visual identity for PRD, Bug Report and Map Documentation. Preserve first, unify second. This contract governs shared presentation standards and maintenance; it does not replace approved document-specific designs or authorize changes to them.

## Ownership and scope

| Document | Content authority | Existing presentation owner |
| --- | --- | --- |
| PRD | Approved requirements and render data (design intent) | [PRD Golden design contract](../../document/kits/prd-creator/document/DESIGN-CONTRACT.md), [renderer contract](../../document/kits/prd-creator/renderer/CONTRACT.md) |
| Bug Report | Approved Bug Report V2 and exact attributed evidence | [Developer document contract](../../engine/packages/bug-report/DOCUMENT.md), [tracker renderer](../../tooling/bug-report-documents/tracker/render-html.ts) |
| Map Documentation | Exact bound existing-map analysis and reviewed reader content (not approved intent or native gameplay proof) | [Map Details / Technical Report renderer](../../document/kits/prd-creator/renderer/technical_report.py), [workspace contract](../../workspace/README.md#technical-report) |

The existing PRD, developer Bug Report and Map Details readers are comparative references; none is the exclusive design model. The approved developer Bug Report reader remains a preservation baseline until affected changes are accepted; the PRD Golden remains authoritative for its specific pages, typography, themes, navigation, Production Assets and runtime. Map Documentation retains its own topic hierarchy and technical presentation. The default tester tracker, its mutable retest workspace, the existing Golden technical report route and isolated Report System Next retain their existing contracts. Do not silently migrate these consumers.

The three document types are not three new work lanes. Existing renderers, validators, evidence and publication boundaries remain independent. No universal renderer, common semantic schema, new runtime, UI framework or parallel document pipeline.

## Approved alignment direction — 2026-12-09

Work: unified-document-design. Baseline Merge `fedeb7f494dc9c282e883b8f98bc80d85605dbc6`. The seven design checkpoints and concept prototype direction were agreed in chat; source implementation was separately authorized. This records design intent, not browser acceptance or replacement of the existing approved Golden. The synthetic prototype is not a canonical template or actual map evidence.

| Area | Target |
| --- | --- |
| Identity / navigation | Document type, map/project name and applicable version/revision; 252px expanded sidebar starting point, aligned semantic icons and labels, soft-blue selection with left marker, wrapping, direct anchors and expandable groups. Preserve PRD role navigation; evaluate compact desktop navigation and Map Details mobile drawer without hiding essential destinations. |
| Composition | Natural vertical flow; 1160px reference maximum for continuous content, 24–32px content padding, 24–32px section separation, 12–16px component gaps and 4–8px related-item gaps. Aim for 65–80ch prose; allow wider data/diagrams, side-by-side genuinely comparable content, and sequential flow where useful. Preserve useful PRD page/role composition. |
| Typography | Aptos / Segoe UI / Arial; title 28px, section 22px, subsection 18px, topic 16px, body 15px baseline, dense technical/table text 14px, long-form 15–16px, metadata 12px, line height about 1.55–1.65. Sizes are role-based targets, not a blanket override. |
| Color / icons | Existing light palette below; semantic colors retain text labels and distinct meaning. Outline SVG with semantic roles, 24-unit viewBox where suitable, about 1.75 stroke; navigation 16px, disclosure 12px, section about 22px. Reuse sound existing shapes; no external assets. |
| Tables / components | Information (label/value), data (comparison), requirement (action and result), analysis (cause/effect). Context, meaningful flow, supporting note, optional disclosure and verified reference/evidence are the supporting patterns; no mandatory containers or new canonical fields. |
| Interaction | Direct anchor navigation and stable reading/selection state distinct from hover; essential content visible, optional detail collapsible; scoped filters only when useful, native controls and offline/no-script readability; preserve viewer attribution, focus and full print content with restoration. PRD Clean Reader stays a single view, not restored theme/view switches. |
| Writing / evidence | Follow the adopted technical-document standard and existing domain copy/content contracts; concise specific reader-first terms, preserve quantities, exceptions, provenance and role-local actionability. Design intent, source-observed implementation and runtime observations remain distinct. Reuse structured-document reading; no additional fact store. |

Implementation is staged: first align shared continuous-reader foundation; then reconcile identity, layout, navigation, components and interaction at existing reader owners; finally reconcile PRD Golden only through its existing design-evolution gate and check all affected consumers (including the default Golden technical report). Keep the legacy tester presentation, isolated Report System Next, existing data contracts and saved outputs independent. Do not promote the Golden or claim final visual quality without matching acceptance evidence. Source work may proceed under existing holds; actual browser, repository and production acceptance remain held. Use existing regression owners, not a new test system.

## Approved dark reader direction — 2026-12-09

Dark by default for screen reading, light for print/PDF. Preserve existing layout, typography, hierarchy, navigation, content, renderer boundaries and original evidence. No theme switch, new template, dependency or layout profile. The shared screen palette is: canvas `#11161c`, sidebar `#161d25`, paper `#1c242d`, border `#303c48`, text `#dce3eb`, muted `#a0adb9`, headings `#c6def1`, accent `#83b9e4`, soft surface `#202b35`, active/header `#253647`. QA severity and analysis retain distinct labelled semantic colors. Do not invert or recolor evidence media.

Source implementation: developer Bug Report and Map Details share screen-only palette tokens in `reader-base.css`; local QA colors cover issue, severity, analysis and code/media viewer surfaces. Existing light tokens and print rules remain the print baseline; Map Details explicitly prints on white. Saved HTML and the independent tester/Next readers are unchanged. The PRD and default Technical Report still use the approved Golden: its existing dormant dark CSS is the starting point, not an accepted new template. Do not enable it through production-only overrides or change approved Golden bytes before the existing visual/integration gate. Reconcile the same palette and light print through that gate, including Production Assets, role pages, tables and the default Technical Report. Source inspection and authored assertions do not establish contrast, browser, print or visual acceptance. Tests remain held.

## Visual standards

These are the established reader reference values; the approved alignment direction above records the revised target sizes. Existing values are not an assertion of current cross-document visual parity.

| Token / role | Reader reference |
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
| Reader typography | Title 28px; section 21px; subsection 16px; body 14px; metadata 12px |
| Reader sidebar | 252px; label 12px; title 20px; primary link 14px; submenu 13px |
| Reader icons | Section 16px; chevron 12px; stroke 1.7px; outline, semantic use only |
| Suggested spacing scale | 4, 8, 12, 16, 24, 32px according to relationship and density |

Keep document-specific values where not part of the authorized alignment slice (including PRD cover, Clean Reader behavior, responsive layout and approved reader geometry). Use the spacing scale for new shared components where suitable; do not round existing values merely for consistency. Colors communicate meaning, not decoration; preserve severity and other domain-specific semantics.

## Shared component grammar

- Sidebar: identify document and map; show relevant version when known; preserve hierarchical links, stable anchors, wrapping, active/focus states and chevrons only on expandable groups. Retain existing numbering, grouping, interaction and PRD view/theme controls.
- Header: document type, primary project/map name and only applicable version or revision metadata. Never conflate map version, PRD revision and tested build. Preserve approved cover and page header layout.
- Content: use clear section/subsection hierarchy and dividers. Keep related material together, with spacing driven by meaning; preserve page-based PRD and continuous readers.
- Tables: reuse information (label/value), data (column/row) and analysis (cause/effect) patterns when appropriate. Preserve column meanings, alignment, wrapping, accessibility, density and existing approved QA table composition. Do not force every table into the same geometry.
- Notes and disclosures: present material information directly; use existing supporting-note and optional-detail patterns. Preserve default-open/default-closed behavior, navigation and evidence/Code Viewer functions.
- Media: preserve aspect ratio, original authorized evidence, captions and existing verified attachment rules; no external assets or lossy conversion introduced by the design layer.

## Media and asset handling

Use the adopted [lossless image and attachment standard](../../.agent-standard/core/technical-documentation.md#image-and-attachment-handling--mandatory-lossless) and existing stricter document contracts. Distinguish approved PRD asset requirements (not produced assets), original map resources (source evidence of authored content), and QA evidence (attributed observation or source evidence). An asset ID, file signature or screenshot alone does not establish implementation, runtime behavior or approval.

- Reuse an authorized original asset rather than recapturing, duplicating or recreating it. Preserve exact bytes and applicable artifact/revision and evidence locators. When a presentation derivative is needed, retain its original and verify lossless pixels and meaningful metadata as required by the shared standard; never silently substitute a derivative for original QA evidence.
- Embed only necessary local media, with accurate caption, alt text or equivalent, readable aspect ratio and appropriate evidence attribution. Reject unsupported active content, untrusted SVG, remote asset loading and unauthorized private content. Use trusted static renderer SVG for existing icons and diagrams.
- The developer Bug Report retains its stricter original-byte contract: existing media references, SHA-256, regular-file containment, attribution, supported signatures, inline size limit and original bytes must all agree. Its existing tracker project owner provides one prefix classification for verification and renderer MIME selection and one 32 MiB per-item inline cap. No transcoding, change to evidence identity, silent omission or claim of full decode follows from classification. Previously supported original JPEG/GIF evidence is preserved by that original-byte contract; do not weaken integrity checks to meet a preferred presentation encoding.
- PRD Production Assets remains a resource specification, not a media store. PRD Golden and existing diagram/Voice owners are unchanged. Map Details' current renderer accepts text and tables only; its authoring standard permits relevant verified visuals, but no automatic media ingestion or new image field exists in the current reader contract. Actual reader media support requires an explicit input/placement and privacy review, then bounded verification through its existing owner.

No shared asset database, persistent media cache, duplicate manifest, new renderer or cross-language runtime bridge is introduced. Full media decoding, pixel equivalence, final readability and size acceptance need actual authorized evidence; byte signatures and hashes alone are insufficient.

## Behavior system

Both continuous readers use the shared link/summary focus outline and print baseline: hide the sidebar, keep headings with following content where supported and avoid splitting rows where supported. Main-content responsive padding uses the shared spacing token but remains in each local 900px media rule; the print margin/padding reset also remains in the final local print rule. Moving these geometry declarations into the earlier shared stylesheet would allow later base layout rules to override them. Preserve cascade order rather than centralizing declarations at the expense of responsive or print behavior. Both continuous readers now use the same inset navigation focus, hover-only treatment, compact desktop rail and narrow drawer CSS. Their controls expose expanded state; the rail retains primary destinations and opens the full group on selection. The drawer closes on navigation or Escape; no-script HTML retains the full sidebar. Bug Report keeps code/media viewers, QA detail expansion and its A4 print layout; Map Details keeps native topic disclosure, table sizing and its own print layout. PRD Golden retains its existing Clean Reader, navigation and print behavior.

Navigation scripts remain local: the developer reader tracks active QA/heading anchors and viewer state, while Map Details tracks chapters/topics. Both use reading position or explicit anchor selection, not pointer movement; direct links and hash navigation preserve targets. Existing local shell handlers apply the shared compact/mobile behavior, with focus recovery and primary group access. Bug Report exposes recorded code excerpts without the viewer enhancement and guards repeated beforeprint events. Both retain native disclosure and print restoration. Do not introduce a universal controller or claim keyboard, browser or printed-page acceptance without actual observation. Use the existing document quality gates; no new test system or runtime dependency.

## Content system

The developer Bug Report and Map Details share their existing paper surface, default link color, muted footer color and native disclosure pointer cursor through `reader-base.css`. Their section containers retain existing selectors and share a 1160px maximum, 24px vertical separation, 24px/30px padding, restrained border/shadow and 28px mast title. Responsive and print overrides remain local. The shared surface covers only the existing mast, sheet and chapter families; it is not a universal card component.

| Content component | Ownership and preservation |
| --- | --- |
| Document header | Existing identity, name and applicable version; common continuous-reader mast/label/title, local applicable metadata and PRD cover |
| Section | Existing heading order, icons, spacing, divider and continuous/page layout |
| Note and analysis | Existing semantic note, expected behavior, fix and must-preserve presentation; no invented note or tone |
| Disclosure | Existing native details/summary state, shared pointer and chevron rotation; local summary layout and behavior |
| Footer and links | Shared base colors; local labels, text sizes, underline, focus, and placement |

Keep PRD Golden's cover, page grammar, optional Production Assets and footer behavior intact. No common HTML template, note component or disclosure controller is introduced where there is no equivalent existing implementation. New or visually reconciled components require the existing design approval gate.

## Table system

The continuous developer Bug Report and Map Details readers share the basic table width, collapsed borders by default, left text alignment, top-aligned cells, 14px/1.55 dense table typography, 10px/11px cell padding, natural wrapping and soft-blue column headers through `reader-base.css`. Each retains its existing local table families and data contracts. PRD and Map Details already reuse the Python technical-table helpers; PRD Golden and the default Golden technical report preserve their existing template styling.

| Table family | Ownership and preservation |
| --- | --- |
| Information | Existing label/value layout, labels, widths, alignment and wrapping |
| Data / technical | Existing column meanings, caption, units, row ordering, scroll region and source-bound values; Map Details uses a visible native table with one caption in its owning topic |
| Requirements | PRD retains its approved role-specific requirement columns and action/result meaning; no change to its Golden table helpers in this slice |
| Analysis / QA | Existing severity/issue grouping, separate-border summary override, problem/expected/fix tables, local border and spacing, paired-pane and narrow widths |

Retain specialized QA padding, severity/analysis tints, row labels, summary overrides, local borders, active issue styling, responsive and print rules, and the Map Details scroll wrapper. Map Details reader input does not distinguish essential and optional tables, so do not guess: render every table directly in its existing topic (open by default), with one native caption and no redundant table disclosure. The topic remains manually collapsible and the existing print expansion stays intact. No new input field or universal table renderer; authoring optional table disclosures would require a separately justified contract change. Preserve verified evidence and code/viewer behavior.

## Sidebar system

The two continuous readers share the desktop sidebar shell (fixed positioning, inset, width token and border), navigation group divider, and the common 680px narrow-layout width/border reset through `reader-base.css`. The developer Bug Report retains its automatic 900px/220px width and issue/group hierarchy; Map Details retains its topic hierarchy. Both add an optional 64px compact desktop rail and a 680px-or-narrower drawer, with the original non-script narrow layout retained. The continuous readers now share sidebar identity classes, group summary geometry, version tag, and inset active marker; Map Details uses numbered section labels and its existing semantic section icons. Nested QA grouping and topic links stay local. Native disclosure state and anchor navigation remain owned by the existing markup and scripts; shared CSS controls the compact/mobile shell, not domain content.

PRD Golden retains its page/navigation controls, layout and exact template bytes. Its generated sidebar now projects the PRD revision alongside the existing document type; the default Golden Technical Report projects the map release version only when the bound analysis declares consistent identity, otherwise Unconfirmed. Do not replace its navigation with the continuous-reader shell. A common sidebar template or navigation controller is not justified by the shared shell. The remaining visual alignment is subject to the existing Golden design-evolution gate.

## Icon system

Use the existing approved icon geometry first. The common semantic roles are Overview (document), Gameplay (gamepad), and Disclosure (chevron). Bug Report additionally uses its existing bug, systems/settings, human/AI, code, image and expand roles; Map Details retains Admin and Map Design. PRD Golden retains its own numbered navigation, CSS chevrons and theme/sidebar controls. These roles do not imply interchangeable SVG paths.

| Icon concern | Shared standard |
| --- | --- |
| Geometry | Trusted inline SVG, outline where appropriate; reuse an identical approved shape before adding another |
| Reader navigation reference | 16px section icon, 12px chevron, 1.7px stroke (developer Bug Report baseline) |
| Color | Use the existing semantic text/accent color; no decorative color or new severity mapping |
| Meaning | One semantic role per use; keep the adjacent text label or accessible control name |
| Disclosure | Preserve native open state, rotate the existing chevron 90 degrees when open |
| Accessibility | Decorative SVG remains aria-hidden; the labeled link/button/summary owns the interaction |

Current source comparison: Bug Report's `READER_ICONS` and Map Details' `CHEVRON` / `MAP_DETAILS_SECTIONS` contain no identical SVG path strings. Their 24/16-unit view boxes, icon sizes, strokes and placements differ. Do not normalize these or introduce an icon registry, sprite loader or runtime dependency merely to centralize unlike shapes. The identical open-disclosure rotation rule is shared in `reader-base.css` using the existing scoped selectors; all geometry, labels, local CSS, script and markup remain with their renderers. PRD Golden is not a consumer of this reader CSS. A common SVG library may be reconsidered only when an actual approved reusable shape or a separately approved visual reconciliation justifies it.

## Source reuse and implementation boundary

Shared assets may contain only presentation tokens, proven reusable CSS and trusted static SVG definitions. They cannot know map facts, QA state, source paths, project data or PRD meaning. Each existing renderer owns its own markup, validation, interaction and composition; PRD and Map Details already reuse Python core helpers. Do not duplicate those helpers.

Current source inventory at Merge 342d2d06d0901e8cfe6dea1a66562ce5cf359b6a:

- PRD Golden light palette, ordered CSS overrides, page/navigation runtime and exact-byte validation are coupled to the protected template. Use its existing TemplateAdapter boundary for any later authorized integration; do not modify Golden bytes, add an alternate Golden, or alter its validation baseline during a preservation-only pass.
- Map Details uses MAP_DETAILS_STYLE and MAP_DETAILS_SCRIPT in the existing technical report renderer; its standard technical report path separately uses the PRD Golden shell. Both are affected consumers of a shared asset proposal.
- Developer reader uses READER_CSS, READER_ICONS and READER_JS in the tracker renderer; legacy tester CSS and behavior remain separate. Its publisher checks embedded canonical JSON and HTML coverage. Preserve the existing data placement, exact IDs, evidence and paired output.
- Exact matching light palette values observed across the three sources include ink, navy, blue, line and soft; this is a candidate for source reuse, not proof that all selectors, themes, icons or component behavior are interchangeable. Reader typography, background and geometry are not identical.

Use plain static CSS and, only if beneficial, static SVG definitions. Put shared tokens in CSS, not in an additional JSON registry or generator. Load only through existing renderer owners and embed the needed assets into self-contained offline HTML. No CDN, external stylesheet, additional dependency or runtime asset request. Missing required assets must fail clearly; do not substitute an invented theme or rewrite a protected template.

The shared reader asset is [reader-base.css](../../document/kits/prd-creator/renderer/static/reader-base.css), in the existing authorized renderer static directory. The developer Bug Report and Map Details embed its common reader foundation at generation time, before their own styles. The base owns the common palette (including paper, muted text, canvas, sidebar and active navigation), default typography, body/reset rules, 252px desktop sidebar width and the 8/12/16/24px spacing values used in both readers' main layout. Bug Report retains the base font (Aptos/Segoe UI/Arial, 14px/1.55) for dense QA content; Map Details now uses the same font stack with its existing 15px/1.6 reading size. The Bug Report 220px compact sidebar override and Map Details mobile menu remain unchanged; desktop header, section container and sidebar identity geometry now share their existing CSS owner. Do not add unused spacing tokens or replace local values solely to match the reference scale. Their local CSS, markup, navigation, scripts and icons retain their own owners. The file is resolved from the renderer module location, not the working directory; it is part of the tracked source snapshot. The protected PRD Golden and standard Golden technical-report route retain their existing inline CSS and exact bytes. Legacy tester output does not load the new asset. No new permission, dependency, theme, or CSS generator is introduced.

## Shared document validation

Use the existing validation owner for the selected document. The shared validation boundary specifies what must be established, not an extra validation command, new readiness state or mandatory second pass. Do not repeat checks already performed by the current delivery gate.

| Concern | PRD | Bug Report | Map Documentation |
| --- | --- | --- | --- |
| Identity and input binding | Current approved requirements, canonical content and projection | Exact selected map, approved ledger and attributed evidence | Exact selected map, analysis and optional reader input |
| Mechanical validity | Existing PRD schema, trace, composition and asset checks | Existing ledger/projection validators and reader contract | Existing source-analysis policy, identity, content shape and reference-presence checks |
| Semantic review | Approved rules, conservation, cross-role readiness | Existing QA admission, recorded expected/observed facts and preservation | Material mechanics, applicability, original source locators and unknowns |
| Derived output | Existing exact PRD projection and Handoff gates | Existing HTML/JSON parity and publication readback | Deterministic rendering and exact staged HTML readback |
| Visual and media acceptance | Approved Golden and applicable asset review | Approved reader and verified original evidence | Approved reader; text/table renderer only |

Keep these checks distinct: identity and matching bytes establish binding, not semantic correctness; structural checks establish the checked contract, not browser or Minecraft runtime behavior. Actual approval and permission remain independent. For Map Details, a nonempty sourceRefs list does not authenticate the cited source. For Bug Report, approved issue coverage is not a full native test. Preserve the existing PRD acceptance statuses and QA proof requirements. For an ordinary document-reading question, do not initiate production validation merely for reassurance.

PRD, Technical Report and Map Details use the existing Python delivery owner for exact staged HTML publication/readback, in addition to their existing input and acceptance checks. Bug Report retains its existing pair publisher and verifies exact bytes. A mismatch fails the operation; this is readback verification, not rollback, concurrent-writer exclusion or a semantic/visual certification. See [shared document delivery and versioning](project-lifecycle.md#shared-document-delivery-and-versioning). Do not create a universal HTML validator or embed private evidence in rendered output for validation convenience.

Use the [adopted technical-document standard](../../.agent-standard/core/technical-documentation.md) for actual output review where authorized. Preserve the current test/CI holds and report actual proof, including NOT_EXECUTED for held checks.

## Change and acceptance

1. Pin selected source and exact approved references; compare actual matching definitions and all relevant consumers, including packaging and source-snapshot delivery.
2. Extract only genuinely identical rules/assets with a material reuse benefit. Preserve selector scope, order, cascade, themes, markup, anchors, data and interactions; if sharing creates more coupling than it removes, retain the document-specific owner.
3. Integrate through existing renderers and validators. Existing saved HTML remains independent; deterministic generation and current data/output contracts remain intact.
4. Review exact source and affected consumers. Use existing Golden/contract regressions and representative browser comparison when authorized, including long/dense content, navigation, offline rendering and relevant narrow/print behavior. Never treat CSS review, authored tests or hashes as proof of visual parity.
5. Remove duplication only after affected consumers and preservation checks support it. Preserve current holds; no CI/cloud substitution or unapproved local execution.

Normal generation uses the approved renderer and its existing component vocabulary, not chat-authored alternative CSS. Refactoring without intended visual change still needs source-write authority. Any actual layout, color, typography, interaction or other visible change beyond the approved baseline requires separate design review. The current document-specific contract takes precedence in a conflict until explicitly reconciled; visual approval alone does not authorize a source mutation or publication.

Current scope: the common reader base is source-integrated for developer Bug Report and Map Details. The first authorized alignment slice centralizes common color, typography and spacing ownership, adopts the common light canvas/sidebar/active and muted colors in Map Details, and aligns its font family while retaining 15px/1.6. Bug Report retains its previous palette and dense typography. The second slice aligns both continuous-reader mast/section surfaces and sidebar identity, adopts the 22px section heading and numbered Map Details navigation, and adds the common inset active marker without changing anchors, canonical facts, disclosure behavior, or domain-specific data. Responsive and print content overrides remain local. The fourth slice aligns compact desktop navigation, narrow drawer access, active reading state, direct section/issue/topic links, and no-script code excerpt readability. The generated CSS text is rearranged, so an older developer HTML/JSON pair may fail exact-current-renderer HTML comparison until regenerated under separate output authorization. Already saved HTML remains self-contained and readable. Visual/browser, repository, and production acceptance remain held. Do not claim visual parity from source review alone. The icon system shares its semantic contract and equivalent open-disclosure rotation rule, not SVG geometry. The sidebar shares shell geometry, identity, group summary, active marker and narrow reset; distinct navigation hierarchies remain local, with shared compact/mobile presentation. The third slice shares table typography, padding, wrapping, neutral column-header treatment and footer styling, removes the redundant Map Details table disclosure (all source-bound tables remain visible inside their topics), and retains specialized QA table rules and separate PRD Golden helpers. Content shares the paper surface, mast geometry, base link and full footer style and disclosure cursor; local note and topic/QA disclosure behavior remain unchanged. Behavior shares equivalent focus and print CSS plus responsive spacing tokens; order-sensitive responsive and print layout rules and existing navigation/print-state scripts remain local. All six shared-system areas have a bounded source-level integration or documented preservation decision. PRD Golden, differing reader rules and SVG geometries remain unchanged in this slice. The approved alignment direction supersedes the previous extraction-only stopping point for this workstream, not its proof gates. The fifth slice aligns generated Golden document identity within the existing brand grammar for both PRD and Technical Report; it does not change the approved template, its exact-blob assertion or production acceptance. The remaining visual reconciliation is held: the Golden sidebar still has its dark palette, 274px/70px desktop geometry and own responsive/runtime CSS; the continuous readers use light navigation and 252px/64px geometry. Preserve Golden page, package/role navigation, Production Assets, glossary, requirement/coordinate tables, language and print behavior. At the existing Golden gate, compare representative Overview, dense package/role and Production Assets pages plus the default Technical Report at Full HD; retain the approved artifact until matching visual and integration evidence supports promotion. Do not bypass this boundary with production-only CSS overrides or a second tracked Golden. Browser, keyboard/print and executable proof remain NOT_EXECUTED under current holds. Work status: bounded source integration complete for the continuous readers and Golden identity; full cross-document visual alignment and final acceptance BLOCKED on the Golden proof boundary.
