# PRD Creator Kit Agent Rules

The [repository root rules](../../../AGENTS.md), [profile](../../../.agent-standard/profile.json), [project policy](../../../.agent-standard/project-policy.md) and [Document boundary](../../AGENTS.md) own workflow, authority and branch restrictions. The canonical production workflow owns names; the [Main Production Skill](../../.agents/skills/prd-map-design-specification/SKILL.md) owns orchestration and the artifact/delivery gate. This file owns package-level file/mechanical routing and context economy.

## Open the smallest owner

| Need | Owner |
|---|---|
| Project Requirements | [Source intake](intake/SOURCE-INTAKE.md); machine state: `shared/intake.py` |
| PRD semantic completeness | [Content contract](document/CONTENT-CONTRACT.md) |
| Complex behavior / domain-specific critique | [Behavior](document/reasoning/BEHAVIOR.md) → applicable [Capabilities](document/reasoning/CAPABILITIES.md) only |
| Golden visual/component grammar | [Design contract](document/DESIGN-CONTRACT.md) |
| PRD Handoff | [Validation](document/VALIDATION.md) |
| Production Assets meaning | [Asset contract](production-assets/CONTRACT.md); machine state: `shared/assets.py` |
| ElevenLabs non-dialogue SFX craft/generation | [Sound effects](production-assets/SOUND-EFFECTS.md) |
| renderer/compositor/delivery | [Renderer contract](renderer/CONTRACT.md) |
| Map Guide (existing-map source projection) | [Shared analysis and private report gate](../../../workspace/README.md#technical-report); `renderer/technical_report.py` |
| Voice Requirements | [Extraction](voice/EXTRACTION.md) |
| Voice Production / TTS-vs-Dialogue routing | [Performance writing](voice/PERFORMANCE-WRITING.md) |
| Voice Delivery | [Voice validation](voice/VALIDATION.md) |
| end-to-end production | [Main Production Skill](../../.agents/skills/prd-map-design-specification/SKILL.md) |

This is the exact-file owner table, not a second capability selector. The [Main Skill Owners](../../.agents/skills/prd-map-design-specification/SKILL.md#owners) selects Production responsibilities when needed. For bounded work use the exact owner directly; read only missing relevant sections and open adjacent owners for material dependencies or contradictions. Reuse context; do not preload the whole kit, Voice, SFX or optional reasoning guidance.

## Technical ownership

```text
shared/intake.py          Project Requirements machine state
shared/state.py           strict YAML loading + diagnostics
shared/paths.py           safe project-relative paths
shared/acceptance.py      exact acceptance/SHA primitives
shared/handoff.py         minimal PRD Handoff state
shared/render_schema.py   one render-data vocabulary
shared/localization.py    language/numeric invariants
shared/assets.py          Production Assets Owner/Moment/Asset grammar
shared/sfx.py             offline native SFX request + budget snapshot preflight
shared/voice.py           Voice Requirements/Production grammar
shared/voice_context.py   read-only current Voice source brief for operator/AI directing
shared/lifecycle.py       Voice state vocabulary
shared/topology.py        accepted Production Assets topology
shared/issues.py          structured validation issues

renderer/core.py                     presentation primitives
renderer/pages.py                    render-data → approved page families
renderer/spatial.py                  coordinate-backed waypoint projection
renderer/technical.py                technical table presentation and scoped reader enhancement
renderer/prd_render_engine.py        deterministic PRD composition
renderer/template_adapter.py         only Golden shell mutation owner
renderer/production_assets_compositor.py  Production Assets + Voice merge
renderer/delivery.py                 atomic versioned HTML delivery
renderer/technical_report.py         hash-bound existing-map source projection; no design/QA admission
renderer/render.py                   thin CLI/orchestration

validator/prd_validation_engine.py   PRD validation orchestration
validator/html_contract.py           derived HTML contract
validator/api.py                     canonical PRD validation API
validator/traceability.py            REQ-to-content location + cross-role review, no semantic PASS
validator/revision.py                 read-only prior/current REQ delta + known impacted locations
validator/validate_handoff.py        PRD Handoff proof
validator/voice_validation.py        Voice Requirements→Delivery proof
validator/validate.py                thin PRD CLI
validator/validate_voice.py          thin Voice CLI
```

Do not create a second parser/schema/acceptance implementation inside renderer, validator, or helpers.

`tools/prd.py sfx-check` is a read-only adapter to `shared/sfx.py`; it validates a native provider request, not canonical project meaning or generation consent. It never invokes ElevenLabs, reserves budget, or writes project state.

## Machine invariants

### Project Requirements

```text
requirement-register + source-inventory bytes
→ material Proposal exists?
   yes → review/approval required
   no  → continue
→ intake-state.approved_requirement_sha256 + approved_source_inventory_sha256
```

### Projection

```text
approved requirement SHA
+ canonical content SHA
→ strict render schema
→ deterministic renderer
```

### Production Assets identity

```text
Owner ID → MOM-... → AST-... | VO-...
```

Display titles never join machine data.

### Acceptance and handoff

PRD Handoff binds exact current Render Data and optional Asset Requirement SHA. Voice Delivery binds exact Voice Production SHA.

```yaml
status: handoff_ready
accepted_prd_version: X.Y.Z
```

### Canonical vs derived

```text
Project Requirements state
→ work/content.md
→ work/render-data.json
→ output/v<version>/prd.html

optional work/asset-requirements.md → same Production Assets presentation
optional Voice sources             → same Production Assets presentation
```

Generated HTML is the sole deliverable and is derived. Repair upstream owners and regenerate instead of hand-patching output.

## Presentation boundary

The Document Design System owns visual decisions. Maintain the single existing runtime template and preserve page/component grammar and regression coverage; no separate Golden approval or permanent style byte lock. The generated document may use numeric section ordinals; those numbers are presentation order, not workflow names.

## Bounded technical change

```text
observe failure
→ first wrong owner
→ smallest complete correction
→ regenerate invalidated derived output once
→ cheapest proof that can falsify the correction
→ STOP
```

## Verification

During iteration, use targeted proof when one obvious check can settle the change; use `tools/prd.py impact` when proof domains are unclear or cross-domain and a permitted matching checkout is available. For connector-only work, use exact source and affected consumers to establish review scope; do not claim an unexecuted impact report. See [on-demand graph navigation](../../docs/knowledge/README.md#graph-navigation-read-only). Final integration/promotion retains repository checks, full PRD + Voice regression, Ruff, type checking, coverage, and browser/audio evidence when claimed.

## Anti-overdevelopment

Do not add databases, dependency-injection frameworks, alternate PRD exports, caches, generic registries, renderer profiles, scorecards, compatibility layers, or alternate workflow naming systems without a concrete product defect.
