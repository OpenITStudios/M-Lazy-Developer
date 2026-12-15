# Map Design — Building

Conditional SubSkill of [Map Design Specification](../SKILL.md). Use for area-first spatial and construction specification, not actual world construction. The existing Level Design data owner remains unchanged.


Both roles use the same approved requirements and player journey. Do not independently approve gameplay or impose implementation choices. These are authoring procedures, not new stages, files or runtime work.

**Area-first authoring** (when space, placement or player movement matters):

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
4. Group work by actual named area/structure. Keep the applicable layout,
   build, object placement, route and access constraints beside that area;
   do not scatter the same physical deliverable into unrelated category
   lists. Use existing named Level Design groups to implement this
   organization within the current package projection. A shared structure
   has one specification and local bindings only when its identity/scope
   is approved; identically named structures in different packages may be
   distinct. Separate an independent spatial zone from an area label.
   State what the Builder must provide, where it belongs and the inspectable
   result. For a purely decorative requirement, stop at actual visual/build
   intent; no runtime audit or invented dimensions are necessary.

For an actual spatial interaction or multi-area layout, make the physical
contract usable by both Builder and Developer: area function and capacity,
relative location, orientation, dimensions/bounds when settled, entry/exit
and routes, spawn facing and required clearance, trigger-zone extent and
interaction access, and relevant separation/reset boundaries. Identify the
same named area/object in the Developer requirement, including any material
distinction between the visible marker and the actual detection boundary.
Use the [quantitative and spatial handoff](../../../../kits/prd-creator/document/CONTENT-CONTRACT.md#quantitative-and-spatial-handoff-when-required)
for approved coordinate or instance-transform data only. Conceptual
layouts use relative relationships and functional constraints; no copied
sample coordinates, fabricated dimensions or claimed physical validation.
Do not require a coordinate table for a map that has not been built.

For linked work, reconcile the [Builder/Developer interface](../../../../kits/prd-creator/document/CONTENT-CONTRACT.md#implementation-ready-builderdeveloper-handoff-source-activated) once; single-role work needs only its applicable outcome and acceptance. Use the existing content grammar for actual canonical authoring. Stop at the requested scope; no runtime proof from a specification.
