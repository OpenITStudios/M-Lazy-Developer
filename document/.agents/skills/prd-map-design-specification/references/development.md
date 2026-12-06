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

For linked work, reconcile the [Builder/Developer interface](../../../../kits/prd-creator/document/CONTENT-CONTRACT.md#implementation-ready-builderdeveloper-handoff-source-activated) once; single-role work needs only its applicable outcome and acceptance. Use the existing content grammar for actual canonical authoring. Stop at the requested scope; no runtime proof from a specification.
