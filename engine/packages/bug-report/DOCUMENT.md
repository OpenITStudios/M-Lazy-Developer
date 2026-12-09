# Bug Report Client HTML Contract

This file owns the HTML presentation grammar for client-facing bug reports.

Bug Report V2 owns facts. HTML owns only how those facts are presented clearly.

For shared developer-reader presentation maintenance, use the [Document Design System](../../../docs/system/document-design-system.md). This does not replace the approved developer-reader design or the separate default tester presentation contract.

## Reader goal

A client or tester should understand, in this order:

1. which map/version is being reviewed;
2. how many gameplay-relevant issues are open;
3. which issues need attention first;
4. what the player experiences;
5. how to reproduce it using a clear in-game path;
6. what was observed versus expected;
7. whether the bug has been verified fixed during retest;
8. technical/root-cause detail only when needed.

## Reportability boundary

Default client output is intentionally strict.

```text
grounded design contradiction
+ player-visible gameplay impact
+ tester-verifiable in-game trigger
+ Blocker or Major severity
→ visible in default HTML
```

Do not surface by default:

- designed behavior;
- ambiguous intent;
- technical anomalies with no player-visible consequence;
- cosmetic or limited Minor issues;
- internal metadata mismatches that do not affect play.

Minor issues remain canonical when legitimately recorded and can be included explicitly.

## Issue wording

`Issue` must describe what the player experiences.

Good:

```text
After retry, the enemy flag is missing and the objective cannot be completed.
```

Bad:

```text
A race condition between reset callbacks leaves stale flag state.
```

Technical cause belongs in AI Analysis / developer detail, not the client Issue.

## Severity

### Blocker

Use only when the player cannot normally continue, the objective cannot be completed, the match cannot start, the game crashes/freezes, or recovery requires leaving/restarting outside normal gameplay.

### Major

Use when a core mechanic, important player state, or fairness is materially wrong but the game can still continue or recover through normal play.

### Minor

Use for limited player-visible defects that do not materially affect core gameplay. Hidden from default HTML.

## Structure

```text
Map header
Map Version | Tested Version | Open Issues | Severity

Bug 01 row
Fixed checkbox | Severity | Category | Bug title | See details

Expanded Bug 01
Issue
How to Reproduce
Observed
Expected
Resolution, when available
Technical Detail, when available

Bug 02 row
...
```

Each bug row is its own retest surface: one bug equals one Fixed checkbox. Details are collapsed by default and can be expanded with See details. Checking a bug means the tester has verified that bug as fixed in that HTML copy; it does not mutate canonical bug state. Reproduction steps remain instructional text and are never checkbox state.

A tester should check Fixed only after:
1. following the listed How to Reproduce path;
2. confirming the previous Observed wrong behavior no longer occurs; and
3. confirming the Expected result now occurs.

Every visible bug detail must therefore be self-sufficient: the reader should not need source code, another document, or prior chat context to understand what is wrong and how to retest it.

Each input report represents one map. One generated HTML therefore corresponds to one map and forms a natural printable page/report unit.

## HTML requirements

- self-contained file;
- inline CSS;
- no JavaScript requirement;
- no network assets;
- responsive layout;
- print-safe A4 CSS;
- bug cards should avoid page breaks where practical;
- severity must always be written as text;
- implementation details stay out of the primary Issue/Tester layer;
- engineering details may appear in a separate collapsible/printable Technical Analysis layer when canonical data exists.

## Explicit developer document projection

The approved unified developer report uses the existing client-document projection with `purpose: "developer"`. This selects all approved open BUG records, including Minor; fixed bugs, DESIGN_MISMATCH and developer notes stay outside that population. It is not an admission change. The default tester projection remains unchanged. Overview counts and navigation are derived from one issue collection; group entries contain canonical issue IDs, never duplicate issue detail. Preserve approved QA number, placement, display category, attributed findings, media references and precise source locators. The legacy ordinal is not a stable QA alias; if no alias is recorded, use the canonical ID. Missing placement/category blocks publication rather than hiding a bug or guessing a group. The presence of an evidence reference or discovery origin does not establish native gameplay. Report-level testing context and artifact identity remain separate from map version.

The explicit developer projection is integrated with the existing tracker renderer and scoped publisher at source level. The approved developer UI has two logical sections, Overview and Bug List (Gameplay / Systems). Overview groups severity summaries and links to each canonical QA detail. In Report Summary, render Total Issues exactly once in a full-width row above the existing severity and category breakdown; keep Testing Information below Report Summary in Overview. Reuse the existing icons, counts and layout components. Sidebar issue numbering restarts per area and does not replace the stable QA alias. Human Playtest and AI Findings retain their separate evidence attribution within a single QA disclosure; only applicable panes are rendered. Recorded Trigger retains the canonical path and its recorded provenance without implying a completed retest. The same approved issue has exactly one detail article; both summary and sidebar links must cover the same population and the sidebar must retain area order and local numbering. The embedded inert JSON before CSS, complete companion JSON parity, media IDs and source-reference indices support selective AI reading without a second data model. See the [existing tracker consumption procedure](../../../tooling/bug-report-documents/tracker/README.md#ai-report-consumption--structured-data-first). Do not route developer context through the legacy tester export or silently remove existing tester controls. Actual publication, browser and native acceptance require separate matching evidence.

## Authority chain

```text
Bug Report V2
→ projectBugReportClientDocument()
→ reviewBugReportClientDocument()
→ HTML renderer
```

HTML never becomes a second source of truth.

## Non-goals

Do not add:

- DOCX generation;
- LibreOffice conversion;
- Python document dependencies;
- Vite publication flow;
- SaaS rendering;
- decorative cover pages;
- project-management dashboards or a second tracking system;
- a second report schema.

Browser Print may be used for an occasional PDF snapshot, but PDF is not a separately generated canonical report format.
