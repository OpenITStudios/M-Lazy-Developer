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

**Drive sample selection (only when the user authorizes choosing a sample):** Honor an explicitly selected exact file. Otherwise prefer the complete same-version raw source delivery; use `.mcworld` only when no suitable raw delivery exists. Inspect the selected project/version folder and relevant `Versions`, `Development` or `Raw World` folders if metadata search omits archives. Never silently substitute another version or mix two archives. Download the one selected archive once, verify its immutable bytes/SHA-256 and ZIP safety, then stop discovery. A raw source audit does not prove equivalence to a distribution build. The current loader supports `world/` and `packs/BP` / `packs/RP`, or `world/` with embedded packs and optional `source/`, `BP/` / `RP/` siblings, at the root or under one wrapper. The latter preserves sibling source in physical inventory as unbound evidence rather than merging it into gameplay; retain unsupported material source coverage, the original fingerprint and the documented canonical locator mapping. Other layouts remain explicit input gaps. A folder name or design document is not a world, and historical QA is not current-map proof.

## Stable start and continuation across chats

**Fresh-map baseline (requested reset, 2026-11-04):** Previous map reports, historical bug findings, workspace projects, map-specific expectations, old chat summaries, and retired Git history are not valid inputs to a new selected-map audit. Start from newly supplied immutable map bytes, current engine source and general platform knowledge; only a freshly bound approved design under the authority rule may define independent Expected Behavior. Do not rehydrate retired records to rank issues or define expected gameplay. Reproduce every proposed issue independently on the new map; generic code and synthetic negative controls remain available.

A new ChatGPT conversation has **no automatic current-map audit receipt**. Apply AgentSkill startup at the pinned Local HEAD; use the [Master Audit re-entry and report contract](../../../docs/analysis/master-selected-map-audit-workflow.md#reproducible-cross-chat-audit-identity-and-operator-result) to rebind source/map identity, determine valid reuse and preserve the same operator fields, including partial results. Load its stage/proof sections only when needed; do not silently switch lanes or recreate the report from chat memory.

## Mandatory ChatGPT executable preflight (before interpreting the map)

For a read-only continuation of an already verified same-map/source/revision result, reuse its original report and snapshot under the Master Audit re-entry contract; do not run the engine again just to show another page. A new full audit or explicit recheck requires fresh execution when available. A focused source question is not a full audit: inspect the exact relevant selected-map source directly and state the limited scope.

For every requested **new full production map audit**:
1. Identify the immutable selected raw ZIP or `.mcworld` bytes and SHA-256; pin the current GitHub `Local` HEAD. Do not start with isolated examples and later describe them as a complete engine test.
2. Look for the existing GitHub `Package Source Snapshot` artifact named `lazy-developer-portable` **at that exact HEAD**. It is source/dependency transport, not a tested-map receipt. Verify archive SHA-256, safe extraction, `.portable-provenance.json` commit/lock/Node/entrypoint and native LevelDB capability before relying on it. If missing, do NOT dispatch the manual-only GitHub workflow. An older artifact remains historical unless the complete changed source/dependency set and provenance gate can independently establish an exact-HEAD reconstruction; partial or unverifiable reconstruction does not qualify as a current engine execution.
3. When the package is valid, run the canonical `apps/cli/src/audit.ts` through its included `tsx` inside ChatGPT with `--expected-source-sha <current Local SHA>` and `--expected-sha256 <selected archive SHA-256>`; preserve its complete canonical JSON and exit status. When investigation pages are needed, save the existing read-only snapshot from the same JSON invocation with `--handoff-save` as described in the [Master Audit snapshot contract](../../../docs/analysis/master-selected-map-audit-workflow.md#read-only-handoff-snapshot-for-multi-page-investigations). Keep the full output in authorized scratch storage; apply the linked Master Audit context-consumption rule: inspect needed shared fields once per exact verified identity, then read complete deciding task rows and coverage from the original ledger without reloading unchanged shared context. Exit `0` permits inspection of admission; exit `2` is an **incomplete but emitted** audit and must retain the report; exit `1` is a processing failure and must not be described as coverage. Do not turn successful module import or archive packaging into an engine execution result.
4. Inspect the real output's stage, reasons, unresolved source call edges, `auditObligations`, findings and model handoff. Investigate source-backed high-impact blockers and cheapest deciding proof first, using existing snapshot pages for read-only investigation and `--responses` only for an authorized fresh canonical resolution when warranted. **Do not automatically dispatch every obligation or every investigation batch as an AI request.** Preserve all uninvestigated obligations and their source/proof identity without claiming closure.
5. If exact-HEAD execution remains unavailable after one bounded delivery/provenance diagnosis, complete the risk-relevant independent selected-artifact source review and label it separately from `runSelectedMapAudit()`. Do not retry transport indefinitely, treat the old package as current, or launch thousands of model tasks to compensate. A requested full audit stays **INCOMPLETE** until a genuine canonical run and applicable coverage/proof gates close; native multiplayer/render/network behavior remains explicitly `NEED_VALIDATION`, not skipped or passed.

This is the existing TEST MAP lane and existing canonical engine, not a second checker, new operator workspace, substitute dataset or separate audit authority. Never ask for the user's PC, Work, Codex, or a manual checkout. The GitHub snapshot job may transfer code/dependencies, but it must not process selected maps or execute test CI.

## Fixed user-authorized scope: complete ChatGPT source/artefact QA

The user has explicitly excluded live Minecraft execution from M-Lazy-Developer's ChatGPT QA workflow. This is a scope boundary, NOT an instruction to skip difficult source checks.

**In scope (mandatory when applicable to the requested review, subject to existing holds):** read-only selected-world ZIP/manifest/JSON/NBT/LevelDB/structures, authorized canonical engine execution, exact callback/control/dataflow/state/resource edges, authored objectives/arena IDs and available physical evidence, round/reconnect/cleanup/persistence source and permitted deterministic checks, independent counterexamples, evidence-traced bug/design mismatch validation, lossless open-claim accounting and canonical reporting only when executed.

**Out of scope (do not schedule or require):** launching Minecraft, real client animation/rendering/audio perception, real network-latency and FPS/TPS measurements, actual multi-client play sessions and Minecraft import/play acceptance. A source/model simulation is allowed but must not be relabeled as actual in-game behavior. Keep native-only uncertainties in existing canonical `runtime-proof` / `NEED_VALIDATION` output for truthfulness; in operator summaries classify them **EXTERNAL_ONLY / OUT_OF_SCOPE_FOR_CHATGPT**, not as ChatGPT tests omitted. This label is an explanation, not a new schema status, proof type or source authority. Never suppress evidence, alter official `BLOCKED` status, or mark unresolved source obligations safe.

**Bounded operator reporting milestone (not full-audit admission):** perform the canonical artifact/source inventory, cover material gameplay and critical transitions, investigate source-decidable critical risks and inexpensive deciding counterproofs, then report validated findings plus every remaining uncertainty through the original obligation ledger when it exists; otherwise list the actual source-review gaps without inventing a machine ledger. Do not expand lower-value model work solely to exhaust a generated task count. An unresolved material risk must be prominently flagged, never marked safe; a canonical `BLOCKED` audit stays `BLOCKED`. A source-only milestone is not a claim of complete gameplay verification.

**Source-first deciding-check focus (limited measured navigation improvement):** When the SAME current-revision canonical handoff exists, inspect diagnosisNavigation.issueFirstFocus.suggestions before paging through large generic model-task lists. Each entry is only a selected-source-backed jump to its original taskId/taskOffset and one next checking question. Causal counterproof/translation, fallible commits and rooted source effects rank before vague task volume. This preview can guide independent read-only source examination across stages but NEVER advances mandatoryFirstBlockingStage, skips discovery/coverage/proof gates, authorizes a model response or map mutation, or proves a BUG. Retain omitted work in the canonical task/obligation ledger. If focus is empty, follow the original stage-first queue. The isolated synthetic navigation contrast is NOT evidence of faster real-map bug detection.

**Issue-first failure-path triage (within the existing A28 transaction check):** Before expanding any large AI-obligation queue, inspect the highest-impact *current-map* start → objective → completion → replay commit boundaries. In particular, when a persistence, resource, score, reward or objective function can return `false`/`null` or throw, verify whether its caller checks that outcome **before** committing success state or presenting success feedback. Use exact source/caller identity, source-backed failure reachability and one bounded positive/negative control (including fault injection only when actually executable) to test the player-visible consequence. A discarded return **alone** is a lead, not a PROVEN bug: investigate compensation, retry, scope, guard, and downstream consumers. Report one source-reproduced actionable finding as soon as justified even when global audit admission remains `BLOCKED`; never insert a fictitious `PROVEN` item into an unexecuted canonical engine report. The original obligations and any unresolved paths remain recorded. This is a **priority rule for finding bugs**, not a new stage, detector, checklist or test campaign.

**Causal timeline before reporting (existing UNDERSTAND / EVALUATE / PROVE):** For each suspected issue, trace the exact selected-source initial phase, trigger, prerequisites, execution order (including timers and callbacks), owner/generation, all relevant restrictions and alternative paths, first divergent operation, and reachable player-facing consequence. Search upstream and downstream for same-condition counterproof, including admission locks, readiness gates, retry/fallback and compensation. An incomplete operation, discarded return, pending load or unusual state alone is an investigation lead; do not present it as a Bug or Design Mismatch unless the causal translation is grounded. If a same-target counterproof rules out the asserted consequence, reject that hypothesis rather than downgrade it to a pending bug. Preserve material unresolved questions through existing obligations; use NEED_VALIDATION only with the appropriate causal/proof boundary. Apply the same rule in direct ChatGPT source reviews, not just the canonical engine. No new stage or detector.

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

After the canonical first pass and risk-based source review, deliver the useful scoped report rather than automatically processing thousands of low-value model tasks. Continue only when an unresolved material-risk question has a feasible deciding source check or a user-requested deeper scope; do not stop merely because a critical blocker is inconvenient. Keep **every** unprocessed obligation/unknown in the original output, label the source-review extent and critical gaps, and preserve `BLOCKED` if the engine is blocked. An exact-HEAD portable engine MUST run when accessible for a new requested full audit or explicit recheck; verified read-only continuation reuses its existing result. Never claim completion, Minecraft runtime or absence of bugs from a bounded source review.
