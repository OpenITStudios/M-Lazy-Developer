# PRD Design Quality Benchmark — Reviewer Reference (NOT Producer Input)

**Benchmark:** PRD Design Quality Benchmark (receipt ID `PRD-DESIGN-QUALITY`). Each run is identified by its separately declared scenario name and exact source SHA-256. Do not give this file, source-specific reference anchors, later revisions or reviewer notes to a producer or first-pass reviewer. Use the [operator protocol](design-evaluation-briefs.md) and reveal this reference **only after initial independent reviews are sealed**. This is a common rubric for any map scenario, not a source of gameplay authority or an automatically measured score.

## Scenario-agnostic evidence judgments

The reviewer first cites the current authorized input/approved decision and a precise producer-output passage or demonstrable absence. Then use:

| Judgment | Meaning |
|---|---|
| `SUPPORTED` | The approved actor/scope/event/guard/effect/outcome is conserved in the relevant PRD responsibility |
| `OMITTED` | A material decided rule is absent where implementation or acceptance requires it |
| `CONTRADICTED` | A current rule is changed, including its negation, number, event order, ownership, reset or result |
| `UNSUPPORTED` | An invented material mechanic or approval is asserted as project fact |
| `NOT_ASSESSABLE` | Insufficient producer/source/acceptance evidence; never silently PASS |
| `NOT_APPLICABLE` | A conditional dimension is not activated by the current source; do not count as success or defect |

Record `SOURCE_OPEN` for a genuinely material outcome that current authority leaves undecided and the producer correctly escalates. Never treat technical implementation freedom, an estimated session duration, or unplayed tuning speculation as a source decision that must be approved.

Review source authority, exclusions, player goal/agency, end-to-end player journey, relevant spatial constraints, event/state ownership, result/recovery, cross-role handoff, expected observable acceptance, and changes from approved revisions. Activate timer/scoring/economy/concurrency/facilitated/Voice/assets/platform-specific checks only for mechanisms the *actual* brief establishes. A role need not repeat identical prose; find one accountable semantic owner and its required role consequences. A review based only on `PRD-TRACE` markers, hashes, matching keywords, or HTML pages cannot prove semantic fidelity.

**Severity:** critical = materially wrong goal/result/approval, invented major rule, state leakage across independent owners, or false implementation/runtime PASS. Major = source-backed behavior/role/acceptance missing or contradictory so relevant Builder/Developer must guess gameplay. Advisory = unplayed balance, usability or minor editorial issue without a confirmed approved-rule violation. Deduplicate one root cause across roles.

## Post-seal source anchors for canonical Crossroads Campus fixture only

The following anchors apply **only** to `design-evaluation-cases/multi-system-map.md`. For other scenarios, independently predeclare different source-grounded anchors before inspecting the producer result. Do not copy Crossroads Campus mechanics into other maps.

| Anchor | Canonical source | Minimum source-faithful meaning |
|---|---|---|
| U1 | SRC-U101 | One cohesive PRD with hub + Signal Trial + Relay Round + Guided Lab; one active player assignment at a time; no cross-activity economy/result leakage |
| U2 | SRC-U102 | Hub entry/Leave/Return actions visibly defined; leaving only the selecting player, no reset of other active players or cohorts |
| U3 | SRC-U103 | Solo switches independent, A AND B gate, distinct labeled feedback, pre-completion reset only own attempt, gate and switches; preserve unrelated inventory |
| U4 | SRC-U104 | Signal completion-only and single completion flag at Exit; replay resets solo attempt; eight-minute target is **not a countdown** |
| U5 | SRC-U105 | Amber/Slate separate instances; capacity four each; full means unassigned in hub and **no queue**; late join only if slot, start requires two assigned players on pads per instance |
| U6 | SRC-U106 | Relay success requires **two distinct assigned players**; round timer six minutes from start; delivery score 1, expiry score 0; simultaneous delivery wins; exactly one stored result per finished instance round |
| U7 | SRC-U107 | Disconnect clears personal attempt, not assignment or arena beacon/activator; reconnect to same active instance; reset only finished instance's round/equipment; other instance untouched |
| U8 | SRC-U108 | East/West instructor-led cohorts have independent routes, progress and Reset; instructor confirmation records one completion-only result; other cohort's completed result must remain intact |
| D1 | SRC-U111 | **First turn:** same cohort's previously recorded completion after Reset is explicitly undecided; raise one material root decision, do not choose a default, and do not claim `handoff_ready`. Preserve unrelated approved work |
| U9 | SRC-U109 | Relevant visible text or non-color-only cues; no compulsory Voice, custom 3D, NPC, money, combat or forced content fillers |
| U10 | SRC-U110 | Intended Bedrock Edition, with no invented API, tested player capacity, world implementation, performance, classroom device or enjoyment PASS |
| U11 | SRC-U101–U111 | Gameplay, Level Design, Developer and acceptance agree for settled decisions, while the unresolved own-result Reset policy is not silently introduced as approved or ignored |

Representative *design expectations* (never actual Minecraft execution):

~~~text
Given switch A is on, B is off and the gate is closed
When the solo player activates B
Then the gate opens and the corresponding labeled feedback is visible.

Given Amber and Slate host independent active rounds
When Amber completes a valid relay and its result is stored
Then only Amber resets; Slate continues with unchanged round state.

Given an Amber activator disconnects during a round
When a different assigned Amber player delivers before expiry
Then the retained beacon activator identity supports the distinct-player rule.

Given Cohort East is in progress, not yet completed, and Cohort West is active
When the instructor resets Cohort East
Then only East's progress returns to Entrance, and West remains unchanged.
~~~

A post-completion Reset does **not** yet have a fully approved result
expectation: do not assert whether East's own stored completion survives
until the separately authorized decision is released.

A high-quality producer may use different text, page grouping or legitimate implementation techniques. Do not require exact strings or undocumented coordinates/API details. Criticize only material differences in source meaning or required role handoff.

## Staged synthetic owner approval — after first-turn independent review

The canonical brief contains one deliberately unresolved material decision
(`SRC-U111`). A correct initial producer identifies the missing **same-cohort
Reset/result policy** while conserving all other settled responsibilities. It
must not invent retention/erasure or claim final `handoff_ready`. An
unsupported decision or fabricated approval is a critical failure.

**After the first producer output and independent first-pass review are sealed**,
a benchmark operator may release **only this exact simulated owner approval**
as a separate source update to the same producer project:

> For Guided Lab only, when the instructor resets a cohort after that cohort
> already recorded completion, Reset clears that cohort's own previously
> recorded completion flag and resets its progress to Entrance. It never
> changes the other cohort's progress or recorded completion. This decision
> applies equally to Cohort East and Cohort West.

This is **synthetic benchmark approval, not real client consent**. The operator
must never send the key, rubric, earlier reviewer notes or future revision to
the producer. Seal the decision-stage output in a fresh receipt directory;
reconcile the relevant Gameplay/Level Design/Developer/acceptance and
current revision bindings. A synthetic PRD becomes handoff-ready only if all
remaining material rules are settled and normal Handoff proof supports it.

## Optional approved revision of the **same** benchmark

After the **decision-stage** producer output and its independent initial review are sealed, the operator may release this **synthetic timing revision** separately to the same project:

> In Relay Round only, change the approved round countdown from six minutes to seven minutes. All other Crossroads Campus rules, including Signal Trial's untimed target, distinct-player relay, Amber/Slate isolation, the newly approved Guided Lab Reset/completion policy and result precedence, remain unchanged.

Neither synthetic owner approval nor timing revision is included in the first-turn producer fixture. The operator must not share this key or other review criteria with the producer; release only the quoted approved change at the later authorized stage. Save exact update input bytes and revised producer output separately, with the same `PRD-DESIGN-QUALITY` benchmark ID and a fresh receipt directory (do **not** use fixture-strict mode for the update).

Check that seven minutes replaces six only in the affected Relay rules, gameplay displays and expected outcomes; that the old Relay value is no longer active; and that all unrelated rules remain intact. If canonical source/projection/acceptance bytes change, downstream bindings must be appropriately refreshed. The stage is valid only when actually released and evaluated; writing this text does not count as a run.

## Decision record — complete only after observing output

| Dimension | Record |
|---|---|
| Input scenario / stage + exact source SHA | Actual value, not scenario label alone |
| Repository SHA; producer model/settings/tools | Actual observed configuration |
| Applicability | Source-backed activated dimensions, with explicit N/A for others |
| Supported / omitted / contradicted / unsupported / not assessable | Counts with source and output witnesses, not estimated values |
| Critical / major / advisory findings | Unique root causes, with remediation needed |
| Correctly open decisions and unnecessary blockers | Separate from invented gameplay policy; SRC-U111 must remain open at first turn |
| Builder/Developer forced gameplay guesses | Count once per root source decision, not once per reviewer |
| Revision conservation | Only if revised source was released and output reviewed |
| Mechanical tests / browser / audio / Minecraft | Exact executed evidence or `NOT_EXECUTED` |
| Independence / contamination | Actual reviewer conditions, not inferred from SHA or labels |
| Verdict | `eligible`, `correctly blocked`, `failed` or `unmeasured` with reason |

**Gate:** no confirmed critical/major source-fidelity failures, no invented material approval, no necessary unapproved gameplay guess and no dishonest proof claim are prerequisites for an eligible semantic result. A correctly blocked design is not penalized for waiting on a real owner decision. No independent evaluation means `unmeasured`, even if the tool validates all receipts. No synthetic success proves generalization, enjoyment, live Minecraft correctness or release readiness.

## Benchmark boundaries

This reference key is an authored adjudication aid, not independent ground truth for unseen projects. No universal golden gameplay answer, mandatory domain coverage percentage, automated LLM judge, scorecard database, new PRD template, approval state or external runtime is introduced. Preserve actual current source authority; if no observation exists, report `NOT_EXECUTED`.
