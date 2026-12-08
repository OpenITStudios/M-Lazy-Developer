---
id: document.analysis.master-selected-map-audit-workflow
class: DOCUMENT
domain: analysis
role: WORKFLOW
authority: CANONICAL
lifecycle: ACTIVE
---

# Master Selected-Map Audit Workflow

## Purpose

This is the operator-facing master sequence for one complete selected-map audit.

**ChatGPT Chat is the operator for M-Lazy-Developer map checking.** Users can provide an accessible selected map archive through Google Drive (raw source ZIP preferred, `.mcworld` fallback); the pinned authorized repository ref supplies the canonical code/knowledge and ChatGPT inspects the map with available tools. The evidence-first sequence below applies whether source evidence is reviewed directly or repository TypeScript genuinely executes. `runSelectedMapAudit()`, `SelectedMapAuditRun`, checkpoints and generated JSON receipts require actual execution before they may be claimed as observed. Neither source-only route is Minecraft live gameplay proof.

The following is the **canonical TypeScript implementation flow required for a full production audit** of the machine output. The [TEST MAP executable preflight](../../.agents/skills/m-bedrock-map-testing/SKILL.md#mandatory-chatgpt-executable-preflight-before-interpreting-the-map) makes direct ChatGPT source/artefact QA the normal operator path, with exact-revision executable checks only when already available and useful. No source package or manual setup is required. Follow the same evidence sequence without inventing machine receipts; distinguish completion of the requested source scope from NOT_EXECUTED/INCOMPLETE canonical execution:

~~~
raw user request
→ normalized AuditUserIntentEnvelope
→ Pre-Audit Plan shown in chat
→ explicit user confirmation
→ AuditUserIntentConfirmationReceipt
→ runSelectedMapAudit()
→ mandatory-audit-procedure.ts
→ map-audit-admission.ts
→ scenario / proof owners
~~~

The Pre-Audit Plan is a communication gate only. It is not an audit stage, gameplay authority, proof source, or second workflow.

Use this document to know what happens next, what must exist before moving on, and where specialist evidence feeds the same canonical flow.

## Four canonical TEST MAP operator stages

The public/user-facing audit flow is **LOAD → UNDERSTAND → TEST →
REPORT**, following one Pre-Audit scope confirmation. This document
retains its existing seven detailed **internal** checkpoint sections
and stable anchors for source/API compatibility; they do not create
additional top-level agent work lanes.

```text
LOAD       = TARGET + DISCOVERY
UNDERSTAND = UNDERSTAND + FORMALIZE
TEST       = EVALUATE + PROVE
REPORT     = REPORT
```

Every internal checkpoint still enforces the same source identity,
scenario coverage, negative-space challenge, counter-evidence,
proof saturation, runtime residue and honesty admission. The one
`runSelectedMapAudit()` source entrypoint and its existing
`map-audit-admission.ts` remain owners. The four-stage read-only
presentation mapping is `operatorMapTestStageFor()`. Source-only
ChatGPT results must not fabricate code execution.

Two internal skills are
`.agents/skills/m-bedrock-system-improvement/SKILL.md` and
`.agents/skills/m-bedrock-map-testing/SKILL.md`. The 23 developer
Skills and independently locked Skills Probe are a **source/reference**
domain. They supply selected-map source-matched methodological
questions and external experiment limitations, not new expected-gameplay
truth or automatic bug verdicts.

## Source-linked Bedrock skill and probe context

At UNDERSTAND (never as another checkpoint), the existing model task may
select a source-reviewed developer method only after the **selected map**
provides a matching source locator, typed Semantic IR witness and relevant
question. The bounded context may include an original upstream skill/module
locator, its negative control, earlier scoped probe reports, and entries
from the separately locked Skills Probe `docs/examples/index.json`.
All references are `REFERENCE`; no upstream script, test pack, agent
instruction or world fixture is executed by retrieval.

Keep Skills Probe example `status`, `nodeStatus` and `engineStatus`
distinct. An upstream example PASS, Node PASS, or in-game report about
Education 26.32 cannot certify current-map operation or define its intended
design. Every report remains scoped to the original source, client/edition,
probe fixture, commit/lock and unresolved cases. If the developer skill
release differs from the probe's lock, never treat them as the same tested
source revision.

The source-selection owner remains
`engine/packages/orchestrator/src/workflow/resource-context.ts`; the
input metadata owner remains `experiments/developer-practice-signals.json`.
An unmatched skill, absent ZIP, unknown compatibility or missing real map
witness causes an **abstention**, not a fabricated mechanic or a second audit
stage. The full decision/owner matrix lives only in
[Product Flow](../product/flow.md#publisher-aligned-bedrock-skills-and-skills-probe-evidence).

### Understand → Probe-aligned evaluation → honest reporting

The user's three logical operations are **understand the selected map**,
**test its supported mechanics using Skills/Skills Probe methods when
actually applicable and executable**, then **report defects and coverage
limitations**. They fit inside the four existing operator stages:
LOAD fixes artifact identity; UNDERSTAND completes selected-map
DISCOVERY/UNDERSTAND/FORMALIZE; TEST performs EVALUATE/PROVE; REPORT is
the single existing output. Never introduce a parallel "Probe Test" lane,
runner, bug status or persistent capability inventory.

**UNDERSTAND gate before TEST routing:** inventory each material selected
source and reconstruct independently scoped game/mode, objectives,
actions, state owners, player-visible feedback, success/failure exits,
transitions, repeated-run and recovery when evidenced. Ambiguities are
not filled from an external Skills Probe example or an assumed standard
minigame template. Model/coverage obligations remain explicit even if a
suitable upstream probe method is unknown.

**Probe-aligned TEST:** for each source-supported applicable behavior,
try the existing source-matched reviewer method, independent Probe
fixture/lock and negative control through `resource-context.ts`; use
the existing source/semantic analyzers, counterproof and authorized
current-map proof route. Distinguish these independent facts:

1. **Method reference available:** matched current map's exact typed
   source witness, relevant domain and version. This is not a test run.
2. **Probe reports an upstream result:** keep original fixture,
   release/commit, client, Node/engine/status and FAIL/BLOCKED/PARTIAL
   cases; this is never current-map verification.
3. **Current map check actually performed:** record only the specific
   source/static execution or live-game observation that genuinely
   occurred, on the pinned artifact. If no callable execution path exists,
   say NOT EXECUTED for that claim rather than simulate its result.
4. **Coverage proof still missing:** register the existing narrow
   `detection-gap`, `knowledge-gap`, `runtime-proof`,
   `scenario-coverage` or other correct Audit Obligation, with exact
   source/subject, needed mechanism and deciding proof. A missing
   reference does not itself establish unavailable probe functionality.

**REPORT gate:** communicate Game Understanding first, then independently
supported Bug/Design Mismatch issues (PROVEN or NEED_VALIDATION) and a
distinct **Uncovered / Not Yet Tested** section derived from the same
Audit Obligations and bounded matched reference context. Never fabricate
a probe command, test receipt, PASS or new game behavior to fill a
coverage hole. Do not silently build a detector or overwrite the original
map. A demonstrated capability gap can become a separate user-authorized
IMPROVE SYSTEM request after this report; it is not an automatic repair.

**Coverage target:** every current-map material mechanic should eventually
have adequate proof or a clearly scoped unsatisfied requirement. No
claim that "Skills Probe covers everything" may be made from upstream
source counts or positive examples alone; exact versioned execution
and negative cases are needed.

## Operational decision order

The short source-grounded decision cycle, including stage inputs and
canonical owning modules, belongs to
[Product Flow](../product/flow.md#concrete-operating-loop--from-map-to-decision).
Use it **inside** this same audit; do not create a second audit plan, proof
state, or feature checklist. Prioritize one material player journey and the
earliest deciding stage. An authored world/Script API command is an
attempted effect, not proof a player saw it.

The canonical source owners and the read-only view implementations are
listed in [Implementation Map](../system/implementation-map.md).
`formatSelectedMapAuditBrief()` and
`projectSelectedMapAuditModelHandoff()` remain importable from the
historical `map-audit-output-v2.ts` and `map-audit-pipeline.ts`
paths, respectively. Those are compatibility re-exports, not new
execution or proof authorities.

In the canonical programmatic CLI, the optional `--brief` renders the final two-category
Bug / Design Mismatch operator report, including both PROVEN and
NEED_VALIDATION and individually described pending proof. The technical
`formatSelectedMapAuditBrief()` is a separate read-only internal view:
it starts with game understanding, current findings and the source
navigation / model-task details. Neither view changes audit authority.

A selected map can reach REPORT even when its second bounded RIG Knowledge
pass remains nonconverged. That partial result MUST have blocked admission,
the exact missing domains and usable source findings; it can never become
READY_FOR_REVIEW. The CLI preserves the report on stdout (exit 2 for
incomplete proof, exit 1 for processing errors). Consumers must not drop
stdout solely because the audit was incomplete.

During UNDERSTAND, A3–A6 checkpoint model tasks may now carry at
most four selected-artifact, non-hypothetical Gameplay Intent subjects.
An exact checkpoint-evidence/blocked-unknown link is preferred; a
checkpoint-specific source-role fallback is labelled
`SOURCE_ROLE_CANDIDATE` and **does not prove the blocker**. A7 uses
only exact links and abstains on unrelated source content. The same
bounded `knowledgeLookup` and existing typed-IR developer-reference
selector receive those subjects. This is navigation in the existing
model handoff, never closure of a Mandatory Audit checkpoint.

Retrieved platform Knowledge must match at least one grounded subject's
own mechanic vocabulary (two distinct terms, or one for a single-term
subject). Partial matches across different subjects do not establish
eligibility. The strongest coherent match helps rank candidates; the
existing question focus, provenance, edition filter and three-reference
limit remain. This is advisory retrieval, not complete mechanic coverage
or proof of applicability or gameplay.

Platform-constraint task context reuses the canonical scenario-domain
selection used by Knowledge receipts. Include relevant unknown claims and
claims explicitly referenced by the uniquely scoped receipt; do not copy
unrelated platform claims from other scenarios into every task. This
projection does not alter the full world model, receipt status, evidence
IDs or proof admission. Full platform claims remain in the canonical
world model.

When advisory references are requested, the production CLI supplies the
reviewed developer metadata by default; the legacy `--developer-practice`
flag does not change this behavior. The same `modelTaskPackets` may include
bounded `developerPractice` hints and externally attributed test reports. Always
show their actual selected-map matching source IDs, questions,
`negativeControl`, version declaration-only status, and prohibited
inference. No generic developer skill, test fixture, manifest version,
or probe result can establish gameplay Expected/Actual by itself.
Missing typed evidence means abstain, not guess.

## Reproducible cross-chat audit identity and operator result

This section is the **single TEST MAP re-entry/report authority**. Changing
ChatGPT conversations does not change the selected-map contract or turn a
source-only review, historical result, and executed current audit into
interchangeable evidence. The same selected map must not silently acquire a
different verdict merely because the chat changed.

1. **Rebind before reuse.** Pin the current authorized ref/HEAD and read the applicable workflow/skill;
   obtain the selected archive's actual SHA-256. Identify the exact engine
   source SHA, audit revision, edition/knowledge context when verified,
   execution actor and proof tier. An old filename, report title or chat
   summary is insufficient.
2. **Prefer one machine authority.** If a verified canonical
   `runSelectedMapAudit()` output exists for the SAME map fingerprint,
   exact source identity, applicable revision/knowledge context and
   execution provenance, derive facts from its existing
   `MapAuditOutputV2` and read-only `--brief`/`--handoff` views.
   Do not regenerate bug counts or obligations from AI narrative.
3. **No silent cross-version promotion.** If either SHA, knowledge revision,
   edition or source coverage changed, clearly label the old report as
   HISTORICAL and obtain a current executable result if truly available.
   Do not search for or create a package as a prerequisite. CI stays held.
   Any actual executable result must independently match the selected
   source and map identity; historical results never establish current execution.
4. **Preserve incomplete evidence.** If the engine is unavailable, label the
   result **SOURCE-ONLY / ENGINE NOT EXECUTED**, retaining supported
   individual findings, explicit unknowns and the missing current-engine
   result. For a focused source question or this bounded fallback, use the
   selected archive inventory to locate relevant entrypoints, state owners,
   consumers and counterproof. Select only applicable [platform Knowledge
   owners](../../engine/knowledge/README.md#domain-routing) and facts; keep
   exact locators, applicability and remaining source questions. Reuse
   already verified evidence while its scope is unchanged. Do not fabricate
   an engine task, graph receipt or obligation ledger when none was emitted. If it returns `BLOCKED`/exit 2, report the usable confirmed or
   confirmation-ready evidence AND the unchanged `BLOCKED` status;
   do not say PASS, bug-free or full coverage. `NOT EXECUTED` is an
   operator proof label, not a newly invented canonical machine status.
5. **Compare fairly.** For the SAME pinned input, engine, revision and
   proof tier, compare canonical semantic/report facts and obligation IDs;
   timing, transient performance telemetry and model prose may vary.
   If comparable results conflict, show the difference and mark it
   UNRESOLVED rather than selecting the more favorable verdict. If
   provenance differs, report that difference before discussing improvements.

Every operator answer uses these **same ordered human-facing sections**,
whether the evidence is executed, partial or historical (no additional
persisted schema or second report):

- **Audit Identity & Proof Tier:** selected map/location, map SHA-256,
  selected repository ref/source SHA, actual executable/provenance tier, revision/edition
  if known, and whether the prior report is comparable.
- **Game Understanding:** only selected-source-supported objectives,
  important player flows, and mechanics; unresolved design is labeled.
- **Findings:** independently grounded BUG and DESIGN_MISMATCH findings
  with their actual `PROVEN` or `NEED_VALIDATION` status; zero findings
  is not proof of zero bugs.
- **Unverified & Open Work:** material risks, critical source evidence
  missing, exact still-open obligations/counters and out-of-scope native
  effects, without auto-dispatching every model task.
- **Audit Control & Next Deciding Check:** existing
  `READY_FOR_REVIEW`/`BLOCKED` when the engine actually ran,
  otherwise clear `NOT EXECUTED` proof wording, plus one narrow next
  investigation with decision value.

A bounded, useful source-review report may be delivered before all
obligations are investigated, but it never upgrades the canonical
publication gate. Keep the original report/obligation ledger and task IDs;
if previous output cannot be retrieved, state that rather than
reconstructing it from memory. Do not create a new continuity store,
snapshot manager, per-chat version, schema, or parallel audit pipeline.

## Proof-gap-first resolution (existing PROVE owners)

A confirmation-ready causal link that does not yet meet minimum proof
saturation exposes the exact remaining criterion IDs, criterion
descriptions, and unclosed canonical counter-proof dimensions. The same
existing Proof Navigation/model handoff prioritizes these gaps in
selected-artifact/cross-domain/formal order, then runtime only for a
genuinely native undecided claim. This is a smaller investigation packet,
not new AI authority: no criterion becomes PROVEN from narrative or a
proposed source substitution. Already-satisfied family proof must not
be resent for reassurance. The existing current-revision model-response
gate and canonical PROVE owner alone may close a gap after source evidence
changes or a validated resolution is supplied.

## Deterministic analyzer witnesses into the existing PROVE graph

The physical arena replica comparator can admit `geometry` evidence
for completed identical and completed diverged replicas, not merely
the successful zero-mismatch case. All configured replicas require
complete comparison before their combined geometry dimension is treated
as accounted. The selected-source capability exposure evaluator supplies
`activation` evidence only for the dedicated player-capability scenario
when it independently reports confirmed source-reachable exposure and
its exact file identity matches that scenario. These source facts are
bound to existing Gameplay Causal Links; they do not establish guard,
scope, ownership, cleanup, player outcome or native runtime delivery.
The existing graph-based counter-proof, saturation, admission and report
owners must still decide every remaining proof criterion.

## Incremental current-revision family proof

Within the existing PROOF_NAVIGATION response gate, the model may return
only the single still-missing family-proof criterion with an exact owned
source witness instead of resending the full prior confirmed resolution.
The PROVE owner validates the receipt against the exact causal link and
current audit revision, merges it with previous admitted proof, and
re-saturates through the normal selected-map resolution continuation.
The existing response batch still requires artifact ID, fingerprint, task
ID, revision, causalLinkId and disposition. Full resolution proposals
retain the previous replacement behavior. Never accept an evidence-free
claim as newly satisfied, silently override completed criteria or admit a
neighboring map/source witness. This optimizes model tokens but cannot
resolve a genuine source or native-runtime proof gap by itself.

## Batch C — diagnosis consolidation without new authority

The canonical flow already distinguishes `PROVEN` from
`NEED_VALIDATION`; the [Product Flow](../product/flow.md#batch-c--diagnosis-and-counterproof-grouping)
defines how its **existing** root candidate groups and deciding-proof
groups are bounded, scoped and presented.

A shared technical owner is **insufficient** to merge two distinct
downstream dependencies into one root cause. A reused Knowledge
requirement ID belonging to another scenario cannot make unrelated
issues equivalent. Likewise, a shared validationGroupKey does not
authorize combining a different scenario, issue lane or static/runtime
verification decision.

Use the model handoff's `diagnosisNavigation` as read-only task
navigation. It exposes at most eight admitted BUG root groups and
eight unresolved proof groups, each with omitted counts. The technical
`formatSelectedMapAuditBrief()` projection can show corresponding counts
if supplied from the same selected audit. Neither output may advance the
Defect Resolution Gate, infer runtime behavior, create new causal
links or substitute for the full Map Audit V2 findings.

## What the operator must deliver

Keep the user-facing audit anchored to **game design → deviations → specific remaining proof**, not a parade of checker statuses. From the exact selected artifact, communicate:

1. **Game design:** purpose, player journey, core mechanics, phase/progression/terminal rules, session/arena ownership, and source-backed intended behavior. Distinguish the source-authored design from assumed developer intent and from observed gameplay.
2. **Findings:** only real expected-versus-actual contradictions supported by a causal source path or observed behavior. Give impact, exact evidence, applicable `BUG` / `DESIGN_MISMATCH` classification, proof state, and practical reproduction/repair context when established. Seek disconfirming evidence before promotion.
3. **Unresolved:** pinpoint only decisions that materially affect understanding or an identified candidate. Missing package references, unknown runtime consequences, coverage diagnostics and historical bugs are leads or Audit Obligations, not automatically reportable bugs.

For a ChatGPT-native review, this is a clearly labeled **source-scoped assessment**, not a fictitious `runSelectedMapAudit()` execution or closed Map Audit Output V2. Findings proven for a bounded surface may be communicated even if other surfaces remain incomplete; never turn partial coverage into whole-map PASS or published approved Bug Report V2.

The existing graph, proof gate and final report owners remain authoritative. This is presentation priority within the same workflow, **not** a new report, checkpoint, detection policy, or schema. Spend analysis on material gameplay differences; do not search extra checker families merely to fill a coverage table.

---

# PRE-AUDIT — confirm scope before production audit

This is a communication gate, not an audit stage or a second state machine.

## Goal

Confirm what the user wants audited and how the audit will work before `TARGET` begins. The user is not expected to know existing bugs or symptoms.

## Pre-Audit Plan

Build one compact plan containing:

```text
Target / selected map hint
Audit objective
Applicable planned gameplay/system checks
Proof strategy
User-requested focus / constraints
Expected output
Optional supplied symptoms / suspicions
Material ambiguities, if any
```

Default planned coverage, when applicable:

- exact selected artifact/version;
- complete player journey;
- gameplay surfaces and ownership;
- progression/wave/objective completion;
- terminal transitions and recovery/softlock;
- state lifecycle, cleanup, replay, deferred work;
- multiplayer/multi-arena concurrency, isolation, capacity, cleanup, reuse;
- inventory/loadout/economy;
- entity/combat/navigation;
- ticking/residency/simulation;
- persistence/reconnect/reload;
- world/structure mutation;
- boundaries/capacity;
- player-facing information/capability;
- cross-system interactions and counter-proof.

## Confirmation

```text
raw user request
→ Pre-Audit Plan
→ user confirms/corrects
→ confirmation receipt
→ TARGET
```

One explicit confirmation is sufficient. Resume the same confirmed plan and exact selected artifact without asking again at each internal checkpoint or read-only investigation. If the selected map changes or scope or interpretation changes materially, establish the current binding and regenerate/reconfirm the plan as required. See [decision and approval continuity](../system/skill-routing.md#decision-and-approval-continuity); this does not waive the existing confirmation receipt or authorize repair or publication.

Confirmation proves only that the planned work matches user intent. It never proves gameplay truth, Expected/Actual behavior, issue type, severity, or proof state.

Do not ask the user to invent symptoms.

---

# Audit terminology

The master workflow uses the same vocabulary as the Mandatory Gameplay Audit Procedure:

- **Check** — applicable integrity analysis.
- **Contract** — expected lifecycle/state relationship.
- **Crosscheck** — targeted interaction analysis between applicable systems.
- **Contradiction** — grounded violation of an expected contract.
- **Blocking Proof** — evidence that prevents the suspected contradiction.
- **PROVEN** — sufficient proof for a reportable finding.
- **NEED_VALIDATION** — one exact remaining proof question that cannot be resolved from available selected-artifact evidence.
- **Audit Obligation** — unresolved audit/model/proof work, not an issue status.
- **Runtime Verification** — narrow in-game confirmation used only for irreducible behavior.

Issue type and proof state are separate:

```text
Issue Type:   BUG | DESIGN_MISMATCH
Proof State:  PROVEN | NEED_VALIDATION
```

Do not introduce alternate names for these states in operator or tester-facing output.

---

# 0. One-door entry

~~~
confirmed Pre-Audit Plan
→ npm run audit -- <selected-map-archive> [--brief | --handoff] [--developer-practice] [--responses answers.json]
~~~

Only one selected artifact/version is authoritative for current implementation. For direct ChatGPT review, apply the [approved design binding rule](../system/authority-model.md#approved-design-binding-for-chatgpt-source-review) in the same Pre-Audit confirmation and UNDERSTAND/TEST flow. Preserve the canonical engine result and its selected-artifact-only evidence; the rule does not authorize new model responses or an alternate proof gate.

Model exchange is a projection of the existing `runSelectedMapAudit()` output, not a new audit, state owner, proof gate, or report schema.

`--handoff` emits the exact `artifactId`, `artifactFingerprint`, `auditRevision`, current-artifact game-understanding evidence and `modelTaskPackets` with `resolutionEligible` flags; `--handoff-offset N` pages this view. Direct CLI handoff retrieves advisory Knowledge/Skills references only for the requested 12 task rows. Ordinary JSON, `--brief` and HTML views skip this advisory retrieval and its optional developer metadata loading because they use canonical findings/obligations instead. Exact-source verification and canonical platform Knowledge loading are unchanged. Task IDs, ordering, evidence, proof gates and navigation remain complete. Full snapshot export, response application and timing/benchmark receipts retain the complete reference context; omitted off-page references are not a no-match verdict.

### Read-only handoff snapshot for multi-page investigations

For large maps, requesting another 12 task rows must not require another
full `runSelectedMapAudit()` execution. When both the complete canonical JSON
and investigation navigation are needed, use one ordinary audit invocation:
`<selected-map> --expected-source-sha <HEAD> --expected-sha256 <map SHA-256> --handoff-save <new-scratch.json>`.
Capture its canonical JSON stdout to a separate new scratch file outside the
source tree and retain stderr and exit status. The existing snapshot is a
same-invocation read-only side output; its SHA-256, source/map and audit
revision are emitted to stderr. The older `--handoff --handoff-save` form
still produces a handoff page instead of the canonical JSON. A fresh
execution receipt remains incompatible with snapshot mode. Use the snapshot
only when navigation is needed; its full reference context stays outside
ChatGPT's model context until relevant pages are requested.
Further pages use `--handoff --handoff-read <scratch.json>
--handoff-offset N --handoff-snapshot-sha256 <digest>
--expected-source-sha <same HEAD> --expected-sha256 <same map SHA-256>`
with **no map positional**. The reader verifies snapshot bytes, source/map
identity, applicable execution provenance and the original proof boundary before slicing.

**Context consumption (same verified audit):** Keep the complete replay JSON,
stderr and exit status in authorized scratch storage rather than inserting
the entire output into the model context. Use the existing `--compact` flag
when machine-reading JSON; it changes whitespace only. On the first relevant
page, inspect the shared game-understanding, admission and issue-first
navigation needed for the requested scope. On later pages, reuse already
inspected shared fields only while source SHA, map SHA, snapshot digest and
audit revision still match. Read the exact needed `tasks` rows (global offset,
task ID, full evidence/Knowledge/proof fields and `resolutionEligible`),
or `investigationBatches` members with their original offsets, plus page
counts/next offsets and any changed or not-yet-read shared evidence needed
for the decision. Inspect the complete obligation ledger from the original
canonical JSON for coverage; a selected page is not that ledger.

Use available authorized structured JSON reads on the retained verified
output; do not parse a truncated tool response as a complete page. If exact
field selection is unavailable, use the existing complete page, not an
invented projection or a reduced proof contract. Do not reuse shared context
across different identities or after a fresh response/application audit.
This is an operator read boundary only: no new CLI flag, schema, task
filter, cache, or change to report/snapshot bytes or proof admission. Actual
token/time savings require matched observed ChatGPT runs.

This ephemeral transport is not a second audit engine, source cache, proof
receipt, gameplay design authority or model-response store. All task IDs,
original UNKNOWN/obligation records, `resolutionEligible` states and BLOCKED
status remain unchanged. A BLOCKED snapshot read exits 2. Model responses
must always use a fresh exact-map `runSelectedMapAudit()` and canonical proof
gates; `--responses` cannot act on a snapshot. New map/source revisions,
or a missing/altered snapshot, require a new canonical audit.

### Contrastive source hypotheses (Harness2-inspired, optional)

When a current selected-map `AUDIT_OBLIGATION` in UNDERSTAND contains
`sourceInvestigation`, ChatGPT may compare two or three distinct source
hypotheses for the SAME `taskId` and `unknownId`. Supply
`"sourceComparisonMode": "CONTRASTIVE_SOURCE_HYPOTHESES"` in the existing
`--responses` JSON, `resolutions: []`, and put both or all three
candidates in `sourceInterpretations`. Every candidate must provide
exact existing operation IDs, a typed sourceClaim, proposed meaning and
disconfirming question. The canonical map fingerprint and revision must
match; malformed, repeated, foreign or oversized groups fail closed.

The current `reviewAuditModelSourceInterpretation()` reviews every
hypothesis against the SAME selected source and negative/branch evidence.
Every independently supported rooted typed SOURCE relationship can enter
the existing Intent/Scenario reconstruction separately, including multiple
source facts belonging to the SAME unclassified flow. The **model-task source
review** owns the first failed condition (branch counterexample, missing typed
source witness, unrooted entry or unverified effect ingress); the pipeline
does not reconstruct a second potentially divergent matcher. Repeated
identical source pairs from different obligation tasks are admitted once.
Only relationships that survive the canonical exact-artifact/unique-flow
projection are carried forward; the whole submission fails closed if any
proposed source pair cannot be re-projected. None of these links closes the
unknown mechanic, invents a gameplay edge, or proves a BUG. The original
per-task packet keeps all `sourceInterpretationReviews` plus the read-only
`sourceComparisons` summary **only while the audit revision is unchanged**.
After a successful source admission triggers a new revision, the canonical
task set is rebuilt and stale review/comparison prose is discarded; the
newly projected source relations, not the old AI wording, are the evidence
available to the next investigation. The next deciding check names the actual
source steps, entry/ingress edges, or competing relations, rather than
generic advice to inspect more code. Multiple rooted relations may be independently valid source facts:
`AMBIGUOUS_ROOTED_SOURCE_RELATIONS` refers only to the still-ambiguous
gameplay interpretation, never an instruction to discard typed source
witnesses. Game objectives still require independent design, guard and
receiver evidence. This is NOT gameplay/defect proof, an extra stored finding, a
new audit stage, or a vote. All authoritative proof and admission gates
remain unchanged. A comparison cannot replace an actually executed
map audit. If evidence fails to discriminate, report the next deciding
source question and retain UNKNOWN/BLOCKED.

Development-level reflection follows the existing
[Development Discipline](../system/development-discipline.md#evidence-contrast-improvement-harness2-method-adapted-to-chatgpt);
neither mode introduces upstream Python agent runners, persistent
experience stores or automatic prompt mutation.

### Lossless AI investigation batching

The existing canonical audit may correctly produce thousands of separate
Audit Obligations from one large script. **Do not treat every obligation as
a separate AI read of the same source.** The single canonical model task
owner now builds a read-only investigation schedule over its unchanged
`modelTaskPackets`. Each source-review batch has **at most eight** tasks. Within each
canonical stage, the default navigation offers the first batch from every
distinct source/question group before later batches from an already visited
group. This avoids a long chain of repeat reads of one large source owner.
Critical same-owner follow-ups can still be selected directly by original
task offset. Neither default order nor group membership proves materiality.

Non-causal `AUDIT_OBLIGATION` packets may share a source review when
their unambiguous obligations match stage, source, `validationGroupKey`,
missing proof and exact validation test. A unique current-revision PROVE
translation or counterproof task may also share one batch with its exact
causal-link ledger mirror when the graph owner, stage, source, scope and
evidence agree. Read the causal task's focused next check first; retain
the obligation's missing proof and validation question. Other causal
tasks, independent evidence, source-investigation context and ambiguous
identities remain separate. Each member retains its own reason, evidence
IDs (with explicit omission count) and *original global task offset*.
The canonical ledger, all task IDs, individual proof status and ordered
admission remain unchanged. **A shared investigation is NEVER shared defect proof.**

The `--handoff` output now includes `investigationBatchCount`,
`investigationBatchOffset`, `nextInvestigationBatchOffset`, and
four bounded `investigationBatches` at a time. Use
`--handoff-batch-offset N` to navigate work units independently of
`--handoff-offset N`, which still addresses exact original tasks.
Both dimensions are replayable from the existing checksum-pinned
`--handoff-read` snapshot without rerunning the map audit.

**AI operator rule:** inspect one shared source/question per batch and
retain an explicit result or open proof requirement **for every member**.
Fetch the member's full canonical task at its original offset whenever
the bounded preview omits relevant evidence; `omittedEvidenceIds` is not
permission to skip evidence. Do not submit a batch ID in a model response,
promote an obligation to PASS, merge root causes, or close an unknown from
group membership. Only the original current-revision causal task and
canonical PROVE gate can admit a resolution. The work queue is a derived
read-only presentation, never a second authority or a new audit stage.

Acceptance invariants: every original model-task offset appears exactly
once in the complete batch index; batches have 1–8 members; no cross-stage
or cross-source conflation; snapshot integrity checks fail closed on
missing/duplicate/forged task membership. Verify output-v2 and original
task IDs are unchanged before claiming any production benefit.

### Risk-first dispatch without obligation-count expansion

A complete canonical obligation ledger is an **accountability inventory**, not
a mandate for one AI call per obligation or per batch. After the first
selected-artifact source pass, select the earliest unresolved checkpoint
and then source-linked, high-impact gameplay risks and inexpensive deciding
counterproofs within that stage. The existing `analysisPriorities` may
reorder independent obligation packets only when their component IDs match
the selected map's current source-owned surfaces; unlinked tasks retain
stable order. Investigation batches follow the resulting task order,
not the largest-batch-first heuristic. Matching risk never proves a
defect, suppresses a task, or changes canonical checkpoint/stage precedence.

Deliver verified findings and explicitly open critical risks as soon as a
useful bounded review is available. Further low-risk/source-ambiguous
investigations are on demand, not automatically exhausted. Preserve the
exact original `auditObligations`, `modelTaskPackets`, remaining IDs,
`UNKNOWN`, `NEED_VALIDATION`, and `BLOCKED` admission. A bounded
operator report is **not** certification that every source obligation or
full-map runtime behavior has been resolved. Measure actual time-to-useful
finding and missed known defects before claiming speed or accuracy gains.

### Grouped Audit Obligations and measured audit cost

`diagnosisNavigation.pendingObligationGroups` groups *navigation only* by
canonical audit stage, obligation source and exact `validationGroupKey`.
The first 12 groups are ranked by stage then affected-count. Each shows the
original obligation count, up to four canonical obligation IDs and their
aligned global `modelTaskPackets` offsets. A `null` offset means no matching
model task exists; it is never silently replaced by a neighboring task.
`pendingObligationCount`, total group count and omitted-group count keep
the hidden remainder explicit. These groupings cannot merge defect roots,
mark any obligation resolved, alter task eligibility or override PROVE.
To inspect a sample, use the existing `--handoff-offset` against the same
checksum-pinned snapshot and validate the task's obligation identity.

The optional existing `--timings` CLI side channel reports initial-run
wall-clock `auditControlElapsedMs`, `modelTaskGenerationElapsedMs`,
`reportProjectionElapsedMs` and `modelTaskCount` under
`initialAuditAvailability`. These durations complement the existing
archive, native World DB and source-index timings, without changing
Map Audit Output V2, claims of Minecraft execution or continuation proof.
Comparable performance claims require repeated runs with pinned input,
engine source, target and equivalent canonical JSON.


`--responses <answers.json>` requires schemaVersion 1, policy `selected-map-audit-model-responses`, those exact artifact/revision fields and `resolutions:[{taskId,resolution}]` where `resolution` follows the existing `GameplayDefectResolution` contract. The same CLI reruns its single canonical selected-map audit and invokes `applySelectedMapAuditModelResponses()`; only verified causal tasks and scoped source evidence can enter `resolveSelectedMapAudit()`.

Non-causal tasks remain advisory. ChatGPT/GitHub does not execute the CLI or the model callback automatically. A model may submit a `CONFIRMED_DEFECT_READY` proposal only when the pre-existing canonical graph independently establishes complete source-bounded counterproof exhaustion with no blocking proof; free-text AI findings cannot create that proof. New evidence must be incorporated through the established selected-map inspection before reconsidering an unresolved claim. The optional `--brief` flag on the existing production audit CLI renders a bounded **Game Understanding / Findings / Next Investigations** view, sourced from the same `runSelectedMapAudit()` output. Without it, the CLI preserves the canonical Map Audit Output V2 JSON. The brief does not create another audit entrypoint, publish issues, change proof gates, or equate possible source-backed journeys with observed player behavior. When the selected-map audit was supplied the existing Knowledge Catalog, model tasks with actual selected-artifact mechanics may carry bounded source-backed platform references. These remain search context, not expected-gameplay authority, a runtime observation, or detector-consumption proof; no knowledge match is never itself a gameplay defect.

Do not mix:
- old map versions;
- Development/Source references;
- historical QA;
- archived reports;
- external design assumptions.

Historical material may create search pressure only. It cannot define current gameplay truth.

## New-version full-recheck rule

Selecting a newer/current map version always starts a **full selected-artifact audit**, not a historical-finding revalidation pass.

```text
previous-version report / QA / regression history
→ search pressure only

new selected .mcworld
→ TARGET
→ DISCOVERY
→ UNDERSTAND
→ FORMALIZE
→ EVALUATE
→ PROVE
→ REPORT
```

A new version may:
- retain an old defect;
- fix an old defect;
- introduce a regression from a fix;
- introduce an unrelated new defect;
- expose a previously missed defect;
- change cross-system, multiplayer, multi-arena, lifecycle, persistence, permission, UI, or cleanup behavior.

Therefore:

1. Do not use the previous report as the audit checklist.
2. Do not stop after every historical finding has been revalidated.
3. Do not infer that unchanged historical findings imply unchanged surrounding systems.
4. Re-run all applicable coverage obligations against the exact new artifact.
5. Historical findings may raise search priority and provide regression scenarios, but they never bound current coverage.
6. A historical issue that is no longer supported by the current artifact is not carried forward merely for continuity.
7. A current issue that was absent from history must still be admitted when current-artifact proof supports it.
8. Report completeness is judged against current selected-artifact coverage, not against historical issue parity.

Terminology:

```text
revalidation
= check whether a known historical finding still applies

full recheck / full audit
= complete TARGET → DISCOVERY → UNDERSTAND → FORMALIZE → EVALUATE → PROVE → REPORT
  against the newly selected artifact
```

**Revalidation is a subset of full recheck. It can never close a new-version audit by itself.**

### New-version closure gate

Before REPORT can close for a newer version, prove:

```text
exact new artifact identity locked
+ all applicable current-version surfaces rediscovered
+ player journey reconstructed from current artifact
+ current state/ownership/progression contracts rebuilt or positively reused with evidence
+ applicable stress/interleaving/boundary families dispositioned
+ historical findings revalidated as one input, not the audit boundary
+ new/regression/missed-defect search completed
+ all material residue conserved through PROVEN / NEED_VALIDATION / Audit Obligation / safe disposition
```

If the work only compares the new artifact against findings from the previous report:

```text
NEW_VERSION_FULL_RECHECK = INCOMPLETE
→ REPORT closure is blocked
```


---

# 1. TARGET — lock the exact artifact

## Goal
Know exactly what is being audited.

## Required work

~~~
explicit selected archive, otherwise the current same-version raw delivery in its Drive map root (mcworld fallback)
→ obtain exact bytes from the selected source
→ validate archive safety and compute SHA-256
→ bind artifact identity to that fingerprint
→ record source provenance and any identity disagreement
~~~

Google Drive owns the current map binary; GitHub retains project binding and
context for locating that map. When the user has not selected an exact file,
the current same-version raw source delivery in the Drive map root is preferred; use the current .mcworld when no suitable raw delivery exists.
GitHub context is a locator and comparison snapshot, not a competing source
of current gameplay. If Drive has changed, TARGET selects the Drive file and
uses the bytes actually obtained; it does not fall back to the previously
bound GitHub file. Any mismatch is reported as context drift, not repaired
inside TARGET. Updating GitHub/Drive bindings belongs to project management.

### Raw source layout and isolation

TARGET verifies the chosen artifact only. The supported raw source delivery shapes are `world/` plus `packs/BP` and/or `packs/RP`, the equivalent `Raw World/` plus `Raw Pack/packs/BP` and/or `Raw Pack/packs/RP`, or `world/` with embedded packs alongside optional `source/`, `BP/` and/or `RP/` siblings, at archive root or beneath one wrapper. A root-level world with `Source/` (or `source/`) also keeps that entire tree unbound, including nested backup worlds. Reject a root world mixed with an additional raw world/pack layout. For the embedded shape, inspect the selected embedded world at canonical root, never merge sibling source packs. Keep all sibling bytes in physical inventory under their existing paths; potentially material unbound source paths are unsupported coverage until a separate source-to-build binding is established, even when UUID/version matches. This is not proof that a build shipped or ran. The existing safe extraction and inspection normalize only scratch data: `world/X` → `X`, `packs/BP/X` → `behavior_packs/BP/X`, `packs/RP/X` → `resource_packs/RP/X`; root metadata files retain their names. In the named split shape, replace the original `world/` and `packs/` prefixes with `Raw World/` and `Raw Pack/packs/` when resolving locators back to the archive; the remaining `Raw Pack/` files, including an optional `Raw Pack/packs/data/` directory, stay at their original paths as unbound inventory/coverage, not execution roots. Reject mixed named/conventional layouts. Report locators are relative to that normalized tree and can be mapped back without changing the archive SHA-256. Reject embedded plus `packs/`, unexpected directory layouts and colliding paths; retain unsupported layout/identity questions. Raw TypeScript developer tests and declaration files remain in physical inventory but are not parsed as independent gameplay scripts; a runtime import into an excluded file remains unresolved. Never infer generated JS, manifest activation, build equivalence or shipped behavior from raw source alone. Pack identities, file inventories
beyond the integrity preflight, runtime compatibility, and gameplay semantics
are consumed by subsequent inspection/analysis owners as needed; missing
optional metadata does not itself establish that the selected artifact is
invalid. The production audit entrypoint still receives one exact selected
artifact path after source acquisition.

## Must resolve
- exactly one selected map archive (explicit exact file wins; otherwise same-version raw source delivery first, .mcworld fallback);
- safe readable archive and matching content-derived fingerprint/artifact identity;
- provenance of the selected Drive file (or explicitly uploaded file);
- any mismatch with GitHub's saved project context, without rewriting either
  source or blocking solely because saved context is older;
- no fallback to another map artifact or historical version for gameplay authority.

## Exit

~~~
TARGET CLOSED
→ continue to DISCOVERY
~~~

If identity is ambiguous, stop publication.

---

## Detection coverage authority

`bug-finding-coverage.md` owns coverage accounting across DISCOVERY → UNDERSTAND → FORMALIZE → EVALUATE → PROVE. It consolidates surface accounting, blind-spot pressure, cross-system interaction, proof conservation, and the anti-suppression gate. Historical regression data remains search pressure only and never current-artifact proof.

This is part of the same canonical audit flow, not a second workflow.

---

## Architecture-first reconstruction (DISCOVERY → UNDERSTAND → FORMALIZE)

The selected current `.mcworld` remains the sole source of current gameplay implementation. Before treating an anomaly as an issue, reconstruct **one evidence-backed gameplay architecture**. This is a single logical graph, not an additional database, parallel workflow, or independently maintained diagram.

```text
TARGET: selected artifact
  ↓
DISCOVERY: raw source + world DB + execution/state/effect inventory
  ↓
UNDERSTAND: one whole-map GameplayScenarioGraph
  ├─ stages and player journeys (entry, lobby, setup, gameplay, result, replay)
  ├─ scenarios and mechanics supported by evidence
  ├─ components (entities, shop, objectives, inventory, state, UI, regions)
  ├─ causal links and shared dependencies
  └─ unknown, unsupported, unplaced, and unresolved evidence
  ↓
FORMALIZE: reconcile architecture coverage, system ownership and contracts
  ↓
EVALUATE → PROVE: investigate contradictions arising from that architecture
  ↓
REPORT: only findings admitted by existing proof/review rules
```

The engine's existing Semantic Graph, Semantic IR, Gameplay Intent, world model, and scenario graph remain the canonical evidence/model owners. `gameplayArchitecture` on `SelectedMapAuditRun` is **one read-only navigation of the existing scenario graph**, organized by stages, scenarios, components, causal links, and missing references. It is not proof that the whole map was reconstructed. No renderer/chart may independently add an unobserved lobby, shop, actor, objective, level, arena or transition.

Architecture assembly must be **map-first, not tag-first**. The official Map Category is catalog/navigation context; it must not whitelist possible gameplay systems. Unknown mechanics remain visible through raw operations and relationships without requiring a new tag.

A whole-map chart is complete **only as far as evidence supports it**. Preserve unknown/unplaced components, broken references, unsupported sources, and uncertainty instead of silently dropping them or inventing links. Reconcile both directions: every material extracted source/operation needs a trace or explicit gap; every asserted gameplay component/link needs supporting selected-artifact evidence or an explicitly unresolved design question. One component may participate in multiple stages, areas and systems without duplicate identities.

Diagnostic candidates may be computed by analyzers while reconstruction proceeds, but must **not be promoted to proven bugs/design mismatches** because they appear in the chart or match historical knowledge. Ordered stage admission, counter-evidence and proof rules still decide whether EVALUATE/PROVE/REPORT can advance. Gameplay expected behavior may require an authoritative approved design or targeted user clarification; implementation alone does not establish design intent.

This section defines one required output and its proof boundary, not an extra stage, status, second model authority, or new persistence store.

---

# 2. DISCOVERY — find every material gameplay surface

## Goal
Prevent a bug from disappearing before modeling begins.

## Sources
Inspect all applicable selected-artifact evidence:

~~~
scripts
functions
entities
structures
dialogue / UI
commands
scoreboards
tags
dynamic properties
world DB / native records
Semantic IR
~~~

## Core outputs

~~~
Gameplay Surface Inventory
+ raw Semantic IR evidence
+ unsupported / parse residue
+ Discovery Challenger signals
~~~

## Discovery Challenger

After normal discovery, challenge the result from the opposite direction:

~~~
raw executable/state evidence
→ does it have a semantic owner?
→ does it belong to a scenario?
→ does it have a gameplay purpose?
~~~

Challenge:
- state operations with no semantic owner;
- execution regions with no gameplay owner;
- unresolved execution edges;
- deferred/periodic work with no lifecycle owner;
- unsupported dynamic commands/effects.

## Exit rule
Every material raw source/surface is inventoried as indexed, parse-failed, unsupported, or unresolved-source/target; nothing material silently disappears.

Semantic meaning missing from already-indexed evidence, unowned world effects and gameplay intent unknowns remain A7 UNDERSTAND obligations rather than endlessly reopening A2. Unresolved executable/scheduled targets still block source Discovery. A2 COMPLETE does not establish absence of a gameplay domain; NOT_APPLICABLE requires absence of material semantic debt.

---

# 3. UNDERSTAND — reconstruct how the game actually works

## Goal
Turn surfaces into one coherent gameplay model.

## 3.1 Player Journey

Reconstruct in player-flow order:

~~~
ENTRY / JOIN
→ READY / START
→ SETUP
→ ACTIVE GAMEPLAY
→ PROGRESSION
→ TERMINAL
→ CLEANUP / REPLAY
→ RECOVERY
~~~

For every applicable stage record:
- Entry condition
- Owner
- Required state/components
- Action
- Success condition
- Failure condition
- Next stage
- Cleanup / recovery

## 3.2 State Registry

For every material state:

~~~
State
Scope
Created by
Read by
Written by
Cleared by
Lifetime
Persistence
Stale-state risk
~~~

## 3.3 Reverse Shared-Resource Ownership

Build:

~~~
resource
→ every reader
→ every writer
→ every clearer
→ every deferred writer
~~~

Challenge:
- multiple writers without authority;
- deferred writer without generation proof;
- 3+ regions converging on the same resource;
- global state used by arena-local gameplay.

This is also the selector for higher-order interaction testing.

## 3.4 Ownership Registry

For each mutable owner:

~~~
Owner
Owner ID
Generation / revision
Acquire
Validate
Release
Owned resources
Owner disappearance behavior
~~~

## 3.5 Progression Contract

For every wave/objective/level/mechanic:

~~~
Trigger
→ Condition
→ Tracker
→ Mutation
→ Completion
→ Transition
~~~

No required work may escape completion accounting.

## Exit
UNDERSTAND is closed only when journey, state, ownership, and progression are grounded or explicitly unresolved.

---

# 4. FORMALIZE — make gameplay contracts explicit

## Goal
Model the systems that must be correct before stress/proof.

## Core contracts

~~~
Actor / Entity
Spatial / Simulation
Multiplayer
Multi-Arena
Boundary
Capability Delivery
~~~

## 4.1 Multi-arena source contract and EVALUATE replica handoff

When repeated arenas/regions exist, do not full-audit every arena independently.

One continuous source-to-world investigation (B4 records authorship and scope; C9 evaluates physical replicas and capacity):

~~~
world DB / topology
+ source / config layout
→ detect replicas
→ normalize relative coordinates
→ choose canonical baseline
→ compare topology / spatial fingerprints
→ compare voxel / block-entity / native proof when available
→ reconcile world DB vs source/config
→ classify replica proof
→ build FullMapReplicaReceipt
→ classify delta
~~~

Canonical full-map naming:

- `replicaBaseline`
- `replicaResults[]`
- `replicaId`
- `replicaStatus`
- `replicaDivergenceIds[]`
- `baselineReusableForAllReplicas`

Replica result:

~~~
EQUIVALENT
→ baseline may be reused for that replica

DIVERGENCE_REQUIRES_CLASSIFICATION
→ classify semantic/gameplay relevance
→ send only grounded material consequence to EVALUATE / PROVE

incomplete / no proof
→ EVALUATE C9 remains OPEN; baseline safety cannot be inherited
→ B4 is OPEN/PARTIAL only if authored count, ownership, or lifecycle is itself unresolved
~~~

B4 closure establishes only the source-authored arena contract. It does not certify replica parity, source-modeled concurrency budgets, or playable multi-session delivery. C9 retains the exact replica, layout and capacity obligations; PROVE owns runtime consequences. Whole-map REPORT admission must still block on unresolved C9 evidence.

Never:
- assume physical arenas are gameplay-equivalent;
- assume source equality means world equality;
- duplicate one root-cause bug for every equivalent replica;
- inherit baseline safety into a diverged/unproven replica.

## 4.2 Actor / Entity Contract

Trace:

~~~
spawn
→ simulation
→ target
→ navigation
→ interaction/combat
→ death/remove
→ progression accounting
→ cleanup
~~~

## 4.3 Spatial / Simulation Contract

Trace:

~~~
gameplay dependency
→ required region
→ residency/ticking owner
→ readiness
→ capacity
→ release
~~~

Use platform knowledge and evidence substitution before runtime.

## 4.4 Multiplayer / Multi-Arena

Resolve:
- assignment
- capacity
- parallel start
- state isolation
- selector isolation
- entity isolation
- world mutation isolation
- reward/message/audio isolation
- cleanup
- reuse

For boundaries:
- 1
- 2 where concurrency exists
- safe limit
- safe limit + 1
- selected-map maximum

Compound shared-capacity boundaries may add selected combinations such as:
- arena count × players
- arena count × ticking resources
- wave count × entity count

Do not brute-force unrelated combinations.

## Runtime contradiction precedence

A direct selected-artifact runtime contradiction overrides static plausibility immediately.

```text
config/source predicts success
+
runtime reproduces failure
→ RUNTIME-CONTRADICTED
→ previous SAFE/FIXED label is invalid
→ reopen causal chain downstream and upstream
```

Do not defend a static conclusion by citing intended capacity, comments, arithmetic, or apparently correct code after runtime has contradicted delivery.

### Delivery-proof vocabulary

Use these meanings strictly:

- `PROVEN`: selected-artifact evidence closes reachability, contract, contradiction/conformance, consequence, and counter-proof.
- `RUNTIME-CONTRADICTED`: runtime disproves a source/config success claim; treat the affected capability as failing until root cause/fix is proven.
- `SOURCE-SUPPORTED BUT UNPROVEN`: implementation appears to support the capability, but effective runtime delivery has not been demonstrated.
- `REJECTED`: candidate lacks a reachable contradiction after counter-proof.

Never translate `SOURCE-SUPPORTED BUT UNPROVEN` into SAFE, FIXED, WORKING, PLAYABLE, or equivalent user-facing language.

### End-to-end gate closure

For any capability with admission, startup, queue, lease, preload, readiness, recovery, or other gates, audit the entire delivery chain rather than only the target mechanism.

Example:

```text
Ready
→ global startup gates
→ queue admission
→ reservation
→ native resource allocation
→ readiness verification
→ countdown
→ preload
→ gameplay active
```

A correct mechanism after a closed gate does not prove the capability is deliverable.

## 4.4.1 Per-arena gameplay parity

For multi-arena maps, MULTI_ARENA closure requires more than capacity and selector isolation.

Project the complete material player journey through every playable arena, including arena-local dependencies such as shop/NPC access, kit/loadout delivery, inventory/economy state, objectives, death/respawn, retry/progression, terminal settlement, cleanup, and reconnect.

Use replica normalization to avoid duplicated reasoning, but separately prove every coordinate-bearing or arena-bound dependency is correctly shared or offset. Any divergent dependency returns only that subsystem/replica to EVALUATE/PROVE.

For inventory/economy-heavy maps, complete the writer inventory defined by the Bug-Finding Coverage System before declaring gameplay parity closed.

## 4.5 Capability Delivery

Compare:

~~~
what the game presents
vs
what source implements
vs
what is actually playable
~~~

This separates BUG from DESIGN_MISMATCH without treating platform constraints as excuses that erase player-visible mismatch.

---

## 4.6 Whole-Game Simulation Closure

Before final publication, replay the selected map as one closed game rather than as isolated subsystem checks.

Build a scenario matrix from the reconstructed domain model:

```text
normal start
→ every authored progression stage
→ every terminal outcome
→ cleanup
→ replay/reuse

plus applicable interleavings:
multiplayer / every fixed arena
disconnect / reconnect
death / pending respawn
inventory / kit / shop / upgrade
entity delay / retry / exhaustion
objective boundary
timeout boundary
reset / preserved-world transition
old-run deferred work vs new run
late-game maximum authored pressure
```

For each scenario:

1. walk the complete owner/state transition chain;
2. enumerate every deferred callback and competing writer;
3. search for a blocking proof before promoting a candidate;
4. test the inverse cleanup/recovery path;
5. project the scenario across every fixed replica using proven equivalence;
6. include authored late-game maxima rather than extrapolating only from early levels.

Publication may close only when every applicable scenario has one explicit disposition:

```text
PROVEN finding
NEED_VALIDATION with one irreducible deciding question
REJECTED by counter-proof
DEV NOTE under its own admission contract
NOT_APPLICABLE with grounded domain reason
```

Do not use `SOURCE-SUPPORTED BUT UNPROVEN` as the final disposition of an applicable publication-blocking gameplay scenario. Continue deterministic proof until it reaches one of the dispositions above, or isolate the exact irreducible runtime question.

### Domain-first scenario rule

Generic stress patterns must be translated through the selected map's closed domain model before use.

Examples:

- fixed six-arena game → do not invent a seventh arena or overflow actor;
- reset only on authored levels → stress those exact reset boundaries and preserved-build boundaries;
- team wipe that intentionally does not end Defense → do not import terminal semantics from Attack;
- fixed party-to-arena binding → capacity scenarios must respect that topology.

A generic detector that requires an actor/state the selected map cannot produce is rejected before testing.

### Final false-claim gate

Before writing SAFE, FIXED, WORKING, PLAYABLE, or equivalent user-facing language, ask:

```text
What exact selected-artifact evidence proves effective delivery?
What gate could still prevent it?
What runtime evidence contradicts it?
What counter-proof closes the suspected failure?
```

If only implementation intent/configuration is proven, describe exactly that implementation fact instead of claiming delivered gameplay behavior.

# 5. EVALUATE — examine gameplay contracts and failure paths

## Goal
Find supported discrepancies in both ordinary gameplay and difficult lifecycle, boundary and cross-system conditions.

Evaluate only applicable systems. Stress scenarios are one technique within this stage.

## Required families
- combat lifecycle
- inventory / equipment
- reward / economy
- persistence / reconnect / reload
- entity lifecycle
- chunk simulation
- world / structure mutation
- terminal collision
- cleanup / reuse
- deferred ownership
- boundaries

## Adversarial gameplay QA

For applicable player-controlled surfaces, EVALUATE also asks how ordinary reachable actions can intentionally pressure or violate the authored gameplay contract.

Use the Adversarial Player Abuse Model from `bug-finding-coverage.md`.

Focus on bounded gameplay-integrity goals such as:
- skip required progression;
- duplicate or retain managed state;
- cross player/arena ownership boundaries;
- replay one-shot commits;
- race legitimate actions at lifecycle boundaries;
- hold shared resources;
- leave orphaned state/resources;
- turn an ordinary recoverable failure into a softlock.

Generate only sequences supported by the selected artifact and ordinary gameplay actions. This is source-based adversarial QA, not a claim that Minecraft was executed and not an assumption of external cheats or modified clients.

## Negative-space challenges

Always challenge applicable inverse pairs:

~~~
Acquire   → Release
Reserve   → Free
Lock      → Unlock
Spawn     → Death/remove accounting
Increment → Decrement/consume
Grant     → Clear/restore/reset
Persist   → Restore/reset
Schedule  → Cancel/revalidate
Create    → Cleanup
~~~

## Higher-order interaction

Do not Cartesian-product every subsystem.

Use the shared-resource reverse index:

~~~
same material resource
+ multiple writers
+ lifecycle boundary
+ temporal overlap
→ generate bounded interleaving
~~~

## Repeated-run / growth

Prefer static growth reasoning:

~~~
producer per run
> cleanup / consumer per run
→ accumulation candidate
~~~

Examples:
- dynamic-property append without clear;
- ticking acquire/release imbalance;
- world drop without cleanup;
- entity/state residue.

---

# 6. PROVE — maximize PROVEN before asking a tester

## Goal
Separate unresolved audit work from actual gameplay findings.

```text
raw risk / detection gap / model gap / runtime unknown
→ Audit Obligation
→ causal gameplay translation + counter-proof
→ NEED_VALIDATION finding when confirmation-ready but proof saturation is incomplete
→ PROVEN when minimum sufficient proof is saturated
```

`Audit Obligation` is not an issue status and does not enter BUG / DESIGN_MISMATCH lanes.

## Proof-maximization sequence

For every admitted contradiction, use the coverage-assurance proof sequence:

```text
Referential Integrity where applicable
→ Causal Slicing
→ Claim-Based Proof
→ Blocking-Proof Search
→ Formal Absence / Temporal Proof where applicable
→ deterministic Proof Substitution
→ NEED_VALIDATION Promotion Matrix
→ Runtime Verification only for the final irreducible claim
```

Required claim closure:

```text
Reachability
Contract
Contradiction
Player Consequence
Affected Scope
Blocking Proof Cleared
```

### Reachability-before-failure rule

A defensive/error branch proves only that the implementation anticipates a failure class. It does not prove that selected-map gameplay can enter that branch.

For exception, fallback, rollback, refund, overflow, or command-failure candidates:

```text
error-handling branch exists
≠ failure reachable
≠ player consequence proven
```

First prove a concrete selected-artifact trigger or applicable platform contract that reaches the failure branch under the audited gameplay conditions. If reachability cannot be established and no current player-visible contradiction remains, reject the candidate rather than promoting a hypothetical failure to BUG or NEED_VALIDATION.

Do not replace claim closure with a generic confidence score.

## 6.0 Proof-promotion rule

The audit should not treat NEED_VALIDATION as a comfortable resting state.

Before a gameplay finding remains NEED_VALIDATION, the proof owner must record why each applicable earlier proof route failed to decide the contradiction.

Required promotion record:

```text
finding
→ exact missing claim
→ selected-artifact search attempted
→ cross-domain search attempted
→ applicable formal / quantitative proof attempted
→ exact counter-proof search attempted
→ result of each attempt
→ smallest remaining deciding question
```

A finding may remain NEED_VALIDATION only when the remaining question is genuinely irreducible from available selected-artifact evidence.

Do not retain NEED_VALIDATION merely because:
- runtime would be convenient;
- source evidence is distributed across files/domains;
- the first search did not find a direct statement;
- proof requires arithmetic, ownership reconstruction, lifecycle interleaving, or negative-space reasoning;
- the issue resembles a historical defect but current proof has not yet been assembled.

For applicable checks, actively try deterministic promotion:

- multi-arena / capacity → visible capacity + lease/resource budget + admission logic + safe limit;
- ticking / simulation → remote dependency + region geometry + residency owner + readiness/release;
- inventory → all writers/clearers across fresh-session, reconnect, loadout, shop, death, reset;
- progression / waves → required work + pending accounting + retry ownership + completion gate;
- reconnect → pre-disconnect owner + persisted state + reconnect writers + delayed/deferred writers;
- cleanup / reuse → old generation writers + publication of reusable state + release timing;
- cross-arena isolation → global selectors/tags/state + arena-local owner + cleanup/mutation scope;
- terminal collision → every terminal trigger + guards + idempotency + ordering window.

If deterministic promotion succeeds, move the finding to PROVEN and stop. If it fails, preserve only the narrow remaining test needed to decide it.

## 6.1 Proof Navigation

Every confirmation-ready NEED_VALIDATION finding receives:
- proofGoal
- provenClaims[]
- missingClaims[]
- ordered proof route[]
- historicalSearchHints[]
- evidenceSubstitutions[]
- checkProofCriteria[]

Search order:

~~~
selected-artifact evidence
→ cross-domain evidence
→ historical search pressure
→ evidence substitution
→ formal / quantitative proof
→ counter-proof
→ runtime last resort
~~~

## 6.2 Historical Search Pressure

Past defects may only:
- raise search priority;
- add questions;
- move relevant knowledge earlier.

They may not prove the current bug.

## 6.3 Evidence Substitution

Before runtime, try deterministic substitutes.

Examples:

Arena capacity:
- visible count
- safe count
- player-facing presentation

Chunk simulation:
- gameplay dependency
- geometry/location
- residency owner
- platform constraint

Inventory:
- competing writers
- same scope
- no idempotency/exclusion/generation guard

Persistence:
- append
- finite lifecycle
- no clear

Structure residue:
- previous footprint
- next footprint
- uncovered cells

Runtime demonstrates manifestation only when source proof cannot decide semantics.

## 6.4 Counter-Proof

A candidate may be suppressed only by real blocking proof.

Counter-Proof must cover applicable dimensions:
- guard
- scope
- exclusion
- owner
- generation
- cleanup
- physical collision / barrier / geometry when reachability is spatial
- role / permission / operator / admin capability when authority matters
- gamerule / world-setting baseline when world behavior is claimed
- guard activation / registration so dead protection code is not credited
- client/server representation when a predicted mutation is cancelled or rewritten

Nearby healthy code is not counter-proof.

A guard/exclusion must apply to the exact contradicted dependency / commit target.

## 6.5 Proof Saturation

Stop searching once sufficient proof is complete.

Universal minimum:

~~~
grounded scenario
+ reachable trigger
+ authoritative mechanism
+ failed / missing protection
+ grounded contradiction
+ player-visible consequence
+ Expected / Actual
+ affected scope
+ evidence
+ exhaustive bounded counter-proof
+ NO_BLOCKING_PROOF
~~~

Use `checkProofCriteria[]` as the domain-specific checklist and bind the satisfied criteria through `CheckProofReceipt`. PROVEN requires both universal saturation and all applicable check criteria to be satisfied with concrete evidence.

When saturated:

~~~
→ PROVEN
→ STOP
~~~

Do not request runtime merely for reassurance.

---

# 7. Runtime Verification — only irreducible behavior

Runtime is allowed when behavior cannot safely be decided statically.

Examples:
- native pathfinding/collision;
- actual entity simulation;
- client/server ordering;
- multi-client visual divergence;
- rendering/input;
- load/performance manifestation.

Each unresolved item gets exactly one narrow question.

Never produce a broad manual-testing matrix as a substitute for diagnosis.

---

# 8. Honesty / non-suppression gate

Before review, independently cross-check all material residue.

The visible audit output must contain:

~~~
every confirmed saturated defect → PROVEN finding
every confirmation-ready unsaturated defect → NEED_VALIDATION finding
every unresolved risk / gap / unclassified residue → Audit Obligation
~~~

Cross-check includes:
- runtime blocked;
- detection gaps;
- unresolved knowledge;
- unknown/blocked closure surfaces;
- negative-space signals;
- high temporal risks;
- Discovery Challenger signals;
- shared-resource ownership signals;
- higher-order interactions;
- incomplete replica proof.

Any tracked material residue missing from both findings and Audit Obligations:

~~~
honesty = VIOLATION
→ audit = BLOCKED
~~~

---

# 9. REPORT — one clean final projection

## Single-output rule

Production audit has exactly one operator-facing output:

```text
audit <selected-map-archive>
→ SelectedMapAuditRun (internal authority)
→ Map Audit Output V2 (operator output)
```

Do not expose raw `SelectedMapAuditRun`, Work Session state, analyzer receipts, model task packets, or specialist projections as parallel production outputs. They remain internal evidence/control-plane data.

## Review-readiness rule

`READY_FOR_REVIEW` means the finding set is complete and honest, not that every finding is PROVEN. NEED_VALIDATION may remain when its exact missing proof and validation action are preserved. Additional proof-navigation tasks after review readiness are optional promotion work, not a second audit lane.


## Issue lanes
- BUG
- DESIGN_MISMATCH

Each gameplay finding is only:
- PROVEN
- NEED_VALIDATION

Separate non-finding work:
- `auditObligations[]` — unresolved audit/model/proof work with no justified BUG / DESIGN_MISMATCH classification yet.

## PROVEN requires
- sufficient proof saturation;
- cleared counter-proof;
- player impact;
- exact scope;
- tester-ready reproduction.

## NEED_VALIDATION requires
- why not proven;
- evidence already present;
- exact missing proof;
- exact targeted test;
- no final severity.

## Presentation

Operator timing rule:
- `currentStage`, `allowedNextAction`, continuation owner, and blocking checkpoint IDs must surface in the Map Audit Report because they determine what the operator does next;
- proof-navigation guidance must surface on NEED_VALIDATION findings, but may remain collapsed;
- game-design / multi-arena / gameplay-closure / honesty / replica context may remain collapsed as Audit Context;
- `modelTaskPackets`, raw `executionTrace`, and Work Session persistence are internal control-plane data and must not be duplicated into human-facing HTML unless a proven user need appears.

Chat:
- concise issue list only.

HTML:
- one compact row per finding/bug;
- `See details` / collapse behavior;
- `How to Reproduce`;
- `Observed`;
- `Expected`;
- per-bug `Fixed` checkbox only on Approved Bug Report HTML;
- proof guidance / evidence context only when relevant and preferably collapsed.

Approved Bug Report V2:
- PROVEN BUG items only.

Design Mismatches and confirmation-ready NEED_VALIDATION findings remain visible in Map Audit output/report handoff. Audit Obligations remain visible separately and never enter Approved Bug Report V2.

---

# 10. Final closure

A selected-map audit is complete only when:
- TARGET closed
- DISCOVERY complete
- UNDERSTAND closed
- FORMALIZE closed
- full-map replica proof complete/bounded or divergence explicitly carried
- EVALUATE applicable checks accounted
- PROVE accounted: every causal finding is PROVEN or confirmation-ready NEED_VALIDATION, while unresolved non-finding residue remains explicit in Audit Obligations
- honesty PASS
- REPORT handoff preserves all visible unresolved work

A clean happy path is never sufficient.

---

# Operator summary

1. Translate the user request without inventing symptoms.
2. Build the Pre-Audit Plan: objective, what will be checked, proof strategy, user focus/constraints, and output.
3. Show the plan in chat and obtain one explicit confirmation.
4. Lock the exact selected map/version.
5. Discover every material gameplay surface.
6. Challenge what discovery missed.
7. Reconstruct the complete player journey.
8. Build state, ownership, progression, and recovery models.
9. Build the shared-resource reverse index.
10. Normalize repeated map/arena replicas and classify divergence.
11. Reconcile world/topology evidence with source/config evidence.
12. Stress lifecycle, boundaries, concurrency, replay, and cross-system interactions.
13. Resolve contradictions, search blocking counter-proof, and stop at proof saturation.
14. Use runtime only for irreducible behavior.
15. Run the honesty/non-suppression gate.
16. Publish causal BUG / DESIGN_MISMATCH findings and separate Audit Obligations for unresolved non-findings.

---

# Naming

Use `map-audit-naming-contract.md` for canonical public terms. Do not introduce alternate public status or field names.

# Specialist owners

Use these for detail, not alternate flow authority:

- mandatory-audit-procedure.md — executable checkpoint contract
- audit-execution-flow.md — player-flow projection
- multi-arena-audit-contract.md — capacity/isolation + replica detail
- audit-finalization-checklist.md — publication review
- current-validation.md — current source truth / proof limits

This master flow is the navigation layer; executable code owners remain authoritative.
