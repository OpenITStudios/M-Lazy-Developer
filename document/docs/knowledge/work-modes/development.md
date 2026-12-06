---
id: document.knowledge.development
class: DOCUMENT
domain: knowledge
role: WORKFLOW
authority: CANONICAL
lifecycle: ACTIVE
---

# Development Workflow

Updated: 2026-12-03

This file is the human-readable lifecycle overview for **repository/system Development**. The PRD-specific implementation procedure is `.agents/skills/prd-toolkit-development/SKILL.md`; shared Skill selection remains with `.agent-standard/core/decision-routing-and-ownership.md`. Do not duplicate either procedure here.

Normal project Production Execution does **not** use this workflow.

## Entry

Development changes the PRD-Creator toolkit itself, not a map or client PRD. Recover repository continuity before authorized Development:

```text
AGENTS.md
→ .agent-standard/profile.json + project-policy.md
→ GITHUB_RULES.md for GitHub work
→ CONTEXT.md + current owner
→ topic-related commits only for material gaps
→ shared routing decision + relevant PRD owner
```

`CONTEXT.md` protects stable boundaries. Git commits and current canonical source protect topic-based continuation; read `planning/development.md` only when the plan is relevant. The latest unrelated task never becomes default authority.

A read-only request stops at inspection or validation. Agent-quality work uses `oits-agent-quality-review` even when an authorized correction is system development. Other complex changes use the applicable development brief; bounded changes route directly to the owner.

## Development Operating Standard

AgentSkill's shared `.agent-standard/core/execution-sop.md` owns the universal **Understand → Solve → Verify → Close** workflow. This document adds only PRD-Creator domain constraints; consult the relevant local procedure when those constraints matter.

- **Understand:** recover `develop` HEAD, the domain owner, consumers, protected invariants and original acceptance. Use history only for material gaps. For source-only work, follow [on-demand graph navigation](../README.md#graph-navigation-read-only); do not run catalog/import tools merely to rediscover a known owner.
- **Solve:** prefer no change, safe removal, correction or reuse before adding a subsystem. Complete the smallest coherent owner-to-consumer path; preserve semantic authority and production contracts.
- **Verify:** inspect source contracts, imports, consumers and provenance. Group necessary executable checks at integration, or earlier only for a concrete risk, subject to local execution restrictions. Source review is not runtime PASS.
- **Close:** publish one authorized coherent milestone on `develop`, verify its real receipt and stop at the scoped proof ceiling. No automatic promotion to `Local` or `main`.

### Adaptive Agent Rules

For material SYSTEM DEVELOPMENT, use the shared method registry `.agent-standard/methods.json` and engineering policy and the [conditional reference](../agent-rules.md) only when a method can change the decision. Karpathy + Ponytail are one default smallest-complete engineering pass. Pstack can inform an evidenced investigation; DeepSeek Harness can inform tool/context boundaries; REA requires an authorized opaque target and real provider; UI UX Pro Max applies to genuine PRD presentation/accessibility work under the Golden contract. Matt Pocock Skills sharpen the same Understand/Solve/Verify steps: resolve domain vocabulary against canonical PRD/Voice owners; trace caller → interface → observable output before adding a module; prefer a red-capable reproduction when diagnosis matters; and review **Standards** (ownership/security/proof) separately from **Spec** (requested behavior and consumers). This is one existing development review, not mandatory TDD, a new Skill or separate evaluation framework. No method adds a work mode, specialist, registry, service, approval status or implementation engine.

Use Harness² only for explicitly scoped, isolated **baseline versus candidate** studies with identical released input, approved-decision history, model/settings and independently reviewed outputs. Reuse the single [PRD Design Quality Benchmark](../../../tests/design-evaluation-briefs.md) and its conditional Builder/Developer role review, plus the existing separate Voice evaluation protocol when applicable. The universal fixture is authored synthetic input, not live client ground truth; independent production quality remains `NOT EXECUTED` without a real run. Compare source fidelity, forced gameplay guesses and unnecessary revisions before any claimed efficiency gain; do not adopt a method solely because it reduces tokens or increases document counts.

The shared evidence policy and local project policy bound proof: REMOTE_GITHUB source review, LOCAL_CODE executed checks, BROWSER_RENDERED visual evidence and AUDIO_HEARD audio evidence are distinct. Tool availability is not proof, and no local checkout/CI/browser/audio capability may be invented. No automatic branch promotion, CI dispatch, plugin installation or model switching follows from a methodology.
### Architecture-first integration boundary

Before calling a multi-owner BUILD coherent, trace **input → canonical owner → dependent consumer → operator-visible output** and check that no parallel current authority remains. At acceptance, use the smallest decisive positive/negative/end-to-end cases, and keep existing regression tests. A large diff is not proof of integration. A missing executable environment leaves exact claims `NOT EXECUTED`, not assumed reliable.

### Anti-AI-SLOP admission

For every new abstraction, state the specific repeated failure, canonical responsibility, real caller, invariant, simplest alternative considered, and what duplicate/legacy owner it replaces. Reject new abstractions without a current consumer. Do not use version-suffixed `-new`/`-v2` names for an unchanged responsibility; public schema/product versions are an exception when contractually required. Optimize cost to a **correct accepted result**, not code volume, docs count, test count, or architecture symmetry with Lazy-Developer.

## Lifecycle

```text
recover current context
→ ground goal / method / authority / scope / proof using the selected route
→ development needed?
   ├─ no → explain/reuse + minimum proof → STOP
   └─ yes
      → consult necessary domain procedure; no automatic extra Skill
      → smallest relevant owner/source
      → smallest complete implementation
      → cheapest relevant proof
      → Acceptance POV + original-scope check
      → update only continuity/decision owner whose state actually changed
      → STOP
```

## Owner selection

Use one primary Skill when needed. When the shared development brief applies, the local brief supplies only relevant PRD-specific clauses; do not run another brief. Consult domain judgment only for actual semantic questions.

```text
Project Requirements / PRD Production / Production Assets / PRD Handoff meaning
→ prd-map-design-specification

Voice scope/production/delivery system meaning
→ Main Production Skill's Audio reference (Voice)

pure technical mechanics with correct semantics
→ nearest kit AGENTS + exact implementation owner

shared dependency/test/CI mechanics
→ repository engineering owner
```

If investigation reveals a second independent problem, finish/reframe the first boundary before switching. Do not stack specialists because the full product eventually contains both PRD and Voice.

## Execution channel

GitHub mechanics, commit/history quality, retries, and GitHub proof boundaries are canonical in root `GITHUB_RULES.md`.

This workflow only adds the Development selection principle:

```text
authorized source change, including coherent multi-file changes
→ GitHub-capable channel when source tools suffice

local build/runtime need
→ actual authorized PC-local agent after explicit local validation transition

browser / audio / runtime acceptance claim
→ actual matching capability
```

Do not create temporary Actions, helper architecture, or extra repository files to emulate a missing capability.

## Continuity reconciliation

If a planning note or earlier commit's `Next` conflicts materially with current source/state:

```text
verify exact current owner
→ determine which record is stale
→ reconcile that owner
→ continue from actual current state
```

Do not implement a stale next step twice. Do not select a nearby TODO/audit finding as replacement work without explicit current authority.

## Completion

Before `Selesai`, re-check:

- original goal and out-of-scope boundary;
- the scoped acceptance criteria (2–5 for a non-trivial brief);
- whether actual proof supports the claimed status;
- whether any current continuity/decision owner truly changed.

Distinguish `implemented` from `verified` when browser/audio/runtime proof remains unavailable.

Do not create a planning note per task. `planning/development.md` records only material scope/intent changes; material development commits own recoverable topic-based proof. Durable decisions require the threshold in `../decisions/recording-policy.md`.

## Related

- [Work Routing](../work-routing.md)
- [Maintenance Workflow](maintenance.md)
- [Decision Recording Policy](../decisions/recording-policy.md)
