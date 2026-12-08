---
id: document.system.zero-waste-execution
class: DOCUMENT
domain: system
role: WORKFLOW
authority: CANONICAL
lifecycle: ACTIVE
---

# Zero-Waste Execution

M-Lazy-Developer uses minimum sufficient execution rather than broad rescans.

## Canonical flow

Zero-Waste describes optional engine mechanisms within AgentSkill's existing workflow, not a separate required work sequence.

- Understand: route to the current owner and obtain minimum sufficient evidence.
- Solve: reuse valid deterministic results; diagnose or apply a separately authorized repair.
- Verify: trace changed semantic nodes and their affected closure; use bounded AI context, selective validation and valid proof reuse only where needed.
- Close: report the actual result and stop.

Benchmark only for an explicitly scoped measurement or a decision that needs cost/quality evidence under existing permissions. No routine benchmark, new session, cache or AI request is required to finish an ordinary task.

## Owners

```text
task routing
→ packages/analysis-planner/src/task-routing.ts

minimum evidence planning
→ packages/analysis-planner/src/planner.ts

deterministic diagnosis reuse
→ packages/diagnosis-pipeline/src/cache.ts
→ packages/diagnosis-pipeline/src/execution.ts

semantic affected closure
→ packages/graph/src/invalidation.ts
→ packages/orchestrator/src/semantic-affected-plan.ts

bounded AI context
→ packages/orchestrator/src/context-compiler.ts

selective validation
→ packages/orchestrator/src/selective-validation-plan.ts

semantic proof reuse
→ packages/orchestrator/src/semantic-proof-cache.ts

workflow composition
→ packages/orchestrator/src/zero-waste-workflow.ts

durable continuation
→ packages/project-model/src/session/work-session.ts
→ packages/orchestrator/src/work-session-store.ts

efficiency measurement
→ packages/orchestrator/src/zero-waste-benchmark.ts

diagnosis accuracy measurement
→ packages/orchestrator/src/golden-diagnosis-benchmark.ts

adaptive runtime probe budgeting
→ packages/orchestrator/src/adaptive-runtime-probe.ts

multi-client execution contract
→ packages/runtime-lab/src/host/multi-client-orchestrator.ts
```

## Safety rules

- Cache is an optimization, never evidence authority.
- Only deterministic capabilities are eligible for deterministic result reuse.
- Cache identity includes capability/executor revision, context, and exact input.
- Selective validation may skip a scenario only when an explicit binding proves it outside the affected closure.
- Unbound validation scenarios run conservatively.
- A patch operation that cannot bind to the current semantic graph blocks selective validation.
- Proof reuse requires an unchanged claim revision, runtime profile when relevant, basis nodes, and incident dependency edges.
- Work-session checkpoints retain references, not duplicated graph or diagnosis truth.
- Context compilation never invents semantic/intent relationships from names.
- Runtime probes are globally budgeted by diagnostic value and cost.
- Full observation snapshots are targeted-first; dimension-wide entity enumeration is disabled by default.
- Multi-client orchestration is only a proof-capable runtime path when backed by a real runtime adapter. A fake/test adapter never upgrades proof level.

## Risk-first proof review (same map audit)

Current selected-map `analysisPriorities` now rank critical gameplay impact
before historical search pressure, reusing one deterministic comparator.
Only directly matching source component IDs may reorder independent
`PROOF_NAVIGATION` tasks within their established stage. Unmatched tasks
remain available in stable order, and mandatory checkpoint/causal producers
stay ahead. No checkpoint, knowledge or counterproof is treated as closed by
ranking. The compact 12-item brief presents PROVEN findings first and
prioritized NEED_VALIDATION tasks next; all original canonical findings and
obligations remain in the full report and paged handoff.

The change optimizes which already-supported decision appears first, not
runtime Minecraft test speed or when the engine initially finds a defect.
Real time-to-first-actionable-finding improvement requires a measured run on
the exact selected source, not source assertions alone.

## Incremental inspection

Within the same fingerprint-bound prepared audit, reuse successful source parsing, cross-file call edges and source-only Semantic IR when pack attachment and manifest-root scope are unchanged. Caller-supplied state authority contracts bypass IR reuse. Keep bounded, independent temporary snapshots; oversized/unsupported snapshots and failed parsing fall back to recomputation. Re-evaluate Knowledge demand, gameplay analysis, evidence admission and diagnostics; never reuse a previous proof result merely because source bytes match.

The source index also retains successful locale-text reads within the existing source snapshot budget. Gameplay Intent consumes the same exact path/text, preserving locale order, source locators and player-facing-copy classification without rereading retained .lang files. Missing or over-budget entries use the original reader; a parse-failure pass remains ineligible for source-index snapshot reuse. The shared snapshot budget accounts for retained locale strings as well as script and structure data. No new persistent cache, proof reuse or changed-source shortcut. Actual cost savings require a measured run.

Structure destination and embedded-command native correlations share one temporary lookup of requested X/Z chunk coordinates per inspection. Scan native chunk signals once for nonempty requests; retain matching records and dimensions in input order, keep each existing projection's sort/flags, and preserve empty matches. No cross-pass native proof cache, inferred dimension, or change in Knowledge-demand reconciliation. Actual performance remains unmeasured.

Within each inspection, pass the already-derived objective authority and entity event evidence to their downstream consumers. Construct the gameplay world input once; native arena refinement updates that input's arena field, not a second hand-maintained list of gameplay inputs. Recompute world-dependent conclusions against the enriched evidence without dropping progression, capability exposure, objective authority or unsupported-surface signals.

## Dependency and API hygiene

PRD intake, HTML contract and Voice validation use the existing shared acceptance SHA-256 shape definition; the PRD HTML/mechanical/purity validators use one shared localization read helper. Preserve exact stored lowercase digest grammar, the legacy English-first fallback and caller-specific trimming. This does not merge independent acceptance checks, external digest normalization, renderer text semantics, or distinct version contracts. Keep existing compatibility imports; retire only proven redundant definitions.

Use the existing AST import inventory for dependency, public API and source hygiene checks; source hygiene also uses the canonical relative resolver. Ambiguous alias targets and literal unverified require mentions remain conservative retirement candidates, never proof of runtime edges or safe deletion. Keep compatibility paths until consumer migration is proven. The production audit and engineering CLI share one explicit runtime target allowlist at the canonical audit owner; engineering-only source/contracts never enter that input through structural extra properties.

## Advisory context on demand

Keep the complete canonical task list and evidence ledger; enrich only the requested direct handoff page with Knowledge and developer/Probe references. JSON, final brief and HTML do not require this advisory task enrichment. Snapshot export, responses and timing/benchmark measurements retain the full context. The internal scoped range is a presentation cost boundary, not proof or a new audit mode.

## Evidence-bound audit cost contrast

A selected-map CLI invocation can emit `AUDIT_TIMINGS` on stderr with
`--timings`. A fresh, exact-source-and-map-bound `--execution-receipt`
additionally captures `costObservation` from that **same initial
`runSelectedMapAudit()` call**, without altering canonical Map Audit JSON,
status, or proof admission. The captured wall-clock `auditCallElapsedMs`
excludes CLI startup, Knowledge loading, rendering and stdout transport.
`firstScopedFindingAvailableElapsedMs` is the time by which a source-scoped
finding projection was available, not individual detector discovery time.
`generatedModelTaskPacketBytes` measures serialized task-packet UTF-8
bytes, **not** ChatGPT input tokens or model context actually consumed.

The existing freeze operation validates the cost timeline and carries the
metrics inside the SHA-256-bound CLI execution receipt. The existing
`score-benchmark.mjs --compare` may receive an explicitly predeclared
`efficiencyReview.maximumMeanAuditCallRatio` between 0 and 1. It still
requires 2–20 independent frozen map artifacts, identical independent
expectations, pinned baseline/candidate commits, canonical execution
receipt metadata and source-grounded reviewer decisions. In efficiency
mode, identical material audit findings are comparable **only when**
the reviewed claim classes and cited evidence IDs also match. This does
not create a new detector, runner or report authority.

The resulting `costReview` is separate from the established source-claim
`recommendation`. An apparent reduction earns at most
`REDUCED_COST_REVIEWABLE_NOT_ADOPTED` when no case regresses in source
quality, at least two measured pairs improve, no measured pair becomes
slower, and the predeclared mean ratio is met. Missing/contradictory
durations, zero-cost baselines or missing quality evidence never become
proof of savings. Sample p95 carries the sample count and does not imply
population-level latency. No automatic harness adoption is authorized.

ChatGPT tool-call counts, actual model context/token usage, and cold/warm
cache state are **unobserved by the canonical CLI**. They must not be
substituted by zero, generated task byte size, or synthetic fixture
timings. Repeated actual selected-map invocations and their independently
verified provenance remain necessary before claiming end-to-end speedup.
The freeze/compare receipts establish internal byte/provenance coherence,
not independent execution attestation or Minecraft gameplay proof.

## Error and recovery

Use the existing [AgentSkill evidence/recovery](../../.agent-standard/core/evidence-and-recovery.md) and [tool failure recovery](../../.agent-standard/core/tool-contracts-and-reliability.md) contracts; no new recovery state or automatic retry.

| Failure | Resume at existing owner |
| --- | --- |
| Stale or missing context | Recover the pinned source and affected decision only; verify current ref and authorization. |
| Unresolved design / PRD projection / Handoff | Reopen the [first wrong production owner](../../document/docs/foundation/01-production-flow.md#first-wrong-owner); retain current valid upstream meaning and refresh invalidated downstream acceptance. |
| Current map audit obligation | Use the current audit revision and existing continuation/proof owner; a new artifact still requires the full new-version audit. |
| Stale/missing report output | Reconcile the [existing publication lifecycle](project-lifecycle.md#shared-document-delivery-and-versioning); regenerate only authorized affected derived output from current inputs. Never treat a mixed pair as current. |
| Permission denied, held proof, unknown write outcome | Stop the affected action; do not bypass holds. Inspect actual persisted state before a safe retry, or report the unresolved outcome. |

Continue independent permitted work. Retry only when new deciding evidence or corrected inputs justify it; report the actual blocker and next deciding check. Preserve source, identity, approval and proof boundaries.

## STOP

When the requested outcome has matching evidence, affected validation is closed, stale proof obligations are resolved, and no blocker remains, stop. Do not continue into unrelated cleanup or architecture expansion.

## Context efficiency

Repository lexical ranking resolves located Knowledge facts and relations through
one temporary per-catalog lookup within each query when a second located
record from that catalog is requested. Single-record scope stays direct. It preserves original
first-match and cross-kind ambiguity behavior, candidate order, BM25 weights
and the caller-owned parsed catalog cache. Exact-ID hydration stays direct;
there is no persistent index or new Knowledge authority. End-to-end cost
and operator token savings remain unmeasured.

Minimum-sufficient execution also applies to context loading.

Apply the [existing AgentSkill context and continuity owner](../../.agent-standard/core/context-and-session-continuity.md) after the required startup. Known semantic owner: read its relevant original source directly. If the owner is unknown, use the existing router/catalog/path discovery only until it is located.

Reuse available exact content when repository/ref, blob/range, scope and relevant dependencies still match. After a HEAD change, refresh affected or missing content rather than all previously read files. If original content is no longer available, recover it; a hash, old summary or link is not a replacement. Preserve current permissions, holds, mandatory checks and complete material evidence. No fixed read quota, new context cache or mandatory history traversal. Consult history only for a continuity gap, using the existing recovery policy.

Use stable handles instead of retransmitting large payloads when possible:
- artifact fingerprint;
- project/session ID;
- semantic node/diagnostic ID;
- patch transaction ID;
- content hash;
- exact path and range.

### Context tiers

```text
T0 current request/result
T1 exact semantic owner/source
T2 selected specialist procedure
T3 selected durable contract/reference
T4 current planning/work state only when material
T5 research/history only when needed
```

Do not preload higher tiers for reassurance.

### Incremental context rule

```text
changed file
→ changed normalized component
→ affected graph branch
→ affected diagnostics
→ affected validation
→ bounded context refresh
```

Avoid duplicate summaries, repeated stable graph/manifest payloads, unrelated rescans, and separate caches with different authorities.

Efficiency is measured as cost to a correct accepted result, not minimum context at the expense of proof.

## Catalog / Graph / Retrieval

Repository knowledge access follows the same minimum-sufficient rule:

```text
Router
→ Catalog identity
→ Graph expansion
→ structural + lexical ranking
→ optional semantic ranking
→ Section Retrieval when needed
→ bounded Context
```

History remains opt-in. Planning and Workspace are current-state owners selected directly by Router, not default knowledge-search material.

Large documents remain single canonical owners; Section Retrieval loads only the relevant heading/range instead of forcing file fragmentation or full-file context.
