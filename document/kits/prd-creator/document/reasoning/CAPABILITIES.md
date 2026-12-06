# Context-Activated Domain Capabilities

Supporting method beneath [Behavioral Working Model](BEHAVIOR.md). This is a
selective reasoning menu, **not** a second root skill, plugin framework,
persisted registry, or `render-data.json` extension.

## Activation contract

Always start with the small core pass (evidence, scope/ownership, behavioral
consistency and observable outcome). Specialized reasoning requires BOTH:
(1) an actual mechanism grounded in current user instruction or approved
source, and (2) a distinctive material consequence that the core pass alone
cannot settle. A genre, sample map, estimated duration, borrowed design,
hypothetical concern or observed defect is not sufficient.

Current user instruction may establish a mechanism before a REQ ID exists;
preserve that instruction as evidence instead of inventing an ID. External
engine documentation teaches methods, never another project's game rules.

All capabilities consume the **same** in-memory claims/relations/constraints,
and return grounded findings through `BEHAVIOR.md`. A capability cannot mutate
Project Requirements, approve Proposals, assert semantic PASS, or author new
game facts. Skip irrelevant domains entirely; do not generate empty N/A cards.

| Capability | Evidence required to activate | Focus | Must not assume |
|---|---|---|---|
| Session/lifecycle | Reconnect, retry, interruption, cleanup, or persistent session state | retention, reset, finalization, ownership | ordinary start/end implies complex lifecycle |
| Multiplayer/concurrency | Interacting players, shared state, or overlapping sessions/arenas | isolation, authority, disconnect, simultaneous effects | PvP, teams or one specific server topology |
| Competition/result | Score, win/loss, rank, persisted result, or exactly-once completion flag | eligibility, ties, duplicates, final result | completion always implies scoring |
| Combat/balance | Actual combat, mitigation, attack windows, progression or player-count scaling with a material interaction | effective damage, achievable outcomes, counterplay | universal damage formulas, optimal tuning or linear scaling |
| Economy/resource | Repeated acquisition/spend, scarce consumables, exchange, or transfers | source/sink, ownership, limits, persistence | decorative coins or one-use puzzle keys create an economy |
| Time/progression | Runtime timer/deadline, round timing, or condition-dependent gates | start/stop, expiry, ordering, interruption | estimated playtime is a countdown |
| Puzzle/solvability | Actual logic puzzle, gates, clues, or dependency sequence | reachability, dead ends, feedback, recovery | every puzzle has a collectible key |
| Spatial/level design | Navigation, zone permission, spawn, or placement materially constrains behavior | route, access, boundary, zone ownership | every named location needs a spatial audit |
| Narrative/choice | Choices, story flags, or branches that condition later outcomes | branch guard, continuity, reachability | a linear cutscene has branching state |
| Minecraft target feasibility | A material mechanic depends on edition/version-specific commands, packs, Script APIs, experiments, hosting, or managed devices | confirmed target capabilities, versioned dependencies and later verification boundaries | Java/Bedrock/Education feature parity, automatic beta opt-in, or proven capacity from a design brief |
| Facilitated/cohort operation | An approved source describes an operator-led group with material constraints on joining, readiness, recovery or device use | cohort entry, operator authority, independent groups, instruction/recovery and usable session time | a school setting, genre label or generic multiplayer map automatically imposes classroom rules |

## Domain lifecycle

For every activated domain:

1. **Trigger:** cite the project mechanism and current `SRC`/`REQ`
   evidence; do not infer a domain from a label alone.
2. **Minimum context:** ask only for details that materially change this
   domain's analysis. Missing facts remain `UNKNOWN`.
3. **Targeted scenarios:** normal, meaningful boundary, interruption, and
   concurrent paths only when real actors/events justify them.
4. **Findings:** use the four shared finding kinds in `BEHAVIOR.md`, not
   one custom verdict set per domain.
5. **Exclusion:** omit the domain when the evidence does not support it.
6. **Merge:** combine multiple-domain findings that depend on the same
   missing decision instead of presenting duplicate warnings.

Example: a timed scored arena match with reconnect enables Session,
Multiplayer, Competition and Time. "Disconnect during result finalization"
is reviewed **once** across those contexts. Economy is inactive unless
resources are truly acquired/spent. A single-player timed puzzle activates
Time and Puzzle, not Multiplayer.

Avoid Cartesian explosion: don't enumerate all combinations of all events.
Prioritize behavior with consequential results, irreversible resources,
concurrent ownership or a concrete failure mechanism.


## Domain contrast patterns — illustrative, not project facts

Each example is invented to teach a **decision boundary**, not to supply
a template game rule. Apply its questions only to a relevant project source.
`Activate` means inspect the actual evidence, not force an approval request.

### Session / lifecycle

- **Activate:** "Disconnect resets run progress while the player's arena
  assignment survives." Separate run progress from assignment ownership.
  If a concurrently finalizing result can affect either state, examine the
  approved finalization policy; unresolved consequential behavior may
  justify `MISSING_DECISION`.
- **Skip:** "A player enters and leaves an isolated scene." Normal start
  and finish without state retention, retry or interruption ambiguity are
  handled by the core pass.
- **Do not infer:** Saved checkpoints, resumed waves, expiry or automatic
  reconnect behavior merely because the source mentions a session.

### Multiplayer / concurrency

- **Activate:** "Two arenas operate simultaneously with independent
  scores." Trace which arena/session owns each score. Ask about a shared
  update only when current sources actually describe a shared resource
  or operation; do not claim a reproduced race.
- **Skip:** "Two people take turns playing a single-player challenge."
  Multiple visitors do not imply concurrent player state.
- **Do not infer:** PvP, teams, shared shops, server-authoritative code,
  or a network architecture not present in the approved source.

### Competition / results

- **Activate:** "Completing a challenge stores one completion flag,
  without an objective score." Preserve the completion-only result
  model and its stated interruption/deduplication policy. A Developer
  section adding ten points would invent meaning and need correction.
- **Skip:** "Reaching the next room unlocks another scene." This alone
  does not create a scored contest or persisted completion record.
- **Do not infer:** Score=0 from "no score", a leaderboard, ties,
  ranking, or telemetry that the project did not require.

### Combat / balance

- **Activate:** Actual combat rules interact materially with defeat, survival
  or an approved challenge goal. Identify the actor, target, damage/mitigation
  order, attack opportunity, state transition and feedback.
- **Compute useful bounds:** Use source-supported units, effective damage,
  eligible hit count and vulnerability windows. For constant positive
  fractional damage taken f, HP / f is effective HP against that specific
  damage; do not apply it to mixed damage, healing, changing mitigation or
  invulnerability without separating cases. HP / effective DPS estimates
  time only under stated rate and availability assumptions. For hard
  feasibility, count permitted attacks and maximum damage before the actual
  deadline; average DPS or shield uptime alone cannot prove discrete timing.
  Distinguish attack interval from attacks per second, per-hit from
  per-second damage, and guaranteed bounds from idealized estimates.
- **Compare profiles and counters:** When sources specify player-count
  profiles, phases, upgrades or counters, compare their actual HP, damage,
  resource, participation and timing differences. Do not assume continuous
  attacks, identical builds, additive mitigation, linear scaling, shared
  aggro or a particular Minecraft damage formula. Check whether a mandatory
  counter is accessible when needed; link economy/time only where required.
- **Recommend a small adjustment only when justified:** State the affected
  objective, arithmetic or design hypothesis, and the tradeoff of the
  simplest viable change (e.g. health, window, damage or progression).
  Keep alternatives as Proposals; do not change approved tuning silently.
  Actual damage rate, player skill, difficulty and enjoyment require later
  play evidence. No arbitrary target percentages or balancing simulator.
- **Skip:** A settled non-combat map, cosmetic attack animation, or isolated
  combat stat with no material interaction does not need a balance audit.
  Optional tuning ideas do not block an otherwise coherent design.

### Quantitative consistency (cross-domain, conditional)

Activate only when a material approved rule relates quantities through a
calculation, allocation, scaling factor, score ceiling or integer constraint.
An isolated fixed number or an estimated playtime needs no additional model.
Use the existing Competition, Combat, Economy or Time domain as applicable;
this is arithmetic reasoning within that domain, not another review stage.

- **Define the calculation:** Identify the input values, units, scope
  (per entity, type, wave, level, profile or session), calculation order,
  and explicit exceptions. Distinguish a fixed approved value from a value
  derived by a factor. A percentage is not a universal rule for every field.
- **Conserve discrete allocations:** If a scaled total is approved, compare
  the actual integer allocation against that total. Rounding every child
  independently need not equal rounding their sum. Keep the approved
  distribution and allocation/rounding scope; if a remainder or tie changes
  which group receives an entity and the source does not decide it, return
  one material decision. Do not silently apply largest-remainder, minimum
  counts or equal splits. An explicit count or exclusion stays authoritative.
- **Reconcile score ceilings:** For additive eligible awards, calculate the
  reachable maximum as the sum of count × award for each applicable group,
  plus other reachable approved components. Do not add mutually exclusive
  outcomes or non-eligible rewards. If a uniform multiplier on one subtotal
  is authorized, the required subtotal divided by its actual positive raw
  subtotal is the necessary factor; do not normalize fixed components again.
  Use actual post-rounding counts, not the nominal scaling percentage.
  Preserve relative awards when required. Verify the final maximum with the
  actual rounding order and permitted precision. A zero denominator, an
  unattainable integer ceiling or conflicting distribution constraints need
  a bounded source decision, not division by zero or a fabricated bonus.
- **Check material boundaries:** Reconcile each applicable profile/level and
  the first or exceptional configuration. Show one discriminating arithmetic
  example in the PRD when useful, and keep all required values or their exact
  derivation available. A computed consistency check does not establish
  difficulty, fairness, playability, or optimal balance.

No new calculation engine, generic balance formula or score mode is implied.
If the source explicitly permits unequal score ceilings, preserve them.

### Economy / resources

- **Activate:** "Players earn tokens per objective and spend them on
  upgrades." Identify token sources, sinks and ownership. Consider an
  approved reset only if it affects the token balance. Missing earning
  or pricing values remain unknown; never synthesize an optimal cost.
- **Check a reachable purchase:** when an approved upgrade or resource is
  required for progression, compare its cost with source-backed starting
  balance, obtainable rewards, spend/loss and reset boundaries before it is
  needed. Count only reachable earnings; do not treat optional purchases,
  repeatable farming or an unapproved carry-over as guaranteed. If known
  bounds make a mandatory purchase impossible, identify the exact deficit
  and root design decision. If rewards are uncertain, report a bounded
  scenario or tuning hypothesis rather than claiming balance.
- **Check reinforcing effects:** when an upgrade changes future earning,
  power or access, follow the affected reward/spend loop once. A possible
  runaway advantage is advisory unless it contradicts a stated fairness or
  progression rule. Do not invent caps, scaling or catch-up mechanics.
  This adapts [Machinations resource-flow concepts](https://machinations.io/docs/framework-basics)
  as a reasoning aid, not a new simulator or economy engine.
- **Skip:** Decorative coin models or a one-use puzzle key do not
  establish a repeatable acquisition/expenditure economy.
- **Do not infer:** Trading, shops, persistent wallets, player-specific
  distribution or real-money payments from a named resource.

### Time / progression

- **Activate:** "A capture ends the round, and a countdown ending at
  zero also finishes it." Determine whether both conditions can apply
  to the same result and whether ordering matters. A possible overlap
  is not automatically a proven race.
- **Check a required progression path:** when approved prerequisites, fixed
  durations, cooldowns or a shared session limit jointly constrain completion,
  follow the actual mandatory path. Compare only proven minimum elapsed time
  against a real deadline; parallel actions are not automatically sequential.
  Separate required waits from uncertain combat or player execution time.
  If the stated minimum already exceeds the deadline, expose the conflict;
  otherwise keep actual completion time and difficulty unproven.
- **Skip:** "Expected playtime is ten minutes." A duration estimate is
  not evidence of a runtime deadline.
- **Do not infer:** Pause, overtime, timer resets, scheduling
  guarantees or tick-atomic updates without supporting rules.

### Puzzle / solvability

- **Activate:** "Three switches open the only exit, and resetting a
  switch closes it." Trace required switch reachability and documented
  recovery under the given route constraints. Only source-supported
  absence of every recovery path can justify a definite softlock.
- **Skip:** "Find a hidden button" does not establish button loss,
  irreversibility or a missing route.
- **Do not infer:** Consumable keys, hints, a linear solution path
  or checkpoints not actually specified.

### Spatial / level design

- **Activate:** "Players may place blocks inside an assigned plot but
  not inside a protected lobby." Trace zone scope and documented route
  crossing. Ask about border rules only where they affect approved
  play or actionable implementation.
- **Skip:** "The lobby has a blue wall." Decorative description
  alone does not imply complex collision or permission policy.
- **Do not infer:** Minecraft-specific dimensions, blocks, physics,
  teleport commands or engine limitations from an engine-neutral PRD.

For a material spatial question, follow one source-grounded route: entry →
required interaction → exit/return, using only actual areas and transitions.
Check the highest-impact supported boundary (such as access, opposing traffic,
spawn clearance, line of sight, zone isolation or a blocked route) only when
it can affect the approved action/result. Compare the physical affordance
with the matching runtime guard and observable feedback. A drawn rectangle,
projected symmetry or named zone alone does not prove navigability, usable
capacity or safe clearance. Preserve an actionable relative layout when exact
measurements are not necessary; escalate only a missing or conflicting
material rule. Record consequences in the existing Level Design/Developer
surfaces, not a new spatial model or forced floor-plan artifact.

### Minecraft edition / version feasibility

- **Activate:** A current approved mechanic depends on a concrete
  edition/version-specific API, command, pack format, experimental setting,
  hosting constraint, device/input capability or distribution requirement.
  Trace the affected `SRC`/`REQ` and player-visible or operational outcome.
- **Skip:** An otherwise settled vanilla puzzle or ordinary layout whose
  specified behavior does not materially depend on a platform-specific
  capability. An edition label alone is not a license for a full compatibility
  audit or an extra approval request.
- **Do not infer:** Java datapack/functions run as Bedrock Script API;
  Bedrock add-on availability guarantees Education API compatibility;
  release notes for one version prove another; beta/Preview support equals
  stable availability; theoretical player slots prove server/device capacity.

Use one bounded **target → capability evidence → production consequence** pass:

1. **Target:** Recover only the relevant edition (Java, Bedrock or Education),
   exact version/build when specified, implementation surface and deployment
   assumptions (commands/datapacks, behavior/resource packs or Script API,
   single-player/dedicated hosting, managed client/device). A missing version
   remains unknown. Do not choose an edition, experimental setting or hosting
   architecture on the user's behalf. Request a decision only if different
   targets materially change the required experience or release constraints.
2. **Capability:** Check the specific required feature against
   **edition- and version-matched** official documentation, not a generic
   Minecraft tutorial, a reference map or a different repository's code.
   For Java, verify commands/data pack formats against the target release.
   For Bedrock, distinguish stable from `-beta` Script API modules,
   `manifest.json` dependencies and the experimental toggles actually needed.
   For Education, verify the particular Education release, available add-on
   features and school/device permissions instead of assuming Bedrock parity.
   Check host/server-only capabilities separately from client-side features.
3. **Evidence boundary:** Distinguish *documented for the target version*,
   *documented with an experiment or permission prerequisite*, *unverified
   for the target*, and *explicitly unsupported in that target*. An absent
   source is **UNKNOWN**, not impossibility. A documentation-supported API
   is **not** a tested implementation. Player capacity, latency, persistence,
   permissions and device/input behavior need evidence from the eventual
   target deployment; do not manufacture performance measurements.
4. **Actionable handoff:** Keep the approved player-visible rule unchanged.
   Put only grounded technical dependencies, known prerequisites and specific
   later verification needs into existing Developer/Level Design/acceptance
   prose **where applicable**. If a proven incompatibility or necessary
   experiment changes material gameplay or deployment policy, return one
   root **Proposal** to Project Requirements; do not silently approve beta
   features, replace gameplay with a workaround or declare the entire design
   impossible. Ordinary unverified implementation details become focused
   handoff checks, not automatic design blockers. Do not generate a second
   compatibility matrix, project state, stage or mechanical PASS.

**Contrast — Bedrock beta feature:** A required event is evidenced only in a
`-beta` Script API for the specified Bedrock build. Identify the module,
version and experiment dependency; if opt-in affects the approved release
constraints, request the smallest material decision rather than silently
enabling experiments. Do not claim the future world or server already works.

**Contrast — Education deployment:** An approved multiplayer class map targets
Minecraft Education on managed devices. Validate only edition-specific
features and relevant host/device restrictions. A five-player design target
is not a tested capacity; generic Bedrock Script API documentation is not
Education execution proof.

**Control — vanilla gameplay:** A single-player Java map uses ordinary
approved block interactions, with no feature-specific claim or experimental
requirement. Continue the PRD without proposing an API stack or demanding
a world file merely to certify design readiness.

Official *reference starting points*, not frozen capability assumptions:
[Minecraft Java release notes](https://www.minecraft.net/en-us/article/minecraft-java-edition-26-3),
[Bedrock Script API versioning](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/versioning?view=minecraft-bedrock-stable),
[Bedrock experimental toggles](https://learn.microsoft.com/en-us/minecraft/creator/documents/experimentalfeaturestoggle?view=minecraft-bedrock-stable),
and [Minecraft Education Add-Ons](https://education.minecraft.net/en-us/resources/minecraft_education_add_ons_collection).
Recheck the actual target version and official sources when a material
dependency is examined. These sources inform feasibility, never gameplay
authority or a runtime PASS.

### Facilitated/cohort operation

- **Activate:** "A facilitator who is normally outside the game supervises
  several independent student groups; some participants join late and a
  stuck group must be recoverable without restarting others." Trace the
  source-backed operating journey from joining to end/return. Examine who
  may start, override, rejoin and reset, plus which player/team/arena owns
  each affected state.
- **Skip:** "Two players independently visit a public building map" with
  no source-backed facilitator, attendance, shared readiness, or recovery
  contract. No classroom-specific readiness board or teacher command is
  implied.
- **Do not infer:** a standard class size, Minecraft edition, actual
  server capacity, progress restoration on reconnect, mid-round PvP
  admission policy, fixed countdown duration, teacher command syntax or
  device performance guarantee from the setting alone.

When the source motivates it, review one consequential arrival/readiness
case, one interruption/reconnect case, and one **scoped** recovery case.
Do not multiply the same root decision across Session, Multiplayer and
Time. A demand to admit everyone cannot establish technical capacity by
itself; an incomplete source sentence cannot establish a missing event
outcome. Preserve any consequential unknown for Project Requirements rather
than selecting a plausible fix or claiming a reproduced defect.

### Narrative / choice

- **Activate:** "Protecting the village sets a flag that selects the
  later ending." Link choice, flag and ending guard. A branch requiring
  an unreachable flag is a candidate design inconsistency if the
  approved choices and guards exclude every route to that state.
- **Skip:** Linear narration describing the village does not imply
  branching choice mechanics.
- **Do not infer:** Alternate endings, voiced dialogue, persistent
  reputation or extra characters.

### Cross-domain contrast — one decision, not many warnings

**Hypothetical source:** "Each arena stores its result exactly once;
disconnect resets unfinished progress but retains arena assignment."

Session + Multiplayer + Results share one material question **only when**
current evidence supports overlapping disconnect/result finalization
and that overlap can alter validity or ownership of the result.
An unspecified ordering is `UNKNOWN`, not an observed duplicate-score bug.
If an approved finalization rule already resolves ordering, report
**no material finding**.

**Wrong approach:** Invent a global scoreboard, mandate new retry logic,
assume server-side race conditions, and produce separate approvals for
every activated domain. One root decision is enough, or none if settled.

## Cross-domain consequence selection

When several capabilities are active, they do **not** run independent
free-form audits of the same rule. Use the [bounded causal walk](BEHAVIOR.md)
once and select the domains that own the affected transitions/resources.

| Shared consequence | Consult only when supported |
|---|---|
| Disconnect changes run progress and assignment | Session + Multiplayer if multiple actors/sessions exist |
| Completion records a score as timer expires | Competition + Time; add Session only if a session boundary matters |
| A required combat counter must be earned before a boss phase | Combat + Economy or Time only if the counter's acquisition or timing is source-backed |
| Resource is spent while a level resets | Economy + Session or Spatial only if those specific mechanics are described |
| Puzzle changes which routes are reachable | Puzzle + Spatial only if navigation constraints are explicit |
| A facilitator cannot enter the game to recover one stuck group | Facilitated operation + Session/Multiplayer only if recovery scope and group isolation matter |

For each cross-domain review, preserve the **same cited requirement**, actor,
trigger and outcome. Merge repeated warnings at the earliest consequential
decision. A domain may add a distinct question but cannot redefine a source
fact to match its typical design pattern.

### Player strategy and incentives (cross-domain, conditional)

When an actual objective interacts with scoring, rewards, progression,
combat recovery or competing player choices, examine one permitted strategy
that could bypass the intended objective or undermine an approved constraint.
Use the same causal walk and applicable domain owners, not a separate audit.

- Identify what the player/team is meant to achieve, what actually advances
  the result, and what alternative action the rules permit. Compare the
  reward, time, cost, exposure, eligibility and repeatability only where
  known and relevant. Distinguish spendable currency, result score and
  objective progress; equal quantities do not imply equal purpose.
- Follow the alternative through its actual guards, ownership, reset and
  resource/result effects. For a repeatable reward, show the reachable
  sequence and supported bound rather than assuming unlimited farming.
  Check an available counter or tradeoff before calling a strategy dominant.
  Compare like-for-like outcomes and conditions; a larger reward alone
  does not establish a dominant strategy or higher expected value when
  risk, success probability, effort or time is unknown.
- If a permitted path demonstrably violates an explicit requirement
  (e.g. wins without an expressly mandatory objective), return the one
  conflicting root rule to Project Requirements. If the path is permitted
  but its attractiveness, frequency or impact is uncertain, treat it as
  advisory DESIGN_RISK, not a reproduced exploit or mandatory redesign.
  Intentional safe/risky routes, defensive play and optional rewards may
  be valid design choices.
- When a material correction is needed, prefer adjusting the existing
  objective/reward/eligibility relationship before adding caps, penalties,
  anti-abuse machinery or a new mechanic. State its tradeoff and preserve
  other approved purposes. Do not silently remove a legitimate strategy
  or choose new tuning; use the existing Proposal/approval boundary.
- Skip when there is no material alternative action or incentive conflict.
  No generic player-behavior prediction, strategy enumeration or balance
  score. Actual preference, frequency, fairness, engagement and difficulty
  require relevant play evidence.

### Targeted scenario budget

Prefer one normal flow, then only the highest-impact grounded boundary,
interruption, or concurrency case. During a focused revision inspect only
scenarios touched by the changed requirement or documented dependency.
Do not enumerate possible permutations or seek 100% edge coverage without
a formal, user-approved executable model.

Prioritize: irreversible result/resource changes; mutually competing effects
on the same owner; possible dead ends in an approved journey; then observed
player-facing or production ambiguity. No material concern means no scenario
report. Use the [materiality gate's counterexample check](BEHAVIOR.md#reviewer-facing-materiality-gate)
for the most consequential supported witness; compare the normal path
and actual guard before proposing a correction. Synthetic examples illustrate
a question, not a reproduced issue.

### Negative activation cases

Apply the **Skip** and **Do not infer** counterparts above. Do not turn
a genre label or a hypothetical performance concern into evidence of
multiplayer, economy, synchronization or an actual implementation bug.

## Scenario and design criticism

A scenario may be written as Given / When / Then, but an unknown expected
outcome must remain `UNKNOWN`, not a fabricated Then. Scenario review
does not claim that a bug was reproduced.

Critique the player experience only when an intended goal is grounded:
readability, feedback, agency, pacing, challenge, fairness or navigation.
Explain the causal tradeoff and provide alternatives. A subjective preference
is a `DESIGN_RISK` at most, not an automatic blocker or change of difficulty,
time, rewards, monetization or creative intent.

### Grounded design feasibility and input accessibility

When a source-backed mechanic requires multiple simultaneous players,
special input gestures, platform-specific APIs, constrained devices,
or timed interactions, check the dependency **before approval**:
what is the intended Minecraft edition and deployment, what specific
feature/interaction is required, and what evidence supports feasibility?
An assumed player capacity, universal touch accessibility, or guaranteed
frame rate is not a feature contract.

Keep an unsupported platform assertion `UNKNOWN` until grounded in
appropriate versioned documentation; a dependent material choice
returns to Project Requirements. If a gameplay control is critical
and target players use touch or accessible input, inspect the required
gesture, timing and player feedback. Do not impose every accessibility
guideline when the project's audience and interaction do not activate it.

Reference methods only, not project facts:

- [Minecraft Education system requirements](https://edusupport.minecraft.net/hc/en-us/articles/360047556591-System-Requirements)
- [Xbox input guidance](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/107)
- [NASA requirements verification](https://www.nasa.gov/reference/system-engineering-handbook-appendix/)

## Extending the capability menu

Do not add a new domain file because a game genre is mentioned. A domain
extension is justified only by repeated project evidence of distinctive,
reusable concerns not addressed by current core or menu. Require:

- source-backed activation condition and minimum relevant facts;
- specific reasoning questions and explicit exclusions;
- shared finding/evidence behavior;
- one positive and one **negative** activation example.

Start by extending this menu and its contrasts. Split out a separate
domain reference only when repeated real projects demonstrate a
distinctive maintenance problem. No agent swarm, generic graph,
persistent state, additional approval, or per-domain machine schema.

## Method references — not project authority

- [Unity Netcode authority](https://docs.unity.cn/Packages/com.unity.netcode.gameobjects%402.13/manual/terms-concepts/authority.html):
  a useful lens for multiplayer authority, **not** a universal topology.
- [Unity economy guide](https://unity.com/how-to/what-game-economy-guide-part-1):
  defines sources/sinks and resource flows, **not** project prices.
- [inkle ink authoring guide](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md):
  illustrates conditional choice and branching/rejoining, **not**
  evidence that a given game contains narrative branches.

These references inspire analysis questions only. Current project
instructions and approved sources remain authoritative.
