---
id: document.knowledge.agent-rules
class: DOCUMENT
domain: knowledge
role: GUIDE
authority: REFERENCE
lifecycle: ACTIVE
---

# Agent Rules — PRD-Creator conditional reference

**Owner:** root [AGENTS.md](../../../AGENTS.md), the shared `.agent-standard/methods.json` registry and `.agent-standard/core/engineering-and-review-methods.md` own method selection; the local project policy retains domain restrictions. This document supplies optional source provenance and activation examples. It is neither a new Skill nor an installed agent runtime. The [Development Workflow](work-modes/development.md) owns implementation discipline; [GITHUB_RULES.md](../../../GITHUB_RULES.md) owns GitHub mutations, proof and history. The donor branch policy is historical. The merged repository's [project policy](../../../.agent-standard/project-policy.md) owns current branch, authorization and holds.

## Eight historical source lenses — domain examples, not installation

| Lens and reviewed upstream revision | Use when | PRD-specific stop boundary |
|---|---|---|
| [Karpathy Guidelines](https://github.com/multica-ai/andrej-karpathy-skills/tree/2c606141936f1eeef17fa3043a72095b4765b9c2) | Material engineering needs assumption testing, precise scope and clear acceptance | A community-maintained adaptation, not proof of an official Andrej Karpathy Skill; one pass with Ponytail |
| [Ponytail](https://github.com/dietrichgebert/ponytail/tree/96608e078b2d5ea607c5c3b8b5a54d1c1fba6846) | Review affected producer/consumer, security and regression | Do not create another generic review lane or weaken valid tests |
| [Pstack / Poteto Mode](https://github.com/cursor/plugins/tree/2776ddd2355d6d6c8747d3964600f28daf62f049/pstack) | A real debug, incident, architecture or performance investigation needs a focused playbook | Never import autopilot, CI, merge, multi-agent or another router |
| [Harness²](https://github.com/google-research/harness2/tree/6868817518876de8fd170c6a8354daca273b6191) | A bounded, approved comparison can show whether agent/PRD reasoning improves accepted design | No production auto-optimization, recursive rollout, generated-score authority or new harness engine |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness/tree/fcc0ad462172522aaf5c93a7b2e01f6b9f0b0159) | Context isolation, scoped tool admission, session lifecycle or cancellation is the demonstrated owner | Research pattern only, not a runtime/host replacement |
| [REA](https://github.com/morluto/rea/tree/560674e2de851cec3f670be8297d28835009247a) | An authorized opaque external artifact/runtime must be examined beyond available source | Check target rights, tool/provider and allowed capture; source-first, otherwise `NOT_EXECUTED` |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/b7d5353e0130feb8c5574ef1251f8a1db1873ccb) | Actual Golden/HTML component structure, navigation, readability or accessibility is changing | Existing `document/DESIGN-CONTRACT.md` and Golden template win; browser evidence required for visual PASS |
| [Matt Pocock Skills](https://github.com/mattpocock/skills/tree/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d) | During real engineering design/diagnosis/review: domain vocabulary, deep modules, scoped specifications, falsifiable diagnosis and two-axis review | Adopt the principles inside `prd-toolkit-development` and existing code/contract owners only; no installed upstream Skill, separate reviewer, auto-TDD or ticket tracker |

For current method selection and provenance, use the shared registry; these historical SHAs identify source references used for methodological comparison, **not** an installed package, automatically loaded source or a permission to run upstream code. If a pinned reference cannot be accessed, mark it `NOT_LOADED` and continue with applicable local rules; never silently substitute an unknown latest revision.

## Cross-repository adaptation and proof boundaries

These source snapshots were consulted as **reference data**, not loaded runtime plugins, executable agents or authority over PRD-Creator. Paths refer to their own repositories and branches, with exact commits pinned to prevent silent drift.

| Source (pinned branch commit) | Adopted PRD-Creator behavior | Rejected cross-product assumption |
|---|---|---|
| [M-Lazy-Developer Local](https://github.com/OpenITStudios/M-Lazy-Developer/tree/d8688eceb4a36e8d7cd59d23cd7c8db999cfd438) | Matt Pocock's scoped engineering checks; witness-grounded Markdown/Obsidian graph navigation; negative routing/proof cases | Its two Minecraft test/improvement lanes, TypeScript analyzers, map authority and skill registry |
| [M-Minecraft-Emulator Local](https://github.com/OpenITStudios/M-Minecraft-Emulator/tree/cdc9cc6ed8fa26d6fec17539d940436e901bf4f1) | Explicit read-only graph trace and potential dependent-document discovery | Rust engine imports, executable source impact, emulator runtime or automatic Graphify/Pele/Obsidian integration |
| [M-TranslateIT Local](https://github.com/OpenITStudios/M-TranslateIT/tree/1697048b375f5605ec533d368069e4f2697c3ce5) | Negative routing contrasts and inspect-vs-write permission distinctions | Its desktop/audio agents, user-data scopes, generated app permissions and extra workflow lanes |
| [M-LazyDesigner Local](https://github.com/OpenITStudios/M-LazyDesigner/tree/8814a053a9732f67abe5e620a8bcc9fa3c4bfea9) | Explicit action/proof ceilings and source review of external Skills | Blockbench runtime grants, asset-mutation permissions or new modeling specialists |
| [M-LazyBuilder-MCP develop](https://github.com/OpenITStudios/M-LazyBuilder-MCP/tree/2ceca7d53102ddda9f58249e850a286efb9c7565) | Existing first-wrong-owner, no-overdevelopment and manual CI discipline retained | Desktop MCP operations, local test restrictions and builder branch workflow |
| [A-MIVUBI-Blockbench chatgpt-dev](https://github.com/OpenITStudios/A-MIVUBI-Blockbench/tree/7ad10882df9bd6578032048e4480a9f273be524c) | Explicit distinction between static specification proof and real visual/native/audio results | Model/texture/animation editor workflow or claims of live QA |

### Repository-native, read-only knowledge routes

The existing [repository knowledge tool](../../tools/repository_knowledge.py) provides witnessed document links and optional **document-only** reverse dependents. It ignores fake links in code fences, inline code, comments and image syntax; accepts Obsidian wiki links only with an explicit repository-root `docs/<document>.md` path (not guessed aliases); and confines targets to this repository. Its `--trace` JSON or Mermaid projection is an explanation of authored documentation relationships. `--dependents` identifies **potentially affected documentation**, not Python import consumers, code execution, PRD correctness, or an actual Obsidian/Pele/Graphify runtime.

No external source text authorizes installing a dependency, opening a browser, mutating a live project, promoting branches or invoking CI. No new permissions daemon, evaluator ledger, method registry, fourth root skill or alternate product pipeline is created. Code-level **static import** potential impact is available through `tools/source_impact.py` and its AST/line witnesses; dynamic loading, function-call analysis, real runtime dependencies and observed AI behavior comparisons remain `NOT_EXECUTED` without matching proof.

## Application by work mode

- **INSPECT / VALIDATION:** current pinned source and only the minimum proof relevant to the request; read-only unless explicit mutation scope is separately authorized. No speculative method execution.
- **SYSTEM DEVELOPMENT / MAINTENANCE:** Minimal Complete Solution in one goal/owner/consumer/evidence pass. Apply Matt Pocock's domain/interface, falsifiable diagnosis or two-axis review check only when the owner/consumer decision requires it; select conditional methods only by the canonical registry triggers; the upstream references are not separate active methods. Select the primary Skill using the shared routing contract; consult only necessary PRD-specific procedure. Do not stack development briefs or use one for agent-quality work.
- **PROJECT PRODUCTION:** use the approved brief, `prd-map-design-specification` when needed, with only its relevant SubSkill reference and existing canonical contract. Do not treat a reference method as approval for unmade gameplay decisions.
- **Design presentation:** use UI UX Pro Max for applicable readability/navigation/accessibility concerns, but preserve Golden component grammar and actual project meaning; no generic frontend redesign merely to adopt a method.

## Measuring Agent Rules itself — direct effect first

Agent Rules changed **agent routing and system-development methodology**, not the canonical Project Requirements, PRD Production or Voice authoring engines. An ordinary PRD-content A/B cannot establish that Agent Rules improved design quality: normal PROJECT PRODUCTION intentionally skips generic engineering-method evaluation. Evaluate the **direct decision boundary** first using the current [Boot and Routing Baseline](operations/boot-baseline.md#agent-rules-applicability-contrasts-operator-only): correct mode, first owner, relevant method, specialist activation, approval/write/CI safety, context use and honest evidence ceiling. An unrun routing case is a source-authored expectation, **not** evidence of AI behavior.

For a controlled before/after comparison, keep the exact **product code, semantic contracts, selected task, reference context, model/settings, tools, permissions and host capabilities** fixed. The only treatment is the root Agent Rules instruction variant (old versus new); record both exact root-policy source SHAs and what each producer actually loaded. These two **policy texts must differ**, so do not claim every source byte or full repository revision is identical. Avoid comparing unrelated full-repository revisions as though all changed files were an Agent Rules effect. Use fresh separate producer sessions per arm; randomize/counterbalance order when feasible; supply no expected answer, reviewer key or later-stage brief to producers. Preserve unedited outputs and have a different blinded reviewer cite source/output evidence before seeing which arm produced it. If independent conditions are unavailable, mark causal routing comparison `NOT_EXECUTED`, not PASS.

Observe wrong-owner/extra-specialist choices, unnecessary context reads and approval rounds, unauthorized effects, false verification claims, and completion of the original bounded task. Keep any short receipts outside the tracked repository. No new evaluator, agent or scorecard owner is needed; absence of observed benefit does not justify architecture expansion.

## PRD quality — separate non-regression evidence

Use the single [PRD Design Quality Benchmark](../../tests/design-evaluation-briefs.md) with only the selected authorized brief/revision visible to a fresh producer. Its canonical mixed-mode fixture is a repeatable regression sample, not a template that other map types must imitate. Keep the independent [Builder/Developer role review](../../tests/design-evaluation-role-review.md) and post-seal reference key hidden until initial findings are recorded. The [Voice evaluation protocol](../../tests/voice-evaluation-protocol.md) covers Voice semantics and optional heard-audio comparison. Do **not** move synthetic benchmark cases into live project data.

Where a production-system improvement genuinely changes Project Requirements or PRD semantic owners, a separate study compares (1) contradictions/unsupported rules and omissions against source, (2) Builder/Developer tasks requiring an unapproved gameplay guess, (3) needless approval rounds and regeneration, and only then (4) tool/context/time cost. Hold approved inputs, released stage, model/settings and executable context constant, and identify the single intended semantic change. For a **routing-only** change, treat design evaluation as a non-regression guardrail, not causal proof of better PRDs. Distinguish independent review from self-review, static protocol correctness from observed behavior, and source-only evidence from real browser/audio/Minecraft proof.

**No parallel owner:** project facts stay in Project Requirements; canonical prose in `work/content.md`; strict presentation in render data/renderer; accepted handoff and Voice in their existing owners. No additional method registry, permission daemon, AI-router, evaluator state, prompt database or Golden replacement is justified by these references.
