---
id: document.knowledge.decisions.golden-reference-fidelity
class: DOCUMENT
domain: knowledge
role: CONTRACT
authority: CANONICAL
lifecycle: ACTIVE
---

# Golden Reference Fidelity and Material Conservation

Date: 2026-08-12  
Refined: 2026-11-07  
Status: historical fidelity rationale; visual authority superseded 2026-12-09 by the Document Design System.

## Context

A representative AFTERSHOCK v2.4 regeneration kept the expected 30-page family and reused the Golden visual CSS/runtime, yet materially diverged from the approved document. The generated `<main>` was substantially thinner: dense requirement lists, table rows/cells, glossary coverage, and multi-paragraph gameplay explanation were compressed or omitted even though the outer page shell still matched.

Git history also showed two independent drift sources:

1. the full approved Golden HTML had been replaced in the active runtime path by a cleaned/reconstructed interpretation;
2. renderer helpers/tests had normalized Golden IDs/classes (`phase-*`, `quarry-*`, exact global IDs) into generic aliases and then tested those aliases as if they were correct.

That allowed a generated document to look approximately related to the reference while no longer using the same approved composition contract.

## Current decision — 2026-12-09

The [Document Design System](../../../../docs/system/document-design-system.md) is the sole visual authority. The existing template remains the runtime source and regression example; its historical approved bytes are available in Git, not a second visual gate. Authorized shared changes may update its styling without repeated Golden approval. Preserve the material-conservation, structural, source-binding and project handoff checks below. Browser and executable evidence remain required for corresponding PASS claims.

## Historical decision (superseded only for visual authority and byte lock)

The exact approved Golden artifact is both the canonical reference and the default runtime source.

The repository now keeps one tracked Golden path:

```text
template/golden-reference.html
→ canonical Golden evidence + default runtime source
```

Current approved Git blob:

```text
44778ec63e9a7d5c8210e0cfcc85eccf0119d228
```

A cleaned, normalized, reconstructed, generic alternative, or separately maintained runtime copy is not an acceptable replacement.

During generation, the renderer may create a temporary project-specific prepared copy through `TemplateAdapter`. That temporary file is derived execution state only; it is never checked in and never becomes another Golden authority.

The renderer may make only bounded project-specific changes in that temporary representation: sample identity metadata removal, localStorage namespacing, project metadata binding, navigation replacement, page-content replacement, glossary-data replacement, and render revision binding. The checked-in Golden CSS/runtime/DOM vocabulary remains unchanged except when actual browser evidence proves a bounded presentation defect and the user approves the matching Golden correction.

The Golden Reference remains **presentation/structure authority only**. It never supplies project-specific mechanics, story, scoring, counts, or implementation facts.

Flow 3 must separately conserve every independently actionable material rule recovered from project authority. Humanize/concise writing may shorten wording, but may not delete or flatten distinct conditions, values, exceptions, recovery behavior, scoring/reset rules, build constraints, glossary meaning, or observable results.

Flow 4 therefore requires the current compact gates:

```text
Semantic Readiness: PASS   # includes Golden Placement
Material Conservation: PASS
Visual sanity: PASS | NOT PROVEN, according to actual evidence
```

Critical/Major findings still block handoff. Golden placement is evaluated inside Semantic Readiness instead of being persisted as a duplicate `Golden Fidelity` gate.

## Why exact runtime reuse is required

The earlier idea of keeping a separate “maintainable runtime shell” was still too permissive. In practice it invited silent normalization of:

- `flow-start` into alternate IDs;
- `shared-systems`, `shared-data-reset`, and `phase-development` into `global-*` aliases;
- `phase-nav-*` into `package-nav-*`;
- `phase-context-grid` and `quarry-*` component names into generic grids/tables;
- package glossary coverage into role-filtered subsets.

Those changes were not harmless internals because the approved CSS/JS targets those exact names and because they changed what the Golden Reference actually demonstrated.

Using the exact Golden bytes as the runtime source avoids a second presentation implementation. Project facts remain safely dynamic because the renderer replaces only project-owned surfaces (`<main>`, navigation, glossary data, document metadata) rather than treating reference-project facts as authority.

Keeping only one tracked Golden file further removes alias drift without changing output. PRD regression now proves default rendering is byte-identical to rendering with the canonical Golden explicitly selected.

## Material-detail conservation

Page-count and component-presence checks can prove a shell while missing destructive semantic compression. Therefore shape parity alone is not enough.

For every independent source rule recovered in Flow 2, Flow 3 must retain one owned readable representation. Structured multi-rule content stays structured rather than being flattened into a single summary sentence for convenience.

## Responsive refinement

Actual Chromium QA of the Clockwork delivery exposed one bounded Golden presentation defect at `1000×1000`: the six-column `Complete Gameplay Journey` overflowed its readable area. The approved correction changes only the intermediate-width Golden CSS so `761–1100px` renders that journey as three columns × two rows. Widths above `1100px` keep six columns and the existing `<=760px` mobile rule remains unchanged.

This refinement does not change page identities, DOM vocabulary, project meaning, gameplay, Voice content, or the 04 Production Assets contract. The canonical Golden remains the sole tracked runtime source and regenerated project HTML remains derived source-first.

## Supersedes / refines

This decision supersedes:

- the shorthand that the “approved PRD template is preserved as a shell” when that wording permits a reduced reconstruction;
- the initial 2026-08-12 split where the file then named `golden-sample.html` (now `golden-reference.html`) was exact but a separate runtime file could remain a cleaned interpretation;
- the later two-path alias arrangement where `golden-reference.html` and `runtime-template.html` intentionally carried identical bytes. The alias no longer provides value because the renderer can consume the canonical Golden directly and prepare its temporary runtime copy itself.

It refines “Golden References are references, not project requirements”:

- still true for project facts/mechanics;
- **not** true for the explicitly approved visible document composition, runtime DOM vocabulary, interaction behavior, and demonstrated information-density standard.

## Bounded reader correction — 2026-11-07

A reader-first correction restores Golden navigation hierarchy in generated PRDs, keeps detailed links out of Overview mode and makes adaptive Journey columns obey Golden responsive media rules. This is one updated Golden artifact and one renderer projection; it preserves the stable page family, project meaning and IDs. Exact generated-browser visual acceptance remains a separate requirement.

## P1 reader typography and table semantics — 2026-11-07

The approved Golden revision increases screen-only text legibility, restores a proper Overview heading hierarchy and supplies document-reading focus visibility. Renderer table helpers now give existing Development, Build, Gameplay and Score tables bilingual non-visual captions and column scope. No project rules or semantic fields were dropped, no new control was added, and print typography remains separately owned. Browser inspection of generated PRDs is still required before a visual PASS claim.

## Mobile sidebar keyboard focus correction — 2026-11-07

A bounded correction makes the existing mobile sidebar inert when visually closed, moves keyboard focus into the opened navigation, and restores focus to the Menu button after dismissal. The Golden shell retains the same DOM vocabulary and visible controls. Browser automation now checks the actual mobile open/close focus and inert behavior; repository-wide visual PASS remains unclaimed until the exact build is executed in the matching environment.

## Clean Reader single-view implementation — 2026-11-07

With the minimal reader design approved by the user, the canonical Golden shell eliminates Theme and Overview / Full Detail panels and displays the complete specification without mode-dependent hiding. EN/ID remains only for bilingual documents, positioned after the scrollable navigation at the bottom of the sidebar. The renderer and existing navigation remain authoritative; old saved mode/theme state no longer controls presentation. Browser QA flags hidden technical pages and removed controls. Actual generated-document browser, print, and user QA remain required before Local promotion.

## English-only output decision — 2026-11-07

At the user's direction, future generated documents use English only. The Golden EN/ID selector and runtime language-switch logic are removed; render-data validation accepts only `["en"]`, and generated HTML does not carry Indonesian text alternatives. Glossary projection uses English terms by canonical phase. Source briefs may remain in their original language, but approved meaning is written in English upstream of rendering. Historical approved outputs are unchanged.

## Desktop-first navigation and interaction polish — 2026-11-07

The approved desktop reader keeps all sections and requirements while reducing sidebar clutter: groups begin collapsed and the active context expands only as navigation changes. Desktop navigation text is enlarged without changing print or basic responsive safeguards. Repeated clickable glossary terms are limited to one occurrence per stable key per sheet, leaving all plain-text occurrences and Terms Used definitions intact. Production Assets Copy reports success only after an actual clipboard API or fallback success. No mobile-specific preview is required for this user-directed design phase.

## Desktop document flow and grouped requirement readability — 2026-11-07

The approved Clean Reader now treats desktop reading as a continuous, content-sized document: the page-head stays as a small location marker, repeated print-style page-foot blocks are hidden only on screen, and the A4 print stylesheet retains its printer layout. Existing grouped requirement headings become semantic table row headers without altering accepted rows, columns or values, with a subtle desktop row-tracking hover. Package role links were already limited to the active package; no new sidebar behavior is introduced. Real generated-output browser and A4 visual acceptance remain required before Local promotion.

## Accessible document location and Gameplay Information semantics — 2026-11-07

The current single-page reader marks the active sidebar section with one aria-current="location" link, preferring a package-role leaf when it shares an anchor with a parent link. Every Gameplay Information field label is a row header while keeping the original two-column display, wording, row order, and A4 styles. The browser verifier now rejects tables lacking both column and row headers rather than passing an empty column-header list. This is a bounded semantic/navigation correction; generated-output browser/A4 and repository test execution remain unverified.

## Single desktop format — 2026-12-06

The current user decision supersedes earlier routine multi-viewport and A4
visual acceptance requirements, including the historical Local promotion
descriptions above. The sole visual target is the one Full HD desktop HTML
reader defined in [Design Contract](../../../kits/prd-creator/document/DESIGN-CONTRACT.md#single-desktop-format).
Existing Golden bytes, incidental responsive/print behavior and semantic,
mechanical, approval and branch gates remain unchanged. No automatic PDF
output or mobile/device review is required by the normal verifier.

## Proof boundary

Repository and PRD CI prove exact artifact retention, Golden DOM projection contracts, default-vs-explicit Golden byte parity, material-conservation handoff gating, and deterministic generation behavior.

Browser-level visual claims require actual browser evidence for the exact artifact under review.
