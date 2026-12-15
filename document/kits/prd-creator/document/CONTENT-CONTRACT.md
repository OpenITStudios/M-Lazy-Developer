# PRD Semantic Content Contract

`work/content.md` is the canonical owner of PRD meaning. `work/render-data.json` is a strict machine projection of that meaning. Generated HTML is presentation only. For read-only AI consumption, use the [shared structured document reading convention](../../../../docs/system/skill-routing.md#structured-document-reading) and the existing requirement/role trace; do not treat a projection or HTML as independent approved intent.

This file owns **what the PRD must communicate**. Visual/page composition is owned by [DESIGN-CONTRACT.md](DESIGN-CONTRACT.md).

## Authority

Project meaning follows:

1. current explicit user instruction;
2. approved project decisions;
3. current authoritative source;
4. exact ready Project Requirements revision;
5. representation references only for structure/quality.

Every material concern must resolve as:

```text
Defined | Explicit No | Not Applicable | Blocked
```

These are reasoning outcomes, **not** new machine statuses or approval evidence:

| Outcome | Meaning |
|---|---|
| **Defined** | Approved authority settles the material behavior and its relevant actor, condition, scope and outcome; technical implementation may remain open. |
| **Explicit No** | An authoritative exclusion forbids a mechanic or behavior; do not replace it with an invented default (such as numeric score zero). |
| **Not Applicable** | The concern does not apply to the source-grounded project scope; silence or a missing decision is not evidence of inapplicability. |
| **Blocked** | A necessary unresolved decision changes player-visible behavior, result, state owner or essential implementation obligations; resolve it in Project Requirements. |

A non-material technical unknown need not block PRD Production. A material
unknown cannot be hidden as `Not Applicable` or silently approved.

## Material conservation

PRD Production may rewrite wording and choose representation inside approved surfaces. It may not delete independently actionable meaning for brevity or sample-count fidelity.

Conserve every resolved rule that changes production or observable behavior, including conditions/exceptions, timing/counts, scoring/results, fail/retry/recovery, reset/interruption, shared/local ownership, build/spatial constraints, approved technical constraints, and required player-visible/system results.

Do not reintroduce incidental as-built evidence intentionally excluded by Project Requirements unless it is an approved constraint.

## Semantic document family

**One map project produces one cohesive Game Design under one universal
content contract.** Map type, player count, arena count and gameplay
complexity determine the actual rules, not a new genre template, schema
or workflow. Game Design specifies approved intent before implementation;
it is not an existing-map guide or a test result.

### Approved responsibility-oriented organization

This is the maintainer-approved reader and authoring organization, not a
new project workflow. The [presentation contract](DESIGN-CONTRACT.md)
records the integrated page plan and remaining representation limits.

| Reader section | Organization | Primary responsibility |
|---|---|---|
| 01. Overview | Concept-first | Game Concept, Game Information and a concise Core Gameplay Loop (orientation, not a duplicate full journey). |
| 02. Gameplay Flow | Journey-first | The complete applicable player journey from entry to terminal result and next destination; player-facing rules, progression, alternatives and feedback. |
| 03. Production / A. Map Design | Area-first | Physical map construction, spatial relationships, objects, placement and boundaries. |
| 03. Production / B. Asset Design | Deliverable-first | Concrete visual and audio outputs, their coupled components, constraints, variants and reuse. |
| 03. Production / C. Game Development | System-first | Runtime behavior, configuration, state, integration, results and recovery. |

Overview, Gameplay Flow, and Production are the three top-level
responsibilities. Map Design, Asset Design, and Game Development are
the three Production domains in that reading order. Use the exact
reader-facing names above; Builder, Asset Creator and Developer identify
people or responsibilities, not peer section titles. The domains do not
impose staffing, mandatory empty sections or a sequential production
schedule. Map and asset work can be parallel where dependencies permit;
Game Development specifies integration with both, without prohibiting
earlier development work. Render only source-justified content.

- **Gameplay Flow:** derive the actual chronological journey. Preparation,
  Game Start, Active Gameplay, Game End and Results & Transition are
  conditional discovery prompts, not required stages. Keep branches,
  recurrent loops, multi-mode and level-specific differences explicit;
  do not linearize alternatives. For each actual stage, use Objective,
  Player Flow and Mechanics & Rules only when they add meaning. Consider
  actor, action, condition, response, outcome and applicable exception
  together; these are internal reasoning prompts, not mandatory fields.
  Put material player-facing values and rules here, not only in Production.
- **Map Design:** group by actual named area or shared construction
  deliverable. Within that group describe applicable Area & Layout, Build
  Requirements, Objects & Placement, and Boundaries & Access. Keep the
  local spatial need actionable, with dimensions/coordinates only where
  warranted by approved source. Distinguish fixed requirements, legitimate
  creative freedom, and materially open decisions; use existing authority
  outcomes, not new machine states.
- **Asset Design:** separate Visual Assets and Audio Assets; group
  deliverables by the actual model, interface, object, cue or resource,
  not a mandatory sequence of asset types. Preserve related components,
  known counts, states, variants, constraints, exact player text and
  existing Voice ownership. Specify new/modified/reused resources only
  when grounded; count unique outputs separately from placements and
  runtime instances. Use [the asset contract](../production-assets/CONTRACT.md).
- **Game Development:** group by actual coherent runtime system; include
  applicable System Requirements, Mechanics & Behavior, Configuration &
  Balancing, System Integration, and Reset & Recovery with that system.
  Define state owners, guards, effects, scoped parameter exceptions and
  interfaces. Distinguish approved behavior from implementation freedom.
  Do not split a consequential transition or configuration across unrelated
  tables or repeat the full gameplay policy.
- **System behavior and internal acceptance:** write direct declarative
  requirements (condition, guard, state, effect and recovery) in the owning
  Game Development requirement, result, completion or reset row. Keep
  `package.acceptance` as an internal trace of the exact approved rule text
  already stated in those rows; never write a separate reader-facing QA
  section or use Given/When/Then test-case phrasing in the PRD. The
  renderer reuses exact rendered text only, not inferred semantic equivalence
  or title similarity. Legacy unmatched obligations remain visible in the
  development table until reconciled by an author. New authoring and
  semantic review must resolve every unmatched rule in its actual owner.
  Retain the exact source, acceptance and handoff bindings; no QA evidence
  is claimed.

Use the existing representation grammar according to the reader task:
short prose for concept/rule, flow for ordered actions, branching or
recurrent paths when meaningful, lists for independent constraints,
tables for comparable attributes/configuration, grounded diagrams for
spatial relationships and exact formula/example for computed values.
Do not add visualization or new schema merely to satisfy a format
checklist. Keep each independently actionable requirement at its
primary owner; repeat only the same approved value or local interface
needed for a receiving role to act without guessing. One player-facing
decision may have several distinct production consequences.

### Existing machine compatibility

The current projection retains `overview`, `gameplay_flow`, `packages`
(with `gameplay`, `level_design`, `developer`, `acceptance`),
`global_development`, and conditional Production Assets / Voice owners.
These identifiers, REQ/SRC scopes, source/acceptance hashes, and the
existing page/anchor IDs are independent of the approved reader organization.
A gameplay package remains a semantic unit even when its role content is
read in different Production domains. Do not merge requirements or
resources across packages based on display-name similarity. Treat genuinely
shared requirements as one owner with grounded applicability and references;
distinct package conditions and live state remain distinct.

The integrated reader preserves the existing core page identities and count:
`1 + F + 3N + G` pages for `N` packages, `F` justified journey pages
(at least one) and `G` justified shared pages (possibly zero), plus applicable
Production Assets. Continue using its strict supported grammar and existing
validation; do not hand-patch HTML, invent schema fields, or label unobserved
visual output accepted. Omitted pages never permit loss of approved rules.

## Package and requirement grouping

A gameplay package is a canonical semantic unit linking gameplay, production
responsibilities and acceptance, not a forced reader-facing production chapter
or a category for every mechanic. Derive its boundary from the approved player journey,
objective, distinct outcome and real build/runtime responsibility. A level,
wave, difficulty profile, entity tier, shop, timer, checkpoint or arena
instance does not by itself justify another package.

- **Keep together:** successive states, profiles or variants of one objective
  that share the same role-owned implementation and result contract. Put
  their distinct values and exceptions in named requirement groups.
- **Separate:** independently actionable gameplay units with a distinct
  journey/objective or implementation boundary where one role set would
  obscure how the unit is built, operated or accepted. Preserve distinct
  outcomes and actual dependencies rather than forcing one package per room.
- **Shared:** place genuinely common cross-package policies in the existing
  Global Development surface; keep each package's local binding, scope and
  exception in its owning section. Repeated use is not shared live state.

Name packages by the player-facing activity or actual system responsibility,
and use stable IDs independent of display title, level count and order.
Within each role, group requirements by the same recognizable mechanic or
location, in the order the reader needs them. Align corresponding group
names across Gameplay, Level Design and Developer where they describe the
same interaction, but retain different role actions. Preserve a compact
reference to the owning rule when a reader needs shared detail.

**Boundary check:** can the reader identify the correct package, mechanic,
role and expected result from its title and first read? If splitting adds
near-duplicate role content without a distinct obligation, keep a named
group in the existing package. If merging hides a separate objective
or outcome, separate the justified unit. Do not change previously accepted
package IDs or split existing deliverables for aesthetics alone.

Illustrative only: a raid's fifteen waves with one shared victory/reset
contract may belong to one Raid package with wave/profile groups; an
independently entered challenge with its own completion and return policy
may warrant a separate package. The actual project authority decides.

## Stable semantic questions

Overview presents approved project context and main player experience together
as Game Concept. Game Information includes the supplied document type and the
existing Session Model, Target Playtime and Game Structure facts. Gameplay
Journey is a short chronological summary, not a second full flow. Retain
`document_scope`, `intended_use` and `main_systems` in canonical source and
render data for compatibility and review; material scope, audience and shared
rules must appear in their existing owning sections. Do not invent values.
Include the approved global visual/audio direction concisely in existing
Game Concept when material: theme and identity, form/detail, color and
status language, materials, lighting/atmosphere, motion/effects, UI/icon,
audio and branding direction. Do not restore a separate global direction
block. Level Design and Production Assets refine only their actual local
requirements; Developer binds required presentation to the correct state.
Keep aesthetic choices open unless approved or needed to preserve function.

Gameplay Flow owns the player-facing chronological stages; author the action,
game response and material conditions together, without inventing stage fields.
Review the whole relevant player journey: introduction, entry/lobby, tutorial,
preparation/readiness, active gameplay, transitions, results and return/replay
or end. These are discovery prompts, not mandatory stages. For each actual
stage, identify the player action, necessary guidance, feedback and next
action/destination. Derive supporting build, runtime, UI/HUD, icon, text,
effect and audio needs where applicable; do not invent a separate tutorial,
lobby or return mechanic. Check consequential alternative paths using the
existing [experience coherence review](reasoning/BEHAVIOR.md#source-activated-experience-coherence).
Gameplay Overview owns the package's objective/context, gameplay time, start,
end, fail, scoring or completion criteria, purpose and result. Keep distinct
package Player Flow actions and responses; do not repeat the full narrative.
Use existing named entries to explain rules and mechanisms clearly.

Result mode remains explicit:

```text
scored | completion_only
```

Level Design communicates spatial/build responsibility, design flow, complete build requirements, and applicable constraints.

Developer communicates runtime responsibility, lifecycle, implementation requirements, result handling, interruption/reset/reuse/handoff, and runtime invariants.

Each package acceptance item is an approved design expectation whose material
meaning must first appear in Project Requirements and substantive `content.md`.
The renderer preserves each obligation in its owning development requirement or, for unreconciled legacy input, in additional system requirements; do not write a separate QA list in the reader.
A populated list or matching SHA does not prove semantic equivalence or QA PASS.

## Source-activated map system design contract

A map **need not exist** for this design pass. The task is to
specify future gameplay coherently, not audit command blocks, prove a
working session or reverse-engineer a reference map. Significant new
gameplay policy belongs to Project Requirements for approval first.

Before splitting approved map mechanics across role sections, apply one
bounded design pass **inside PRD Production**:

```text
current SRC / REQ
→ operating context and player journey (when relevant)
→ actor + event + condition/guard + affected scope/state owner
→ player-visible outcome + interruption/recovery policy
→ actionable Gameplay / Level Design / Developer responsibilities
→ source-grounded acceptance expectation
```

This is a review order, **not** a new PRD stage, artifact, schema or engine.
For simple maps, omit mechanisms the approved source never establishes.
For multi-system maps, group related requirements under the system that
actually owns their behavior; do not repeat the same rule under every
role merely to fill space.

### Production coverage by jobdesk

Use these five existing semantic responsibilities as conditional discovery prompts,
not five peer reader sections, an asset checklist, or a new workflow. Their
mapping to the approved reader hierarchy is defined in [organization above](#approved-responsibility-oriented-organization). Start from
the new project's approved objective and journey. Check the needs each
receiving role must resolve, including supporting systems; omit irrelevant
concerns and avoid repeating complete mechanics across roles.

| Existing responsibility | Required information where applicable |
|---|---|
| Gameplay | Objective, player/team roles and capacity, player journey, mechanics and interaction rules, levels/waves/progression, time and balancing, resources and rewards, win/fail/completion, retry/recovery, required player feedback. Explain what happens, not the code. |
| Level Design | Theme/environment, functional areas and layout, relevant size/capacity, routes and access, gameplay objects and interactions, spawn/checkpoint locations, boundaries and arena separation, environmental states, signage and visual guidance. Specify relative placement and grounded design dimensions; leave absolute world coordinates to implementation unless the current project explicitly requires them. |
| Developer | Session/arena ownership, lifecycle, players/teams/roles/permissions, mechanics and guards, entity/item behavior, configuration and balancing, progression, score/results, UI/HUD data and visibility, asset activation, persistence, recovery/reset, admin controls and world/game settings. Apply the existing [Development procedure](../../../.agents/skills/prd-map-design-specification/references/development.md) for actionable object and environment specifications. State required behavior and interfaces without prescribing an unnecessary architecture, API or source-file layout. |
| Production Assets | Required creator outputs, function, visual/audio specification, relevant variants, quantities, size/duration and reuse, using the [existing asset contract](../production-assets/CONTRACT.md#reference-map-resource-coverage). Specify what must be produced, not a copy of sample files. |
| Expected Outcomes | Specific inspectable results for relevant gameplay, spatial/build, systems, balancing, UI/HUD, visual/audio, multiplayer, recovery and results. Use actual approved conditions, including consequential rejected/alternative paths; do not invent tests or report a runtime PASS. |

Overview and Gameplay Flow retain their existing orientation and journey
roles. Derive all five responsibilities from the same approved meaning.
Keep each rule at its semantic owner; include the role-local action or
interface where required by another role. If a material need is undecided,
resolve it upstream rather than silently omitting it or copying a reference.

For each consequential requirement, compare **source authority, actor, trigger,
guard, scope, effect, observable result and recovery** across its owning
roles. Distinguish player assignment, location, attempt progress, inventory
and stored result when a project makes them materially different.

### Shared policy, local state, and package responsibility

Derive the scope from current approved Project Requirements rather than the
location or title of a PRD section:

- **Global Development** states a truly common rule or invariant **once**
  when multiple packages consume it. Each package includes only its
  different player action, spatial requirement, event binding or exception.
- **Gameplay Package** owns its particular objective, local trigger,
  map layout, failure/result and reset consequences. Do not elevate a
  package-specific mechanic to a universal rule to avoid writing one
  local requirement.
- **State owner** remains separate from **rule applicability**: a policy
  may apply to every arena while the live match, timer, inventory or result
  remains owned by each arena/player independently. Distinguish reusable
  implementation/configuration and artwork from live runtime instances;
  specify actual player, team, arena, round or global ownership and the
  applicable override, including restoration at exit/reset where needed.
- **Limited sharing** is not automatic global behavior. Use only the
  approved subset of existing package IDs; do not infer another
  package's involvement from a similarly named event or section.

Preserve the optional Project Requirements `affects` scope hints, when
authoritatively grounded, through existing canonical prose and relevant
REQ-TRACE locations. Do not create a new render-data key or duplicate
the global rule in every package. The presence of a Global Development
heading is merely document structure, not source evidence that a change
affects every package. During revision, inspect the changed scope and
only genuinely dependent packages; when scope is missing or disputed,
return the material decision to Project Requirements rather than silently
choosing a global/local default.
An unresolved policy is not a default to invent: return only that decision
to Project Requirements using existing Completion / Proposal / Blocked.
Scenario examples are reasoning aids and never proof of executed gameplay.

Use the [source-activated experience coherence review](reasoning/BEHAVIOR.md#source-activated-experience-coherence)
once when its actual goal, loop, progression, challenge/pacing or feedback
trigger applies. Connect the relevant action, mechanics/feedback, role-owned
implementation and testable *design* expectation. An unstated experience goal
is not permission to invent one. Preserve the distinction between source-backed
meaning, plausible unplayed dynamics and subjective tuning. Do not add
mechanics or force review for simple settled rules with no material concern.

### Single-pass cross-role derivation

Do not write independent Gameplay Flow, Map Design, Asset Design and
Game Development drafts by reinterpreting the same brief. Start from the
**current approved material rules** and their existing REQ/SRC authority.
Use [the approved reader organization](#approved-responsibility-oriented-organization)
inside this same derivation, with current projection compatibility:

1. Recover the complete actual player journey first: follow each applicable
   entry, preparation, action, result and next destination. Record normal
   sequence, repeated loop, alternative branches and source-backed
   exceptions without turning alternatives into consecutive actions.
   A core loop in Overview or a flow beat may summarize, but cannot be
   the sole location of an independently actionable material rule.
2. For each consequential interaction, settle its actor, event, guard,
   applicability, owned state, outcome and exception once in working
   context. Retain its approved package/REQ relationship; distinguish
   a shared policy, shared resource, physical instance and live state.
3. Derive the local work below only for affected responsibilities. Group
   physical work by actual area, assets by actual deliverable (Visual /
   Audio), runtime work by actual owning system. Use a common recognizable
   name and existing identities to connect these local interfaces.
   A name match is not scope or identity proof. If two packages use the
   same location or asset, consolidate only when source establishes the
   shared owner; keep distinct conditions, placements, state and outcomes.
   In the current package-shaped projection use its supported named groups
   and grounded owner references. Do not flatten or change package IDs to
   simulate the new reader topology.
4. Read the resulting obligation from its recipient's point of view:
   can the player understand the rule, the Builder find the area and
   affordance, the Asset Creator identify a concrete output, and the
   Developer identify the required system behavior and integration?
   Keep every consequential expected result with its owning requirement,
   including rejected/alternative paths when decided. Preserve the
   existing package acceptance list/bindings during projection.
   If the source is silent on a material outcome, route only that root
   choice to Project Requirements; do not invent a technical default.

Keep this derivation temporary and within canonical authoring; it is not
a new intermediate register, separate stage or extra mandatory review.
The following table identifies the **role-local implementation consequences**:

| Owner | Include only the actionable consequence |
|---|---|
| Gameplay | What the player can do, when it starts/stops, and what feedback/result the player sees |
| Map Design (existing `level_design` owner) | The spaces, boundaries, cues and interaction placement needed to make that approved behavior possible |
| Asset Design (existing Production Assets owner, only when required) | Concrete visual/audio resources, components and states needed to communicate the approved behavior; exact Content and existing Voice rules remain at their owners |
| Game Development (existing `developer` / shared owner) | The event/guard, state/resource owner, transitions, once-only result, cleanup, interruption and recovery behavior that the rule actually requires |
| Package acceptance (internal) | Exact approved declarative behavior already stated in an owning development requirement; unresolved material decisions return to Project Requirements |

Do not force a rule into every responsibility when only one actually owns it.
Preserve the *same* quantities, state scope, timing, exclusions and result
across every relevant role; use meaningful role verbs rather than copying
the same paragraph three times. Do not fill empty Golden cards with
hypothetical mechanics, redundant notes or repeated definitions.

#### Role-specific authoring procedures

Use the applicable [Building](../../../.agents/skills/prd-map-design-specification/references/building.md) or [Development](../../../.agents/skills/prd-map-design-specification/references/development.md) reference as the canonical role procedure. Both use one approved design and produce content under this contract; neither defines separate gameplay or a parallel deliverable. Apply the Development procedure's conditional technical integration and production readiness detail to actual dependencies, performance constraints and delivery scope. Apply Building to required spatial interfaces. Preserve explicit conditions, unresolved material choices and implementation freedom using existing requirement decisions. For linked work use the following handoff check once; single-role work needs only its applicable outcome and acceptance.

#### Implementation-ready Builder/Developer handoff (source-activated)

Apply this quality pass only when an **approved material interaction** requires
both an in-world/Level Design responsibility and runtime/Developer behavior.
Keep the already-decided event, guard, actor, owner, location/area and outcome
together in working context; then place each consequence once in the existing
PRD surface. Do not require this pass for simple description-only structures,
cosmetic assets or mechanics that have just one relevant owner.

- **Gameplay / player contract:** Express what the player/operator can
  initiate, the actual starting condition, any prohibition and the visible
  response or result. Distinguish a successful action from an invalid attempt
  only when the approved rules make the distinction material.
- **Level Design / Builder:** State the required area, route, physical
  affordance, interaction location/cue, access or separation boundary and
  observable in-world state that enable the approved player action. Describe
  placement relative to approved rooms/zones when possible. Use precise
  coordinates, dimensions, blocks and spatial offsets **only when grounded
  in current project authority**; an unprovided coordinate is not permission
  to invent one or to block a design whose spatial intent is otherwise
  actionable.
- **Developer / runtime:** Identify the recognized event/trigger, eligibility
  guard, owner of affected state (player, team, arena, round or global),
  state/resource effect, visible feedback signal and relevant end, retry,
  interruption or reset effect. Separate state ownership from applicability:
  a rule shared across arenas does not mean one shared timer or inventory.
  Specify implementation-dependent commands, API versions, storage or
  scheduling strategy only when approved or necessary and supported by
  target-specific evidence; documented feasibility does not prove runtime.
- **Role boundary:** Make the interface between physical interaction and
  runtime response explicit in ordinary prose: which player action at which
  approved location can trigger which guarded effect, and which physical
  cue/route changes as a result. Do not repeat the entire gameplay policy
  under both roles or make either role responsible for the other's work.
- **Asset Creator (only when needed):** Reference the actual resource and gameplay moment; put its production brief or exact UI text in [Production Assets](../production-assets/CONTRACT.md). Keep placement with Builder and triggering/cleanup with Developer. A visual asset is not a substitute for a runtime rule.
- **Package acceptance:** For each consequential settled behavior, capture
  an observable starting condition, user/operator event and expected
  player-visible plus state outcome in existing package acceptance. Include
  a failure/retry/reset or cross-arena boundary only where current authority
  establishes an expected result. An undecided `Then` goes back to
  **Project Requirements**, not into a guessed implementation or PASS.

**Handoff sanity check (reasoning only):** Identify the independently
actionable deliverable and required inputs for each applicable role. Compare
the same approved interaction name or resource identity, affected scope,
physical location/affordance, recognized event/guard, resulting state and
observable cue/outcome across applicable sections. A Builder placement must
make the approved Developer trigger possible; the Developer response must
select/update the cue and owned state that Gameplay promises. For reset or
reuse, preserve the actual shared resource versus independent instance
boundary. Resolve disagreement at the first wrong canonical owner, not by
inventing a role-local policy. Do not create a second task list or impose
staff sequencing beyond actual dependencies. From the same approved `SRC`/`REQ`, can the Builder
identify the space/cue and the Developer identify the trigger, state owner
and response **without choosing new gameplay policy**? For actual required
assets, reconcile unique deliverables, placements and state-to-resource
selection using the [asset handoff owner](../production-assets/CONTRACT.md#actionable-resource-handoff).
For the same approved interaction, can QA identify the expected state and
visible outcome, including any source-backed isolation or negative boundary?
Do not make an unspecified artistic or technical choice into a blocker.

When one mechanic has multiple player-facing cues or derived values, preserve
which state/value each cue represents and the separate guard that authorizes
the actual action, reward, or completion. A visual balance, full progress
display, appear animation, warning, or ready label is not automatically the
authoritative result or eligibility predicate. Describe material differences
in the existing Gameplay, Developer and applicable Build/Asset requirements:
what each cue communicates, the source-backed state or value it consumes,
when it changes, and the actual eligibility condition. In existing Expected
Outcomes, include the consequential boundary where a cue is present but
the action or completion remains unavailable, if approved meaning establishes
that distinction. Do not invent extra cues or duplicate every state in all
roles. Use the existing asset coverage guidance for required resources.
If not, repair a missing representation in `work/content.md`; if the
authoritative outcome or boundary is itself missing and materially changes
play, return only that decision upstream. An API/device/performance unknown
that does not change approved gameplay remains a specific later
implementation check, not an automatic material blocker.

**Illustrative contrast, not a project default:** "Place a puzzle trigger"
and "handle puzzle logic" lack the link between a player interaction,
its approved guard, its visible cue and its state effect. A correct
specification assigns only the *source-backed* spatial affordance to Level
Design and the corresponding guarded state transition to Developer, with
the same player-visible outcome in Gameplay/acceptance. Do not add a timer,
score, teleport, HUD, exact coordinate or new asset merely to seem precise.

This is an in-place authoring/review standard, **not** another workflow,
canonical register, schema, renderer field, automatic QA gate or role-specific
PRD copy. Existing `content.md`, `render-data.json`, `PRD-TRACE`, package
acceptance and Handoff validation remain the sole approved chain.

For maintainable implementation of *source-backed* mechanics, describe
adjustable values (such as approved durations, capacities or objective
attributes) under one accountable Developer or applicable Global Development
owner, rather than requiring builders and developers to copy the same value
through multiple independent instructions. Keep per-player, per-team and
per-arena live state separated wherever the approved rules distinguish
them. Identify the affected event/guard, owned state, player-visible
consequence and acceptance expectation when a material rule changes; use
only genuinely relevant dependencies, not a default whole-map rewrite.
The optional `design-check --impact-event` report can nominate model-level
dependency review, but it cannot identify actual code modules or authorize
a new configuration file, manager, framework, API or gameplay decision.

Finish the canonical `work/content.md` meaning **before** making the strict
`work/render-data.json` projection. Projection and presentation must not
re-extract the brief, invent missing rules, choose alternative decisions,
or rewrite accepted semantics. On a later approved revision, update only
the changed meaning and its evidenced dependents; an unknown dependency
must be reviewed, not silently declared unaffected.

### Terminal outcomes in the existing PRD vocabulary

For source-backed scored or completion-only results, derive the outcome
once from [terminal-event reasoning](reasoning/BEHAVIOR.md#source-activated-terminal-event-and-result-cardinality-review);
do not run a separate scoring-policy design pass in each role.

- **Gameplay:** the approved `end_condition`,
  `blocked_or_fail_condition`, result mode and visible outcome
  distinguish valid success, expiry, failure and interruption.
- **Developer:** use the existing `scoring` **or**
  `completion_data` branch, including `duplicate_prevention` and
  `final_result_relationship`, to state the approved result owner,
  eligible record, cardinality and relation to cleanup/replay. For
  scored maps, align actual no-score conditions with the approved
  terminal rules. Include timer start/stop only when timing is approved
  as part of the gameplay or recorded result.
- **Acceptance:** capture a normal result and a competing terminal
  or repeated-event boundary only when relevant and its expected
  outcome is decided. Do not transform an unresolved priority into
  a fabricated Given/When/Then assertion.

**Source-activated result details, one PRD contract:** Producing a numeric
score does not imply a countdown, stopwatch, time limit, or time-based score.
Use `developer.scoring.timer_start` and `timer_stop` together only when the
approved project actually uses timing, and preserve that timing's approved
guards, owner and outcome. For scored and completion-only results,
`telemetry_export` is included only when the source establishes an export
or explicit no-export constraint worth communicating. Do not write placeholder
"No timer" or "Not applicable" rows just to satisfy a Golden example.
Omitting an optional field is not proof that the project has explicitly
forbidden that behavior; material exclusions still belong in approved
Project Requirements and canonical PRD content.

**At-most-one is not exactly-one, and neither defines event precedence.**
A completion-only result is not a numeric `0` score. Keep recorded
results separate from temporary round state, and do not imply that
reset discards accepted history unless the project authority says so.
When the missing outcome changes player-visible meaning, return the
single root decision to Project Requirements before PRD Handoff.
No new result schema, locking mechanism or second validation engine
is authorized by this contract.

### Result feedback, exit, and next destination

When a current approved project has a post-result handoff, carry its
meaning **across existing PRD surfaces** instead of stopping at
"record the score" or inventing a universal return-to-lobby mechanic.

| Existing surface | Required consequence when source-backed |
|---|---|
| Gameplay end/result and `player_flow` | Distinguish who sees which success/fail/completion acknowledgement and what action or approved trigger follows it |
| `gameplay_flow` final beat and `next_destination` | Communicate the approved next destination or explicit journey end in the existing final beat when material; retain the source field for review without a separate Transition panel; do not invent an alternate lobby or package transition |
| Level Design flow/requirements | Provide the route, exit, signposting or interaction needed for the approved return; avoid claiming teleport is always required |
| Developer flow, result branch and reset | Specify when result finalization is eligible, what player-facing display is issued, which state is preserved/cleared, and when another start becomes allowed |
| Package acceptance | Describe the observable result-to-destination behavior and state effect for the applicable outcome only when the expected Then is approved |

Distinguish **result recorded**, **feedback delivered**, **location or
assignment changed**, **cleanup complete**, and **next attempt eligible**.
These may be different events; do not silently equate or reorder them.
The correct terminal destination might be another package, a physical
exit, a lobby, replay, or the end of the experience, depending on
approved authority. If a failed or interrupted return can materially
strand players or corrupt accepted results, return the missing recovery
decision to Project Requirements rather than fabricating a fallback.
When two arenas operate independently, one arena's completed handoff
must not affect another's result or state unless explicitly approved.

Review the
[source-activated post-result chain](reasoning/BEHAVIOR.md#source-activated-post-result-delivery-and-return)
once for the affected outcome. Keep the result mode and existing
`duplicate_prevention`, `final_result_relationship`,
`player_facing_display`, `handoff_result` (completion-only),
`developer.reset`, and `reset_result` coherent; no new field or
repeated global rule is needed.

## Facilitated-session design placement (conditional)

When current, approved Project Requirements include teacher/facilitator-led
or other operated-session constraints, place that meaning in the existing
PRD surfaces without creating a fourth mandatory gameplay role:

- **Overview:** approved audience/operator context, realistic usable
  session time, participant/capacity assumptions, and device constraints;
- **Gameplay Flow:** entry and late arrival, lobby/team or independent
  session assignment, ready/start, play, interruption/recovery, end,
  return/replay, only where required by the actual project;
- **Gameplay:** player-visible team, start, fail/finish and result
  behavior, including relevant late joins and early finishers;
- **Level Design:** readable capacity/ready feedback, accessible input,
  wayfinding, hint/respawn placement, and safe return routes;
- **Developer:** capacity and state ownership; separate team, position
  and progress policies; start guards and authorized overrides; scoped
  arena/group resets; runtime/performance acceptance constraints.

For any material cross-role rule, keep the *same approved trigger, actor,
scope and outcome* while giving each role actionable responsibilities.
Distinguish source-stated requirements from design proposals and unresolved
decisions. No map-specific counts, teacher commands, progression restoration,
UI widget, or device benchmark may be invented merely to fill a Golden slot.
Apply no classroom defaults when the current source does not activate this
context. New Production Assets or Voice requirements remain conditional.

## Behavioral conservation

For complex or revised gameplay, use [Behavioral Working Model](reasoning/BEHAVIOR.md)
and applicable [domain concerns](reasoning/CAPABILITIES.md) to check whether
approved conditions, events, effects, state/resource ownership and outcomes
are represented consistently across Gameplay, Level Design and Developer.

The working model is a temporary semantic interpretation, never additional
canonical content or render-data fields. Scenario questions, critique and
unsupported assumptions cannot be converted into project decisions in the
PRD. Missing authoritative decisions return to Project Requirements; missing
representation of approved meaning is repaired in `work/content.md`.
Different wording alone is not a contradiction.

When an existing map is explicitly selected as a reference, apply the
[coverage-only reference boundary](../intake/SOURCE-INTAKE.md#coverage-only-map-references)
and reuse [Shared Map Analysis](../../../../docs/analysis/README.md#shared-map-analysis)
where applicable. Generalize observed interactions, system dependencies,
feedback, recovery and production needs into questions for the five existing
responsibilities. Answers must come from the current project's authority;
do not copy sample coordinates, values, mechanics, code or actual assets
into design or preview content without specific authorized applicability.
A new map does not need an existing world or reference analysis.

Within the existing semantic review, reconcile both directions: from every
material approved rule to its actionable owning content, and from the content
back to the supporting approved requirement. Check non-sequential and concurrent
mechanics as independent rules, including consequential interactions between
them; do not force them into Player Flow. Use the existing role and group
surfaces. Include the necessary production resources and their interfaces via
the [Production Assets coverage guidance](../production-assets/CONTRACT.md#reference-map-resource-coverage).
Report missing authoritative decisions, missing source evidence, omitted
approved content and representation limitations distinctly. Reuse the existing
Handoff review; no extra deliverable, schema, stage, or automated semantic PASS.

When a source activates lifecycle or recovery behavior, apply the
[source-activated lifecycle reconciliation](reasoning/BEHAVIOR.md#source-activated-lifecycle-and-state-ownership-reconciliation)
once from entry/start through result and the relevant reset/re-entry
boundary. Preserve each event's approved guard and state owner; especially
keep disconnect distinct from explicit leave, an active attempt distinct
from arena assignment, and a finalized result distinct from temporary
round state. Place the player-visible outcome in Gameplay, necessary
spatial feedback in Level Design, and owned effects/cleanup in Developer.
Do not duplicate a global rule across every package or invent a mandatory
timer, replay, reconnect or persistent-score system. Where the authoritative
Then is genuinely missing, return only that material choice upstream.

## Requirement location trace — optional, explicit, reviewable

A material requirement may be located in canonical content with a standalone comment
immediately before the relevant substantive paragraph:

```markdown
## Developer — Session Recovery

<!-- PRD-TRACE: REQ-014 -->
A disconnect ends the running session and resets the assigned arena.
```

The marker points to the current `REQ-014` entry in `state/requirement-register.yaml`. It is not visible in the Golden PRD core; it travels with canonical `content.md` and therefore changes `canonical_content_sha256` when edited. Never attach a marker to a heading or empty prose to inflate coverage. A requirement may legitimately appear in multiple role sections; use a marker before each relevant substantive statement.

The existing read-only trace audit compares explicit marker IDs with the current register, reports exact line locations and missing/unknown IDs, and prepares Gameplay–Level Design–Developer comparisons. Once any marker is used, all current material REQ entries must be located or mechanical validation fails. Legacy projects with no markers remain mechanically compatible but are reported as `unreviewed`.

**Location is not semantic proof.** `mapped_unverified` never establishes source fidelity, material conservation, correct scoring/reset behavior, or human approval. The read-only trace may show a bounded multi-line `claim_text` and `claim_end_line` beside its source passage to preserve wrapped conditions and exceptions for review. Where `claim_truncated` is true, inspect the full original paragraph. Continue integrated semantic review and exact-byte PRD Handoff acceptance.

## Targeted revision — explicit prior requirement snapshot

For an approved register change whose prior snapshot is available and whose
impact needs comparison, use read-only `tools/prd.py revision` with that exact
**previous** register and the current project package. The comparison returns
added, removed, modified and unchanged REQ identities,
exact before/after values of changed fields (including absent values), known `work/content.md` heading paths and claim spans, orphaned marker locations and current
Project Requirements / render-data SHA binding status.

For a direct, bounded revision, first recover the actual current canonical
rule and the user's authorized replacement. If both settle the affected
scope, a separate historical snapshot or revision command is not required
to edit it. When an exact comparison is useful, retain the real pre-edit
register before changing it; do not fabricate a baseline from chat,
rendered HTML or reconstructed prose. Without the prior snapshot, an
exact historical delta remains unproven. If missing inherited rules or
uncertain authority prevent a material decision, stop only the dependent
scope. Apply the same approval, trace and freshness gates either way.

A current trace marker is **only a location**, not proof of semantic correctness
or a guarantee that downstream dependencies are unaffected. When no valid mapping
exists, return `scope_unknown` rather than guessing which PRD paragraphs are safe
to keep or rewrite. Register formatting-only changes still invalidate exact-byte
bindings, but do not automatically require semantic content rewriting.

Separate revision work by the *actual change*: when only YAML bytes change,
preserve the canonical gameplay prose and reconcile the exact SHA/acceptance
bindings; when only evidence, provenance, declared approval or impact priority
changes, review the current source/decision authority **before** changing
content, and rewrite gameplay only if its approved meaning truly changed.
When a material rule changes, review its known locations plus directly
dependent Gameplay, Level Design, Developer, acceptance and applicable asset/
Voice consequences once. A newly added or removed REQ still requires
review of its owner and dependent meaning; absence of a marker does
not authorize a whole-document rewrite or imply safety. Distinguish
removal of an identity (deduplication, split, merge or replacement) from
an explicit removal of gameplay. Retain any rule still required by
current authority; update its valid trace identity rather than deleting
the surviving meaning. Preserve explicit exclusions and remove obsolete
active claims only where current authority supersedes them.

The existing read-only revision report labels each changed requirement's
`review_focus` without writing content. For a material shared/global
change, inspect its `cross_package_review`: existing `package:<id>`
Owner ID hints can narrow review, while an explicitly shared/global rule
without narrower IDs may nominate all currently projected packages.
The report also includes package IDs found in mapped heading paths, including
removed-REQ claims and locations outside declared applicability. Inspect these
as possible stale representations, not as authority to expand the rule.
Candidates are **review navigation, never proof** that a package depends
on the rule. The Render Data package roster may be stale, and absent
hints do not prove independence. Trace the actual event, guard, scope,
state owner and downstream result before changing another package.
For a changed quantity, name its actual mechanic/parameter, unit, profile,
owner, triggering condition and baseline/exception. Compare the old and new
value with the same rule's summary, table/group, result model, notes, acceptance
and applicable shared policy. Equal numbers can refer to distinct mechanics;
different values can be correct for different profiles. Do not globally
replace a number or term, and do not treat textual equality as proof of
meaning. Keep unchanged values and legitimate implementation freedom.
Preserve unchanged REQs and already correct role sections; do not use
a stale acceptance hash to approve changed rules automatically.

For production efficiency, patch only affected resolved semantic values
in the existing strict `work/render-data.json` vocabulary after
`content.md` is reconciled; preserve unaffected packages, stable IDs,
scoring/completion distinctions and accepted English meaning. A byte-only
requirement-register change needs only a refresh of its approved
requirement SHA binding if content and its SHA binding are still current.
Source metadata changes require authority review first, not automatic
gameplay rewriting. The `revision` report's `projection_action`
is guidance, never permission for auto-approval or silent source edits.
After a valid projection update, generate the complete derived bundle once
using atomic HTML delivery and obtain fresh acceptance when invalidated.
Do not hand-edit generated HTML to save effort.
When existing downstream Voice is present, distinguish invalidated source
bindings from changed communication or acting intent; use the
[Voice Delivery revision guidance](../voice/VALIDATION.md#revision-and-reuse)
rather than rewriting unaffected scripts or claiming stale acceptance.

Do not persist a second REQ registry, auto-rewrite canonical PRD source, delete
removed requirements' prose without review, or infer a previous approved snapshot
from generated HTML. Reconcile existing Project Requirements authority and accepted
content before re-rendering and renewing PRD Handoff.

## Adaptive cardinality

Use the smallest justified journey/global/page cardinality preserving all material distinctions. `journey-begins` is optional. Use `global_development: []` when no actual shared behavior exists. A retained global category must have substantive flow, requirements or notes, though individual subsections may be empty. Do not invent filler, imply global ownership, or merge independent rules to compress a document.

## Strict projection boundary

Glossary terms belong to their existing visible owner: introductory journey
terms in the introductory flow, package terms in the package (reused by its
journey and role pages), and shared terms in Global Development. Do not put
unique definitions in package-specific flow terms: the package glossary is
the visible owner. An exact mirrored record remains compatible; reconcile
any conflicting definition at its canonical content owner. The reserved
interactive glossary phase IDs `flow` and `system` are not package IDs. Do not use `global-shared` or `journey-journey-begins` as package IDs; they collide with reserved Production Assets pages. Within one glossary phase, every English label/alias must resolve to one term identity; resolve ambiguous aliases at their canonical meaning owner.


```text
Project Requirements revision
+ content.md bytes
→ strict render-data vocabulary
→ deterministic renderer
```

The projection must bind `canonical_content_sha256`, use only `shared/render_schema.py` fields, carry resolved result mode explicitly, preserve stable IDs, and preserve numbers, quantities, dimensions, negations, and stable IDs in the English output.

The renderer must not recover historical aliases, infer missing semantic meaning, create scoring/completion meaning, or copy Golden sample facts.

If canonical meaning is incomplete, return the affected slice to **Project Requirements**. If meaning is complete but cannot fit the approved presentation grammar, the design/projection layer is the first wrong owner.

## Writing

Write for the reader's next task, not for the generator. Use plain,
direct English and concrete verbs. Name the actor, action, object, condition
and observable result where material. Prefer an explicit subject to a vague
pronoun when ownership matters. Keep mandatory, permitted and optional
behavior distinct; do not soften a requirement or turn permission into
obligation. Use one term for the same entity, state, location or result;
preserve distinct concepts rather than treating them as synonyms. Define
unfamiliar terms once in the existing glossary. Avoid generator narration,
unbounded "as needed", needless synonyms and invented precision.

### Use the existing Golden components well

Preserve the approved visual design, labels, page order and table columns.
Choose the simplest existing representation that communicates the meaning:

| Existing surface | Reader's question | Content discipline |
|---|---|---|
| Overview / Game Concept | What is this game and why play it? | Lead with the objective and experience; state actual session constraints in the existing facts. Do not retell every step. |
| Gameplay Flow / Player Flow | What happens next? | Title each meaningful action or transition; describe the action and resulting change. Separate conditional paths where they differ; do not turn alternatives into sequential steps. |
| Gameplay Information | When may I play, win, fail or receive a result? | State each condition beside its effect. Distinguish denied entry/action from ending an active attempt. Use the existing Fail Condition row without renaming it. |
| Level Design / Build Requirements | What must be built, where, and for what purpose? | Name the object/area, approved size, actionable spatial/visual requirement and gameplay function in their existing columns. |
| Developer / Development Requirements | What must happen, under which conditions? | Group by actual mechanic; use Setup for its recognizable name, Details for trigger/guard, behavior, configuration and interruption when applicable, and Gameplay Function/Result for the observable consequence. Use existing list cells or technical tables for dense rules; no mandatory labels or guessed values. |
| Scoring / Completion / Reset | What is counted, retained or cleared? | Preserve the unit, owner, eligibility, result and applicable exception together; keep actual result modes distinct. |
| Notes / Terms Used | What extra context affects this task? | Put object-/mechanic-specific exceptions and configuration beside their owning rule at authoring time. Retain genuinely cross-cutting notes and needed definitions; never drop or automatically assign old notes by text similarity. |
| Global Development | Which actual systems apply to multiple packages? | Use source-backed system names in existing requirement group headings. State applicability once, retain stable category navigation, and explain only local exceptions within the affected package. |
| Internal acceptance trace | Is every consequential rule retained? | Reuse exact approved behavior already present in an owning requirement. QA can derive test cases separately; do not present scenarios in the Game Design reader. |

### Information economy

Order the existing content around the reader's task: understand the
objective, follow the actual gameplay sequence, locate the implementation
rule, then identify the expected outcome. These are reading priorities,
not new pages or workflow stages. Within an owning group, put the rule
before supporting detail. State its applicable scope, then its normal
behavior, followed by material conditions and exceptions beside that rule.
Keep related prerequisites and effects together. Use chronological order
only for actual sequences; show alternatives as alternatives, not steps.
Do not force every group into the same number of paragraphs or rows.

Give each material rule a primary semantic owner. Summaries orient; flow
explains sequence; requirement rows specify production; acceptance states
observable outcomes. A repeated value is useful when a receiving role needs
it to act independently, but must match the same approved rule. Avoid
restating the full brief under each role.

Frontload the decisive fact. Name groups by the actual mechanic/location,
not "General", "Note 1" or "System Setup". Inside a requirement group, make
one row an independently actionable setup/object or a coherent rule with
the same owner. Use the existing list-cell form for separate conditions
or constraints within that row. Do not split a single state transition
across unrelated rows, combine distinct owners into one instruction, or
repeat the same sentence in both Details and Result. Keep material numbers,
units, guards, exclusions, exceptions and their timing reference visible.
Use short prose for one rule and lists for multiple parallel conditions.
Break compound instructions at independent actions or conditions, not
between a guard and its effect. A shared table heading can state the
common unit or scope; name an exception explicitly rather than requiring
the reader to calculate or discover it from a distant note. Keep timing
values beside the event that starts their measurement. Use an existing
technical table or filter when comparison across actual configurations
is the task; do not hide a necessary gameplay guard in a closed panel.
No arbitrary row or word cap; preserve complexity that the game requires.

**Synthetic writing example (not a project rule or extra table schema):**

| Setup | Development Requirements | Gameplay Function |
|---|---|---|
| Capture | Before guardian defeat: deny capture. After defeat: permit capture if the zone is clear. While an enemy occupies the zone: pause progress without resetting it. | On successful capture, complete the current objective. |

These are example entries for the existing Developer columns (the existing
number column remains). Do not replace "pause" with "reset", omit the clear-zone
guard, or repeat the whole rule in the Result cell just to fill space. If the
source leaves pause versus reset undecided, return that decision upstream.
For a one-sentence settled rule, do not force a multi-condition list.

Use an existing role/section plus the actual mechanic/group title to point
to shared detail. A reference is useful only if its destination exists
and contains the applicable scope and exact rule. Keep the receiving
role's immediate action, condition and outcome locally understandable;
do not make the reader chase references just to reconstruct one rule.
Do not add fake links, nested arbitrary tables, new component types,
reader modes or a separate presentation schema.

### Representation follows the reader's task

Choose representation before writing the projection. Use the smallest approved
surface that makes the required action or comparison obvious.

| Information shape | Preferred representation within the current grammar |
| --- | --- |
| One settled rule or purpose | Short direct prose |
| Ordered steps or transitions | Existing flow or sequence, with trigger and result |
| Independent conditions or exceptions | Named requirement group and compact list cells |
| Comparable quantities or configurations | Existing requirement rows, or the approved optional technical tables for dense comparisons, with consistent labels, units and scope |
| Computed value | Exact formula, variable meanings, rounding boundary and one useful worked example |
| Spatial relationship or route | Named zones and explicit orientation; use optional waypoint layouts for approved XYZ points and ordered routes |

When the approved grammar cannot express a material comparison, spatial
relationship or data hierarchy without forcing the reader to reconstruct it
from scattered prose, identify the exact representation gap for Development.
Do not silently omit the data, flatten distinct dimensions into ambiguous
labels, inject arbitrary HTML, or introduce a project-specific template.
Keep essential conditions and outcomes visible; supporting detail belongs
with the owning group. A summary or diagram cannot replace exact source-backed
implementation values. Avoid visual components for simple rules.

### Reader-first clarity and ambiguity gate

Before projecting, use one consequential normal journey and its relevant
boundary cases in the existing semantic review. Read only the candidate
PRD first; do not fill gaps from remembered source material.

- **New reader:** identify the player, objective, core sequence, relevant
  restriction and result from Overview/Gameplay Flow.
- **Builder:** find the actual area or structure in Map Design and
  reconstruct the space, route, interaction affordance and visible cue.
- **Asset Creator (when required):** identify each actionable Visual/Audio
  deliverable, required components, states, reuse or independent outputs
  and relevant role interface. A reference must resolve to the actual
  shared resource, not simply a matching label.
- **Developer:** find the owning Game Development system and reconstruct
  trigger, guard, state owner, effect, result, integration and relevant
  recovery/reset.
- **QA (when applicable):** locate the observable acceptance for the
  same approved interaction and its material normal/negative boundary.
  Use the current package acceptance binding; no measured implementation
  result follows from a design expectation.

Use the current valid projection while the new reader layout is pending.
A package-shaped page alone is not a semantic defect; losing a role-local
constraint, scope, branch, actual deliverable or approved outcome is.

Then compare these reconstructed obligations with the current approved source.
Could two reasonable readers implement materially different player-visible
behavior, quantities, state ownership, ordering or results? If source decides,
correct the missing, conflicting or poorly placed information in content.md.
If source does not decide, return only the material root choice to Project
Requirements. If only implementation technique differs, retain that freedom.

Treat findability as material when it prevents an actionable obligation from
being reconstructed. Do not count correctly located text as communicated
when it omits a condition or result. Remove repeated prose only after
conserving necessary role-local facts. Compare the proposed shorter wording with its source: preserve actor,
eligibility, negation, quantities, units, reference event, exceptions,
state ownership and result wherever material. In particular, "after
completion" and "after start" are not interchangeable, and "pause",
"reset" and "stop" describe different effects. Use a source-backed
boundary example when two readings would produce different behavior.
A short correct PRD is preferable to a long correct PRD only when
both provide the same necessary information.
This is the existing bounded semantic pass, not a new gate, document,
scorecard, automated semantic PASS or approval round.

### Quantitative and spatial handoff (when required)

Apply only to source-backed configurations that vary by level, team size, wave,
area or arena. Preserve the approved baseline and explicit exceptions; do not
copy sample values into another project. For dependent values, apply
[quantitative consistency](reasoning/CAPABILITIES.md#quantitative-consistency-cross-domain-conditional)
within the existing applicable domain.

- Show the original quantity, adjustment factor, rounding scope and rule,
  resulting allocation and applicable exceptions together. If equal score
  ceilings are required, show the actual eligible post-rounding quantities,
  award calculation, unaffected components and final maximum. Retain exact
  calculation internally and round only at the approved boundary. Distinguish
  score from spendable rewards, maximum possible from earned score, and kills
  from non-kill resolution. Preserve approved shop prices and economy rules;
  do not transfer scaling between unrelated mechanics.
- Reconcile total → profile → level → wave/area → type → individual record,
  where applicable. Preserve first appearances and approved distributions.
  For staged spawning, specify activation/trigger, per-front composition,
  ordered groups, simultaneous or delayed starts, timing reference, and
  completion/repair/retry behavior when decided. A variable combat duration
  is not a fixed wave schedule.
- For actual spatial handoff, distinguish template coordinates, saved-region
  origin, physical marker position, anchor, gameplay destination and entity
  feet/floor convention. State axes, orientation, inclusive/exclusive bounds,
  translation/rotation and exceptions; keep actual measurements distinct from
  projected symmetry. A display grouping must retain directional identity
  and constituent technical zones. Never infer safe spawn clearance or line
  of sight from a rectangle alone.
- Keep asset extraction/loading and runtime entity spawning separate when
  the approved ownership requires it. Excluding movable entities does not
  imply discarding required block-entity metadata. Preserve the existing
  technical owner and reference it rather than repeating its entire dataset.
- Keep exact coordinates, identifiers, and per-instance records in the
  approved implementation surface, not scattered through reader prose.
  Derive summary counts and graphics from the same canonical data when the
  existing projection supports it; do not introduce a second schema or
  alternate template. If the current grammar cannot represent a required
  detail, identify that gap rather than silently omitting it.

### Close configuration coverage before handoff (when required)

For a source-backed matrix or spatial configuration, identify its actual
dimensions and valid combinations from approved sources, not from a generic
checklist. For each independently required configuration, confirm that a
reader can resolve the exact value or the approved derivation, including
exceptions. Check applicable session capacity, time, progression, entity
attributes and spawn distribution, equipment, economy, scoring, scaling and
recovery configuration. A shared baseline plus an explicit transform is sufficient only
when it resolves every applicable instance. Distinguish inactive,
not applicable, unknown and intentionally zero values; never treat missing
entries as zero or assume an unspecified route is assigned.

Check complete configuration coverage separately from the representative
journey/scenario review: a readable example does not establish that other
levels, profiles, waves, fronts or instances are specified. Where a matrix
exists, reconcile its dimensions, declared totals, actual records and derived
summaries in the same review. Inspect the earliest transition, a changed
configuration and any exceptional boundary; do not infer complete coverage
from those samples alone. Use exact data or a complete rule to establish it.
Keep missing source decisions separate from missing representation of already
approved facts.

Synthetic example: three instances share a documented origin and two use
distinct translations. If the PRD shows only the first origin and says
"repeat for the others", the spatial handoff is incomplete. If it states each
translation, orientation and the applicable exceptions, repeating every
derived point is unnecessary. This does not establish physical clearance or
runtime correctness.

## PRD Production completion

PRD Production completes only when:

- Project Requirements remain bound to current requirement and source inventory bytes;
- `content.md` satisfies this contract;
- `render-data.json` binds current content and requirement bytes;
- no material project decision was silently introduced;
- semantic cardinality is conserved;
- deterministic rendering succeeds;
- no unresolved placeholder remains.

**PRD Handoff**, not renderer success, decides accepted production readiness.
