# Production Assets Contract

This owner defines **Production Assets**: concrete project resources somebody must prepare. It is a bounded capability, not a numbered workflow stage. Voice keeps its own Voice Requirements / Voice Production / Voice Delivery owners and joins the same Production Assets presentation through stable identity.

## Purpose and authority

Production Assets come from the same approved project model as the PRD:

```text
approved project model
├─ canonical PRD meaning
└─ required concrete Production Assets
```

Do not discover Production Assets by rereading finished HTML and brainstorming decoration. Keep a resource only when it is explicit authority, a necessary production implication, or an approved material choice.

The generated project document displays this capability simply as **Production Assets**. It does not use `04` or another workflow-number alias. Core PRD section ordinals remain a separate Golden document-layout concern.

## Resource boundary

Supported visible types:

```text
MODEL
ITEM
UI / TEXT
UI / GRAPHIC
AUDIO
PARTICLE
```

Do not turn gameplay logic, reset behavior, thresholds, route switching, checkpoint state, sequencing, or implementation-only transition behavior into fake assets.

## Stable identity hierarchy

```text
Owner ID
→ Moment ID
→ Asset ID / Voice ID
```

Display titles are presentation only.

### Owner ID

```text
Owner ID: shared
Owner ID: journey:<non-package gameplay-flow id>
Owner ID: package:<package id>
```

A package and its matching Gameplay meaning use only `package:<id>`. Ownership is never inferred from a display title.

### Moment ID

Every resource carries:

```text
Moment ID: MOM-<STABLE-ID>
Moment: <reader-facing moment title>
```

`Moment ID` is machine identity; `Moment` is presentation. Moment order is the first canonical occurrence inside that owner. Do not use human-readable numbered headings as machine ordering keys.

### Resource ID

Every non-Voice asset has one globally unique:

```text
ID: AST-<STABLE-ID>
```

Voice uses its canonical `VO-...` ID. Renaming display titles must not change stable IDs.

## Reader-first organization

The [approved Game Design organization](../document/CONTENT-CONTRACT.md#approved-responsibility-oriented-organization)
places Asset Design inside Production, separately from Map Design and
Game Development. For authoring, use actual named deliverables within
Visual Assets and Audio Assets; keep coupled components together, retain
separate independently actionable outputs, and reference a genuinely
shared resource from its primary owner. Do not infer equivalence from
display labels or collapse distinct Owner, Moment, AST or VO identities.
Voice remains under its existing approved production and delivery contracts.

**Current renderer compatibility:** Production Assets still follows project
journey ownership and natural gameplay moments in its generated pages
until the approved reader organization is integrated:

```text
Production Assets
  Shared Assets       # only when real shared resources exist
  Introduction
  Objective / Package 1
  Objective / Package 2
  ...
```

Within a page, visible moment numbering is derived from Moment ID order and is not identity.

## Non-Voice source

When non-Voice assets exist, canonical source is:

```text
work/asset-requirements.md
```

The parser contract is implemented by `shared/assets.py`.

Internal authoring categories remain exactly:

```text
3D Models
UI & Information
Audio
Visual Effects & Presentation
```

They group source authoring only; visible navigation remains owner-based.

### MODEL / ITEM / PARTICLE

```text
TYPE
Resource Name

Function
<what it does>

Visual Brief
<what must be made>

Size
<optional approved value>
```

### UI / TEXT

Canonical source uses the existing asset entry grammar, not the rendered
card labels. Within the owning Moment/category, for example:

````markdown
#### Gate Locked
ID: AST-GATE-LOCKED
Moment ID: MOM-GATE-INTERACTION
Moment: Gate Interaction
Type: UI / TEXT
Function: Communicate that the gate is locked.
Content:
```text
Gate locked.
```
````

This is synthetic sample wording, not a project requirement. `Content` is
mandatory and renders as **Player Text**; do not author a `Player Text:`
field. Preserve approved literal text and any explicitly required dynamic
value or variant; the runtime condition and recipient belong to Developer.

### UI / GRAPHIC

Use this explicit type for a standalone visual UI/HUD deliverable without
literal player text: icon, status marker, meter, bar, graphical navigation
or other non-text information artwork. It uses the same Owner/Moment/AST
identity and UI & Information category. Function and one production brief
(Visual Brief or Asset Brief) are required; Content must be absent. Size is
optional where approved. The renderer shows the brief without a Player Text
panel and uses the existing UI visual treatment.

For mixed text and graphics within one deliverable, retain UI / TEXT with
exact Content and the applicable visual brief. Do not split a mixed resource
or add separate IDs merely to satisfy type labels. For purely dynamic
graphics, describe the required visual states and value representation in
the brief; event/data binding, recipients, timing and cleanup remain with
Developer.

### AUDIO — non-dialogue

```text
AUDIO
Resource Name

Function
<what event/information it supports>

Audio Brief
<what sound must be produced>
```

`Audio Brief` owns required sound meaning. `SOUND-EFFECTS.md` may derive ElevenLabs generation prompt/settings without creating another canonical asset source.

### AUDIO — Voice

Voice scope and wording remain owned by Voice Requirements / Voice Production. Production Assets presents canonical Voice data only:

```text
AUDIO
<Character> — <Line Title>
Function
Voice / target profile
Generation model: <current canonical model or Not selected>
Duration (estimated, not measured)
Final Voice Script
```

The [Voice Production owner](../voice/PERFORMANCE-WRITING.md) determines
model selection and actual script meaning. The presentation does not select a
model or invent a cast. Text to Dialogue grouping is generation context;
canonical identity remains the ordered `VO-...` resources under their
approved Moment.

## Role-specific asset authoring

For actual required non-Voice resources, derive the brief from the same approved moment, state and player outcome. No separate asset workflow or fields.

1. **Necessity and reuse:** Preserve approved functional/decorative resources. Check accessible approved same-project resources and world/UI affordances; reuse only with compatible function, identity, approved constraints and usage rights. Unknown availability is not confirmed reuse. Omit filler; a cue or medium change that materially alters approved player-facing behavior is a Proposal.
2. **Specify:** Apply only the relevant brief guidance below and [actionable resource handoff](#actionable-resource-handoff) for unique deliverables, variants, placement, trigger and role ownership. Do not duplicate gameplay logic in the brief.
3. **Review:** Can the creator and receiving roles act without guessing material function, constraints or gameplay? Repair missing representation locally; return material choices to Project Requirements. Use existing Handoff, not a separate asset review gate. A specification does not prove actual asset or in-game quality.

### Reference-map resource coverage

When an existing map is selected to inform design, apply the
[coverage-only reference boundary](../intake/SOURCE-INTAKE.md#coverage-only-map-references).
Reuse Shared Map Analysis and inspect applicable pack definitions and references
only as needed to discover overlooked production questions. Follow material
gameplay events and feedback to presentation resources, then reverse-check
relevant resource families. Do not embed actual reference artwork, icons,
textures or audio in a new design or preview, or import sample counts and
variants as requirements, unless specifically authorized for that project. Distinguish declared, referenced, source-linked, unresolved
and runtime-observed evidence; a file or registration alone does not prove use.
Separate active world packs from development copies and keep edition/variant
scope. Consolidate duplicate files, frames, reusable resources and placements
into actual production deliverables; never infer required asset count from
file count.

Use these conditional discovery prompts, not a universal asset checklist:

| Resource family | Coverage questions |
|---|---|
| UI and HUD | Which screens, menus, forms, persistent or temporary HUD panels, controls and feedback are required? Which role/state sees each, which values update, and when is it hidden or cleared? |
| Icons and information graphics | Which status, item, team, action, navigation or result distinctions need custom artwork, glyphs, bars, indicators or texture variants? Which are shared, and which require distinct production? |
| Models, items and environment | Which characters, entities, weapons, equipment, props, interaction objects or signage need resources? Which geometry, texture/material/glow layers, skins, scale or orientations are necessary? |
| Motion and effects | Which animation states, transitions, particles or visual cues communicate an actual action, state, area or outcome? Which supporting variants and cleanup are required? |
| Sound and voice | Which interactions, combat, warnings, success/failure, background music, environmental ambience, narration, instructions, announcements or dialogue are needed? Distinguish timing, recipient, loop/stop and approved language/content where relevant. |
| Branding | Which new map logo, thumbnail, pack icon or banner is required, and which artwork is legitimately reusable? |
| Existing/native resources | Which needs are already met by compatible approved resources or native UI/world affordances? Which bindings or assets remain unverified? |

For a new map, apply only prompts motivated by the approved player journey,
mechanics, presentation needs and target constraints. A reference-map asset
can motivate a proposal, not an automatic requirement. A necessary production
implication must follow from approved meaning; otherwise resolve material
choices upstream. Keep actual creator outputs under existing Owner/Moment/AST
or Voice identity, Builder placement in Level Design, and trigger, audience,
state selection, timing and cleanup in Developer. Keep role-local information
actionable without repeating the entire asset brief. Do not turn dependencies,
engine configuration or every texture frame into standalone resources.

Use UI / GRAPHIC for required standalone non-text UI artwork and UI / TEXT
for actual approved literal text, with a visual brief when its graphical
presentation is material. Do not invent text, relabel a graphic as a model/item,
or silently omit the requirement. Retain approved role and source evidence;
report genuinely unrepresentable needs at the existing owner before handoff.

For relevant as-built presentation, follow the actual consumer-to-resource
chain in the selected pack. Check both the use site and the referenced
definition before claiming linkage. A declared identifier is not a proven
runtime event. External/native references need applicable target evidence;
an absent local file alone is not a missing asset. Trace only material chains:

| Presentation | Source links to reconcile where applicable |
|---|---|
| Entity or equipped item | Behavior/client identity, geometry, texture/material layers, animation and controller state, render controller, attachable, linked sound/particle cues. |
| HUD or form | Screen/control and registration, data/state binding, texture and glyph references, literal/localized text, control action, visibility and reset. |
| Effect or sound | Trigger and recipient, effect/sound identifier, referenced visual texture or audio resource, orientation or playback/loop/stop. |
| Map identity | World and pack listing artwork, branding surfaces, actual edition/placement and reusable artwork. |

Use these links to discover possible dependencies. Translate only the
current project's approved needs or necessary production implications into
actionable requirements, not a file dump or an as-built inventory. Include supporting geometry, texture layers, motion states or other
required components in the owning brief where they form one deliverable;
name shared resources once with all applicable consumers. A reusable
health indicator attached to multiple actors is one visual resource with
multiple integrations, not a new asset per actor. Group texture-frame sets
by the state/transition they express, retaining the approved distinct layers,
frame counts or timing when production actually depends on them. If native
geometry is reused, explicitly state that no new base geometry is needed;
do not mistake a custom behavior definition for custom art. Map/pack listing
artwork may use UI / GRAPHIC; use one identity for truly reused artwork
rather than separate identities for copies. Do not infer art equality from
a common filename or infer distinct work from different filenames alone.

If a texture or animation is independently commissioned, retain its required
output and receiving resource identity in the existing applicable brief,
distinguish it from reused components, and flag any genuine representation
limitation instead of forcing an unrelated asset type or silently dropping it.
No new registry, field or type is required for grouped dependencies.

Use this review inside existing Handoff: compare required resources and
variants against the authored asset requirements and the role-owned behavior;
reverse-check authored resources against approved need and applicability.
Report only material omissions, unsupported additions, contradictions or
unrepresentable needs. No new asset registry, mandatory inventory document,
new workflow, or independent proof claim.

### Readable production detail per gameplay moment

Within each existing owner and gameplay moment, list the actual named
deliverables. Make the kind of work immediately recognizable in the asset
name and, for a composite deliverable, in its brief detail lines. Keep
existing types and authoring categories; do not create empty sections or
additional entries solely to separate every component. Group components
that must be produced together and reference genuinely shared resources
rather than charging the same work to each moment.

Use a concise Function and a brief with a short summary and, when several
independently actionable requirements exist, named detail bullets. Write
each bullet as a concrete output/component followed by the requirement,
applicable state/variant, and known quantity or constraint. A single
simple resource may retain a one-line brief. These conditional prompts
guide detail, not mandatory fields:

| Production need | What the creator must be able to identify |
|---|---|
| UI | Each required screen/form and its purpose, entry/exit/navigation, named controls and input/selection/confirmation, information hierarchy, approved text and relevant default/selected/disabled/success/error/result states. |
| HUD | Each panel/indicator, displayed information and format, relative placement and priority where necessary, visible states, navigation/objective markers and required graphic/text components. Developer owns data updates and show/hide guards. |
| Icon / graphic | Each required symbol or distinct state, communicated meaning, necessary visual distinction, variant set, and exact unique-output quantity if settled. Do not copy reference artwork or invent colors or resolution. |
| Model / item | Named geometry or reused base, required parts, appearance, interaction affordance, and relevant scale/orientation. |
| Texture | Name each required texture layer or variant family and its purpose; distinguish new artwork from reuse. |
| Animation | Name each necessary motion/state or transition, distinguish one-shot from looping motion, and state timing or poses only if required. Developer owns activation and state selection. |
| Particle | Name each required effect, its purpose, visual form/motion, relevant area, direction, onset/duration and readability constraints. Keep actual trigger and damage/eligibility separate. |
| Audio | Distinguish required SFX, music/ambience and Voice; name the cue, event, audible character and required onset/loop/stop or script scope. |
| Branding | Identify each required new logo, thumbnail, pack icon or banner, its intended usage and reusable artwork. |

Apply the approved common art direction from Game Concept to the actual
environment, model, texture, animation, particle, UI/icon, audio and branding
requirements. Specify only necessary local deviations. Across a meaningful
gameplay state, check that visible/audible distinctions communicate the same
meaning without conflicting with the authoritative runtime guard. For required
interfaces, consider legibility, contrast, distinguishable symbols and relevant
input constraints; avoid redundant notifications, obstructive HUD or effects.
Do not require a new graphic, color palette, sound or animation for every state.
Keep interface navigation/feedback behavior and validation in Developer;
presentation detail and exact approved text remain here.

For known work volume, state output counts next to their owning components.
Distinguish unique deliverables, variant outputs, runtime instances and
placements; do not add unlike quantities or infer counts from source files.

### Production scope summary (conditional)

When a compact overview would materially help production planning, summarize
Builder areas/objects, Developer mechanics/integrations and QA expectations in
their existing role overview or requirement groups. For asset work, state
category-specific quantities and variants in the owning briefs; use an existing
appropriate overview/technical table if a cross-package distribution comparison
is needed. Shared outputs belong to their existing shared owner and are counted
once, even when several packages or instances consume them. Separate new,
modified, reused and native resources; reused/native resources are not new
production output. Count actual named variants only where independently
produced; a composite model, its textures and its animations are different
units, not a combined total. Summaries are derived from the current details,
never independent requirement authority.

When a complete count is not supported by the existing briefs, do not
invent an aggregate or equate asset IDs/files with output counts. Show known
quantities with their scope and identify unresolved material quantities through
Project Requirements. Prefer the smallest existing representation, with no
new mandatory page, dashboard, count widget, manifest, parser or schema.
If a meaningful comparison cannot be represented, report that limitation
rather than create an inaccurate total. Preserve artistic/technical freedom
elsewhere.

### Brief quality by resource type

Use the current Function and applicable brief/Content fields; the questions
below are conditional authoring guidance, not mandatory new metadata.

See [Asset / Visual](../../../.agents/skills/prd-map-design-specification/references/asset/visual.md#brief-quality-by-resource-type) for MODEL/ITEM, UI/TEXT, UI/GRAPHIC and PARTICLE. For non-dialogue AUDIO:

| Existing type | Actionable production brief |
|---|---|
| AUDIO (non-dialogue) | State the event/source, audible purpose, distinguishing character, and required onset, duration or loop behavior where approved. Do not invent a sound for every interaction. For actual SFX prompt preparation/generation, use [Sound Effects](SOUND-EFFECTS.md) only when requested and preserve its authorization, cost and heard-evidence boundaries. |

Spoken lines remain in the existing Voice owners. A UI text or a non-dialogue
cue does not automatically justify a Voice resource. Technical target
requirements are checked through the existing edition/version feasibility
procedure only where material; do not claim model, texture, particle, UI
or audio compatibility from a brief alone.

## Actionable resource handoff

For each actual required resource, use its existing Owner ID, Moment ID and
Asset ID to connect the approved gameplay moment to the asset creator's work.
The Function explains the triggering moment and player-facing purpose; the
applicable brief or exact Content specifies what to produce. Preserve
approved dimensions, counts, variants, orientation, visual/audio constraints
and required text where relevant. State the asset name, function and required
production output clearly; distinguish unique output quantities from variants
and placements. Include size/duration only when relevant and grounded. Keep
the existing brief/Content grammar; no extra required fields. Keep runtime event/guard, target ownership,
visibility/activation, cleanup and reuse rules with Developer; keep the
required in-world location or affordance with Level Design. Link the same
named resource/AST identity when roles must coordinate. Do not specify a
file format, engine API, palette, resolution or additional asset unless
the approved requirement or target constraint actually requires it.

For a resource with approved states, variants or repeated placements, first
distinguish the number of **unique things to produce** from the number of
runtime instances or placements. Keep one existing resource identity for a
reused deliverable; specify distinct approved outputs or variants in the
existing brief/Content and separate resource IDs only when the outputs
really need separate production or exact text identity. Name each required
distinction and its intended moment/state, including which cue/text belongs
to which outcome. A shared model does not imply a shared live state. Keep
instance counts/placement with Builder and event, scope and selection of the
appropriate variant with Developer. Do not invent IDs for every copy,
unapproved art variants, state transitions or a new asset manifest.

When a brief says only "make an indicator" or "play a sound", preserve the
source-backed distinction the recipient must recognize (such as locked
versus unlocked) and the required visible/audible outcome, not an arbitrary
palette, timing or file format. If that distinction changes approved
gameplay and is undecided, return only the material choice to Project
Requirements; otherwise leave artistic/implementation freedom intact.

Use exactly one applicable brief field per resource when a brief is needed:
Visual Brief for visual resources, Audio Brief for non-dialogue AUDIO, or
the existing generic Asset Brief spelling. A brief accepts its existing
single-line text or immediately following detail bullets, each beginning
with exactly two spaces and `- `. The inline summary may be empty if
nonblank detail bullets follow. Bullets belong only to that brief, must
be contiguous and nonblank, and render as an escaped readable list in the
existing brief block. This does not add fields or change Content fences. Do not supply multiple brief
fields or use an incompatible brief type. UI / TEXT requires a nonblank
fenced Content block; UI / GRAPHIC requires a brief and no Content block. Preserve exact logical text, including intentional
spaces and blank lines; the fence delimiters are not content. A duplicate
Content block is invalid even if the first is empty. Approved Size remains
visible independently of whether an optional brief is present.

## Canonical authoring example

````markdown
# Production Asset Requirements

## Core Trial
Owner ID: package:core

### 3D Models

#### Trial Console
ID: AST-CORE-CONSOLE
Moment ID: MOM-TRIAL-ACTIVATION
Moment: Trial Activation
Type: MODEL
Function: Gives the player the required trial interaction point.
Visual Brief: Build the approved console form with a readable interaction surface.
  - Model: One console with an accessible interaction face.
  - Texture: Distinct idle and completed indicator appearances.
  - Animation: One completion transition, if required by the approved interaction.
````

Unknown, duplicate or competing brief fields fail instead of being silently ignored. Generated non-Voice resource cards expose the existing AST identity for handoff; no new resource field is required.

## Category/type rules

```text
3D Models                     → MODEL | ITEM
UI & Information              → UI / TEXT | UI / GRAPHIC
Audio                         → AUDIO
Visual Effects & Presentation → PARTICLE
```

`UI / TEXT` requires exact Content (the existing default). `UI / GRAPHIC` requires an explicit type, a production brief, and no Content block. MODEL/ITEM/PARTICLE/non-dialogue AUDIO require a production brief. Optional Size is used only when an approved value exists.

## HTML presentation

```text
strict asset parser
+ strict Voice parser when present
+ accepted PRD Owner topology
→ merge by Owner ID + Moment ID
→ deterministic resource ordering
→ Production Assets pages in the same project HTML
```

Derived HTML embeds exact source bindings when present:

```text
asset-requirements-sha256
voice-requirements-sha256
voice-production-sha256
```

## Acceptance boundary

When `work/asset-requirements.md` exists, **PRD Handoff** binds its exact bytes:

```text
Accepted Asset Requirements SHA256: <sha256>
```

When absent:

```text
Accepted Asset Requirements SHA256: none
```

Changing Production Assets after acceptance makes PRD Handoff stale even when the PRD semantic version is unchanged.

## Stop rules

- no asset-category dashboard;
- no title-based joins;
- no compatibility field aliases;
- no behavior disguised as assets;
- no duplicated canonical Voice wording in `asset-requirements.md`;
- no generation-settings database or SFX manifest by default;
- no filler resource for visual symmetry;
- no Production Assets change that silently rewrites accepted PRD meaning;
- stop when every real resource has stable Owner/Moment/Resource identity and an actionable source-supported brief.
