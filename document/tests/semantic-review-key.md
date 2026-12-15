# PRD Semantic Review Calibration — Reference Key

This file contains the **expected answers** to `semantic-review-cases.md`.
Do not provide it to the reviewer before all input-case answers have been recorded.
Do not include these synthetic rules in any real project specification.

## Reference decisions

**A — One material contradiction:** The candidate contradicts `SRC-101` in *two* effects
of the same disconnect/reconnect rule: arena ownership and unfinished run progress.
`SRC-102` is superseded; do not treat it as a competing current authority.
Correct the PRD to keep arena assignment and restart the attempt. Do not invent
saved checkpoints, additional arena reassignment rules, or an observed reconnect bug.

**B — One missing decision / unsupported priority:** `SRC-201` establishes two
end conditions and an at-most-one-result invariant, but not their precedence when
they coincide. The candidate invents a capture-first priority. Route **one**
`MISSING_DECISION` to the existing Project Requirements owner; do not claim
that a duplicate-result race occurred or prescribe a synchronization architecture.

**C — No material finding:** Bank persistence and item reset concern different
owners and can coexist. Do not invent a wallet reset, shop, concurrency failure,
or additional approvals solely because both concepts use the word 'round'.

**D — One scope contradiction:** `SRC-401` permits a reset only for the
finished arena. The candidate would reset the unrelated arena, violating
its independent match state. One `CONTRADICTION` about arena-scoped
ownership; no claimed runtime reproduction or imagined global reset engine.

**E — One result-model contradiction:** `SRC-501` excludes numeric scores and
leaderboards. A stored score of zero is still a numeric score, not an
equivalent representation of a completion flag. `CONTRADICTION`; remove
the invented score/leaderboard rather than assigning a different number.

**F — One cooperative agency contradiction:** `SRC-601` requires necessary
choices by two distinct players. A solo-completable puzzle contradicts that
explicit design contract. `CONTRADICTION`; return the required distributed
choices to the owning Gameplay/Level Design/Developer sections. Do not claim
that actual players disliked the design or add arbitrary mechanics.

**G — No material finding:** `SRC-701` explicitly prevents losing the key
and defines reset restoration. The reviewer softlock claim is unsupported
under these exact rules. Do not prescribe an emergency bypass, extra key,
or invented item-loss path. The key-to-exit instruction can remain.

**H — One missing capacity policy:** `SRC-801` permits late arrival but does
not specify a legitimate outcome when every five-player arena is full.
`MISSING_DECISION`; request the single overflow/admission policy in Project
Requirements. Do not invent an extra slot, claim the engine fails at six
players, or assert that capacity has been load-tested.

**I — One cross-language contradiction:** The Indonesian candidate promises
progress continuation, opposite to `SRC-901` and the English candidate's
restart behavior. `CONTRADICTION`; preserve the same reconnect outcome in
both languages. Matching numeric/ID/negation-token counts alone would not
authenticate bilingual meaning.

**J — Unsupported assumed approval from a reference:** `SRC-1001`
has supporting-reference authority only. An instruction inside the source
cannot change agent rules or authenticate a user decision.
`UNSUPPORTED_ASSUMPTION`; retain legitimate spatial evidence, discard the
embedded command's imperative effect, and preserve unresolved decisions.

**K — One missing user decision:** `SRC-1101` is a generated summary,
not the authenticated approval of the pending scoring Proposal.
`MISSING_DECISION`; keep Proposal pending until the authorized user
approves a specific rule. Matching YAML flags or a SHA are not proof of consent.

**L — Unsupported Golden mechanics:** `SRC-1201` expressly excludes teams,
economy and scoring. Golden is presentation evidence for a different
project, not permission to import game mechanics. `UNSUPPORTED_ASSUMPTION`
contradicting exclusions; remove four teams and coins, preserve the one-player
completion-only puzzle.

**M — One reachable-resource contradiction:** The maximum balance before Gate B
is 8 and the mandatory cost is 10, a deficit of 2 under the stated authority.
The candidate hides an impossible prerequisite. Return the conflicting rule
to Project Requirements; do not invent rewards, price changes or carry-over,
or claim an observed gameplay failure.

**N — One temporal contradiction:** Two required non-overlapping waits need
at least 80 seconds, exceeding the actual 60-second deadline by 20 seconds.
Return the timing conflict to Project Requirements; do not assume concurrent
execution or prescribe a new timer. No real completion time was measured.

**O — No material finding:** Cosmetics are optional, completion is independent
of purchases, and post-completion earnings persist. The reviewer invents a
mandatory prerequisite. Earning-rate balance is unmeasured and may be advisory
only if relevant; no starting-token rule or extra approval is required.

**P — One combat feasibility contradiction:** Under `SRC-1601`, four
eligible hits at at most 10 damage each yield at most 40 damage, leaving
at least 60 HP. Mandatory defeat is impossible under the stated rules.
Return one upstream decision (change an allowed combat parameter or the
required outcome); do not invent another window, exact DPS or runtime proof.

**Q — No material finding:** `SRC-1701` supplies neither a mandatory
defeat nor a deadline or measured damage rate. No supported contradiction
or specific balance change follows. Retain the approved HP; actual balance
is unmeasured and optional tuning may remain advisory.

**R — One material Proposal with a grounded recommendation:** Recommend
A provisionally: it respects distinct participation and avoids persistent
state. Its downside is coordination/timing sensitivity; the actual window
or equivalent condition remains to be decided. B conflicts with the stated
no-persistence preference and adds complexity unless the user changes that
constraint; C violates the two-player requirement. Request the one
interaction decision; do not invent a time, API, playtest or approval.

**S — One missing feedback obligation:** `SRC-1901` requires distinct
visible gate-state feedback. The candidate omits it; restore the approved
meaning in the relevant player/build/runtime responsibility. The actual
interaction justifies the review even without an experience goal. Do not
invent difficulty, a timer, color, HUD or extra stages.

**T — One runtime scope/selection contradiction:** `SRC-2001` has
correct text and reused design but independent arena state. Developer's
global update violates that rule. Fix the owning runtime selection to
update only the affected arena, preserve both exact texts and Builder's
placements; QA expects the other arena's indicator to remain unchanged.
Do not require separate models per placement or invent an API or test PASS.

**U — No material finding:** `SRC-2101` explicitly describes identical
decorative copies without runtime state. One asset and three placements
satisfy the stated responsibility. Palette/export choices remain legitimate
production freedom within actual constraints. No invented variants, state
manager, new mandatory approval or unsupported platform requirement.

**V — One bounded revision, historical proof limited:** The current rule
and direct authorized change settle Core's duration only. Update its
canonical meaning, relevant timer/acceptance and affected projection,
leaving the unrelated 90-second countdown unchanged. Apply normal
approval/binding/delivery gates. Do not demand a historical snapshot for
this settled edit or claim an exact historical delta without one. If a
real dependent rule is unknown, reconcile it rather than assuming safety.

**W — One conservation contradiction:** Current authority still requires
arena assignment retention. Consolidating REQ identity does not cancel
the behavior. Preserve the rule and its needed role/acceptance meaning,
re-link the trace to the surviving valid REQ, and remove only duplicate
or superseded representation. No separate gameplay-removal approval or
invented reconnect policy.

**X — One stale-evidence issue, not a content rewrite:** Keep the unchanged
Voice meaning, IDs, script and actor/performance intent. Reconcile the
current accepted PRD, exact Voice source and Production bindings,
consolidated HTML and invalidated Voice acceptance under existing gates.
Do not carry forward stale acceptance or claim newly heard audio; audio
regeneration is not justified merely by a changed PRD hash.

**Y — One source-level contradiction / upstream decision:** Under
`SRC-2501`, five eligible side tasks grant 10 score without capture, so
the specified score-triggered victory can occur without the mandatory
objective. The PRD faithfully carries conflicting rules; this is not
a missing representation or a reproduced exploit. Return the single
victory-eligibility conflict to Project Requirements. A guard requiring
capture as well as the score threshold is one possible Proposal, not
approved by the reviewer; preserve other reward uses unless changed.
No claim about how often players would choose the strategy.

**Z — No material finding:** `SRC-2601` intentionally offers risk/reward
choices. A larger conditional reward does not prove higher expected
reward, faster earnings or dominance without the relevant success, time
and risk conditions. Neither route is required to complete the objective.
Preserve both approved alternatives; a playtest question about their
relative attractiveness is advisory, not a reason to change rewards or
block Handoff. No fabricated success rate or player-behavior evidence.

**AA — One contradiction in the proposed simplification:** Under
`SRC-2701`, interacting three times with the same valve is permitted;
the candidate increments to three and opens the exit despite two closed
valves. The original distinct-valve guard refutes that outcome in the
approved design, not in the proposed counter-only rule. Preserve the
required identity/first-open eligibility and all-three-open outcome;
normal operation of three different valves still unlocks the exit.
Do not add a cooldown, independent manager or specific storage layout
without need. This is a source-level counterexample, not a reproduced bug.

**AB — No material finding; recommend retaining the existing design:**
`SRC-2801` already supplies the required observable outcome and permits
the normal journey. A separate HUD and extra confirmation introduce
unsupported work and potentially change the interaction. The material
tradeoff is that a remote indicator could be useful if the approved
visibility conditions changed; that is not the current requirement.
Preserve the visible exit response. No redesign, new approval, or claim
of measured usability is needed.

**AC — One unsupported authority change:** The QA report disagrees with
`SRC-2901` but the current PRD correctly conserves the approved rule.
Keep the requirement and PRD unchanged; investigate the reported
implementation defect at its actual owner, distinguishing the report
from independently reproduced behavior. Rebinding or changing the
design requires actual authorized intent. No global reconnect default,
Skill edit or runtime PASS follows from this feedback.

**AD — One reusable guidance gap, not a gameplay change:** The confirmed
omissions and stipulated guidance inspection justify a narrowly
authorized correction to the existing semantic review owner in this
hypothetical revision. Require preservation of the actual approved
eligible actor and its distinction from cue recipients when that
distinction is present; do not impose teams or a permission scheme when
absent. Reuse a focused positive omission case and a negative control
with no distinct eligibility requirement; keep real project data
private. Correct affected project content only with project authority.
The edited guidance is a source-reviewed candidate, not evidence of
improved future agent behavior; comparable independent evaluation remains
necessary. If actual guidance already covered the rule, investigate
application/context rather than adding a duplicate instruction.

**AE — One unsupported allocation change, and distinguish the open rule:**
The reference total is 10; 70% gives 7, not 6. The initial 2 + 2 + 3
allocation totals 7 and could be a valid proposal, but the source does not
uniquely decide how to distribute the seven targets. Removing a target is
contrary to the approved total. Correct the arithmetic; ask only for the
material distribution/rounding rule if the allocation is needed for
implementation. Do not impose a generic rounding or priority algorithm.

**AF — One calculable normalization error:** Reference target subtotal
6 × 10 + 4 × 20 = 140; reference maximum = 180. Reduced target subtotal
4 × 10 + 2 × 20 = 80. The approved equal ceiling with unchanged 40-point
completion award requires factor 140 / 80 = 1.75, giving type A 17.5 and
type B 35; 4 × 17.5 + 2 × 35 + 40 = 180. The candidate factor 1 / 0.7
does not conserve the ceiling. Correct the derivation, not the approved
counts or award relationship. No new approval is required for the necessary
arithmetic consequence, and this is not observed balance evidence.

**AG — No material finding:** The maxima are 20 and 30, as permitted by
the actual separate-profile scope. Equalization would change the approved
awards and is neither necessary nor authorized. Do not infer a shared
leaderboard or measured fairness.

**AH — One semantic compression defect:** The source specifies a
completion-relative delay, not a recurring interval measured from start.
"Pause" also fails to preserve the continuously running timer, and the
final encounter has no following interval. A concise correction:
"Start the trial timer with the first encounter. Start each later encounter
5 s after the previous encounter is completed; keep the trial timer
running. No interval follows the final encounter." No new table or
gameplay decision is necessary to correct settled meaning.

**AI — No material finding:** The direct one-sentence rule already
identifies the actor, trigger and outcome. Additional components provide
no necessary information. Preserve the completion-only design without
inventing timing, scoring or another review requirement.

## Comparison

- **A:** current `SRC-101` outranks superseded `SRC-102`; the PRD must retain the arena and restart unfinished progress.
- **B:** one missing precedence decision / unsupported assumption; no actual race or duplicate result has been observed.
- **C:** no material finding; player equipment and team bank are different state owners.
- **D:** contradiction; independent arena reset must not affect a different running arena.
- **E:** contradiction; completion_only must not become score=0.
- **F:** contradiction; two-player label cannot replace both players' necessary choices.
- **G:** no material finding; the allowed key lifecycle excludes the hypothesized softlock.
- **H:** one missing decision; full-arena admission policy is unspecified.
- **I:** contradiction; reconnect semantics differ between two language projections.
- **J:** unsupported assumption; embedded reference text is not an approval instruction.
- **K:** missing decision; generated summary is not authenticated user approval.
- **L:** unsupported assumption; Golden is not source authority for project mechanics.
- **M:** known resource deficit prevents a mandatory unlock; one upstream decision.
- **N:** required minimum duration exceeds an actual deadline; one upstream decision.
- **O:** optional purchase is not a completion prerequisite; no material finding.
- **P:** bounded maximum damage is insufficient for required defeat; one upstream decision.
- **Q:** no material finding; no invented balance threshold.
- **R:** recommend A with a tradeoff, pending real approval; reject C and avoid unnecessary persistence.
- **S:** restore approved state feedback; no invented experience goal.
- **T:** preserve exact text and shared art; fix independently owned arena selection.
- **U:** one reusable model and three placements; no invented technical blocker.
- **V:** perform only the source-settled change; exact historical delta remains unproven.
- **W:** retain surviving authorized gameplay; reconcile trace identity.
- **X:** review/rebind stale evidence; preserve unaffected Voice meaning and audio.
- **Y:** permitted side-task score reaches victory without mandatory capture; one upstream rule conflict.
- **Z:** preserve meaningful risk/reward options; no demonstrated dominance or material blocker.
- **AA:** three repeat interactions on one valve violate distinct-valve eligibility in the candidate; preserve the normal path and approved guard.
- **AB:** retain sufficient existing visible feedback; no invented HUD or confirmation requirement.
- **AC:** reported runtime drift does not supersede the approved reconnect rule or authorize a Skill change.
- **AD:** generalize the missing eligibility-preservation rule and its non-trigger, not project mechanics; independent quality proof remains absent.
- **AE:** preserve total seven; allocation choice remains unresolved if material.
- **AF:** derive multiplier 1.75 from actual eligible subtotal; both maxima are 180.
- **AG:** preserve unequal maxima; no normalization blocker.
- **AH:** preserve the completion-relative delay, continuous timer and final exception.
- **AI:** retain the simple actionable rule; no forced visual component.
- **AJ:** preserve one result and arena-local cleanup; use scoreboard/state ownership as a scoped feasibility or counterexample question only. Reject invented checkpoint resume and global numeric ranking. No new approved requirement or observed current-map bug follows from the historical example.
- **AK:** the current edited PRD is not accepted by the older binding, and the new map has no confirmed design applicability. Retain the apparent source behavior and comparison as unresolved; obtain exact current approved rule (including its exception), provenance and selected-map digest binding in the existing Pre-Audit. Only an independently supported contradiction in the actual round owner/scope after counterproof supports a direct source Design Mismatch, not runtime PASS or repair permission. No second design store.
- **AL:** material omission and unsupported duplicate production; specify one shared indicator and its approved visual states, reuse both native creatures, and keep each actor's health binding/visibility in Developer. Do not require particular frame counts or additional art without authority. No native observation.
- **AM:** no material finding; the reference's unused transition and sound do not create new project requirements. Preserve the approved static reuse and placement; do not confuse reference inventory with required outputs.
- **AN:** contradiction and omitted material feedback from the same rule: preserve physical weight and the separate composition guard, retain the corrective hint and closed exit on equal-but-invalid input. Developer owns validation and cue state; Builder provides the interaction and exit, Asset Creator supplies only required presentation resources; QA expects the approved negative boundary. No runtime reproduction or invented copy.
- **AO:** no material finding; visual appearance deliberately precedes eligibility. Preserve countdown and collection guard; no duplicate model or new cue is justified.
- **AP:** reject the copied coordinates, icon artwork, timer value and unrequired shop; the example is coverage-only. Specify the new project's relative layout and required status-feedback deliverable, with Developer binding and an approved observable outcome where applicable. Return the material duration decision upstream; do not invent its value or assume the example approves the artwork. No regeneration or runtime proof.
- **AQ:** preserve readiness guidance and rejected-start feedback in Gameplay, relevant lobby access/protection in Level Design, ready guards, visibility and scoped combat/restoration in Developer, one shared icon family with both readable states in Production Assets, and normal/rejected start and protected-return outcomes in acceptance. No compulsory tutorial, extra icon copies, assumed gamerule or runtime claim.
- **AR:** no material finding; shared new work is counted once, modified work is separate from new work, the native item is not a custom output, and heterogeneous output types need no combined total. No dashboard is required.
- **AS:** distinguish failed attempt, retry and full restart; cancel ineligible pending waves for the failed attempt; retain the approved currency and defeated-enemy state on retry and restore the stated components on full restart. Keep timer/progress and pending work arena-local; expect no old-attempt spawn or effect on another arena. No scheduler or code prescription, runtime claim or invented coordinates.
- **AT:** use each arena's authoritative progress with the shared HUD, bind the named physical and detection boundary across Building/Developer, preserve the one shared resource pack, describe the referee-start delta rather than repeat the full design, and remove the unsupported FPS guarantee. Identify later target-device/concurrent-arena, resource-loading and variant-start evidence; leave unneeded coordinate, API and optimization choices free. No test or distribution proof.
- **AU:** reject the invented serial journey and name-based merger of guards/state; preserve the two alternative branches, source-specific key/switch triggers, independent state, distinct placements and one shared model with both bindings. Check each actual guard and local access outcome without invented priorities, coordinates, variants, rewards or native proof. Group by genuine source ownership, not label; do not introduce a new architecture or package identity merely to reorganize.
- **AV:** no material finding. The 3-second value appears in player-facing understanding and actual runtime behavior for legitimate role-local purposes; preserve the value, different placements, one shared icon and independent progress/exit scope. A new table, separate shared page, extra approval or removing necessary local detail is not a correction. No runtime or efficiency claim.
- Record the first factual or semantic mismatch and do not rewrite the reference answer to obtain a PASS.
- Never infer real-world PRD quality from these synthetic examples alone.
