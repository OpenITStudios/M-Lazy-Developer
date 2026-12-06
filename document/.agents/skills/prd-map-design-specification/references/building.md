# Building

Conditional SubSkill of [Map Design Specification](../SKILL.md). Use for spatial and level specification, not actual world construction.


Both roles use the same approved requirements and player journey. Do not independently approve gameplay or impose implementation choices. These are authoring procedures, not new stages, files or runtime work.

**Building & Level Design** (when space, placement or player movement matters):

1. Recover the approved objective, player route, capacity/scale constraints,
   existing layout references and required interactions. Separate functional
   requirements from artistic freedom; do not assume a built world exists.
2. Translate the journey into the required spaces, entry/exit links, relative
   placement, access and separation boundaries, spawn/interaction locations
   and visible cues. Preserve spatial relationships before cosmetic detail.
   Quantify only grounded dimensions, counts and coordinate conventions;
   when a new quantity changes gameplay, propose it through Project Requirements.
3. Where the approved mechanic requires it, examine the normal route and the
   most consequential reachable boundary using [spatial reasoning](../../../../kits/prd-creator/document/reasoning/CAPABILITIES.md#spatial--level-design).
   Retain necessary access, clearance, navigation or readability constraints;
   do not claim measured clearance or playability from a conceptual layout.
4. In the existing Level Design surface, state what the Builder must provide,
   where it belongs relative to approved areas, and the inspectable result.
   For a purely decorative requirement, stop at its actual visual/build intent;
   no runtime audit or invented dimensions are necessary.

For linked work, reconcile the [Builder/Developer interface](../../../../kits/prd-creator/document/CONTENT-CONTRACT.md#implementation-ready-builderdeveloper-handoff-source-activated) once; single-role work needs only its applicable outcome and acceptance. Use the existing content grammar for actual canonical authoring. Stop at the requested scope; no runtime proof from a specification.
