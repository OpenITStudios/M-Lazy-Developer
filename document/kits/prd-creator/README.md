# PRD Creator

**Version:** 4.0.0

PRD Creator helps design a **new Minecraft map from an initial brief**, even when no playable map exists. Project Requirements resolves material Game Design options; PRD Production makes the approved Gameplay, Level Design and Developer specification actionable. Accepted PRD Handoff precedes map implementation; Production Assets and Voice are optional. An accepted design is not a runtime QA result.

**Universal PRD:** One project has one PRD, one authoring standard, one
schema/Golden design and one handoff path, regardless of whether gameplay
has one player or multiple arenas. Only the relevant project requirements
and optional document sections change; there are no separate map-type
PRD templates or rules.

## Version rule

```text
PATCH  backward-compatible product/contract fix
MINOR  additive backward-compatible capability
MAJOR  incompatible product/machine contract change
NO BUMP clarification, naming cleanup, CI/repository hygiene, project-only revision
```

Package 4.0.0 is a **MAJOR PRD composition change**: justified journey/global pages, package-first reading, and QA-visible Expected Outcomes. Stable source/requirement identities, approved state formats, Golden shell bytes, Voice, and Production Assets contracts remain unchanged. Previously accepted deliveries are not automatically rewritten; re-rendering under v4 requires review and renewed exact-byte acceptance.

## Canonical workflow names

```text
Project Setup
→ Project Requirements
→ PRD Production
   └─ Production Assets when required
→ PRD Handoff
→ Voice Requirements when Voice is justified
→ Voice Production
→ Voice Delivery
```

These names are canonical in both repository reasoning and user/operator communication. Numbered stage aliases are retired from current policy. Generated PRD section numbers remain document ordinals only.

See the [canonical per-flow input/output/exit contracts](../../docs/foundation/01-production-flow.md).
Do not request `.mcworld`, built arenas or source-code access as prerequisites
for designing a new map, and do not treat reference projects as design authority.

## Product flow

```text
sources / current instruction
→ Project Requirements
→ exact requirement-revision binding
→ PRD Production
   ├─ canonical content.md
   └─ strict render-data projection
→ Production Assets when concrete resources are required
→ PRD Handoff
→ Voice Requirements when justified
→ Voice Production
   ├─ Actor Baseline / Voice Fit
   ├─ natural spoken wording
   ├─ Expression Coverage / Audio Tags
   ├─ pronunciation/language strategy
   └─ continuity / generation routing
→ Voice Delivery
→ one current project HTML
```

## Key contracts

```text
Project Requirements
requirement-register bytes → approved_requirement_sha256

PRD Production
content.md bytes → render-data.canonical_content_sha256

Production Assets
Owner ID → Moment ID → AST / VO resource identity

PRD Handoff
exact Render Data + optional Asset Requirements acceptance

Voice Production
voice-production → exact Voice Requirements SHA

Voice Delivery
exact Voice Production acceptance
```

## Package map

```text
kits/prd-creator/
├─ AGENTS.md
├─ README.md
├─ intake/              Project Requirements
├─ document/            PRD Production + PRD Handoff
├─ production-assets/   Production Assets + non-dialogue SFX craft
├─ voice/               Voice Requirements + Voice Production + Voice Delivery
├─ shared/              strict machine contracts
├─ renderer/            deterministic rendering + transactional delivery
├─ validator/           mechanical gates
└─ template/            protected Golden/runtime source
```

## Canonical owners

| Meaning | Artifact | Owner |
|---|---|---|
| source / requirement revision | `state/source-inventory.yaml`, `requirement-register.yaml`, `intake-state.yaml` | `intake/SOURCE-INTAKE.md` |
| PRD semantic meaning | `work/content.md` | `document/CONTENT-CONTRACT.md` |
| strict render projection | `work/render-data.json` | `shared/render_schema.py` + `renderer/CONTRACT.md` |
| Golden grammar | `template/golden-reference.html` | `document/DESIGN-CONTRACT.md` |
| Production Assets | `work/asset-requirements.md` when required | `production-assets/CONTRACT.md` |
| ElevenLabs non-dialogue SFX | derived production context | `production-assets/SOUND-EFFECTS.md` |
| PRD Handoff | `work/acceptance.md`, `state/handoff-state.yaml` | `document/VALIDATION.md` |
| Voice Requirements | `work/voice-requirements.md` | `voice/EXTRACTION.md` |
| Voice Production | `work/voice-production.md` | `voice/PERFORMANCE-WRITING.md` |
| Voice Delivery | `work/voice-acceptance.md`, `state/voice-state.yaml` | `voice/VALIDATION.md` |

## Voice model

### Actor / Character Continuity

Recurring Speakers use one internal actor baseline: identity/timbre, native cadence, baseline energy/projection, emotional/projection range, language/accent, persona/social stance, no-drift boundary, and pronunciation risk. Each Moment is a performance delta from that baseline.

### Naturalness + Expression

```text
actor fit
→ natural spoken wording
→ thought-group prosody
→ Expression Coverage
```

Audio Tags are deliberate acting controls. Zero tags can be correct for a true baseline line; material emotion/subtext/projection/pacing/reaction/transition must have sufficient direction.

### Voice: one request, one reviewable result

**User request:** "Buatkan Voice untuk map ini."

The AI reads current approved PRD/Voice Requirements, creates **one recommended script per required Voice ID**, checks the source meaning and character consistency internally, and shows the required message, short acting reason and final prompt in Production Assets. Ask the user only for material missing decisions; never imply audio was generated or heard without evidence.

**Optional developer/operator diagnostics (not user steps):** `voice-context` retrieves source, `--compose` transfers a short writing brief between environments, `--review-candidate` checks draft risks, and `voice-preview` prepares an offline provider request. Use only when a specific diagnostic or generation handoff needs it; do not require the user to chain them.

Before paid generation, confirm actual ElevenLabs voice ID, explicit model, access/rights, privacy and costs. Heard audio quality is reviewed separately.
### Language & Pronunciation

Detect materially risky names, terminology, acronyms, numbers/dates/symbols, foreign/code-switched terms, and repeated technical vocabulary. Use normal text → explicit spoken form → IPA/phoneme → pronunciation dictionary as needed.

### Candidate iteration

One weak nondeterministic take does not prove the canonical prompt is wrong. Compare same-content candidates first; after a repeated defect is established, change one variable class at a time.

### Settings

```text
Stability: Natural baseline
Creative: intentional extra expressive range
Robust: consistency over directional responsiveness
Enhance: OFF on reviewed prompts by default
```

## Voice readiness

```text
Communication Conservation
+ Expression Conservation
+ Character Continuity Conservation when applicable
+ Pronunciation Conservation
→ Voice Script Readiness
```

Actual generated-audio quality still requires heard evidence.

## Renderer boundaries

The single delivery format is Golden HTML, with a Full HD (1920 × 1080) desktop viewing target. The document height follows its content; alternate screen and print formats are not required.

- one strict render-data vocabulary;
- renderer does not invent missing semantics;
- optional [technical tables](renderer/CONTRACT.md#optional-technical-tables) preserve dense comparisons with contextual filtering and disclosure when justified;
- optional [waypoint layouts](renderer/CONTRACT.md#optional-waypoint-layouts) derive a schematic, exact XYZ/route tables and selectable translated instance coordinates from the same supplied points;
- Golden template remains protected;
- Production Assets join only through stable Owner/Moment/Resource identity;
- delivery publishes complete version directories transactionally.

## Operator CLI

Commands are alternatives for actual needs. Load only the required operator procedure; use the [artifact gate](../../.agents/skills/prd-map-design-specification/SKILL.md#required-prd-output-check) for normal delivery. Do not rerun standalone validators for ceremony.

Use `impact` for read-only affected-check planning. Adding `--project` inspects which optional Handoff/Voice files actually exist; it does **not** assert stale SHAs or execute a semantic review.

```bash
python document/tools/prd.py --production impact state/requirement-register.yaml --project workspace/projects/<project-id>/design/prd --json
python document/tools/prd.py --production status workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production trace workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production trace workspace/projects/<project-id>/design/prd --requirement REQ-014
python document/tools/prd.py --production trace workspace/projects/<project-id>/design/prd --package core
python document/tools/prd.py --production revision workspace/projects/<project-id>/design/prd --before /path/to/previous-requirements.yaml
python document/tools/prd.py --production design-context workspace/projects/<project-id>/design/prd --requirement REQ-001
python document/tools/prd.py --production design-check workspace/projects/<project-id>/design/prd --model /path/to/temporary-model.json --require-evidence --focus-requirement REQ-001
python document/tools/prd.py --production design-check workspace/projects/<project-id>/design/prd --model /path/to/temporary-model.json --impact-event collect
python document/tools/prd.py --production build workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production deliver workspace/projects/<project-id>/design/prd --preview
python document/tools/prd.py --production deliver workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production browser workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production validate workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production handoff workspace/projects/<project-id>/design/prd
python document/tools/prd.py --production voice workspace/projects/<project-id>/design/prd
```

The optional `design-check` command explores a temporary, **source-hash-bound**
abstract event/state model for puzzle reachability, forbidden states and
cross-arena frame preservation. Use `design-context` to retrieve current
registered source statements and provenance before drafting the model.
`--require-evidence` checks literal `requirement_quotes` on every claimed
event/property; this is lexical evidence, **not** verification of model
semantics. Repeat --focus-requirement for the relevant current REQ IDs
selected in design-context, so omitted focused IDs are visible without
requiring every project requirement to be modeled. Identifier linkage
does not prove semantic completeness, and pending source decisions remain
explicit. Input can also be passed on standard input
with `--model -`. See `validator/design_model.py` for the bounded JSON
vocabulary. It reads existing current Project Requirements for source IDs
and revision binding but does not extract a correct model from prose,
create a persisted game schema, replace semantic approval, execute Minecraft,
or change the existing PRD Handoff gate. A counterexample is a
**model-only candidate** for human source review. For an approved
mechanic revision, `--impact-event EVENT_ID` adds a targeted static
change-review shortlist (guard inputs, state writes, dependent events,
shared writers and affected checks). Its nested implementation_candidate
also shows exact modeled guards/effects, state interfaces, source
requirements for selected and implicated dependent events, checks and
shared-state writers, and their declared literal quotes where present.
It does not infer Builder placement, player feedback, state owners, real
code modules, runtime dependencies, new policies or automatic maintenance PASS.

The operator distinguishes build success from actual review: `build` returns a
`generated_artifacts_only` proof scope, while `status` reports only mechanical
readiness. A project without PRD-TRACE markers remains mechanically compatible,
but validation emits an explicit unreviewed traceability warning. Only accepted,
source-grounded semantic review can establish PRD meaning; successful rendering
or matching SHA values cannot do so.

Mechanical PASS does not establish semantic, visual, naturalness, expression, pronunciation, or audio-quality proof.

For production use start from the [Main Production Skill](../../.agents/skills/prd-map-design-specification/SKILL.md). For implementation defects start from `AGENTS.md` and the smallest exact technical owner.
