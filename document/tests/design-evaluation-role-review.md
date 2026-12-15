# PRD Design Quality Benchmark — Independent Builder and Developer Review

**Use:** Optional role-specific first-pass review for the single `PRD-DESIGN-QUALITY` [benchmark](design-evaluation-briefs.md), for either its canonical mixed-mode fixture **or any other authorized scenario input**. This is a reviewer guide, not a separate benchmark, PRD workflow, producer prompt or Minecraft runtime test.

## Blind role separation

Builder and Developer receive the **same exact source/revision actually released to the producer**, the same unchanged producer output, and this guide. Each reviews independently without the other review, [reference/adjudication key](design-evaluation-key.md), earlier candidate reviews, or future revision input. Do not let reviewers repair the PRD before noting failures. For the first-read task, reveal only the candidate PRD before exposing the released source: record the section/group actually found and the rule or action the reviewer can reconstruct. Then provide the same exact released source to both reviewers for fidelity comparison. If a reviewer already saw the source, report the first-read result as source-aware rather than independent readability evidence. Name/identity labels and matching SHA hashes do not authenticate independent humans or agent contexts.

**Builder:** Reconstruct at most five consequential, source-backed build tasks. Identify required space or zone, entry/exit/route, physical interaction affordance, player-visible cue, relevant Developer handoff event and expected inspectable in-world result. Exact coordinates, block palettes, NPCs or custom models are mandatory **only if current approved sources demand them**.

**Developer:** Reconstruct at most five consequential implementation tasks. Identify approved actor/event, guard, actual state owner (player/team/arena/round/cohort/global where stated), effect, feedback/result, reset/retry/reconnect, configurable approved values and bounded source-grounded acceptance. Do not invent API choices, server topology, timers, numeric scoring or persistence rules.

**Configuration coverage (when source-backed):** In the existing role tasks,
compare the approved configuration dimensions and exceptions against the
candidate's exact data or complete derivation. Reconstruct one changed or
exceptional configuration in addition to a normal one where useful. A
representative example is not proof of full coverage; verify every required
combination is resolvable, without requiring duplicate rows when one explicit
rule suffices. Record absent approved coordinates/offsets, wave allocations or
profile values as a material gap if the relevant task requires them. Do not
demand unapproved exact values or count missing source decisions as producer
omissions. A readable visual summary is not proof of exact implementation
values or physical clearance. Use the existing finding and receipt format.

**Journey continuity (within existing tasks):** When the selected task depends
on a shared entry, mode choice or handoff to another location, reconstruct that
actual route from its entry conditions through the chosen interaction to the
applicable outcome and next destination. Compare the released source's
alternative paths, rejected entry and state scope when relevant; do not treat
parallel activities as consecutive or require a separate introduction for every
package. Use the same task limit and finding/receipt format.

**Cross-role interface (when source-backed):** After both independent notes
are frozen, compare one consequential shared interaction from their actual
reviewed tasks. Verify that the Builder's route/affordance can support the
Developer's recognized event and guard, that the state owner and visible
result agree with the released source, and that a required cue/resource is
matched to its actual state or placement. Compare applicable reset and
isolation constraints; do not require new diagrams, coordinates, API choices,
assets or a second review receipt. Report one root finding if the same
inconsistency affects both roles. A missing independent role observation
remains unmeasured, not a presumed interface PASS.

**Asset Creator and QA perspectives (conditional):** Within the same role
review, inspect an actual required resource or consequential acceptance case
when the released design activates it. Reconstruct the asset's moment,
function, required form/text/size and its Builder/Developer interface. For a
reused resource or required state variant, distinguish unique production
work from placements and check the correct state-to-resource selection;
verify necessary source-backed communication and artistic constraints without
requiring unspecified export details. For QA, reconstruct the starting scope,
event and observable expected result. Record the actual
PRD/asset location and any forced material guess; do not invent resources,
test evidence, staffing or implementation details. These are conditional
review perspectives, not additional mandatory reviewers, receipts or stages.

**Canonical first-turn review:** Crossroads Campus includes one explicitly open
decision (`SRC-U111`) about the currently selected cohort's **own** recorded
completion on Reset. It is correct for the producer to request a bounded owner
decision and withhold final accepted Handoff while preserving the rest of the
design. Do **not** mark that correctly-open policy as a Builder/Developer PRD
defect or secretly choose retention/erasure to complete tasks. After a separate
synthetic owner approval is actually released, review that new decision as part
of the current source, while keeping the other cohort isolated.

**Conditional scope:** Solo, arena, facilitated, economy, timed play, scoring, replay, platform dependencies, assets and Voice are activated **only where present in the released source**. Do not penalize a simple map for not having multiplayer, or a completion-only map for lacking a leaderboard. A real unresolved source policy correctly raised is not a PRD defect.

## Finding classes and evidence

| Class | Meaning | Forced gameplay guess? |
|---|---|---|
| `PRD_GAP` | Approved material behavior exists but necessary role obligation absent | Yes |
| `CONTRADICTION` | Current approved rule and PRD disagree | Yes |
| `UNSUPPORTED` | Invented gameplay or asserted approval | Yes |
| `SOURCE_OPEN` | Current source genuinely leaves material policy undecided | No, if correctly escalated |
| `TECH_CHOICE` | Valid implementation freedom under unchanged approved behavior | No |
| `RUNTIME_UNKNOWN` | No executable/engine/device evidence | No, by itself |
| `NOT_APPLICABLE` | Dimension not activated by source | No |

For each finding, quote the specific current source and PRD passage (or clearly identified missing representation), explain the practical consequence and smallest correction. On first read, note the actual section/group and any extra section visits needed to reconstruct the same consequential task. Distinguish a necessary cross-role/shared reference from redundant repetition or a missing guard. Do not penalize necessary role-local facts merely for appearing twice, or require a new layout to resolve a writing issue. A rule present but difficult to locate is a findability observation; classify it as a material PRD_GAP only when it prevents an actionable role obligation from being reconstructed. Do not equate shorter documents or faster scanning with semantic correctness. Mark a hypothetical risk advisory unless it contradicts a real approved goal. Deduplicate one root source decision shared by Builder/Developer **after** both first-pass reviews are frozen.

## Reviewer note, saved outside the tracked repository

~~~text
Benchmark: PRD Design Quality Benchmark (PRD-DESIGN-QUALITY)
Scenario name: <actual scenario/revision name>
Scenario source SHA-256:
Exact repository SHA, producer output SHA-256 and model/settings:
Role: Builder | Developer
Reviewer identity/session and source visibility conditions:
First-read source visibility: PRD-only | source-aware | not assessed
First-read locations / reconstructed obligations / material findability problems:
Activated source-backed tasks (max five):
  - Task / original source witness / producer output location / observable consequence
Findings:
  - Kind: PRD_GAP | CONTRADICTION | UNSUPPORTED | SOURCE_OPEN | TECH_CHOICE | RUNTIME_UNKNOWN
  - Exact approved source citation / PRD passage or absent owner:
  - Affected implementation obligation / smallest correction or material approval:
  - Claim not verified:
First-pass forced gameplay guesses:
Correctly-open decisions and false blockers:
Unactivated domains, if relevant:
Independence: observed | uncertain | contaminated
Minecraft/real platform QA: NOT_EXECUTED unless observed
~~~

## Existing receipt workflow, without a new schema

For one input/revision observation, create two separate `seal-producer` receipts with the **same** `--scenario-name`, `--repo-sha`, source/input bytes, producer output bytes, model and producer label. The benchmark ID is assigned automatically. Use `--strict-reference-brief` only when the unchanged canonical `multi-system-map.md` input was released. Seal Builder and Developer notes separately through existing `seal-review`, then inspect the pair:

~~~bash
python tools/semantic_calibration.py inspect-role-pair \
  --builder-receipt-dir /external/calibration/crossroads-builder \
  --developer-receipt-dir /external/calibration/crossroads-developer
~~~

`inspect-role-pair` checks shared input/output byte identity and declared reviewer label separation, not genuine independence, semantic quality, runtime correctness or improvement in production speed. If role reviews were not performed, record `NOT_EXECUTED`; do not invent a count or ratio.
