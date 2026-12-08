---
id: document.analysis.router
class: DOCUMENT
domain: analysis
role: ROUTER
authority: CANONICAL
lifecycle: ACTIVE
---

# Analysis

Canonical semantic-analysis policy. Analyzers are read-only evidence providers; they do not own production audit order.

**Current operating workflow: ChatGPT Chat + selected `.mcworld` from an accessible Google Drive link + GitHub `Local`.** ChatGPT examines source evidence read-only using available tools and reports supported findings and uncertainty. The TypeScript audit flow below is a source contract; its `runSelectedMapAudit()`, checkpoint statuses and JSON receipts must be attributed to actual code execution only.

## Shared Map Analysis

Document / Report may inspect one explicitly selected immutable raw ZIP or `.mcworld` without requesting a full bug audit. The existing orchestrator's `analyzeSelectedMap()` uses the same prepared inspection and bounded knowledge-demand reconciliation as `runSelectedMapAudit()`. It does not assemble a SelectedMapAuditRun, issue audit authority, admit findings, produce a QA report or require approved design. Underlying inspection still performs its existing source-level analyses; this change does not claim a measured performance improvement.

When the matching authorized source runtime is actually available, the existing CLI exposes the read-only projection:

```text
npm run audit -- <selected-map-archive> --analysis --expected-sha256 <exact-map-sha256> [target options]
```

Pin the actual engine revision independently. The optional legacy portable transport remains Local-bound and is not a new Merge execution route; do not use CI as a workaround. The CLI rejects audit views, model responses, approved design, audit receipts and runtime-probe inputs with analysis. On a connector-only surface, inspect the exact artifact directly where tools permit and report the canonical engine NOT_EXECUTED.

The result preserves existing identity, explicit release observations (not diagnostic findings), platform target, source coverage, demand residue, Gameplay Intent and its evidence, semantic model, the existing structural state assessment (entry/sink candidates, distinct outcome grounding and per-state unresolved reasons), source-flow/mechanic/journey/guarded-transition candidates, Semantic IR, authored configuration/content and world/arena observations. Missing optional graph surfaces stay null; empty arrays mean only that the analyzer returned none. `SOURCE_ANALYSIS_NOT_GAMEPLAY_OR_AUDIT_PROOF` is a limitation, not a new readiness status. Candidate source activation, literal UI wording, inferred relations, declared counts and native/static observations are not observed play. Retain unresolved references, partial discovery, missing domains, truncation and source locators; use the original artifact for material claims. The output may contain private selected-map details and is not published by the engine.

Release observations belong to the exact selected artifact analysis. A filename or target-profile label is not artifact-internal evidence; even agreement does not establish that a raw ZIP equals a distributed world or that editions are equivalent. Where a discrepancy matters, separately select and fingerprint the actual released build and inspect the affected behavior; never merge evidence from different artifacts or choose a release label to hide a conflict. Pack, minimum engine and Script API versions remain separate.

For Technical Report, describe implemented source behavior with its conditions and evidence, separate from design intent. Do not treat source recognition, a successful analysis exit or an empty finding set as gameplay verification. The [Technical Report source-projection gate](../../workspace/README.md#technical-report) binds the supplied analysis bytes and current map identity before composing a private Golden HTML output. The selected project/level must also have a nonempty current artifact identity; a recorded current Drive world must agree with its SHA-256 and, where declared, file ID and version. Local artifact reports do not require a Drive binding. It does not authenticate the engine revision or semantic/runtime correctness; the operator must establish actual provenance and review material mechanics. For Map Testing, the full audit entrypoint and existing ordered admission remain mandatory.

### Cross-document evidence reuse

Select the relevant evidence owner before retrieving or recomputing anything. Reuse a verified current source within the authorized scope; do not duplicate the underlying analysis for each document.

| Evidence | Existing owner | Reuse boundary |
| --- | --- | --- |
| Minecraft platform capability | [Minecraft Knowledge](../../engine/knowledge/README.md), owning fact/relation catalog | Same applicable edition/version/profile and provenance; not project intent or gameplay proof |
| Approved project intent | [PRD / approved design binding](../system/authority-model.md#shared-workspace-prd-handoff) | Exact approved revision and rule scope; rebind applicability to the selected map for testing |
| Implemented behavior | Exact selected artifact and existing source-only Map Analysis | Same artifact SHA-256, engine revision, applicable target and knowledge inputs; keep coverage, unresolved demand and original locators |
| QA findings and observation | Current selected-map audit, approved Bug Report V2 and attributed evidence | Same artifact and applicable audit/evidence revision; preserve admission, observation origin and limitations |

For PRD revision or Map Details, first reuse an already available authorized source-only analysis when the exact inputs above match and provenance is established. Read only the relevant mechanic and its conditions, values, evidence and unknowns; check material claims against the original artifact. If the needed source or applicability is missing, stale or contradictory, inspect the affected source or use the existing analysis entrypoint as appropriate. Never infer provenance from matching titles, hashes without independent binding, or a claimed approval.

Map Testing may reuse relevant source evidence as input to investigation, but the complete current-version audit and its checkpoint/admission requirements remain unchanged. A resolved audit can contain additional intent, resolutions, telemetry or runtime context; do not relabel its inspection or report as the source-only analysis projection. Bug Report publication consumes the already approved ledger and its existing exact source/media handoff; it does not require a fresh Map Analysis merely to render. Source-only analysis never admits a bug or approves a requirement. A changed artifact requires the existing full new-version audit for QA.

For direct ChatGPT review without an executed engine, reuse already inspected source and applicable Knowledge records within the same pinned scope and label the engine NOT_EXECUTED. Retrieve by stable fact ID or source/evidence locator before expanding related files; retain provenance and distinguish source, inference, approved intent and actual observation. No mandatory persisted cache, second knowledge catalog, extra evidence registry, new execution mode or publication permission is introduced.

## Selected-map audit — one door

For the **source-declared programmatic audit**, there is one canonical semantic procedure and one TypeScript entrypoint. This is not a requirement for ChatGPT to run code before reviewing the map:

```text
CLI: audit <selected.mcworld>
→ runSelectedMapAudit()
→ TARGET
→ DISCOVERY
→ UNDERSTAND
→ FORMALIZE
→ EVALUATE
→ PROVE
→ REPORT
```

**Operator master flow:** [Master Selected-Map Audit Workflow](./master-selected-map-audit-workflow.md)

**Executable checkpoint contract:** [Mandatory Gameplay Audit Procedure](./mandatory-audit-procedure.md)

**Version-change invariant:** selecting a newer map version always restarts the complete TARGET → DISCOVERY → UNDERSTAND → FORMALIZE → EVALUATE → PROVE → REPORT audit. Historical finding revalidation is only one input and cannot close the audit. The detailed rule is owned by the Master Selected-Map Audit Workflow; coverage reset semantics are owned by the Bug-Finding Coverage System.


The master workflow defines the complete human/AI work order. The Mandatory Gameplay Audit Procedure remains the executable checkpoint authority. All other gameplay-audit documents in this directory are supporting contracts loaded by that flow. They must not be interpreted as alternate workflows, alternate closure authorities, or alternate report routes.

### Authority hierarchy

```text
map-audit-pipeline.ts
  owns production entry + continuation
        ↓
mandatory-audit-procedure.ts / mandatory-audit-procedure.md
  owns ordered checkpoints
        ↓
map-audit-admission.ts
  owns first blocking stage / continuation authorization
        ↓
scenario + analyzer evidence
  supports checkpoints only
        ↓
PROVE
  emits confirmed issue projection
        ↓
BUG | DESIGN_MISMATCH
        ↓
single Map Audit output
```

### Player-flow projection

Inside the ordered stages, analysis follows the game:

```text
ENTRY / JOIN
→ READY / START
→ SETUP
→ ACTIVE GAMEPLAY
→ PROGRESSION
→ TERMINAL
→ CLEANUP / REPLAY
→ RECOVERY
```

Technical domains attach to those stages; they are not separate audit branches.

## Canonical navigation

Use this order:

1. [Master Selected-Map Audit Workflow](./master-selected-map-audit-workflow.md) — end-to-end work order.
2. [Mandatory Gameplay Audit Procedure](./mandatory-audit-procedure.md) — executable checkpoint closure.
3. Load specialist contracts only when the master flow activates them.

## Naming contract

- [Map Audit Naming Contract](./map-audit-naming-contract.md) — canonical public field/status names shared by source, schema, docs, and report.

## Supporting audit contracts

Load only when the canonical procedure activates the concern:

- [Gameplay Model Closure](./gameplay-model-closure.md) — UNDERSTAND closure semantics.
- [Bug-Finding Coverage System](./bug-finding-coverage.md) — canonical coverage accounting, blind spots, cross-system stress, proof conservation, and anti-suppression gate.
- [Audit Execution Flow](./audit-execution-flow.md) — reader-facing player-flow projection only.
- [Map Audit Report V2](./map-audit-report-v2-schema.md) — canonical human-facing full finding set across `PROVEN` and `NEED_VALIDATION`, with separate `BUG` and `DESIGN_MISMATCH` lanes.
- [Approved Bug Report V2](./gameplay-bug-report-v2.md) — downstream persisted approved `PROVEN BUG` ledger only.

None of these documents may authorize continuation independently of the Mandatory Audit Procedure receipt.

## Specialist audit contracts

Load only when the canonical audit flow activates the concern:

- [User Input Translation Contract](./user-input-translation-contract.md) — translates user/client wording into bounded non-authoritative audit search guidance.
- [Hidden Gameplay Defect Analysis](./hidden-gameplay-defect-analysis.md) — higher-order contradiction and latent gameplay-defect reasoning.
- [Vital Gameplay Knowledge Closure](./vital-gameplay-knowledge-closure.md) — read-only closure projection for the eight vital gameplay domains.
- [Runtime Telemetry Contract](./runtime-telemetry-contract.md) — trace/evidence envelope for runtime observation and diagnostics.
- [Developer Note Coverage](./developer-note-coverage.md) — engineering-note admission and separation from BUG / DESIGN_MISMATCH.

## Optional developer-origin interpretation

- [Developer-Practice Knowledge for Gameplay Interpretation](./developer-practice-context.md) — **REFERENCE only**: curated, source-fingerprinted hints from evolving developer material, retrieved selectively after current-map evidence raises a question. Its linked JSON is machine-readable and updateable; it never creates a gameplay requirement, a finding, or a separate audit stage. Source inventory remains in [Examples](../examples/bedrock-developer-agent-skills-reference.md).
  New ZIPs enter through its [read-only upstream intake](./developer-practice-context.md#upstream-zip-intake-in-chatgpt-chat--candidate-before-promotion) before any skill/reference promotion; the selected-map audit flow is unchanged.

## Analysis domains

### Core models and graphs
- [Dependency graph](./dependency-graph.md) — semantic relationships, reference resolution, and reverse-impact traversal.
- [Topology](./topology.md) — coordinate resolution, translated-region candidates, conservative outliers, and bounded native chunk correlation.
- [Executable reasoning architecture](./executable-reasoning-architecture.md) — executable reasoning/model integration.
- [State authority](./state-authority-runtime.md) — logical authority, scope, mirrors, durability, and reconciliation.

### Authored source semantics
- [Content discovery](./content-discovery.md) — file/pack discovery and first semantic extraction.
- [Command semantics](./command-context-runtime.md) — typed effects plus executor, dimension, position, selector scope, and target cardinality.
- [Entity state analysis](./entity-state-analysis.md) — possible-state modeling plus attack, sensor, targeting, navigation, event-reachability, and prerequisite knowledge.
- [Script API](./script-api.md) — static Script API usage and compatibility semantics.

### Native world and structure evidence
- [World DB](./world-db.md) — conservative LevelDB/keyspace evidence and native differential boundaries.
- [mcstructure](./mcstructure.md) — normalized structures, embedded runtime commands, load correlation, command-chain topology, and placement transforms.

### Platform knowledge and compatibility
- [Compatibility](./compatibility.md) — edition/version/module/experiment/runtime-profile compatibility.
- [Education](./education.md) — Education-specific feature, Agent/Code Builder, permission-block, and runtime context.

### Gameplay capacity and concurrency
- [Capacity and Concurrency](./capacity-concurrency.md) — presented vs deliverable capacity, throughput bottlenecks, queue behavior, and concurrency boundaries.

### Runtime gameplay domains
Runtime documents describe evidence requirements only; knowledge presence is not proof and does not create a workflow.

- arena/session: [arena cleanup](./arena-cleanup-runtime.md), [round integrity](./round-integrity-runtime.md), [multi-arena](./multi-arena-audit-contract.md)
- player lifecycle: [player lifecycle](./player-lifecycle.md), [inventory](./inventory-runtime.md), [interaction](./interaction-runtime.md), [effects](./effects-runtime.md), [permissions](./permissions-runtime.md)
- entities/combat: [entity navigation](./entity-runtime-navigation.md), [entity population](./entity-population-runtime.md), [combat](./combat-runtime.md), [mounts](./mounts-runtime.md)
- world/chunks: [chunk loading](./chunk-runtime-loading.md), [world state](./world-state-runtime.md), [world mutation](./world-mutation-runtime.md), [spatial containment](./spatial-containment-runtime.md), [physics](./physics-runtime.md)
- execution/order: [event ordering](./event-ordering-runtime.md), [persistence/recovery](./persistence-recovery-runtime.md), [automation](./automation-runtime.md)
- presentation/control: [cinematic](./cinematic-runtime.md), [client feedback](./client-feedback-runtime.md)
- economy/content: [loot/economy](./loot-economy-runtime.md)
- operational risk: [performance](./performance-runtime.md), [teleport](./teleport-runtime.md)

## Placement rule

A new analysis document is not a new audit stage. Durable semantics belong here. Historical runs belong in `engine/reliability/history/`; active work intent belongs in `planning/`; working/project execution data belongs in `workspace/`. Production execution order remains owned by the Mandatory Audit Procedure.