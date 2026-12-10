# Development

Conditional SubSkill of [Map Design Specification](../SKILL.md). Use for Minecraft gameplay runtime specification, not source changes to the toolkit or actual map implementation.


Both roles use the same approved requirements and player journey. Do not independently approve gameplay or impose implementation choices. These are authoring procedures, not new stages, files or runtime work.

**Map Development Specification** (when a mechanic needs runtime behavior):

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
4. In the existing Developer surface, state the recognized event/guard,
   affected state/resource, result/feedback and applicable recovery. Where a
   material feature depends on the target edition/version, use the existing
   [feasibility procedure](../../../../kits/prd-creator/document/reasoning/CAPABILITIES.md#minecraft-edition--version-feasibility).
   An unverified implementation detail is not proof of a defect. Return
   genuine material gameplay conflicts to Project Requirements; do not invent
   code, storage, scheduler, APIs or measured performance.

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

For linked work, reconcile the [Builder/Developer interface](../../../../kits/prd-creator/document/CONTENT-CONTRACT.md#implementation-ready-builderdeveloper-handoff-source-activated) once; single-role work needs only its applicable outcome and acceptance. Use the existing content grammar for actual canonical authoring. Stop at the requested scope; no runtime proof from a specification.
