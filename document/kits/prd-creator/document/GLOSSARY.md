# Glossary

| Term | Definition |
|---|---|
| Source | Current project material used as evidence. A file source may be retained in the repository or externally when duplicating it adds no production value; `state/source-inventory.yaml` records its identity, role, inspection boundary, and retention/provenance needed for continuity. |
| Golden Reference | The approved **canonical visible page prototype** for this gameplay PRD family. It locks page family, visible structure, labels, component order, reading pattern, and presentation behavior; it never supplies another project's facts. |
| Clarification | Wording/explanation improvement that preserves existing meaning. |
| Completion | Missing documentation recovered from strong evidence or a necessary implication without selecting a new material product/design option. |
| Proposal | A concrete material product/design/development choice suggested by the AI when authority does not settle the answer. It remains pending until the user approves or corrects the relevant Simple Chat Preview. |
| Blocked | Material required scope for which no responsible proposal can be formed from current authority and constraints. |
| Source Inventory | Persistent source identity, provenance, role, status, inspection coverage, and retention information needed for resumability. |
| Requirement Register | Persistent material production requirements, exclusions, conflicts, recovered implications, proposals, and approval exceptions. |
| Intake State | Compact resumable Project Requirements status. Positive readiness and preview approval are explicit; a stale downstream `next_step` is not required after another Flow owns continuation. |
| Simple Chat Preview | The conditional Project Requirements user checkpoint for material decisions before PRD Production. It is chat output, not another project artifact. |
| Review | Conditional user-facing decision/recovery summary used only when it materially helps; it is not a mandatory production artifact. |
| Canonical Content | `work/content.md`; source of truth for accepted PRD meaning. |
| Gameplay Package | One gameplay unit represented by Gameplay Overview, Level Design, and Developer production surfaces. |
| Render Projection | `work/render-data.json`; compact derived structure needed by the deterministic renderer. It is not semantic authority. |
| Runtime PRD Template | `template/golden-reference.html`; the only retained Golden/runtime shell artifact. Project-specific changes use `renderer/template_adapter.py`; no parallel runtime template is maintained. |
| Rendering | Deterministically projecting current canonical PRD meaning into the exact approved Golden Reference without inventing or changing project facts. |
| Semantic Readiness | The single persisted PRD Handoff result for the integrated New Reader, Level Designer, Developer, Content Purity, Project Consistency, and Golden Placement lenses. |
| Material Conservation | Separate PRD Handoff proof that independently actionable approved rules were not lost during Humanize/projection/rendering. |
| Visual Sanity | Browser/rendered evidence that the relevant pages are readable and free of concrete layout defects. Static HTML inspection alone cannot claim this PASS. |
