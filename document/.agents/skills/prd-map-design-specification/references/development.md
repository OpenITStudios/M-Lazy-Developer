# Game Development

Conditional SubSkill of [Map Design Specification](../SKILL.md). Use for system-first Minecraft runtime specification, not source changes to the toolkit or actual map implementation. Existing Developer and Global Development data owners remain unchanged.


Both roles use the same approved requirements and player journey. Do not independently approve gameplay or impose implementation choices. These are authoring procedures, not new stages, files or runtime work.

**System-first authoring** (when a mechanic needs runtime behavior):

1. Recover the approved player/operator action, guard, effect, relevant
   quantities and expected outcome. Distinguish rule applicability from the
   actual state owner; do not choose an API or architecture by default.
2. Specify the normal transition and only applicable invalid-action, terminal,
   retry, interruption or reset behavior. Preserve ordering, exclusivity,
   exactly-once and isolation constraints where approved. Use [conditional behavioral reasoning](../../../../kits/prd-creator/document/reasoning/BEHAVIOR.md#entry-and-authority) for real interactions, not a universal state machine.
3. Keep adjustable approved values with their accountable owner; distinguish
   shared configuration from per-player/team/arena/session state. Preserve
   source-backed scaling, exceptions and timing reference. Implementation
   choices that do not alter approved behavior remain the Developer's freedom.
4. Group by the actual coherent runtime system and keep its applicable
   requirements, behavior, configuration, interfaces and recovery together.
   Use existing named Developer/shared groups; preserve package identity
   and only reference genuinely shared rules with grounded applicability.
   Do not merge same-named mechanics or state by display title. A local
   override must remain beside its actual system/instance. State the
   recognized event/guard, affected state/resource, result/feedback and
   applicable recovery. Reference the actual named Map Design affordance
   and Asset Design output where used; record only necessary runtime
   binding/activation, not duplicated production briefs. Where a material
   feature depends on the target edition/version, use the existing
   [feasibility procedure](../../../../kits/prd-creator/document/reasoning/CAPABILITIES.md#minecraft-edition--version-feasibility).
   An unverified implementation detail is not proof of a defect. Return
   genuine material gameplay conflicts to Project Requirements; do not invent
   code, storage, scheduler, APIs or measured performance.

### Technical integration (conditional)

Use the [existing lifecycle and state ownership reconciliation](../../../../kits/prd-creator/document/reasoning/BEHAVIOR.md#source-activated-lifecycle-and-state-ownership-reconciliation)
for relevant state, trigger, timing, rejection and reset detail. In existing
Developer groups or technical tables, identify each consequential data
value or resource, its owner and scope, initialization, authorized update,
consumers, lifetime, persistence and recovery when applicable. Distinguish
authoritative state from derived displays and shared configuration.
Do not require storage schema, data field names or persistence for a
temporary value unless the approved design actually depends on them.

For a material dependency between mechanics, state the producing system,
trigger or required input, guard, effect/output, receiving system, applicable
ordering, and response if its prerequisite is absent or an action is
rejected. Reuse the same named interaction/resource across roles. For example,
a purchase's balance change and item delivery must satisfy the approved
transaction outcome; UI feedback must reflect that outcome, not imply
success before the transaction completes. Specify behavior and ownership,
not an unnecessary API or architectural decomposition. Use compact comparison
tables or an existing flow only when needed to resolve the integration;
a simple independent mechanic needs no dependency table.

### Conditional implementation detail

For actual entity and item requirements, use named groups or existing
technical tables where comparison is useful. Identify the subject and
gameplay role, native/reused/custom distinction, applicable attributes
(health, damage, speed, resistance, durability or effects), equipment,
targeting/movement/interaction, abilities and their trigger/guard,
cooldown, area, state, and applicable spawn/despawn/respawn or item
acquisition, consumption, drop, removal and reset. Distinguish required
variants and link the same named asset brief and observable feedback.
Do not force combat attributes onto decorative or non-combat objects,
or invent an ability to complete a table.

For actual world/game settings, identify target edition/version and
applicable world, area, player, and session/state scope. Specify required
gamemode, difficulty, time/weather, health/hunger/regeneration, movement,
respawn, permissions/admin access, placement/destruction, item interaction,
combat/PvP/friendly fire/fall damage, spawning/despawn, boundaries,
isolation and restoration only where relevant. Put shared policies in
existing Global Development, local rules and overrides in the owning
Developer/Level Design groups. Do not assume a global gamerule or built-in
command can implement a local or permission-specific rule; consult the
existing target feasibility procedure for consequential uncertainties.

### Production readiness (conditional)

Recover actual target capacity, concurrent activity/arena counts, relevant
active entity loads and spawn schedules, world loading needs, particle/audio
or UI update load, cleanup and target device/host constraints. Separate a
design budget or requirement from a prediction and from measured results.
Specify only approved or necessarily derived limits; leave implementation
optimization free unless it changes required behavior. Do not invent FPS,
TPS, update rates, load limits, ticking strategies or platform guarantees.
Use the [target feasibility procedure](../../../../kits/prd-creator/document/reasoning/CAPABILITIES.md#minecraft-edition--version-feasibility)
for material dependencies, and state the specific later validation needed.

For applicable delivery requirements, identify the required world/map and
variant outputs, behavior/resource packs or target-specific equivalents,
necessary feature/module/experiment prerequisites, branding/identity and
distribution format. Record only approved deliverables and supported
dependencies; do not force every project to include both packs or specify
file names and APIs without a reason. For variants, describe the shared
baseline and exact changed behavior, configuration, assets and packaging
constraints where material. Do not duplicate the full design or infer
release, publication or compatibility from a specification.

For linked work, reconcile the [Builder/Developer interface](../../../../kits/prd-creator/document/CONTENT-CONTRACT.md#implementation-ready-builderdeveloper-handoff-source-activated) once; single-role work needs only its applicable outcome and acceptance. Use the existing content grammar for actual canonical authoring. Stop at the requested scope; no runtime proof from a specification.
