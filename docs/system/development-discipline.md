---
id: document.system.development-discipline
class: DOCUMENT
domain: system
role: CONTRACT
authority: CANONICAL
lifecycle: ACTIVE
---

# Development Discipline

## Developer ZIP provenance within existing development discipline

The exact developer method/source inventory is owned only by
`experiments/developer-practice-signals.json`. Its
`sourceFiles[].methodology` records come from pinned, user-provided
developer SKILL.md sources. The six
`DEVELOPMENT_WORKFLOW_PROVENANCE` entries provide examples for work
handoff, source change boundaries, version/export contracts and
verification triage—not a parallel source of authority.

Apply useful **principles**, not the external team's workflow literally:
one accountable owner, source-identified work, clear evidence ceiling,
bounded edits, no default microtests, explicit release permission, and
recorded unresolved proof. Do not import the ZIP's Bun/Regolith project,
STATE.md watchdog, database library, install scripts or release
commands into Lazy-Developer as an automatic prerequisite. Existing
GitHub rules, user instructions and canonical semantics prevail.
**If the user defers tests, do not run or claim tests**; still record
source-only verification and the independent proof that remains.

## Publisher-aligned updates without changing the product identity

When Bedrock skills or Skills Probe change, treat them as **independent
upstream revisions**. Follow native `skills.json` / folder hashes,
`module.json` / `requires`, source/lock identity, and the Skills Probe
target/example/report protocol. Pin exact original source/ZIP identities,
review only changed source/consumer meaning, and preserve negative cases,
unknown engine statuses and client/version scope. A new skill or an upstream
PASS is not permission to manufacture a new detector, new work lane or
Minecraft fact. Never copy upstream scripts or team-specific instructions
as global policy.

The sole intake/review owners are
`skills/bedrock/README.md` (native release identities) and
`experiments/developer-practice-signals.json` (curated reference and
probe-example/report metadata). The one selected-map consumer is
`engine/packages/orchestrator/src/workflow/resource-context.ts`.
A source refresh is **IMPROVE SYSTEM**, not a separate map-audit
checkpoint. Build/verify the smallest complete changed source-to-consumer
path before starting test proliferation; preserve the suspended CI policy.

## Development Operating Standard

[AgentSkill's adaptive SOP](../../.agent-standard/core/execution-sop.md) owns the general Understand → Solve → Verify → Close workflow, including intent, scope, minimum complete change, verification, and completion. Apply the following additional project constraints, not a second workflow:

- ChatGPT Chat is the operator; GitHub Local owns source/knowledge. Distinguish selected-artifact examination, source changes, actual script/TypeScript execution and live Minecraft observation. Preserve explicit UNKNOWNs and seek relevant accessible evidence before concluding a claim is unresolved.
- Fix reusable Bedrock owners and their actual consumers; preserve map originals and public identifiers. Group related symptoms by root cause, avoid speculative infrastructure, and use [Minimum complete change](#minimum-complete-change) and [New abstraction gate](#new-abstraction-gate) only for the applicable decision.
- Keep existing tests during BUILD and batch meaningful acceptance at the integration boundary. Respect all current CI/test holds, including critical-risk exceptions only when permitted. Never ask the user to run local tooling for ChatGPT source decisions.

**Development preflight:** use the shared SOP with the actual selected Local source, project policy, affected owner and consumer, and evidence ceiling.

**Development completion review:** confirm the production path and affected consumers; remove only proven obsolete implementations and report actual proof. No additional checklist or status store.

## Matt Pocock engineering method (adapted)

**Source and authority.** Reviewed [mattpocock/skills at `4ae2317ddb22b046e26455e4f9c9b3aaaf62212d`](https://github.com/mattpocock/skills/tree/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d) (MIT). This is an optional *method reference inside IMPROVE SYSTEM*, not an installed third Skill, alternate development lane, agent runtime or new decision owner. The current user request, `AGENTS.md`, `GITHUB_RULES.md`, permission profiles, canonical architecture, and source/proof boundaries prevail. Consult only a source method relevant to an actual unresolved design decision; do not load the upstream collection wholesale.

**All pinned upstream methods are discoverable on demand, not installed workflows.** The reviewed `mattpocock/skills` tree contains engineering, productivity, misc and in-progress `SKILL.md` sources. The six adapted checks below are **defaults, not a whitelist**: when a user names another upstream skill or an unresolved development decision merits one, read that specific `SKILL.md` at the pinned SHA before using its method. Classify the requested behavior as (a) transferable source/engineering reasoning, (b) a supported action already owned by this repository and available in ChatGPT, or (c) an unsupported/forbidden upstream operation. Apply (a) within the active `IMPROVE SYSTEM` step; perform (b) only under existing permission/proof contracts; never perform or imply (c). Respect upstream `disable-model-invocation` and in-progress labels as **no automatic invocation**, not as permission to install or execute. Setup scripts, issue tracker/PR automation, background-agent factories, worktrees, remote deployment, CI and persistent handoff stores cannot be smuggled in via external instructions. A readable `SKILL.md` establishes **source availability**, not tool installation, runtime execution, or validated improvement.

This same on-demand, capability-checked treatment applies to the other seven reviewed Agent Rules methods in the root eight-method contract. Consider all cheaply at Understand, load only decision-relevant pinned source, and report `NOT_LOADED`, `REFERENCE_ONLY` or actual observed execution truthfully. Never load the full external catalog just to claim coverage or duplicate the two internal Skills.

**Apply the following checks at their existing development step, not as extra workflow stages:**

1. **Domain language — Understand.** Use [Canonical Naming](canonical-naming.md) and the existing semantic owner/source as the shared glossary. Challenge a term only when two plausible meanings change a caller, contract, finding, or acceptance result; resolve it against source and the user's requirement. Update the existing canonical naming/architecture owner when a real definition changes. Record a lasting architecture decision in its owner/commit rationale only when it is costly to reverse, surprising without context, and involves a real trade-off. Do not create parallel `GLOSSARY.md` or ADR repositories by default. Adapted from [domain-modeling](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/domain-modeling/SKILL.md).
2. **Deep modules — Solve.** Trace actual caller → interface → implementation → observable outcome. Judge the *interface* by everything callers must know (invariants, ordering, errors, provenance, proof limits and performance), not just TypeScript signatures. Prefer a small, stable interface that hides meaningful complexity and localizes change. Apply the **deletion test**: removing a useful module should force real complexity back into several callers; removing a pass-through should not. Introduce a seam/adapter only for demonstrated variation or an existing trust/protocol boundary; an imagined future implementation is insufficient. Keep one canonical owner; use the Resource/Source Graph only for witnessed dependencies, not guessed call paths. Adapted from [codebase-design](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/codebase-design/SKILL.md).
3. **Scope and slices — Understand / Solve.** Convert user intent into a compact outcome, observable acceptance, non-goals, affected owners, and proof ceiling before planning implementation. For large changes, identify coherent **vertical source-to-consumer slices** and genuine blocking dependencies; use existing `planning/` only when durable future intent is needed. A task graph or issue set is not required for a bounded change, and the repo's two-lane routing remains the only agent workflow. Ask for clarification only when the actual decision cannot be safely resolved from available evidence. Adapted from [to-spec](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/to-spec/SKILL.md) and [to-tickets](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/to-tickets/SKILL.md).
4. **Bug diagnosis and feedback — Understand / Verify.** Seek the cheapest **red-capable** observation that distinguishes the reported failure: an exact source witness, a focused fixture, or a genuinely executed reproduction at the relevant interface. Minimize the failing case and test competing, falsifiable explanations before declaring a cause. Source inspection can confirm a source contradiction but cannot be labeled a test run; when a required executor is absent, retain `NOT EXECUTED` for that proof while completing available source analysis. Use red → green → refactor only when execution is available, the test seam is relevant, and the existing BUILD-first acceptance timing permits it. No default micro-test campaign or reactivation of CI. Adapted from [diagnosing-bugs](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/diagnosing-bugs/SKILL.md) and [tdd](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/tdd/SKILL.md).
5. **Two-axis completion review — Verify.** Against the pinned change and original request, perform two logically separate passes: **Standards** checks canonical ownership, permissions, interface locality, security and proof discipline; **Spec** checks requested observable behavior, missing consumers, unintended scope and required acceptance. Report findings separately, each with its concrete file/contract witness and its observed evidence tier. Do not let stylistic conformity conceal missing behavior, or apparent spec completion conceal a policy breach. A single agent may perform both passes; parallel subagents and a new reviewer role are not required. Adapted from [code-review](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/code-review/SKILL.md).
6. **Architecture survey and agent documentation — Understand / Verify.** For an actual maintenance hotspot, inspect the named domain or recently changing owner, use the existing Source Impact/Resource Graph to identify **potential** affected modules, and compare candidate before/after seams by leverage, locality, and cost. Keep recommendations graded by source evidence; do not infer code execution from Obsidian/Mermaid/Pele projections. Treat always-loaded `AGENTS.md` text as **short context pointers** to canonical sections; keep detailed steps with their owning Skill/doc, remove stale/no-op repetition, and keep one source of truth. This does not require an HTML report, desktop UI, new graph, or mass repository scan. Adapted from [improve-codebase-architecture](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/improve-codebase-architecture/SKILL.md), [writing-for-agents](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/productivity/writing-for-agents/SKILL.md) and [retro](https://github.com/mattpocock/skills/blob/4ae2317ddb22b046e26455e4f9c9b3aaaf62212d/skills/engineering/retro/SKILL.md).

**Excluded upstream mechanics:** Do not follow the upstream installation/setup workflow, automatically change branches/worktrees, create issue labels or alternate ticket stores, spawn background implementers, require a CLI/desktop HTML presentation, import upstream scripts/prompts as executable policy, or relax the existing benchmark, permissions and ChatGPT proof boundaries. These patterns are useful only after being translated into the existing owner-to-consumer path.

**Acceptance:** A method is *incorporated as source policy* when these references route to the current two-skill workflow without conflicting instructions. Its impact on real agent quality is **not measured** by editing documentation; any effectiveness claim requires later pinned baseline/candidate observations, negative controls, and the existing evidence-contrast rules.

## Evidence-contrast improvement (Harness2 method adapted to ChatGPT)

Use the shared [OITS Harness quality improvement loop](../../.agent-standard/core/evaluation-and-improvement.md#quality-improvement-loop--oits-harness-harness²-adapted) within existing IMPROVE SYSTEM. It is the single general method owner; the following are Bedrock/ChatGPT-specific constraints, not another workflow.

### Adaptive recursive improvement — LazyDev application

For authorized material improvement with competing approaches, recurring failure or explicit Harness evaluation, use multiple meaningful rounds within the shared SOP. Skip Harness for a clear deterministic correction. Do not stop at the first plausible candidate when a material in-scope alternative or unresolved risk could change the decision.

- **Observe and prioritize:** pin the original Local baseline, goal, first wrong owner, consumers, exact selected input/evidence, frozen acceptance, preservation controls and proof ceiling. Prioritize integrity and detection quality before operator efficiency and simplicity; rank concrete opportunities by impact, evidence, risk and cost.
- **Explore, Probe, Retain, Challenge:** compare genuinely distinct options, including no change, correction, removal or reuse. Refine the strongest supported candidate. Keep the original baseline fixed and the best admissible candidate separately identifiable; rejected trials never replace either. Use the existing scorers for permitted comparisons. Compose compatible changes only when useful and recheck the exact combination as a distinct candidate; combined outcomes do not establish component attribution.
- **Iteration budget:** plan Explore, Refine and Challenge as three initial review rounds for material Harness work, not three commits or mandatory experiments. Complex work may justify up to five rounds, and high-impact architecture or proof-critical work up to eight, if concrete evidence, scope and expected decision value support the budget. These are unmeasured planning heuristics, not quotas or permission grants. Prefer the cheapest discriminating check; explore sequentially unless independent parallel execution is actually available and authorized. Reuse unchanged source context and checks.
- **Round decision:** retain a compact working record of baseline/candidate identity, hypothesis, deciding observation, required checks, cost or unknown, retain/reject/blocked decision and reason to continue or stop. Each additional round must address a specific remaining acceptance risk or material opportunity, have a distinct feasible check and justify incremental cost. Stop earlier when acceptance is complete, the next check has no decision value, proof is held or the budget is exhausted; report any unresolved risk. The shared two-attempt limit for failed correction strategies without new discriminating evidence still applies; distinct exploration is not a retry loophole.
- **Selection:** reject regression of any required check or violation of authorization, source ownership, audit admission, evidence or uncertainty boundaries. Retain the prior admissible candidate on regression, inconclusive comparison or no useful gain. Compare end-to-end cost including exploration when observed; unknown cost is not zero. A deterministic source correction can be selected on source evidence; the behavioral baseline remains unchanged until comparable authorized execution and owner review establish improvement.
- **Close / outer loop:** integrate only the selected coherent source change after consumer and final composition review; verify Local HEAD and separate source acceptance from measured improvement. Use existing owner documentation or Git history for decision-critical continuity, not a new store. Reflect at most one evidence-supported reusable lesson per contrast at its existing owner; otherwise record `NO EVIDENCE-SUPPORTED LESSON`. Keep evaluator-only labels private; never hardcode sampled maps, persist unproven generalizations, auto-promote, reopen held tests/CI or call same-agent review independent evaluation. Domain lessons stay here; central adoption requires separate authorization.

For a future separately authorized pilot, compare single-pass and adaptive multi-pass on identical frozen cases, inputs, initial source, model/host and permissions with the existing agent or selected-map scorer as applicable. Keep candidate selection cases separate from independent preservation/generalization cases; evaluate repeated actual outcomes, required-check regressions, human corrections, material blind spots and total cost per accepted result, including rejected rounds. Missing independent executed receipts means `NOT_MEASURED`, not behavioral adoption. The IMPROVE SYSTEM EVAL scenarios are manual review expectations only.

The existing `score:agent-eval` scorer can accept an **optional
second, read-only contrasts input** and a third receipt directory
(`node tooling/repository/score-agent-eval.mjs
<runs.json> <contrasts.json> <receipt-directory>`). This avoids changing the separately protected
canonical `.agents/schemas/agent-eval-runs.schema.json`. The paired input
contract lives only at `tooling/repository/agent-eval-contrasts.schema.json`.
It references baseline/candidate `runId` values in the unchanged run
payload and supplies matching exact task `inputFingerprint`, unique
`executionEvidenceSha256`, `executionStatus`, and candidate/baseline
`harnessFingerprint` under `runEvidence`. Each entry must also name
`receiptFile`, a bounded direct-child JSON file in the explicitly selected
directory. The existing scorer now opens these files read-only, rejects
symlinks/unsafe names and oversized files, verifies actual SHA-256 bytes,
and compares `agent-eval-execution-receipt` run, case, model, input,
harness, executed status, and recorded observations against the canonical
agent-eval run. Any absent or mismatched receipt is `confounded`, never
`helped`, even when the sidecar declares a plausible 64-character hash. Each pair must use the same
frozen `caseId` and model; each harness must retain its content identity
across comparison pairs. At least two independent pairs and exactly one
changed component are needed for an observational component verdict.

The scorer uses the existing frozen skill routing/procedure expectations
to compare each required check, never a model-authored PASS. A previously
passing check that fails is a regression even if the aggregate score rises;
mixed gains and losses cannot earn `helped`. A missing or reused receipt,
mismatched task, incomplete assertions or inconsistent results is
`confounded`; equal quality is `no observed effect`. The existing `verdict`
continues to require one changed component. The additive `outcomeVerdict`
compares the exact whole candidate with the baseline; `comparisonScope`
distinguishes single-component and composed comparisons. A composed result
requires its own matching receipts and never earns isolated attribution or
a transferable lesson. The separate `efficiencyReview` reports latency and total-token reductions
as metric-specific review candidates only with complete paired counters,
all candidate checks passing, no check regression, reductions on at least
two distinct cases and no increase in that metric. Missing counters,
trade-offs and incomplete quality remain explicit; this is neither an
automatic adoption decision nor an independently attested speedup.
A proposed reusable lesson requires a single-component comparison, all
candidate checks passing and improvements across two distinct evaluation
cases (not merely two pairs) and remains
`REVIEWABLE_CANDIDATE_NOT_ADOPTED` because matching receipt bytes still do
not prove who produced them, that an executor actually ran, or that the
edited harness caused the observed change. A hash verifies integrity
relative to the supplied digest, not authenticity or independent execution
attestation. Do not
persist a lesson automatically or promote agent-routing metrics into
Minecraft audit accuracy. Actual adoption still needs owner review and
independent frozen benchmark/negative controls.

The **same existing benchmark scorer** also accepts
`node .agents/skills/m-bedrock-system-improvement/references/benchmark/scripts/score-benchmark.mjs
--compare <comparison.json>` for post-execution source-claim comparisons.
The ephemeral input is
`{schemaVersion:1,policy:"selected-map-frozen-outcome-comparison",
baselineSourceCommit:"<40-hex-baseline-SHA>",
candidateSourceCommit:"<40-hex-candidate-SHA>",
pairs:[{id,baselineResultFile,candidateResultFile},...]}`.
The distinct source commits are pinned **once for the whole experiment**:
EVERY baseline/candidate CLI receipt must match its respective manifest
commit across all artifacts. Mixed candidate versions, mixed baselines and
role swaps fail closed rather than pooling unrelated evidence. Commit equality
proves only source identity, not the substantive one-component harness diff,
operator independence or causal effect; those still require separate review.
At least two independent selected-artifact SHA-256 identities are needed.
Each pair must use byte-identical independently frozen claims, distinct
frozen canonical source observations, and positive + negative controls. A canonical CLI receipt's
`auditRevision` MUST exactly match the revision in its observed JSON;
freezing and the scorer both reject mismatched revisions. For claimed
source improvements, changing only `auditRevision` or read-only QA-navigation/presentation
metadata cannot establish a distinct material source-proof observation,
even if a reviewer relabels claims. Exact report-byte digests remain independently checked.
The existing per-claim full-map scorer validates both outcomes first;
no metrics-only reduced-fixture result can be promoted to map accuracy.
Regression of any negative control, false positive, positive miss, or
correct-UNKNOWN behavior retains the baseline. A candidate improving at
least two independent cases with no regressions is only
`CANDIDATE_ELIGIBLE_FOR_INDEPENDENT_REVIEW`, never automatically selected,
applied to the Git source, or treated as Minecraft gameplay proof.
A previously correct frozen claim becoming incorrect forces baseline retention even if aggregate TP/FP/FN/TN or measured cost improve. The per-pair `regressedClaimIds` expose that loss; correct UNKNOWN is preserved under the same rule.

The comparator is a **Probe → Compose review gate**, not a rollout
executor or end-to-end Propose–Probe–Compose engine. Neither the generated
source observations nor reviewer-declared decisions are independently
attested by their own SHA/metadata. Keep frozen acceptance oracle data
hidden from any proposer; do not learn from blind evaluation labels.
Current real-map audit corpus is empty, so no fresh measured real-map
benefit is claimed.

**Actual canonical CLI receipt chain for matched experiments:** invoke the
EXISTING `apps/cli/src/audit.ts` with one read-only selected map,
`--expected-sha256 <artifact-sha256>`, `--expected-source-sha
<exact-local-commit>` and `--execution-receipt <outside-source-scratch.json>`.
Use the default full canonical JSON output, retaining stdout and exit 2
(`BLOCKED` is a valid incomplete report). This optional mode refuses
model responses, prior handoff snapshots, brief/HTML/compact/gzip views
and any output path inside the verified source package. It first executes
the canonical audit, then exclusively creates an immutable scratch
receipt binding source commit, selected map SHA-256, audit revision, status,
exit code and canonical output byte SHA-256. The existing portable-source
manifest is checked before loading or invoking the engine; a freshly
invented JSON shape alone cannot produce this CLI-side record.

The optional `--execution-output <new-canonical-json>` used with
`--execution-receipt <new-receipt-json>` captures both outputs in the SAME
CLI invocation as distinct, exclusively-created files in the same canonical
scratch directory outside the verified portable source tree. The CLI still
emits unchanged canonical JSON on stdout and preserves BLOCKED exit 2.
The receipt records the sibling canonical JSON filename and output hash;
a write failure leaves no admissible matched receipt/report pair. Do not
interpret a partially written scratch output or an operator's redirected
stdout as a successful verified probe.

Next call the EXISTING `freeze-observed-map-audit.mjs` with
`<artifact.mcworld> <canonical-stdout.json> <frozen-output.json>
<cli-execution-receipt.json>`. The freezer checks actual selected archive
bytes, raw output SHA-256 and receipt identity, including the captured
sibling report when present. It creates only a NEW scratch file outside the verified source tree (no
overwrites of a map, canonical report, receipt or earlier freeze) and uses the receipt's
verified source commit instead of `git rev-parse HEAD` (portable snapshots
have no `.git`). The existing `score-benchmark.mjs --compare` now
requires a bound receipt in BOTH frozen observations, different source
commits for baseline versus candidate, exact manifest-pinned source commits
consistent across every compared case, and SHA-256 agreement with each
reconstructed canonical JSON report. Legacy single-report scoring/freezing
remain supported but unreceipted reports are not eligible for paired
candidate review. Do not infer end-to-end executor authenticity or
independence from a hash: the byte source package, CLI invocation and
reviewer are still only proven to the strongest level actually observed.

**Operator-run blind selection (existing benchmark helpers):** the old
`references/benchmark/scripts/blind-compare.mjs` now calls the **same
canonical `score-benchmark.mjs --compare`** internally. It no longer
accepts two arbitrary scored JSON files, and never trusts direct TP/FP
numbers from a candidate. After individually running a pinned baseline
and a proposed variant through the existing canonical map-audit entrypoint
on the same selected read-only artifact, freeze their independent outputs,
lock the positive/negative claims with a separate reviewer, then assemble
the existing `--compare` manifest. Do **not** run acceptance cases in a
proposer's view or expose frozen expectation labels to a candidate.

The comparison operator keeps a private high-entropy (24+ printable
character) key and runs
`node .agents/skills/m-bedrock-system-improvement/references/benchmark/scripts/blind-compare.mjs --blind <comparison.json> <private-key>`.
Only the anonymized A/B counts and a `sessionId` may be given to a
reviewer; withhold the manifest, key and execution trajectory until their
choice is recorded. A separate operator then runs
`blind-compare.mjs --reveal <comparison.json> <same-key> <A|B|KEEP_BASELINE>
<sessionId>`. Unblinding rescans the same per-claim oracle and refuses
changed manifests/scores/keys; a false-positive or missing evidence still
forces `KEEP_BASELINE`. The only favorable outcome is
`CANDIDATE_ELIGIBLE_FOR_INDEPENDENT_REVIEW`: human source review and a
separately approved Git commit are still required. The script does not
invoke a map engine, mutate source, store secrets or learn rules.

This is **blind to the reviewer only if the operator actually withholds**
the private key, comparison manifest, and candidate identity. A local
command-line key is not protected from process-history access, and a
same-person ChatGPT operator/reviewer cannot claim independent blindness.
The system does not attest executor provenance, measured generalization to
unseen maps or fully automatic recursive harness updates. Until actual
matched rollouts and outside review exist, report this as an integrated
selection protocol with `NOT EXECUTED` evidence, not a successful PPC run.

Do not import upstream Python executors, unrestricted networks, default
4k rollouts, automatic prompt mutation or benchmark score authority.
ChatGPT Chat remains the operator; TEST MAP and its canonical proof gates
retain authority. Never reactivate CI as part of this method.

## Architecture-first construction before acceptance

When the user requests architecture completion or explicitly defers testing, use **BUILD** as a working emphasis inside the existing IMPROVE SYSTEM lane, not a new stage, skill, authority, or persisted status machine.

- **Define the macro outcome.** Name the production input, authoritative output, data contracts, canonical owners, consumers and what constitutes a useful end-to-end result. Resolve contradictions at the owner boundary before changing files.
- **Implement a complete vertical path.** Prefer one coherent multi-owner integration that connects ingestion → evidence → semantics → model → operator output. Complete missing wiring and source behavior before expanding edge cases. Do not confuse a large diff with a complete flow.
- **Consolidate rather than stack.** Reuse the existing parser, Semantic IR, Gameplay Intent, graph, orchestration and report contracts. Remove demonstrably duplicated behavior or obsolete branches only after their callers are known. Never add a second coordinator, registry, manager, gate, schema, status ledger or compatibility layer for the same fact.
- **Review source while building.** Review imports, type contracts, provenance, data flow, observable consumers, and irreversible/security-sensitive boundaries. This is engineering review, **not** an executed test or gameplay proof. Record narrow risks without turning each risk into a micro-fixture or standalone verifier.
- **Defer the test campaign.** Do not author, run, rerun or expand tests by default during an explicitly unfinished macro build. Keep existing tests untouched unless a contract is deliberately changed and old expectations are definitively invalid; defer any corresponding acceptance updates to the integration boundary. Exception: a demonstrated critical risk cannot safely be deferred.
- **Open acceptance only at a meaningful integration boundary.** The user-facing production entrypoint must be wired through to a coherent artifact/report, no known duplicate authority must remain in the changed scope, and unknown evidence must be explicit. At that point select a small representative positive/negative/end-to-end set, not exhaustive tests for every implementation detail. If acceptance fails, correct the owning design in a coherent batch rather than repeatedly patching test cases.

These are sequencing decisions, not permission to claim the system is reliable without tests. During BUILD, label executable/runtime acceptance **NOT EXECUTED**; do not publish release-readiness, defect absence, or runtime safety claims. Never delete important tests merely to reduce their count; testing is deferred, not disabled forever. No fixed test-to-code ratio substitutes for the integrated outcome.

## Complete repair and version discipline

- **Repair the root cause as one coherent outcome.** Inspect the affected owner and consumers before modifying source. Consolidate related failures into a bounded change; do not repeatedly add local guards, exception chains, fallback paths, or symptom-specific patches that leave the underlying model inconsistent.
- **Prefer correction over accumulation.** When replacing behavior, remove obsolete code, duplicate implementations, unused helpers, and stale references only when their callers and compatibility needs have been checked. No speculative mass deletion.
- **One owner, one current implementation.** Refactor within the existing canonical module. Add files only for a distinct, demonstrated responsibility with real consumers; avoid scattered fix files and ambiguous layers.
- **No cosmetic version proliferation.** Never create `v2`, `v3`, `new`, `latest`, `final`, or similarly suffixed copies merely to revise a component. Update the canonical owner and use Git history to track iterations.
- **Version only real contracts.** Preserve legitimate Minecraft versions, selected map versions, released product versions, schema versions, compatibility boundaries, and versioned public formats. A new versioned artifact requires an actual compatibility or release contract and migration/consumer plan; renaming identifiers is not a shortcut.
- **Batch by responsibility, not file count.** A complete change may touch multiple necessary files in one logical commit. Do not merge unrelated root causes into a single unreviewable change or demand a separate commit for every small edit.
- **Stop before adding a workaround.** If the next patch cannot be explained by the same proven root cause and a concrete acceptance criterion, reassess the model rather than stacking another workaround.

## IMPROVE SYSTEM execution contract

[Skill Routing](skill-routing.md) owns the two work lanes. The [IMPROVE SYSTEM Skill](../../.agents/skills/m-bedrock-system-improvement/SKILL.md) applies AgentSkill's single adaptive workflow to development, maintenance, detection, native reference refresh, and optional frozen benchmark measurement. Use the shared SOP for ordinary work; use this document's specific BUILD, evidence and ownership rules only where applicable.

Keep benchmark measurement read-only against code and frozen expectations. A map-specific bug may supply a regression example, not authorize target mutation or promotion into a production report. A TEST MAP capability gap requires explicit user handoff before engine changes. An unqualified continuation retains the current scope; never silently switch lanes.

Finish the bounded source-to-consumer outcome, verify the selected Local commit, and state the exact unresolved runtime claims. Do not require user-local tools for source decisions or make each reasoning check a separate persisted stage.

## Development decision quality

Apply these four decisions within Understand → Solve → Verify. They are reasoning checks, not additional workflow stages or persisted statuses.

1. **Problem classification:** identify whether the request is a verified implementation defect, a missing required capability, an intentional design change, a documentation/contract mismatch, or an unproven hypothesis. A user-reported symptom is evidence to investigate, not proof of root cause. Keep unproven claims explicit.
2. **Root-cause discrimination:** locate the earliest canonical owner whose behavior or contract contradicts the expected result. Compare current source with the requirement and seek one discriminating observation or reduced fixture where ambiguity remains. Fixing downstream output cannot substitute for fixing an upstream incorrect owner.
3. **Solution selection:** compare no change, deletion, correction within the existing owner, reuse of an existing capability, and minimal addition—in that order. Reject parallel registries, generic managers, speculative fallbacks, and changes that do not address the established cause. Record why a new abstraction is necessary if selected.
4. **Completion discipline:** accept only the originally scoped observable outcome with matching proof; inspect affected downstream consumers and regressions. Distinguish implementation present, source verified, executable verified, and Minecraft runtime verified. Do not convert an unrelated failure, unresolved runtime claim, or future improvement opportunity into automatic scope expansion.

When evidence is insufficient, state the **exact undecided claim**, what current evidence says, and the **minimum next evidence** that would distinguish alternatives. UNKNOWN is not automatically a bug, a development request, or permission for a new subsystem.

## Recommendation maturity and verification economy

Before recommending implementation, establish the actual user outcome, source evidence, responsible owner, affected consumers, simpler alternatives, risks, acceptance criteria and STOP boundary. Distinguish observed findings from hypotheses. If a decision-changing assumption remains unverified, investigate before presenting the solution as ready. Experiments may gather evidence but are not production recommendations.

Scale verification to a complete integrated outcome, consequence and uncertainty—not edit count. Under an explicit BUILD-first instruction, do not run tests or generate fixtures for partial subsystems merely because a source change was committed. Prefer existing acceptance cases when the production path is ready. Add enduring cases only for distinct, demonstrated failure families; a new standalone test runner or verifier needs a recurring consumer. Keep narrow early review for security, data integrity, permissions and irreversible mutation. Automatic Verify and Repository Policy CI are suspended on `Local`; do not dispatch GitHub Actions without separate explicit authorization. Any unexecuted check remains NOT EXECUTED, not integration evidence.

## Minimum complete change

**Before writing**, identify the observable result, first wrong canonical owner and affected callers, contracts, exports, configuration, tests/fixtures and trust boundaries. Apply this ladder once per proven root cause; stop at the first rung that **fully** solves the task:

```text
No change: current behavior already satisfies the goal? → report and STOP
→ delete obsolete behavior after checking callers/compatibility?
→ correct the first wrong canonical owner in place?
→ reuse an established repository capability or pattern?
→ use standard library, native platform or an installed dependency?
→ make the smallest readable, complete addition?
→ new abstraction only if the existing New abstraction gate is proven.
```

Do not minimize a diff by leaving broken consumers or removing requested behavior, validation, data-loss handling, security, accessibility or meaningful checks. During unfinished BUILD, keep existing tests and batch focused acceptance at the integration boundary; check concrete critical risks earlier. For recurring failures, use the existing Harness2 comparison only when a distinct candidate and decision-changing baseline/negative-control evidence are needed; do not invoke it for routine edits or invent gains from source-only review. No new agent, runner, registry, receipt or benchmark layer is authorized by this ladder.

This adapts [Ponytail's smallest-complete-change principle](https://github.com/DietrichGebert/ponytail/blob/96608e078b2d5ea607c5c3b8b5a54d1c1fba6846/skills/ponytail/SKILL.md) as an **existing IMPROVE SYSTEM decision**, not a plugin or dependency. Success is cost to a correct, accepted result—not minimum line count.

## Evidence gate

For non-trivial mutation:

```text
symptom/requested outcome
→ current evidence
→ failure classification
→ first wrong owner
→ smallest complete change
→ matching proof
→ STOP
```

`UNKNOWN` is valid only when the next separating evidence is named.

## Ownership rules

- one responsibility → one canonical owner;
- one persisted fact → one authority;
- one behavior → one primary execution path;
- adapters are adapters, not semantic managers;
- interfaces present/orchestrate, not duplicate core truth;
- derived caches are rebuildable;
- compatibility fallbacks require evidence;
- generic registries/managers are not default architecture.

## New abstraction gate

Create a new abstraction only when at least one is true:

1. a repeated responsibility already exists in multiple real owners;
2. a trust/security boundary requires isolation;
3. a stable external protocol/format boundary requires adaptation;
4. measurable hot-path performance requires a specialized representation.

Do not create abstractions for hypothetical reuse.

## Efficiency

Optimize cost to accepted result, not static line count.

Prefer:

- incremental indexing;
- change-scoped invalidation;
- content-addressed identity;
- selective parsing;
- bounded evidence;
- typed transformations;
- deterministic fixtures.

Do not sacrifice validation, recoverability, security, data-loss prevention, or explicit user requirements merely to reduce code.

## Product focus — map design before checker expansion

The decisive M-Lazy-Developer outcome is **correctly reconstructing the selected map's authored gameplay** and **reporting material discrepancies/bugs with appropriate proof**, as defined in `docs/product/flow.md`. More rules, validation gates, candidate families, dashboards, schemas, or infrastructure are not progress unless they improve that outcome.

For future IMPROVE SYSTEM decisions:

- **Start with real-map output, not a wished-for detector.** Inspect a pinned selected artifact and its game-design interpretation: player objective, phase transitions, actors, progression, ownership, failure/retry, and player-facing capability. State the concrete mechanic or contradiction the current approach missed or falsely asserted.
- **Find the first wrong existing owner.** Is evidence missing from DISCOVERY, incorrectly joined in UNDERSTAND, misinterpreted in FORMALIZE, prematurely promoted by PROVE, or concealed by REPORT? Reuse and correct that owner and its actual consumer. If the existing ChatGPT source review already answers the question with honest uncertainty, no code change is required.
- **Evaluate against decisions, not internal coverage counts.** A useful improvement reconstructs a real mechanic more faithfully, finds a defensible issue missed before, rejects a false positive, or gives a more actionable Expected/Actual and proof boundary. Compare source-backed positives, intentional designs/negative cases, and explicit UNKNOWNs. Do not optimize for raw issue count or a fabricated precision score.
- **No checker proliferation.** Add/extend a detector or validation rule only for a demonstrated, material, generalizable failure that the current owner cannot resolve more simply. Do not create a new test, benchmark, receipt or coverage layer just to validate another layer. Existing proof protection stays in place; its expansion requires a specific decision it will change.
- **Stop at useful output.** A bounded source-backed map-design explanation plus correctly classified findings and exact material unknowns is more valuable than exhaustive unrelated validations. Retain final-report admission and safety rules, but do not present inability to certify every runtime behavior as inability to understand any gameplay.

For a future real-map acceptance boundary, use a newly supplied immutable selected artifact, independently grounded expectations and negative controls, and exact-source execution evidence when genuinely available. The earlier selected-map corpus was reset: historical map reviews may orient source investigation but cannot serve as current gameplay truth, frozen current-map expectations or executable proof. Fix only the first demonstrated generalizable gap and reassess the human-usable outcome.

## User-value gate

Before adding a new subsystem, proof layer, registry, workflow state, dashboard, or candidate family, answer:

```text
Which real repeated failure does this remove?
Why can the current owner not solve it?
What user-visible result improves?
How will we know it helped?
```

If those answers are not grounded in repeated evidence, do not add the abstraction.

For M-Bedrock bug finding, discovery breadth and correct classification take priority over additional repair/report infrastructure until real-map evidence proves otherwise.
