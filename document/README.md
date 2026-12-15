# Game Design — Document (PRD-Creator internal kit)

This package is part of M-Lazy-Developer. Use the [merged project policy](../.agent-standard/project-policy.md) and [shared workspace](../workspace/README.md#document-package). Original donor branch/CI rules are historical; source-level integration is not runtime verification.

PRD-Creator is an AI-assisted **Minecraft map Game Design and PRD production** system. It starts from a new project brief, goals, constraints and optional sources—even when **no map has been built**—and develops approved gameplay/system decisions into a development-ready PRD. Production Assets and Voice are optional downstream scopes. It does **not** build or QA a running Minecraft world.

## Canonical Workflow

```text
Project Setup
→ Project Requirements
→ PRD Production
   └─ Production Assets when required
→ PRD Handoff
→ Voice Requirements when Voice is justified
→ Voice Production
→ Voice Delivery
```

These names are used consistently in repository policy, package docs, operator communication, and generated Production Assets navigation. Numbered stage aliases are not part of the current workflow vocabulary.

The generated PRD keeps `01 Overview`, `02 Gameplay Flow`, and `03 Development` only as document-section ordinals from the approved Golden design. **Production Assets is displayed by name, without a workflow number.**

Machine lifecycle states such as `handoff_ready`, `voice_requirements_ready`, `voice_script_ready`, and `voice_delivery_ready` are implementation state values only; they do not create alternate human workflow names.

## Start designing a new map

Provide the map's intended experience, audience, objectives and any known
constraints. This can be a short brief: a `.mcworld`, codebase or previously
built map is **not** required. The AI recovers what is already decided,
develops actionable game-design proposals for consequential gaps, and requests
approval only for material choices before writing the canonical specification.

The [single production workflow](docs/foundation/01-production-flow.md)
defines each flow's input, work, output and completion gate; the
[PRD production skill](.agents/skills/prd-map-design-specification/SKILL.md) routes actual project work.
Gameplay, Level Design and Developer describe what **should be built**, not
what is already implemented. Runtime testing belongs after PRD Handoff.

## AI-assisted authoring vs. mechanical CLI

PRD-Creator is an **agent-guided design workflow**, not a standalone
natural-language-to-PRD CLI. An AI agent that has actually loaded the applicable
repository instructions and project sources may recover requirements, propose
material Game Design choices, and author the canonical project files.
`tools/prd.py` operates on those files to build, inspect, trace, and validate
their mechanical contracts; it does not autonomously approve gameplay decisions,
generate a PRD from a brief, or test a Minecraft world.

For ChatGPT or another remote host, use the [production runtime access contract](workspace/README.md#production-runtime-access). Source access is not execution access; reuse a revision-matched system snapshot and an authorized private project workspace. Existing repository test holds and delivery gates remain in effect.

For a first-time project, the operator can give the agent a request such as:

> Design a new Minecraft map from this brief: [experience, players/audience,
> intended edition, gameplay goals, constraints, and any optional sources].
> The world has not been built. Distinguish approved requirements from material
> design proposals. Ask for approval only where alternative outcomes materially
> change gameplay. After those decisions are settled, prepare an actionable
> Gameplay, Level Design, and Developer PRD with source-grounded acceptance
> expectations. Do not claim implemented-world or runtime QA results.

Expected division of responsibility:

| Step | Agent / human design responsibility | Mechanical tool responsibility |
|---|---|---|
| Project Requirements | Establish source authority; expose consequential unresolved choices; obtain actual approval when needed | Validate declared project state and current requirement-revision bindings |
| PRD Production | Write canonical `work/content.md` and strict `work/render-data.json` without inventing gameplay policy | Validate the projection and render deterministic output |
| PRD Handoff | Review source fidelity, cross-role buildability, and material conservation; record only genuine review outcomes | Check exact-byte acceptance, package integrity, and handoff consistency |

The AI-facing request is an example of how to start, **not an executable
CLI command or automatic authorization to edit a client project**. Project
files stay in the authorized private/local workspace. The operator should
not be required to hand-edit source/requirement IDs, hashes, or workflow state.
A passing mechanical command is not independent approval, semantic acceptance,
browser visual evidence, or runtime testing.

## Reading change-only client PRDs

Some client PRDs list only overrides to an older design specification and mix settled rules with proposals, playtest candidates, and values the delivery team must propose. **Do not treat that document as a complete approved specification.** Recover the inherited baseline first, apply each override only to the rule and scope it actually changes, then separate build decisions from pending approvals and test hypotheses. The [layered-source guidance](kits/prd-creator/intake/SOURCE-INTAKE.md#layered-specifications-and-document-local-decisions) owns the exact distinction; it uses the existing Project Requirements records, not an additional workflow or status system.

## PRD Information Architecture 4.0

The current PRD composition follows approved project meaning rather than
forcing four shared-system pages or a separate narrative introduction.
Every gameplay package retains Gameplay, Level Design, and Developer
responsibilities. **Expected Outcomes / Acceptance** are available inside
that package's Developer page and through an in-page QA link, using the
existing accepted `package.acceptance` source.

Shared/global sections and journey pages appear only when justified. The
underlying Golden HTML shell and existing section identities are preserved;
no project source, client output, or older accepted delivery is migrated
automatically. The source-first meaning and human review boundaries stay
authoritative; a passing renderer does not authenticate gameplay decisions.

## Input → Output

| Input | Processing | Output |
|---|---|---|
| New map brief / current instruction | Project Requirements, including material Game Design proposals | approved requirement and design revision |
| Approved Project Requirements revision | PRD Production | buildable Gameplay, Level Design and Developer specification |
| Approved gameplay/build needs | Production Assets | actionable resource requirements |
| Approved Voice needs | Voice Requirements → Voice Production → Voice Delivery | Eleven v4-default, v3-compatible Voice Production |

Normal delivery:

```text
output/
└── v<document.version>/
    └── prd.html
```

HTML is the sole deliverable. Internal state, canonical Markdown and render data remain available for authoring and validation, not parallel deliverables. Readers and AI use the existing HTML section/role navigation; AI working inside the project may read the relevant canonical source directly. Historical auxiliary output files are neither generated nor required; do not delete them automatically. Generated delivery is never source of truth. Fix the first wrong canonical owner and regenerate.

## Canonical Golden HTML delivery

For an authorized project with current, approved Project Requirements, the AI authors canonical `work/content.md` and `work/render-data.json`; the CLI does not invent those files from a brief. Use the same existing renderer and validators from the merged repository root, only after the [private project preflight and runtime requirements](../workspace/README.md#document-package) are satisfied:

```bash
python document/tools/prd.py --production build workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production deliver workspace/projects/<project-id>/design/prd --preview  # validated preview, not handoff
python document/tools/prd.py --production deliver workspace/projects/<project-id>/design/prd            # requires current PRD Handoff
```

For a settled brief, work continuously through Requirements, Production and Handoff; ask only about material undecided rules. The [default execution path](docs/foundation/01-production-flow.md#default-execution-path) and [Production artifact gate](.agents/skills/prd-map-design-specification/SKILL.md#required-prd-output-check) own the procedure. The commands above are alternatives by requested delivery scope: build only missing/stale output, use preview delivery when requested, and use final delivery after current acceptance is recorded. Do not run standalone validators just to duplicate the delivery gate.

`build` refuses incomplete Project Requirements or missing canonical source. `deliver` is a **read-only delivery gate**; it releases `output/v<version>/prd.html` only when the relevant full PRD or PRD Handoff validation passes. A blocked result returns no HTML path. It does not authenticate actual human approval, semantic design fidelity or browser visual quality. Never substitute independent DOCX/Markdown/custom HTML for the requested Golden PRD.

## Map Guide

For existing maps, use [Shared Map Analysis](../docs/analysis/README.md#shared-map-analysis) and the [Map Guide route](../workspace/README.md#technical-report). The existing operator CLI consumes an exact hash-bound analysis and generates a Golden HTML source projection for the current private map or level. Do not invent requirements, runtime behavior or completion. Material mechanics must be reviewed against the original source. [Bug Report](../workspace/README.md#bug-report) uses the existing scoped Bug Tracker publisher; admission, proof and ledger updates retain their [independent existing QA contract](../docs/analysis/gameplay-bug-report-v2.md).

### Map Guide — approved reader-facing documentation standard

<a id="map-details--approved-reader-facing-documentation-standard"></a>

For read-only AI consumption, use [structured document reading](../docs/system/skill-routing.md#structured-document-reading): prefer the authorized exact analysis and matching private reader content, and expand only relevant topics and source references. HTML-only reading remains a limited presentation view.

For shared reader presentation maintenance, use the [Document Design System](../docs/system/document-design-system.md). The Document Design System owns visual decisions; preserve the approved reader layout and interaction outside explicit scope.

Map Guide is the human-readable existing-map documentation presentation within **Document / Report**, not a new product function, Skill, PRD, bug ledger, analysis schema or independent gameplay authority. Use the approved private Map Details example as the visual reference; do not commit customer map content or assets to source. This standard records the approved authoring and presentation method. The historical `technical-report` command retains its internal default source projection. The approved reader presentation uses the same hash-bound delivery owner; neither path is a separate document type. Semantic authoring and review, optional verified media, and browser acceptance remain separate; source integration is not execution or full format acceptance.

For a selected private project or level, use the existing `technical-report` command with the additional paired arguments `--reader-content <private-reader.json> --expected-reader-sha256 <reader-sha256>`. The reader input is an ephemeral presentation draft, not a second analysis schema or canonical project state. It contains `analysisSha256`, `sections`, and an optional reviewed `mapName` display label (required if the analysis has no level name); section keys are `overview`, `gameplay`, `admin`, `mapDesign` in fixed order, with Overview and Gameplay required and empty optional sections omitted. Each section holds topics with `title`, plain-text `paragraphs`, private `sourceRefs`, and optional `tables` (`title`, `columns`, `rows` of plain text). Keep material rules in paragraphs and optional lookup data in tables. Reconcile version and edition claims with the selected source; unknown release labels remain unconfirmed. The renderer escapes supplied text, does not automatically extract admin codes or materialize media, and does not authenticate references or semantic completeness. Review all claims and privacy before delivery; do not include private codes in general reader content. Both presentations deliberately share the existing private `output/technical-report.html` slot; explicit reader delivery replaces only that derived file. Preserve the exact approved HTML separately in authorized private storage together with the private reader input, analysis and existing CLI response (map/analysis/reader SHA-256, supplied engine commit and output readback SHA-256). The receipt binds recorded inputs and readback bytes, not semantic correctness, independent execution attestation or user approval. No new workspace permission, path or publication grant.

#### Authoring method

1. Select the exact map, release and edition(s); prefer a same-version raw ZIP, otherwise the selected .mcworld. Pin the artifact and source identities privately. Inspect actual configuration, scripts, entities, items, resource packs and relevant release documentation. Treat historical PRDs and guides as context; reconcile discrepancies against current implementation and keep unknowns explicit. If raw source and the distributed world differ, use the selected released build for actual gameplay claims. Keep release, edition and export metadata identities distinct; verify edition equivalence before combining them. Do not infer native behavior from asset presence or source alone.
2. Reconstruct the complete player journey in order: lobby/team selection → start → class/loadout → active gameplay and its supporting mechanics → terminal conditions → results/return. For nonlinear or level-based games, retain their actual flow and applicable level-specific rules. Distinguish player-facing gameplay, admin-only operation and map implementation. Check edition differences without duplicating shared mechanics.
3. For each applicable mechanic, capture activation, behavior, exact authored values and units, constraints, feedback, failure/reset/recovery and interactions. Cover economy, shop, abilities, damage, timing, objectives, scoring, progression, death, reconnect and cleanup only where present. Trace material claims to the selected source; check gaps, conflicts and edge conditions. Do not invent features, values, coordinates or test outcomes. Keep each fact in its natural home; avoid a separate balancing section that forces the reader to jump between a rule and its parameters.
4. Compose one self-contained English HTML document for the reader. Keep the main narrative concise and complete, with actual parameters beside their mechanics; render source-bound tables within their owning topic; use existing topic disclosure for optional detail, not a second table disclosure inferred from table length. Use concise labels and natural English, short paragraphs, and separate conditions or exceptions into their own lines or labeled paragraphs. Preserve material rules while removing duplication. Report unresolved material facts or limits neutrally where they affect use; retain internal evidence, hashes, source paths and production/QA receipts in the authorized private evidence context, not a visible source dump, prompt, disclaimer, or AI-process narrative in the reader document.

#### Information architecture

| Main section | Content responsibility |
|---|---|
| 01 Overview | Game objective, match format, player capacity, editions and other applicable overview facts. |
| 02 Gameplay | Chronological player journey including relevant lobby, start, classes, core mechanics, economy/shop, building, objectives, communication, respawn, comeback, victory, results/statistics and leaderboard. Adapt the subtopics to the actual map; no empty or speculative categories. |
| 03 Admin | Admin Settings first (access, permissions, configuration), then match settings, controls, player/spectator management, recovery, commands and administrative data retrieval/export as applicable. Check both raw source and the released world for the actual admin mechanism and command syntax. Include verified access codes only in an explicitly authorized private admin document; omit the code subsection if no code exists. Never publish codes in source or a general reader document. |
| 04 Map Design | Actual layout, coordinates, regions/protected zones, entities, items, visual/audio resources and technical data structure as applicable. Distinguish the authored configuration from unverified physical/runtime observations. |

#### Presentation contract

- Use one vertically scrollable page with a sidebar that links to section/subsection anchors and follows the active reading position. No tab-only content, dashboard widgets or global Expand All/Collapse All controls. Main topics have local keyboard-operable expand/collapse, open by default. All source-bound tables are directly visible inside their owning topic; retain native topic disclosure and existing print expansion. Do not invent an optional-table classification or hide a table in a redundant disclosure. Sidebar category groups can collapse. Keep the full heading clickable, with one consistent SVG outline chevron adjacent to the left of its text (right when closed, down when open). Use consistent outline icons for the four main categories; no emoji, icon fonts or external icon dependencies.
- Header identity: Map Guide, actual map name, clearly labeled map version, and edition(s) if relevant. Footer at each main section shows map/version and section position (e.g. 02 / 04 — Gameplay); use physical pagination only for print when applicable.
- Use the shared Document Design System palette: dark by default on screen, light print; preserve existing semantic roles, alternating rows and subtle borders; no full reward-column tint. Use restrained green for benefits, amber for restrictions, red for penalties and blue/red for actual team identity when meaningful, with text labels. Never rely on color alone; do not color-code every section or cell.
- Consistent typography and spacing: system sans-serif, body 15px / 1.6, tables 14px / 1.5, topic headings 20px, subsection headings 16px, secondary labels 13px; adapt responsively while preserving hierarchy. Use a 4/8/12/16/24/32px spacing rhythm. Avoid broken words, narrow first columns, excessive table density and redundant small tables. Let rows expand and text wrap at word boundaries; use suitable column widths, and accessible local horizontal scrolling only for genuinely wide tables on small screens. No whole-page horizontal overflow.
- Use relevant actual map visuals near the explanation they support: original HUD icons, abilities, flags, indicators, resource assets, thumbnails or available verified screenshots. Preserve native pixel information and aspect ratio; use the [shared media and asset handling contract](../docs/system/document-design-system.md#media-and-asset-handling). The current Map Guide text/table renderer does not yet ingest media; do not invent a reader media field or claim a manually composed image-bearing HTML is canonical renderer output. Label the asset accurately and distinguish standalone UI assets from screenshots; do not fabricate in-game evidence. Embed media and SVG locally for offline reading. Avoid decorative or repeated visuals; no external fonts, scripts, or media. Omit raw texture atlases and other assets that are unreadable or do not help the reader; do not impose a visual quota.
- Do not include a reader-facing Implementation Details/source inventory, SHA table, review-draft banner, instructions on how to use the document, branding unrelated to map identity, or hidden production narrative. Technical data belongs in useful Map Design tables, not an implementation-file dump. Keep private traceability separately; do not remove material evidence qualifiers from canonical machine/analysis outputs.

#### Review and close

Use the [shared document validation boundary](../docs/system/document-design-system.md#shared-document-validation). The existing source-projection delivery verifies exact staged HTML readback; semantic source review and visual acceptance remain independent.

Review the actual output from three perspectives in the existing Understand → Solve → Verify → Close SOP: (1) source coverage and accuracy, comparing selected artifacts and material claims, including omitted mechanics and edition differences; (2) reader flow, completeness, natural terminology, paragraph rhythm, duplication and micro-layout; (3) actual HTML structure and browser behavior where available, including anchor navigation, disclosure defaults, icon alignment, consistent font/spacing/color, all tables opened, narrow layouts (320px) and representative wider widths, image decoding, aspect ratio, offline behavior and print where relevant. Describe existing behavior without redesigning it: intentional gameplay rules and storage limits are not defects merely because another design is possible. Report source discrepancies and genuinely unresolved behavior separately from optional improvements; no map repair or balancing proposal is implied by documentation. Omit inapplicable or empty sections. Correct material documentation defects and repeat affected checks only. Record actual checks and unresolved blind spots privately/in the delivery response; distinguish approval of the document from runtime validation. Stop at the available proof level. Retain the exact approved HTML privately as the reference for future maps.

Use the [shared technical-document standard](../.agent-standard/core/technical-documentation.md) and [existing Map Guide source/permission gate](../workspace/README.md#technical-report). Do not claim the canonical renderer produced a manually authored review artifact, invent a canonical analysis snapshot, or bypass required private delivery gates. Do not change the PRD Golden, Bug Report, engine, or QA state for this presentation standard.

## Branch Model

`Merge` is the only authorized consolidation source branch. Follow [root AgentSkill rules](../AGENTS.md), [GitHub execution policy](../GITHUB_RULES.md) and the [merged project policy](../.agent-standard/project-policy.md). No automatic promotion, release, CI or held validation.

## Repository Navigation and Continuity

Repository knowledge starts at the [merged root router](../docs/README.md), then the [Document package router](docs/README.md) and exact [Production Foundation](docs/foundation/README.md) or [Repository Knowledge](docs/knowledge/README.md) owner. Current/future development *intent* lives in [Planning](../planning/development.md#prd-creator-consolidation-2026-12-06); implementation continuity belongs to current GitHub source and topic-specific commits, not an always-active `next-action` file.

For a known owner, read the exact pinned source directly. The [on-demand graph navigation guidance](docs/knowledge/README.md#graph-navigation-read-only) explains when a connector is sufficient and when the checkout-based graph tools add evidence.

Optional read-only lookup from the merged root (no persistent index):

```bash
npm run retrieve:repository -- --summary
npm run retrieve:repository -- "voice requirements" --domain foundation,prd-voice
npm run retrieve:repository -- --id document.foundation.prd-production
```

The retained package-local Python reader is for explicit historical review and package verification, not a parallel normal retrieval route.

Changes to approved project state may invalidate optional downstream acceptance. Route exact affected checks with the existing CLI:

```bash
python document/tools/prd.py --production impact state/requirement-register.yaml --project workspace/projects/<project-id>/design/prd --json
python document/tools/prd.py --production trace workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production revision workspace/projects/<project-id>/design/prd --before /path/to/previous-requirements.yaml
```

The `revision` command compares a caller-supplied prior register with the current
one; it does not create a history copy or modify project files. Known REQ locations
come from the existing trace audit and are not semantic PASS. Changed SHA bindings
and unmarked downstream dependencies still require their proper reviews.

This impact result identifies possibly affected checks, not a substitute for semantic approval, a browser observation, or heard audio. The merged branch retains its CI and validation holds; donor repository-level checks require reconciliation with the merged layout.

## Validation hold

Do not dispatch donor workflows or run repository validation during this source-integration phase. The original verifier and tests remain source evidence until authorized validation on matching source becomes available.

## PRD Design Quality Benchmark

PRD-Creator uses **one** multi-scenario development benchmark:
[PRD Design Quality Benchmark](tests/design-evaluation-briefs.md). Its internal
receipt ID is `PRD-DESIGN-QUALITY`, and the canonical synthetic scenario is
[Crossroads Campus — Multi-System Map](tests/design-evaluation-cases/multi-system-map.md)
combines a solo puzzle, independent multiplayer rounds and facilitated group
learning under the **same universal PRD standard**. The same benchmark also
accepts other authorized scenario briefs without inventing new per-genre
templates or test modes.

The evaluation checks current source fidelity, material design decisions,
Gameplay/Builder/Developer handoff, expected outcomes and optional approved
revisions. Conditional mechanics absent from a brief are not required.
[Independent role review](tests/design-evaluation-role-review.md) and the
[post-seal adjudication key](tests/design-evaluation-key.md) are **reviewer
material**, never producer input. Existing `tools/semantic_calibration.py`
seals input/output and review evidence; it **does not generate a PRD or judge
semantic quality**. Until an actual separately reviewed run occurs, benchmark
quality remains `NOT EXECUTED`. The retired SOLO/ARENA case files remain
recoverable in Git history, not as parallel active benchmark cases.

## Developer Quick Start

For authorized Game Design preview in ChatGPT, use the available Python 3.11 or 3.12 interpreter with the existing runtime lock (PyYAML 6.0.3). Python 3.12 preview is supported by the observed Relay Vault build and mechanical delivery at Merge `b4d5708681ddbfb1170ffe64e79b2f8571802927` (Python 3.12.16, PyYAML 6.0.3); no renderer or dependency change was necessary. This is scoped PRD preview evidence, not full package, browser, Voice, Map Guide or local-PC compatibility proof. Do not automatically install dependencies or run the retained donor checks; use the merged project policy. For authorized production, use the existing Golden delivery commands above from the merged repository root. For separately authorized full executable validation, the existing root `npm run verify:full` includes `npm run verify:document`, which uses the retained package verifier, Python dependency integrity, Ruff, mypy and full unittest/coverage checks under Python 3.11 with the existing locks. The Node-only `verify:repository` and `verify:source` remain available for their bounded scopes. No command installs dependencies or changes execution permission. Repository-wide and development validation remain held. Authorized preview delivery includes only its existing mechanical PRD validation.

Project data stays private under the shared workspace, never under this source package.

## Package Architecture

```text
kits/prd-creator/
├─ intake/              Project Requirements
├─ document/            PRD Production + PRD Handoff
├─ production-assets/   Production Assets
├─ voice/               Voice Requirements + Voice Production + Voice Delivery
├─ shared/              strict machine contracts
├─ renderer/            deterministic rendering + transactional delivery
├─ validator/           canonical mechanical gates
└─ template/            protected Golden/runtime bytes
```

Core machine invariants remain unchanged:

```text
requirement-register bytes → approved_requirement_sha256
source-inventory bytes     → approved_source_inventory_sha256
content.md bytes           → render-data.canonical_content_sha256
Owner ID → Moment ID       → AST / VO resource identity
PRD Handoff                → exact render-data + asset-requirements bindings
Voice Delivery             → exact voice-production binding
```

## Skill boundaries

Toolkit maintenance uses IMPROVE SYSTEM on the authorized Merge branch; Game Design uses the toolkit to create or revise private project specifications with explicit project permission. See the [Skill Catalog](docs/knowledge/skills/README.md) for the current Skill IDs and activation boundaries. Neither work domain authorizes changes in the other.

## Repository Map

```text
.agents/skills/      reusable semantic judgment
docs/foundation/     durable production policy
docs/knowledge/      continuation, ownership, decisions, evidence
kits/prd-creator/    production procedure + implementation
tests/               executable regression contracts
tools/               repository verification/operator facade
workspace/           retained package guidance; root workspace owns project data
```

## Working Principle

```text
identify mode
→ find first wrong/changed owner
→ read only required context
→ update canonical source
→ regenerate derived output once
→ run the proof that can falsify the changed claim
→ stop
```

The current package version is owned by [kits/prd-creator/README.md](kits/prd-creator/README.md). See [CHANGELOG.md](CHANGELOG.md) for product history.

## License

This repository is **not open source**. Its use is restricted to the copyright holder and explicitly authorized collaborators; GitHub visibility does not grant reuse rights. See [LICENSE](LICENSE).
