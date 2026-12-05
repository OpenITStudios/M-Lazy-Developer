---
name: m-bedrock-map-testing
description: >
  Test and understand a selected Minecraft Bedrock or Education map within ChatGPT Chat using LOAD, UNDERSTAND, TEST, REPORT and source-grounded Skills/Skills Probe references.
---

# TEST MAP

**Lane: TEST MAP — one of exactly two internal skills.**
**Operator:** ChatGPT Chat; an accessible selected raw source ZIP or `.mcworld` may be supplied via Google Drive. **Implementation authority:** the exact selected immutable map archive; GitHub `Local` owns code and reference contracts. This skill checks current maps, not engine source improvement.

## Entry, safety and evidence

Normalize the request and present one small Pre-Audit plan; secure one user confirmation when beginning a production full audit. Pin the exact map identity/version before inspecting it. Read one selected map and its source/IR; optionally read the separately selected design under the [approved design binding rule](../../../docs/system/authority-model.md#approved-design-binding-for-chatgpt-source-review). Include exact design revision, map SHA and rule scope/approval in the existing Pre-Audit confirmation when supplied. Symptoms, old QA, other maps, Skills and Probe reports do not define Expected Behavior. Do not modify engine or original map. If only direct ChatGPT source examination occurs, present that as a scoped static/source result, **never** as an executed `runSelectedMapAudit()` or Minecraft gameplay.

**Drive sample selection (only when the user authorizes choosing a sample):** Honor an explicitly selected exact file. Otherwise prefer the complete same-version raw source delivery; use `.mcworld` only when no suitable raw delivery exists. Inspect the selected project/version folder and relevant `Versions`, `Development` or `Raw World` folders if metadata search omits archives. Never silently substitute another version or mix two archives. Download the one selected archive once, verify its immutable bytes/SHA-256 and ZIP safety, then stop discovery. A raw source audit does not prove equivalence to a distribution build. The current loader supports `world/` and `packs/BP` / `packs/RP`, the equivalent `Raw World/` and `Raw Pack/packs/BP` / `Raw Pack/packs/RP` (remaining Raw Pack source, including `packs/data/`, is unbound), or `world/` with embedded packs and optional `source/`, `BP/` / `RP/` siblings, at the root or under one wrapper. A root-level world with a `Source/` or `source/` sidecar also keeps it unbound. These layouts preserve sibling source in physical inventory as unbound evidence rather than merging it into gameplay; retain unsupported material source coverage, the original fingerprint and the documented canonical locator mapping. Other layouts remain explicit input gaps. A folder name or design document is not a world, and historical QA is not current-map proof.

**Direct source intake — avoid redundant review:** Preserve every physical path and its content identity. Reuse inspection for a sibling pack only when its entire manifest-rooted relative file tree (including the manifest and all assets) matches exactly one world-listed pack of the same collection by path and SHA-256. Record both root locators and the shared coverage; keep all unmatched, ambiguous or divergent source as separate evidence. Equal individual bytes, UUID or version alone do not establish pack equivalence; do not merge execution roots or override canonical engine gaps. For a split raw source delivery, a missing manifest JavaScript entrypoint with a corresponding authored TypeScript path is a source/build coverage question, not proof of a missing shipped script. Inspect the authored code; preserve the unresolved build entrypoint and do not infer compilation or runtime activation. A distribution archive without that entrypoint still requires its own investigation.

## Stable start and continuation across chats

**Fresh-map baseline (requested reset, 2026-11-04):** Previous map reports, historical bug findings, workspace projects, map-specific expectations, old chat summaries, and retired Git history are not valid inputs to a new selected-map audit. Start from newly supplied immutable map bytes, current engine source and general platform knowledge; only a freshly bound approved design under the authority rule may define independent Expected Behavior. Do not rehydrate retired records to rank issues or define expected gameplay. Reproduce every proposed issue independently on the new map; generic code and synthetic negative controls remain available.

A new ChatGPT conversation has **no automatic current-map audit receipt**. Apply AgentSkill startup at the pinned Local HEAD; use the [Master Audit re-entry and report contract](../../../docs/analysis/master-selected-map-audit-workflow.md#reproducible-cross-chat-audit-identity-and-operator-result) to rebind source/map identity, determine valid reuse and preserve the same operator fields, including partial results. Load its stage/proof sections only when needed; do not silently switch lanes or recreate the report from chat memory.

## Mandatory ChatGPT executable preflight (before interpreting the map)

The mandatory preflight is a source/permission check, not a mandatory executable delivery. **No package, CI, manual user setup or external executor is a prerequisite for ChatGPT map QA.** GitHub Local supplies current source and Knowledge; Google Drive supplies the selected immutable world; ChatGPT performs the work with its actually available tools.

1. Pin the current Local HEAD and the selected archive bytes/SHA-256. Reuse verified unchanged evidence for the same source/map identity. Start LOAD immediately; inspect the complete material source, applicable Knowledge and gameplay paths through UNDERSTAND, TEST and REPORT.
2. Use the smallest available authorized deterministic check that can decide a material question, including exact-source isolated functions with verified Git blob identity when useful. No package discovery, repository reconstruction, dependency installation, or workflow dispatch is required. Execute the canonical audit only if the exact source and required dependencies are already accessible in ChatGPT and the requested scope warrants it. Otherwise mark canonical engine NOT_EXECUTED and continue the direct selected-map QA without treating engine availability as a blocker.
3. If the canonical CLI genuinely executes, bind the exact source and map identities, preserve complete JSON and exit status; use existing read-only `--handoff-save` pages only when needed. Exit 2 retains BLOCKED and its report; exit 1 is a processing failure, not coverage. Inspect original obligations and relevant counterproof; never fabricate machine output, auto-dispatch all tasks, or treat source inspection as engine execution.
4. Close the requested ChatGPT source/artefact QA at its actual evidence level: every material source-decidable obligation must be accounted for, and any unresolved material check makes the affected scope incomplete. A requested canonical execution or complete machine audit remains NOT_EXECUTED/INCOMPLETE if unavailable. Native-only behavior remains NEED_VALIDATION / OUT_OF_SCOPE_FOR_CHATGPT. No old snapshot, proof downgrade, or extra infrastructure to compensate.

## Fixed user-authorized scope: complete ChatGPT source/artefact QA

The user has explicitly excluded live Minecraft execution from M-Lazy-Developer's ChatGPT QA workflow. This is a scope boundary, NOT an instruction to skip difficult source checks.

**In scope (mandatory when applicable to the requested review, subject to existing holds):** read-only selected-world ZIP/manifest/JSON/NBT/LevelDB/structures, authorized canonical engine execution, exact callback/control/dataflow/state/resource edges, authored objectives/arena IDs and available physical evidence, round/reconnect/cleanup/persistence source and permitted deterministic checks, independent counterexamples, evidence-traced bug/design mismatch validation, lossless open-claim accounting and canonical reporting only when executed.

**Out of scope (do not schedule or require):** launching Minecraft, real client animation/rendering/audio perception, real network-latency and FPS/TPS measurements, actual multi-client play sessions and Minecraft import/play acceptance. A source/model simulation is allowed but must not be relabeled as actual in-game behavior. Keep native-only uncertainties in existing canonical `runtime-proof` / `NEED_VALIDATION` output for truthfulness; in operator summaries classify them **EXTERNAL_ONLY / OUT_OF_SCOPE_FOR_CHATGPT**, not as ChatGPT tests omitted. This label is an explanation, not a new schema status, proof type or source authority. Never suppress evidence, alter official `BLOCKED` status, or mark unresolved source obligations safe.

**Bounded operator reporting milestone (not full-audit admission):** perform the canonical artifact/source inventory, cover material gameplay and critical transitions, investigate source-decidable critical risks and inexpensive deciding counterproofs, then report validated findings plus every remaining uncertainty through the original obligation ledger when it exists; otherwise list the actual source-review gaps without inventing a machine ledger. Do not expand lower-value model work solely to exhaust a generated task count. An unresolved material risk must be prominently flagged, never marked safe; a canonical `BLOCKED` audit stays `BLOCKED`. A source-only milestone is not a claim of complete gameplay verification.

**Source-first deciding-check focus (limited measured navigation improvement):** When the SAME current-revision canonical handoff exists, inspect diagnosisNavigation.issueFirstFocus.suggestions before paging through large generic model-task lists. Each entry is only a selected-source-backed jump to its original taskId/taskOffset and one next checking question. Causal counterproof/translation, fallible commits and rooted source effects rank before vague task volume. This preview can guide independent read-only source examination across stages but NEVER advances mandatoryFirstBlockingStage, skips discovery/coverage/proof gates, authorizes a model response or map mutation, or proves a BUG. Retain omitted work in the canonical task/obligation ledger. If focus is empty, follow the original stage-first queue. The isolated synthetic navigation contrast is NOT evidence of faster real-map bug detection.

**Issue-first failure-path triage (within the existing A28 transaction check):** Before expanding any large AI-obligation queue, inspect the highest-impact *current-map* start → objective → completion → replay commit boundaries. In particular, when a persistence, resource, score, reward or objective function can return `false`/`null` or throw, verify whether its caller checks that outcome **before** committing success state or presenting success feedback. Use exact source/caller identity, source-backed failure reachability and one bounded positive/negative control (including fault injection only when actually executable) to test the player-visible consequence. A discarded return **alone** is a lead, not a PROVEN bug: investigate compensation, retry, scope, guard, and downstream consumers. For shared inventory/currency and reward operations apply [Cross-mechanic transaction integrity](../../../docs/analysis/inventory-runtime.md#cross-mechanic-transaction-integrity) and the linked reward entitlement checks. Report one source-reproduced actionable finding as soon as justified even when global audit admission remains `BLOCKED`; never insert a fictitious `PROVEN` item into an unexecuted canonical engine report. The original obligations and any unresolved paths remain recorded. This is a **priority rule for finding bugs**, not a new stage, detector, checklist or test campaign.

**Failure-state discrimination:** For a fallible observation that gates progression, distinguish successful presence, successful absence and failed/unknown observation. Trace catch/default/sentinel returns (including empty collections, zero, false and missing fields) into the actual caller's objective, reward or state commit. Compare normal presence/absence against one injected failure where a bounded exact-source check is available; an error mapped to absence is a lead until a consuming success transition and its reachability are established. Retain unknown if recovery/readiness/counterproof cannot be resolved. When persistent state controls identity or resource ownership, apply [Persistent state integrity](../../../docs/analysis/persistence-recovery-runtime.md#persistent-state-integrity) to the actual storage/consumer chain, including partial reset, key collision, destructive migration and commit verification.

**Capacity boundary:** Apply the existing [capacity and concurrency contract](../../../docs/analysis/capacity-concurrency.md#boundary-set) only when the selected map actually declares or enforces a limit. Trace every fallback through the real membership commit and release path; distinguish a conditional over-capacity function result from demonstrated admission reachability.

**Causal timeline before reporting (existing UNDERSTAND / EVALUATE / PROVE):** For each suspected issue, trace the exact selected-source initial phase, trigger, prerequisites, execution order (including timers and callbacks), owner/generation, all relevant restrictions and alternative paths, first divergent operation, and reachable player-facing consequence. Search upstream and downstream for same-condition counterproof, including admission locks, readiness gates, retry/fallback and compensation. An incomplete operation, discarded return, pending load or unusual state alone is an investigation lead; do not present it as a Bug or Design Mismatch unless the causal translation is grounded. If a same-target counterproof rules out the asserted consequence, reject that hypothesis rather than downgrade it to a pending bug. Preserve material unresolved questions through existing obligations; use NEED_VALIDATION only with the appropriate causal/proof boundary. Apply the same rule in direct ChatGPT source reviews, not just the canonical engine. For deferred player/session effects use the [Deferred execution integrity](../../../docs/analysis/player-lifecycle.md#deferred-execution-integrity) contrast; verify the actual invalidation path and effect-time ownership, not merely cooldown or handle validity. No new stage or detector.

## Four user-facing stages, one existing engine

1. **LOAD = internal TARGET + DISCOVERY.** Fingerprint the selected archive, preserve safe/opaque source, inspect manifests, behavior/resource packs, scripts, functions, entity, world/NBT/LevelDB, structures and references. Produce selected-artifact source identities, inventory and unsupported-source gaps.
2. **UNDERSTAND = internal UNDERSTAND + FORMALIZE.** Read the full material selected-map surface first; reconstruct **this map's** game/mode, player journey, objective, allowed actions, ownership, transitions, level/arena boundaries and optional mechanics. Preserve unresolved sources and the exact selected artifact identity. Where an approved design is bound, compare its scoped rules with independently reconstructed map behavior; for typed approved GameDesignSpec JSON the optional CLI intake can retain exact approved rule scope in the report/handoff as NOT_EVALUATED (see Authority Model). Use the corresponding approved-design Audit Obligations and existing scenario batches to compare every bound rule; unbound subjects remain source questions, never assumed absent features. It does not replace the direct comparison or alter the engine's selected-artifact-only proof contract. Only after this source-bound model exists, select relevant reviewed `bedrock-*` / Skills Probe methodology and its negative controls through the existing `resource-context.ts`. Reference snippets and old Probe fixtures never determine what mechanics must exist.
3. **TEST = internal EVALUATE + PROVE.** For each material discovered mechanic and critical transition, route relevant normal, failure, recovery, concurrency and boundary checks to available **source-verified Skills/Skills Probe methods** and existing Semantic IR/QA/PROVE owners. Run only a genuinely available, authorized current-map proof capability. A version-pinned upstream Probe example/report is an **investigation reference**, never a current-map execution receipt. Exhaust valid static evidence and counterproof; never promote a suggested Probe question to PASS, a BUG, or Minecraft execution. If a mechanism cannot be decided, retain the exact gap, missing capability/evidence and one narrow deciding test instead of fabricating a detector or probe result.
4. **REPORT = internal REPORT.** Deliver one consistently ordered result: **Audit Identity & Proof Tier → Game Understanding → Bug / Design Mismatch findings → Unverified / Open Obligations → Current Control Status & Next Deciding Check**. Preserve `PROVEN` versus `NEED_VALIDATION`, exact evidence locators, original Audit Obligations and source/probe/execution boundaries. Label absence of an applicable probe reference as **unverified coverage**, not an inability claim. Use `MapAuditOutputV2` only after its programmatic audit actually runs; otherwise clearly label ChatGPT source inspection. Where a bound external design was checked directly, include its identity, scope, exact rule and map locators; label direct source-review findings separately from canonical engine findings and retain canonical status. This is a stable human presentation of the existing canonical report, not a new report schema, database, or proof gate.

The canonical existing `runSelectedMapAudit()` and detailed checkpoint/proof logic remain internal control contracts: `../../../docs/analysis/master-selected-map-audit-workflow.md`. Grouping does **not** erase gates, weaken coverage, or convert UNKNOWN into PASS. Present **LOAD/UNDERSTAND/TEST/REPORT** as the only top-level operator workflow.

## Optional *approved* target repair — not an audit stage or third lane

A test finding NEVER authorizes mutation. Only after a distinct explicit user approval and a pinned original/working identity may a **separate approved working-copy repair operation** be considered: `Must Change` + `Must Preserve` → guarded patch transaction → focused change/preservation proof. Original artifact stays immutable. Use the existing `engine/packages/repair/` / `engine/packages/preservation/` owners and `references/repair/` contracts; a dedicated conditional permission guard must approve the exact working-copy path. Any missing approval, preservation contract or fingerprint means STOP/deny. No implicit repair after TEST.

## Knowledge and coverage owners

`experiments/developer-practice-signals.json` is the single curated
**REFERENCE** store for developer methods and Skills Probe evidence;
`engine/packages/orchestrator/src/workflow/resource-context.ts` is its
selected-map witness gate. For required coverage/proof, follow
`../../../docs/analysis/bug-finding-coverage.md` and the canonical
master audit workflow, not a second checklist or a full-map automatic PASS.

## Probe coverage, applicability and capability gaps

The order is mandatory: **pin map → discover/UNDERSTAND its actual game systems
→ assign source-specific applicable QA checks → choose matching Skills Probe
method/negative control → evaluate with available current-map proof
→ report findings and uncovered proof**. Never select all 24 developer skills
or assume every selected map has a lobby, currency, result screen or replay.

For each applicable material requirement, account through the existing
Scenario Graph, evidence and Audit Obligations for: selected-map source
identity and scope; necessary verification question; source-matched
developer/Probe method and its original client/version/lock when available;
**what was actually executed** versus merely referenced; counterproof;
and the exact remaining source/runtime proof. These dimensions are
read-only routing/explanations, not additional state machines or checklists.

- **Matched method**: a specific method/reference and upstream Probe report
  may guide TEST, but does not establish that a test ran on this map.
- **No eligible method reference**: report reference matching as unresolved;
  a bounded reference selection or missing source witness alone does NOT
  prove that Skills Probe cannot support the mechanic.
- **Verified unsupported capability / missing semantic evidence**: preserve
  the existing `detection-gap`, `knowledge-gap` or other appropriate
  canonical Audit Obligation with a source locator, missing proof and
  proposed narrow investigation. Do not create substitute probe scripts,
  invent findings or start IMPROVE SYSTEM automatically.
- **Requires actual game behavior only**: retain the existing `runtime-proof`
  obligation as an honest external evidence limit, but do not require or
  schedule Minecraft tests within ChatGPT QA. Explain `OUT_OF_SCOPE_FOR_CHATGPT`
  in the operator view; distinguish mixed source/runtime questions because
  any source-resolvable portion remains mandatory. Node/engine/source results
  must never be presented as observed Minecraft gameplay.

The goal is comprehensive applicable coverage, **not a predefined promise
of 100% Skills Probe compatibility**. A complete inventory and real
current-map results are required to establish that level of coverage.
Source reference selection uses reviewed `patterns[]` in
`experiments/developer-practice-signals.json` through
`resource-context.ts`; an unrouted developer reference is not gameplay
proof.

## STOP

After the direct source review and any actually available relevant executable checks, deliver the useful scoped report rather than automatically processing thousands of low-value model tasks. Continue only when an unresolved material-risk question has a feasible deciding source check or a user-requested deeper scope; do not stop merely because a critical blocker is inconvenient. Keep **every** unprocessed obligation/unknown in the original output, label the source-review extent and critical gaps, and preserve `BLOCKED` if the engine is blocked. The absence of canonical execution does not block completion of independently supported source/artefact QA; report its exact coverage and unresolved checks. Never claim canonical completion, Minecraft runtime or absence of bugs from a bounded source review.
