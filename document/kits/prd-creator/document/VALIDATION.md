# PRD Handoff

`CONTENT-CONTRACT.md` owns semantic completeness. `DESIGN-CONTRACT.md` owns approved page/component grammar. This file owns the proof required to accept one current PRD revision and hand it downstream. Apply the [shared document validation boundary](../../../../docs/system/document-design-system.md#shared-document-validation) without replacing these PRD-specific gates.

Mechanical implementation routing:

- `../validator/api.py` → complete PRD validation API;
- `../validator/prd_validation_engine.py` → source/projection/business checks;
- `../validator/html_contract.py` → derived HTML freshness/composition/navigation;
- `../shared/acceptance.py` → acceptance label/SHA primitives;
- `../validator/validate_handoff.py` → PRD Handoff gate.

## Sequence

```text
current Project Requirements revision
+ content.md
+ strict render-data projection
+ Production Assets source when present
→ mechanical validation
→ integrated semantic reconciliation/readiness
→ Material Conservation
→ targeted visual sanity when claimed
→ development_ready | handoff_ready
```

`development_ready` means current PRD/Production Assets meaning is accepted for implementation. `handoff_ready` additionally binds that revision to the current versioned delivery and is required before Voice Requirements.

## Mechanical validation

For diagnostic review run:

```bash
python document/tools/prd.py --production validate workspace/projects/<project-id>/design/prd
```

The normal artifact gate in [Main Production Skill](../../../.agents/skills/prd-map-design-specification/SKILL.md#required-prd-output-check)
uses the same validators through `tools/prd.py deliver`. Do not rerun an
identical standalone validator before a preview or rerun `handoff` merely
before `deliver`; the selected delivery call performs that check. For final
acceptance obtain the required current mechanical evidence before recording
acceptance, then final delivery checks the newly bound state.

Mechanical validation proves deterministic facts including:

- Project Requirements binding matches current requirement bytes;
- render-data binds that exact revision and current `content.md` bytes;
- retained source provenance/hashes remain coherent;
- strict render schema and result mode are valid;
- Production Assets source is parseable and uses accepted Owner/Moment/Asset identity;
- generated HTML binds exact current canonical inputs;
- core page and navigation HTML match the exact renderer projection, so altering displayed content while leaving metadata hashes untouched fails validation;
- page/navigation/component markers and duplicate-ID/scoring checks remain valid.

The shared projection validator checks the field shape, stable topology, canonical section order, overview facts, result model and unresolved placeholders for both rendering and mechanical validation. Exact HTML projection checks cover the canonical PRD core, navigation and interactive glossary assignment. For rendered Production Assets, validation also reconstructs the **entire extension page/nav projection from the same compositor as rendering** and verifies the embedded extension CSS/JavaScript against the current static sources; changed text, appended pages, and injected navigation fail without relying on embedded SHA metadata alone. Non-Voice Asset sources require an extension. An unrendered later Voice draft does not invalidate a previously accepted PRD/Asset presentation; Voice is projected only when the delivered HTML declares its Voice Production binding. This is not a complete Golden-shell byte replay, browser test, or cryptographic signature.

Mechanical PASS does not prove semantic fidelity or browser visual quality.

## Trace review (read-only)

```bash
python document/tools/prd.py --production trace workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production trace workspace/projects/<project-id>/design/prd --requirement REQ-014
python document/tools/prd.py --production trace workspace/projects/<project-id>/design/prd --package core
```

The default trace remains complete. Use `--requirement` to read one
current source-to-PRD claim and `--package` to inspect one package's
Gameplay/Level Design/Developer responsibilities; both selectors may be
combined. The operator prepares claim previews, retained source excerpts and
cross-role cases only for the selected evidence, while scanning all markers
and retaining all package identities for global scope review. Focused output
omits unrelated detailed rows but retains the
**whole-project status**, mapped/total/unmapped counts and all issues.
It explicitly reports when cross-role comparisons are unavailable because
approval or projection bindings are stale. Focused output cannot certify
that omitted material is correct, and never changes canonical source,
acceptance, or validation.

The trace report reads the existing Project Requirements and canonical `content.md`; it writes no extra registry, source, or accepted output. Its per-package review cases expose actual Gameplay objective, start, duration and end/fail conditions, Level Design route/cues, Developer lifecycle/result/reset and package acceptance side by side. Where a `gameplay_flow.id` exactly matches the package ID once, the read-only review also exposes that flow's final beat and `next_destination`. Its `gameplay_flow_link` records `matched_by_id`, `not_linked`, or `ambiguous_id`; missing or ambiguous linkage is **not** a fabricated destination or automatic semantic failure.
The report additionally exposes result-model summary, the linked flow title, eyebrow, narrative context and beats, named package labels, role notes/overview, and package terms. One separate shared review context retains Overview concept, scope, intended use, facts/journey and global development together with the exact `journey-begins` flow entries (including beats and destination). These introductory entries are not inferred from titles or assigned to individual packages; an empty list does not invent an intro, and duplicate entries remain visible for structural review. Both complete and focused package views keep this context once. Retained metadata is not proof that material meaning is visible in HTML. Shared context is review navigation, not proof of package dependency. It also exposes parsed non-Voice asset resources by existing owner, moment and asset ID, with function, brief, size and exact content. The same read-only context exposes optional authored Voice Requirements (not Voice Production scripts), using existing Owner/Moment/VO identities with trigger, timing, purpose, communication constraints and source refs. Focused package views retain only selected package and shared resources from both sources; absent/invalid inputs are distinguished from available briefs and whole-source issues remain visible. Voice source binding and readiness are not checked here; use the existing Voice validation owner for that proof. Neither context establishes resource completeness, acceptance or actual production. Compare matching parameters by unit, owner, scope/profile, condition and exception, not just matching numbers. Its source-conditional review questions follow **entry/start → terminal result → interruption/reset**. Check distinct owners for assignment, attempt progress, equipment and stored result where the approved project actually uses them. A disconnect is not necessarily an explicit leave, and an arena reset is not proof that a persisted result should be cleared. If simultaneous endings or recovery outcomes are unsettled, return the relevant material decision to Project Requirements; never manufacture a terminal precedence or a replay rule. These questions remain reviewer prompts, not automated gameplay or semantic checks.

Review comparisons are returned only while current requirement-register and source-inventory
approval and render-data requirement/content SHA bindings agree **and** the
existing Project Requirements readiness check has no blocking issues. A matching
hash cannot override a pending or rejected decision. If either binding is stale
or source readiness is blocked, trace still reports source-to-content locations
but returns empty `review_cases` and explicit `review_approval_binding`,
`review_projection_binding`, `review_source_state` and `review_source_issues`. Fresh SHA bindings do **not** prove
schema completeness or semantic agreement.

An unannotated legacy PRD remains mechanically compatible, with `traceability.status=unreviewed`. When tracing is explicitly used, incomplete/unknown/detached markers fail PRD validation. Even fully located requirements return `mapped_unverified`, never semantic PASS. A reviewer must still judge meaning and any source conflict before setting the existing acceptance fields.

Each mapped requirement exposes its current source locator/excerpt and a bounded multi-line PRD claim preview (`claim_line`, `claim_end_line`, `claim_text`, `claim_truncated`). Review the actual source statement against the entire relevant claim, including scope, guards, negation, quantities, exception and result. A truncated preview requires opening the original `content.md` paragraph before acceptance. The preview is review evidence, **not** an automatically verified meaning match. Package-level Gameplay, Level Design, Developer, and acceptance comparisons stay in the same read-only trace report.

When source approval/projection bindings are current, a focused `trace --package`
or `trace --requirement` now places each **explicitly nominated** approved
requirement statement, source evidence and existing `PRD-TRACE` canonical claim
locations beside its package's Gameplay, Level Design, Developer and acceptance
comparison. Read `source_to_projection_review` within the selected
`review_cases`; its `content_location_status` distinguishes located claims
from unmarked canonical text, and `semantic_verified` stays false. This is a
human-readable join, not a source/role equivalence check. A combined
`--requirement` + `--package` without an explicit applicability hint reports
`requested_requirement_scope: not_declared` and includes the **manually selected**
REQ's source evidence and canonical claim locations beside that package's role
comparison. Each `source_to_projection_review` row distinguishes
`scope_review_basis: declared_hint` from `manual_investigation_only`.
The latter means **investigate applicability**, not that the selected REQ
applies to the package: it does not enter `source_requirement_ids`, change
the approved requirement's `affects` scope, certify source-to-role equality,
or authorize automatic downstream edits. An explicitly declared *different*
package still remains declared to that other package. Requirement-only and
package-only views continue using explicitly nominated candidates; unknown
scope never expands automatically. If bindings are stale, no new package
comparison is exposed.

When current approval and projection bindings agree, `trace` also projects **explicit source-applicability review candidates** into each package review: current REQ IDs declared for that `package:<id>` and REQs declared `global`/`shared`. It lists requirements with no usable scope hint and references to package IDs absent from the current projection separately. This is navigation only: a missing hint does **not** prove a rule is irrelevant, a candidate does not prove correct Gameplay/Level Design/Developer representation, and an unknown package ID is not a license to invent topology. A stale binding suppresses those candidates. Focused `trace --requirement` includes only current package review cases nominated by explicit applicability hints, while `trace --package` remains available for deliberate manual review of a package even when a requirement has no explicit scope. With current bindings, a package-only focus also includes the existing source/REQ records nominated by its explicit `package:<id>` and `global`/`shared` hints, so Builder/Developer can compare approved statements with their role handoff in one view. Unscoped and unknown-package REQs stay in the whole-project summary, not silently included or declared irrelevant. Stale bindings suppress both the candidate review and its package-only source selection. Both focused views retain the whole-project unknown/unscoped summary; neither implies that unselected packages are semantically unaffected.

## Integrated semantic readiness

For each package, compare the internal acceptance clauses with approved
Project Requirements, substantive `content.md` and the reader's owning
Game Development requirement, completion or reset row. Confirm Map Design
interfaces, Asset Design deliverables and state/guard/results preserve
the approved meaning. New authoring must have each acceptance clause as
exact direct requirement text in the owning row, not as a QA scenario.
No matching by similar prose or automatic semantic equivalence; any
legacy unmatched clause remains visible in additional system requirements
until the author reconciles it. HTML checks remain mechanical; review the
actual owner, approved meaning and scope separately. Shared/global pages must be justified by actual project
scope, not filled from the Golden sample. Missing global pages alone are not
a failure. HTML projection checks remain mechanical, not semantic review.

Review relevant concerns once against the same current source-to-output chain:
source fidelity, decision completeness, new-reader clarity, Level Design
actionability, Developer actionability, quantitative/lifecycle coherence,
cross-role coherence, content purity, and design placement. The scenario,
Material Conservation and cross-role checks below are complementary views of
this review, not separate full design passes. Reuse still-current source
witnesses and record one finding per root defect; recheck affected dependencies
when a correction invalidates them. Keep all required acceptance labels and
exact revision bindings.

Apply the [reader-first clarity and ambiguity gate](CONTENT-CONTRACT.md#reader-first-clarity-and-ambiguity-gate)
within this same review. Use the candidate PRD alone first; locate one
consequential interaction and reconstruct the applicable reader/role action,
conditions and outcome before consulting the approved source. Compare the
same rule across summary, flow, owning area/deliverable/system, result and
Expected Outcomes where present. Verify that a shared owner is actually
shared and that distinct same-named areas, assets, events or runtime state
have not been merged. Preserve legitimate role-local repetition when a
receiver needs it to act. Apply the [approved authoring organization](CONTENT-CONTRACT.md#approved-responsibility-oriented-organization)
without treating preserved semantic package identities as a presentation defect. The
integrated reader orders responsibilities while retaining the existing schema and
source identities. Identify repeated wording only if it adds no necessary
role-local information; check that removing it cannot lose a guard, exception,
value, owner or action. Check whether a material exception, timing reference
or eligibility restriction is visible with its owning rule, and whether an
actual shared-detail reference leads to the correct scope without forcing
an implementation guess. Use the existing [writing guidance](CONTENT-CONTRACT.md#writing)
for the smallest correction. Record one material finding with the owning
section and reader consequence. Preserve the Golden visual design.
Do not block a settled design over editorial preference or add a separate
readability score, approval or full-document review.

For the streamlined Overview and Gameplay Flow, compare the retained
`document_scope`, `intended_use`, `main_systems` and `next_destination`
values with the visible context, owning gameplay/development sections and
final story beats. Reject material meaning that exists only in the omitted
summary/transition blocks, including when regenerating older render data.
Correct the canonical content and projection at the existing owner before
handoff. This is part of the existing Material Conservation review, not a
new mechanical PASS claim or separate gate.

For applicable structured configurations, apply the Content Contract's
[configuration coverage check](CONTENT-CONTRACT.md#close-configuration-coverage-before-handoff-when-required)
inside the same semantic review. Verify coverage against the actual approved
dimensions and valid combinations, including explicit exceptions and all
instance transforms. Reconcile counts and derived summaries with their
underlying values; check that the intended role can retrieve the exact
configuration without guessing from the overview. A correct sample, a valid
schema or a complete-looking diagram does not prove coverage. Report an
omitted approved configuration or an ambiguous material representation as a
root defect; distinguish an unresolved source decision from a missing
projection capability. Preserve existing acceptance labels and evidence limits.

```text
Semantic Readiness: PASS | FAIL
```

### Map-system readiness review (source-activated)

This review decides whether a **not-yet-built map design** is ready
to implement. Do not request a world file or claim real gameplay,
device or multiplayer QA PASS on the strength of PRD content alone.

Before accepting a map PRD, follow the [single design contract](CONTENT-CONTRACT.md) on material systems only. Check that source-backed
mechanics have: an explicit actor/event/condition, an identified
player/team/arena/global scope where relevant, a coherent visible outcome,
role-specific actionable responsibilities, and a reviewable acceptance
expectation. When interruption or recovery changes the result, establish
the approved policy rather than silently filling the gap.

For applicable Production Assets, compare the asset creator's brief, Builder's placement, Developer's triggering and QA's observable result against the same approved interaction. Missing required resources or contradictory interfaces are material findings; unspecified artistic or technical choices that do not alter approved behavior remain implementation freedom. Verify only the relevant resource and role boundaries, not a generic asset inventory.

Review the actual journey from entry/guidance through result/continuation,
not only the core mechanic. Apply the existing role procedures to necessary
entity/item and world/settings details, check that scope and overrides remain
consistent, and reconcile relevant UI/HUD feedback and art direction against
the approved state. Where a production summary is supplied, reconcile
its category-specific quantities, distribution and new/modified/reuse/native
distinctions against the owning detail; reject double-counted shared outputs
or unsupported totals. Do not require an additional summary or review gate.

For implementation readiness, reconcile the applicable Developer and
Building role procedures: actual state transitions and guards, timing and
pending work, per-component recovery, data ownership/lifetime, dependent
system inputs and outputs, and spatial interaction boundaries. A generic
"reset", "integrate" or "handle error" is insufficient when different
approved outcomes matter. Preserve the existing representation and review
only activated requirements. An already-defined design must be represented;
a missing material decision returns to Project Requirements; an artistic or
implementation choice that does not alter required behavior remains free.
These distinctions are reasoning decisions, not new approval states.

Review one normal journey and only consequential boundaries established
by the actual project (for example capacity, readiness, disconnect or
simultaneous endings). A clear no-finding case does not justify another
approval layer. A design acceptance expectation is **not** a runtime
implementation test, load benchmark or device PASS.

### Critical scenario acceptance and design-vs-runtime proof

For a material requirement affecting completion, permissions, player
ownership, scoring or recovery, state the approved condition, scope, visible result and state effect as a direct requirement, with exact acceptance text retained internally. QA may later derive a Given/When/Then scenario; the PRD does not show it.
If the expected result is still unknown, return one root decision to
Project Requirements rather than fabricating an acceptance criterion.

For source-activated terminal overlap, compare the same player/arena/round
owner and eligible guards before proposing simultaneous-ending precedence.
Check the existing Developer result branch's `duplicate_prevention` and
`final_result_relationship` against the approved cardinality and the
cleanup/reset boundary. Do not mistake "at most one" for an obligation to
write one result on failure, or completion-only for numeric score zero.
Preserve one bounded acceptance expectation for a genuinely decided
overlap or repeated-event case; an undecided Then stays in Project
Requirements. This is design review, never proof of a reproduced race
or a verified runtime deduplication implementation.

When the approved journey continues after a result, reconcile the
recorded/visible outcome, last Gameplay Flow beat, `next_destination`,
Gameplay player flow, Level Design route, Developer cleanup/return and
next-start condition **for the same package and result owner**. Review
success, failure or interruption separately only where the source gives
different consequences. A visible result alone does not establish return,
and return alone does not establish result persistence. Any unresolved
material transition or recovery policy remains an upstream decision,
not a guessed teleport, timer, lobby or QA assertion.

Check the central gameplay loop against its **approved player-experience
goal** (for example whether a proposed team mechanic actually gives
teammates meaningful decisions). Mark unplayed dynamics as hypothesis
or advisory design risk; never declare entertainment, learning outcome
or playability PASS based on prose alone.

When gameplay relies on an edition-specific API, school device input,
multiplayer hosting or a stated capacity, identify the exact unverified
dependency and the subsequent implementation check needed. This is an
acceptance *plan*, not evidence that the future map passed on those
devices or with those players. Where relevant, check the approved performance
requirements and the specific future proof for concurrent sessions, active
entity/world loading, update/effect load and resource cleanup. Confirm the
declared delivery variants, required packs or equivalent resources,
target-specific prerequisites and distribution scope against the approved
design; do not count packaging or resource availability as verified until
there is an appropriate later implementation check. A missing material
release constraint must be resolved upstream, not invented. Keep the scenario selection limited
to the real mechanisms and consequential boundaries.

For a downstream QA consumer, preserve any applicable scenario in the existing
package acceptance/Developer responsibility as direct behavior with the approved starting scope, player/operator event, visible result and state effect. Derive Given/When/Then only in separate downstream QA work, not in the Game Design reader. Identify the proof
needed later (for example confirmed action, map state or visible feedback)
without claiming it was collected. This may inform a separately authorized
map-aware Probe contract but does not generate one, execute tests, import
another repository's rules, or assume Java/Bedrock/Education compatibility.
If the Then is undecided, return it to Project Requirements rather than
embedding a guessed QA assertion. Use a concrete observable outcome, not
"works correctly" or a restatement of the task. Distinguish normal path,
negative guard, result/recovery and isolation checks only when the approved
mechanic needs them. State what is expected, not an assumed test result; the
actual QA evidence belongs to downstream map implementation and testing. Within the merged system, use the [approved design handoff](../../../../docs/system/authority-model.md#shared-workspace-prd-handoff) to compare the selected current PRD requirement against independent selected-map evidence; keep original rule provenance and exceptions. The existing optional GameDesignSpec projection is a review input, not a replacement for canonical PRD or an automatically evaluated result. QA observations return through the existing Project Requirements feedback route only when relevant; a design mismatch is not a new approved requirement.

### Operated-session acceptance (only when source-backed)

For an explicitly facilitated project, manually reconcile the approved
participant journey and any consequential operating constraints across
Overview, Gameplay, Level Design and Developer. Select only applicable
review cases: entry at the actual capacity boundary, late arrival after
start, readiness/override authority, odd or departing teams, reconnect
(team versus position versus progress), one group's recovery without
affecting another, accessible instructions/input, safe return and an
observable session end. These are **questions to resolve from project
authority**, not universal required mechanics.

Before design handoff, each material case needs an approved expected
outcome and an actionable owner; unresolved material choices stay in
Project Requirements instead of becoming silent PRD assumptions.
Do not claim the map has passed gameplay, device, capacity, or teacher
acceptance tests from a document-only review. Runtime/device PASS requires
observations on the actual implementation and target environment.

### Independent full-design evaluation (repository Development only)

When improving the PRD-Creator semantic system, use the single
[PRD Design Quality Benchmark](../../../tests/design-evaluation-briefs.md).
It accepts the one canonical mixed-mechanic synthetic brief or another
authorized scenario input, always with one source-activated evaluation
standard; a later approved revision is optional within the same benchmark.
Use the [post-seal reference key](../../../tests/design-evaluation-key.md)
only after an independent reviewer has recorded source-specific omissions,
contradictions, unsupported mechanics, cross-role drift, false blockers
and proof limits. Preserve the exact repository SHA, selected source input,
model/settings, unedited output, and review decisions. No conditional domain
is required solely because it appears in the canonical sample.

These are **development calibration** fixtures, not an additional production
stage, default project approval, semantic auto-PASS or actual Minecraft test.
Do not copy synthetic gameplay values into client projects. If no independent
review has run, report `NOT EXECUTED`, not a benchmark score. The existing
[atomic contrast cases](../../../tests/semantic-review-cases.md) remain
separate from this end-to-end production evaluation.

## Semantic reconciliation

```text
Project Requirements
→ content.md
→ strict render-data projection
→ visible PRD + Production Assets
```

Look for material LOSS, CONTRADICTION, UNSUPPORTED meaning, AMBIGUITY, or CROSS-ROLE DRIFT.

When a material behavior spans multiple roles, apply the existing
[Behavioral Working Model](reasoning/BEHAVIOR.md) to trace the approved
event/condition → owned effect → dependent result. Use only relevant
[domain concerns](reasoning/CAPABILITIES.md), and ask whether apparently
competing rules truly share a scope, guard and lifecycle window.
An `UNKNOWN` downstream outcome is a review question, not automatically
a blocker or semantic failure. Resolve **material** gaps through the existing
Project Requirements authority before accepting PRD meaning; advisory design
risks remain clearly labeled. Do not infer semantic PASS from model sketches,
scenario lists, hashes or `PRD-TRACE` locations.

## Material Conservation

Verify changed/regenerated scope retains every resolved material condition, value, exception, recovery rule, result behavior, technical constraint, and role-owned requirement.

Apply the Content Contract's bidirectional review and, when relevant, the
[Production Assets reference-map resource coverage](../production-assets/CONTRACT.md#reference-map-resource-coverage)
within this same acceptance. Use the
[production coverage by jobdesk](CONTENT-CONTRACT.md#production-coverage-by-jobdesk)
to check relevant needs across all five responsibilities without imposing
extra sections. Compare approved needs to authored content and resource
briefs, then check authored claims against approved evidence. For coverage-only
examples, reject transferred sample coordinates, values, mechanics, source
identifiers and actual artwork in design or preview content unless separately
authorized for the current project. Do not mistake their omission for a defect.
Review the [per-moment production detail](../production-assets/CONTRACT.md#readable-production-detail-per-gameplay-moment):
the receiving creator must be able to identify the concrete outputs,
components, variants and known quantities without interpreting a generic
asset name or dense prose. Check only applicable needs; do not require
all categories, fabricate detail or duplicate shared resources.
Include consequential UI/HUD states, graphical distinctions, runtime/asset
interfaces, variants and actual reuse. Reference-map observations alone do
not approve a requirement. A material unrepresented need is not complete
because the parser accepts the other resources; a source-unresolved concern
must not be mislabeled as a confirmed omission. Keep the existing acceptance
labels, role ownership and exact revision bindings.

```text
Material Conservation: PASS | FAIL
```

## Visual sanity

Visual `PASS` requires actual rendered/browser evidence. Static HTML inspection may establish structure/freshness only. Use the single Full HD desktop target in [DESIGN-CONTRACT.md](DESIGN-CONTRACT.md#single-desktop-format) and scale representative content to the actual changed surface; mobile and print are not routine acceptance requirements.

For a dense spatial/quantitative output, when applicable, compare the rendered
summary, legend, directional map, distribution and technical records against
the same current canonical source. Check all affected profile/level/arena
variants mechanically where supported; inspect representative sparse and
densest rendered views, including narrow-screen behavior where affected.
Verify marker counts and identity, label legibility, directional consistency,
no misleading overlaps, no clipped map, and the default closed state and
selection behavior of any approved technical disclosure. A syntax check or
count reconciliation alone is not a visual pass. Keep machine data complete
without duplicating reader-facing prose. A source-level placement check is
not native spawn, navigation, collision, line-of-sight or gameplay proof.

For a presentation-only revision, compare accepted semantic values and
technical records before/after; preserve unaffected rules, prices, formulas,
IDs and source references. Repair the first wrong canonical owner and
regenerate through the existing pipeline; do not rebuild the PRD from a
partial preview. Use the existing acceptance/revision procedure, not a new
approval ledger.

## Reporting material findings

Use the shared communication contract for user-facing results. In the existing acceptance Findings section, record one root finding with its exact owner/source location, affected behavior or production role, consequence, and smallest correction or decision. Distinguish observed evidence from an inference and NOT_EXECUTED checks. Omit resolved findings from the open-findings list; retain proof of corrections in the existing review or commit when needed. Do not add acceptance fields, mandatory report artifacts or duplicate summaries. State the current result first, then findings and evidence, then STOP or the necessary decision.

## Acceptance record

Required machine acceptance labels must appear as explicit top-level lines. Fenced examples, indented code and comments cannot establish or duplicate a declaration. Both PRD and Voice use the shared parser.

`work/acceptance.md` authorizes exact bytes:

```text
# PRD Acceptance
Status: needs_revision | development_ready | handoff_ready
Mechanical: PASS | FAIL
Semantic Readiness: PASS | FAIL
Material Conservation: PASS | FAIL
Visual sanity: PASS | FAIL | NOT PROVEN
Findings: <only when findings exist>
Critical: N
Major: N
Accepted Render Data SHA256: <exact work/render-data.json SHA-256>
Accepted Asset Requirements SHA256: <exact work/asset-requirements.md SHA-256 | none>
```

Any edit to Render Data or Production Assets after review invalidates acceptance even if `document.version` is unchanged. A rebuilt delivery displays needs_revision when the recorded handoff version or required acceptance values/hashes do not match. The display is a build-time snapshot; current handoff validation remains authoritative and does not require rebuilding only to update a label after acceptance.

## Handoff

Only `handoff_ready` crosses into **Voice Requirements**.

```bash
python document/tools/prd.py --production handoff workspace/projects/<project-id>/design/prd
```

`state/handoff-state.yaml` stays minimal:

```yaml
status: handoff_ready
accepted_prd_version: <X.Y.Z>
```

Handoff validation exposes the current `requirement_trace` summary (location status, mapped/total counts and `semantic_verified: false`) directly in the mechanical handoff result and `tools/prd.py status`. A complete location map remains `mapped_unverified`; declared semantic review is not authenticated by SHA or parser checks. Legacy unannotated PRDs retain their existing mechanical compatibility but visibly report `unreviewed`.

Handoff validation proves the canonical PRD validator still passes, accepted
version matches current Render Data, and acceptance binds exact current Render
Data + Production Assets bytes. It uses the existing HTML exact-projection,
navigation, glossary, resource and revision-binding checks and canonical
artifact references. No generated Markdown, index or README is required.
A matching version or hash alone remains insufficient; validation is read-only.

Voice Requirements authored after PRD Handoff need not appear until Voice
Production is rendered. Final Voice Delivery checks the current Voice sources,
requirements/production binding, exact HTML extension, Voice identity, script,
communication and acceptance. Upstream PASS is not Voice readiness.

The returned `status: pass` has `proof_scope: mechanical_only` and `semantic_review_authenticated: false`. The human-declared `Semantic Readiness: PASS` and `Material Conservation: PASS` remain required acceptance claims, **not authenticated external review evidence**. PRD validator warnings, including unreviewed legacy traceability, are forwarded into handoff output along with that authentication limit. A real semantic review must compare current source meaning and accepted decisions; no machine PASS proves that review actually took place.

## Targeted requirement revision review

```bash
python document/tools/prd.py --production revision workspace/projects/<project-id>/design/prd --before /path/to/previous-requirements.yaml
```

This report is read-only. `--before` must reference a distinct, explicitly
provided prior requirement-register snapshot; a missing baseline means that an
exact historical change cannot be proven. A direct approved change can
still use the current canonical rule and authorized replacement under the
[content revision contract](CONTENT-CONTRACT.md#targeted-revision--explicit-prior-requirement-snapshot).
Do not synthesize a prior register or weaken any acceptance gate.
Identical parsed REQ records with changed bytes
are reported as `byte_only_change` because SHA-based acceptance may still be
stale. Changed requirements with explicit current trace locations return
`targeted_review_required` but **never** semantic PASS. Unmapped, added or
removed requirements, or an incomplete trace, yield `scope_unknown`.

Only locations demonstrated by existing REQ markers may be shown as known.
The plan reports exact `field_changes` with before/after values and presence flags;
added/removed entries expose their available side without inventing the other.
Orphaned live marker claims retain their heading path and bounded text for
review, never for automatic deletion. `current_source_state` and issues use the
existing Project Requirements readiness validator. The per-REQ `review_focus`
helps an author distinguish
rule changes from provenance/approval/evidence/impact-only edits, while the
existing `status`, `change_scope`, `scope` and SHA bindings retain their
original meanings. The `impact` field is review-priority metadata, not an
independent gameplay mechanic. Source metadata edits may still reveal a
real changed decision, so they must be reconciled before deciding whether
canonical prose can remain unchanged.

For formatting-only changes, refresh invalidated exact-byte bindings and
accepted delivery as required, without automatically rewriting content.
For a material rule change, review the cited content locations and only
established dependent role/asset/Voice effects. Added or removed requirements
need owner/dependency reconciliation before editing; no missing location
licenses blanket deletion or regeneration of all game meaning.
The plan exposes `projection_action` as a **read-only review hint**:
no requirement-driven change; SHA-only rebinding after approved byte-only
changes; current-source authority review for metadata-only changes; or
targeted semantic projection after approved material changes. It never
edits `work/render-data.json` or authenticates approval. Preserve
unchanged semantic fields and stable IDs, refresh existing SHA bindings
only when the underlying source bytes are current, then invoke one
full delivery build after the approved changes. Any changed PRD/Asset
acceptance bytes require renewed handoff review, even if
`document.version` stays the same.

For changed material rules, `cross_package_review` identifies only
**possible review destinations**, not proven dependent gameplay. Existing
explicit `affects` hints are preferred; exact `package:<stable-id>` or
`global`/`shared` scope labels in `area` remain a legacy fallback.
Mapped heading paths may nominate explicit `package:<id>` locations even
outside old/new declared scope; these are possible stale representations, not
new authority. The report distinguishes prior/current declared scope, mapped
references and mapped locations outside declared scope. However,
**the word Global/Shared in a heading does not establish global applicability**.
The report includes `scope_hint_source` to show whether candidates came
from requirement metadata, a heading, or no usable scope hint.

A genuine global/shared scope nominates all currently projected packages
for **review only**. Scope transitions use **both** old and new requirement
hints, so changing a rule from global to one package (or vice versa)
does not silently drop the prior consumers. An explicit `package:<id>` hint limits declared candidates when neither
revision declares global scope; separately mapped locations may widen review
navigation, not applicability.
If the projection is absent/unreadable or an explicit package ID is
unknown, the report discloses that limitation instead of assuming no
impact. The current Render Data package list may be stale after a
requirement revision and never authenticates package ownership.

Use the candidate list to inspect only the packages whose actor/event/guard
and player/team/arena/global state truly depend on the revised rule. Review
Gameplay, Level Design, Developer, acceptance and optional asset/Voice
consequences where supported; leave unrelated packages unchanged. No
candidate list is an exhaustive dependency graph, and metadata-only
changes do not automatically activate package review.

The plan must not claim that unmarked, cross-role, asset or Voice dependencies
are safe. `baseline_authority=NOT_VERIFIED_EXPLICIT_SNAPSHOT` explicitly
states that supplying an older register does not prove it was ever approved.
The `render_data_binding` is current only when *both* approved requirement
SHA and canonical `content.md` SHA match; it never proves semantic agreement. The operator reuses existing `impact` domain planning to recommend
which validation checks follow a byte change. All PRD source edits and
acceptance decisions remain separate authorized actions.

## Bounded revision

```text
approved change
→ first wrong owner
→ affected canonical source
→ deterministic rerender
→ mechanical validation
→ integrated review only for invalidated meaning
→ visual check only where changed/high-risk
→ new exact-byte acceptance
→ stop
```

Do not replay unaffected Project Requirements, packages, Voice, or Golden review for ceremony. For existing Voice, follow its [revision and reuse guidance](../voice/VALIDATION.md#revision-and-reuse): retained wording does not imply current acceptance bindings.
