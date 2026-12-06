# Voice Production — Eleven v4 Default, Eleven v3 Exception

Status: active Voice Production procedure  
Model policy: **Eleven v4 for new pre-produced Voice; v3 only for accepted/calibrated legacy work**

## Purpose

Voice Production turns approved Voice Requirements into production-ready model-aware ElevenLabs speech while preserving **communication, naturalness, actor identity, expression, pronunciation, and continuity**.

**Default user experience:** "Buatkan Voice untuk map ini" → AI reads current approved context, writes one recommended script per justified VO, checks it internally against required meaning and actor continuity, then presents the message, short acting reason and final copyable prompt. Users need not operate context/compose/review tools. `voice-context`, `--compose`, `--review-candidate` and `voice-preview` are optional diagnostic/provider-handoff aids, not a mandatory chain; use only when necessary. Ask only for a material missing decision. Report actual outputs, never claim saved artifacts or audio without evidence. Script readiness is not heard audio quality.

```text
Voice Requirements
→ recover communication + performance intent
→ Actor Baseline / Voice Fit
→ natural spoken-language rewrite
→ Expression Coverage
→ pronunciation/language pass
→ continuity planning
→ conservation gates
→ Voice Script Readiness
→ canonical work/voice-production.md
→ optional Generation Mode later
```

`work/voice-production.md` remains the sole canonical Voice wording/performance owner.

# Operating modes

## Preparation Mode

Use for writing/review without generating audio.

Preparation may establish:

- natural spoken wording;
- Target Voice Profile / selected-voice fit;
- Actor Baseline and no-drift boundary;
- exact Audio Tags and expression transitions;
- pronunciation/language strategy;
- generation surface/context plan;
- Estimated Duration.

It does **not** claim heard pronunciation, measured duration, or audio quality.

## Generation Mode

Use only when actual generation/review is requested.

```text
independent Voice ID
→ Eleven v4 Create Speech; explicit `model_id`

connected same-Speaker narration
→ use adjacent text/request context only if chosen model/endpoint supports it

same Moment + multiple speakers + response dependency
→ Eleven v4 Create Dialogue; explicit `model_id`

live/real-time-only case
→ evaluate eleven_v4_turbo on its documented streaming route

legacy accepted v3 project
→ retain calibrated model, voice and controls

long-form editorial/timeline work
→ current ElevenCreative Studio when useful
```

Generation grouping/context is ephemeral. Existing `VO-...` identities remain canonical.

# Canonical output contract

```text
# Voice Production
Source Voice Requirements: <revision> / work/voice-requirements.md | sha256:<sha>
Generation Model: eleven_v4

Voice Cast:
- <Speaker>: <selected voice or target profile>

## <Gameplay Section>
Owner ID: <Voice Requirements Owner ID>

### VO-... — <Title>
Type: <Voice Requirements Type>
Speaker: <Voice Requirements Speaker>
Estimated Duration: <range>
Performance Intent: <optional concise acting style and source-grounded reason>

```performance
<exact model-specific performance payload>
```
```

For new projects, record `Generation Model: eleven_v4` once near the source header. The optional `Generation Model: eleven_v3` is for approved legacy work. Existing scripts without a model remain valid, but the HTML shows **Not selected** rather than making a false model claim.

**Operator path:** check the VO ID, speaker, voice/target profile and model in Production Assets; obtain the real ElevenLabs voice ID; run the offline command below; copy the reviewed request; listen before approving audio.

```bash
python document/tools/prd.py --production voice-preview workspace/projects/<project-id>/design/prd \
  --voice VO-INTRO-01=ACTUAL_ELEVENLABS_VOICE_ID
# Add --model eleven_v4 for a legacy file missing Generation Model.
# Repeat --voice in speaking order for a dialogue in one Owner + Moment.
```

The offline preview does not call ElevenLabs, confirm account access, or assess heard audio.

**Readable Voice handoff:** each Voice item shows (1) the required message sourced from Voice Requirements, (2) the optional human-authored `Performance Intent` rationale, and (3) the exact final TTS prompt. Technical details, exclusions and timing are progressively disclosed. Write one plain-language style and the scene-grounded reason in `Performance Intent`, for example `Performance Intent: Calm and welcoming, because the player is hearing the first briefing.` It does not enter the ```performance``` provider payload. Legacy Voice Production without this optional field remains valid and displays an honest missing-explanation note; the renderer never invents rationale.

Keep Actor Baseline maps, expression maps, pronunciation reasoning, candidate history, and generation-group metadata out of the canonical format unless an existing owner genuinely needs them.

# Authority boundary

Recover current facts in this order:

1. matching `work/voice-requirements.md`;
2. accepted PRD/project meaning only for missing delivery-relevant context;
3. current `work/voice-production.md` when revising;
4. approved same-project voice/performance/pronunciation evidence;
5. current ElevenLabs references for production technique.

Voice Production may decide reversible craft: spoken phrasing, thought groups, expression tags, Estimated Duration, actor-fit assessment, pronunciation representation, generation surface/context, and settings.

Return upstream to Voice Requirements or project authority for changes to established character identity, material accent/relationship/lore, Voice scope, Speaker, Channel, Trigger, Purpose, mechanic, result, reward, or authoritative timing truth.

# Model-aware ElevenLabs baseline

```text
Default for new pre-produced Voice: model_id eleven_v4
Single Speaker: Create Speech; reactive multi-Speaker scene: Create Dialogue
V4 settings: Stability + Similarity, PVC Clone Strength when applicable
Do not assume v4 Speed/Style sliders or transfer v3 Stability modes
Enhance: OFF for a reviewed prompt unless changes are reviewed again
Legacy v3: keep only as a project-calibrated exception
```

Choose actual settings on the selected model/surface. Generic API settings fields do not prove that a given v4 product UI exposes those controls. Source: `references/elevenlabs/v4-production-reference.md`.

# Preparation quality model

## Source-bound scene-to-performance direction

For complex scenes, the AI reads the current approved Voice Requirements, Speaker context and timing once, writes a natural draft and performs one conservation review internally. `voice-context --compose` remains an optional handoff between separate writing environments; `--review-candidate` diagnoses a problematic draft. Neither decides acting automatically, saves Voice Production, nor proves audio quality. Use a short source-grounded `Performance Intent` when helpful; keep it outside the exact ```performance``` payload.

For each VO ID, derive an ephemeral acting decision from the approved Speaker, Moment, Trigger, Channel, listener/player need, required communication, exclusions, timing truth and approved emotional stakes. Identify opening state, local reaction/turning point, and intended landing. Return missing material gameplay or character truth upstream; never invent it or persist a parallel acting registry.

```text
approved scene + Speaker/actor baseline
→ one listener-facing job per thought group
→ natural spoken wording
→ emotion, pace and projection deltas at material beats
→ selective vocal Audio Tags, if necessary
→ pronunciation, timing, continuity and conservation review
```

For the applicable communication job, prioritize the fact or action the listener needs at that moment. An urgent cue should be immediately comprehensible without relying on an unseen HUD; approved narrative or dialogue can instead preserve setup, subtext and reaction where they carry the scene's meaning. Do not apply announcement brevity to every story line or embellish a warning into new gameplay. If multiple required facts compete within a real timing constraint, compress wording first; return a material conflict rather than silently dropping facts or changing the window.

A naturally sufficient baseline requires zero tags; tag count is not a quality proxy. For recurring actors, audition contrasting approved Moment types when casting/continuity is uncertain, not as an obligatory ritual.

## 1. Voice Intent Completeness

Map Voice Requirements into one internal performance picture:

```text
Communication Job   ← Function + Purpose
Listener State      ← Trigger + Channel
Information Payload ← Must communicate
Listener Outcome    ← Purpose
Speaker Owner       ← Speaker
Hard Timing Truth   ← optional Timing Constraint
Scope Guardrails    ← Must not add/repeat
```

Recover only missing delivery context. Do not invent hard timing constraints or reopen the full PRD for richer prose.

## 2. Actor Baseline / Voice Casting

Before per-line acting direction, establish the recurring Speaker as an actor.

Internal Actor Continuity Map:

```text
Identity / Timbre
Native Cadence
Baseline Energy
Baseline Projection
Emotional Range
Projection Range
Language / Accent
Persona / Social Stance
No-Drift Boundary
Pronunciation Risk
```

Then treat each Moment as a **delta from that baseline**.

```text
Actor Baseline
→ MOM-01 delta
→ MOM-02 delta
→ MOM-03 delta
```

A local `[urgent]`, `[relieved]`, or `[uneasy]` direction must not mutate the Speaker into a different personality.

Voice-fit result may be:

```text
GOOD FIT | LIMITED FIT | RISKY FIT | UNKNOWN
```

Do not rescue a risky actor with increasingly complex tag stacks. For a recurring Speaker, choose the voice that covers the broadest required project envelope, not merely one impressive line. Where a role spans different approved states, compare calm, urgent and resolved performance with the same `voice_id`; local emotion must not recast the actor.

Detailed owner: `references/elevenlabs/v3-voice-casting-continuity.md`.

## 3. Natural spoken-language pass

Make the line speakable before directing it.

```text
requirement meaning
→ plausible speech at this moment
→ remove document/specification scaffolding
→ natural thought groups
→ preserve every required fact
```

Prefer direct spoken verbs, listener-first order, context-aware references, appropriate contractions, sentence-length variation, and a clean landing.

Avoid accidental PRD syntax, repeated obvious context, uniform rhythm, fake-human filler, and overloaded instruction sentences.

Naturalness is register-correct, not universally casual.

Detailed owner: `references/elevenlabs/v3-naturalness.md`.

### Listener comprehension for short gameplay announcements

Do an **eyes-off-screen listener pass** before choosing Audio Tags:

- Identify the important object explicitly when context is ambiguous. `Enemy flag` or `Your flag` can be clearer than `their flag` or `they`; pronouns are acceptable if genuinely unambiguous.
- Use the correct state verb. `Taken`, `dropped`, `returned` and `captured` cannot be substituted. Do not say `scored` in place of an objective event unless the approved job is specifically to report score.
- For a warning that requires action, prefer **threat/location → defended objective/action**, e.g. `Enemy at your base! Defend the flag!` for a verified base-defense alert. The example does not broaden any source-approved activation zone.
- Translate system labels into player meaning. `Golem defeated! Capture the Control Point!` can be better than `Control Point unlocked!` **only if** valid defeat really enables that action. Do not invent points, rewards, sudden death or other mechanics to add excitement.
- Keep one strong communication beat per cue. Remove duplicate HUD narration, filler, confusing rephrases and redundant tags. A voice direction enhances the sentence; it cannot rescue an inaccurate or ambiguous message.

When the wording depends on unresolved gameplay or listener facts, return to **Voice Requirements**. The exact provider `performance` payload contains acting direction plus spoken words only; triggers, developer notes, exclusions and human `Performance Intent` remain outside it.

## 4. Expression Coverage

Preserve acting deliberately after wording is natural.

```text
Baseline State
Emotion
Attitude / Subtext
Projection
Pace / Rhythm
Intensity / Energy
Cognitive State
Reaction Event
Transition Points
Landing
```

Core rule:

```text
material expression sufficiently explicit in actor + text + punctuation + context
→ no redundant tag required

material expression ambiguous / under-directed
→ precise Audio Tag near affected beat
```

Material opening states should be anchored at the opening. Material state changes should be directed at the transition. Reactions belong at their event point.

Tag count is not the target. **Complete expression coverage without redundant direction** is the target. V4 benefits from precise *vocal* descriptions near the affected beat (for example `[low, controlled urgency]`); ambiguous tags can become sound effects. Keep non-dialogue game/environment SFX in Production Assets, and confirm performance by hearing the selected voice.

```text
1 tag               → preferred when sufficient
2 simultaneous tags → valid for different compatible dimensions
3+                  → exceptional / concrete reason or project calibration
```

Detailed owner: `references/elevenlabs/v3-expression-direction.md`.

## 5. Thought groups / prosody

One thought group should have one dominant communication/performance job.

```text
spoken wording
→ thought groups
→ punctuation / line structure
→ selective CAPS
→ Audio Tags for explicit acting
```

Punctuation shapes linguistic rhythm; Audio Tags direct acting state. Eleven v4 and v3 reject SSML `<break>`; v4 pronunciation can use inline `/IPA/` or a compatible dictionary, not SSML `<phoneme>`.

## 6. Duration planning

Honor an authoritative Voice Requirements Timing Constraint first, then plan `Estimated Duration`.

```text
target range | hard maximum | fixed-sync
```

Do not rescue oversized scripts with `[rushed]`, punctuation spam, or aggressive Speed. Compress wording without deleting required communication/expression. Distinguish a plausible text estimate from measured audio, including pauses and required emotional beats. A hard maximum or fixed sync requires matching measured evidence before claiming it is met. If faithful wording cannot plausibly fit, surface the specific conflict at the appropriate source owner instead of silently changing the timing, trigger or message.

Detailed owner: `references/elevenlabs/v3-duration-planning.md`.

## 7. Language & Pronunciation Pass

Before generation, detect only materially risky spoken forms:

```text
proper names
project/game terminology
acronyms
numbers / dates / coordinates / symbols
foreign/code-switched terms
repeated technical vocabulary
```

Use the smallest reliable control:

```text
ordinary word → normal text
ambiguous number/date/symbol/acronym → explicit spoken form / alias
unusual proper noun → accurate inline /IPA/ on v4 or compatible pronunciation dictionary
repeated critical term → pronunciation dictionary
heard + approved → project calibration
```

Prefer a voice suited to the target language/accent. Eleven v4 supports inline IPA and compatible IPA/CMU dictionary rules, but transcription must not be invented or approved without listening. Test code-switching, Minecraft terminology and names with the actual voice. API `language_code` may help where a supported endpoint needs a dominant language, but must not erase intentional language switches.

Pronunciation risk may be identified in Preparation Mode; approval requires heard evidence.

Detailed owner: `references/elevenlabs/v3-pronunciation-language.md`.

## 8. Continuity planning

### Independent line
Generate standalone when genuinely standalone.

### Connected same-speaker narration
Use relevant `previous_text / next_text` or neighboring request IDs only if the chosen model/endpoint documents support. Never assume v3 continuity parameters transfer automatically to v4.

Treat each new TTS request as a possible acting reset. If a material state must continue at the next clip opening, re-anchor that state explicitly.

### Cross-speaker interaction
Use Text to Dialogue when later turns materially react to earlier speakers in the same approved Moment. For new production specify `model_id: eleven_v4` (the current Create Dialogue default is `eleven_v3`). Keep exact canonical per-turn payload and actor-relative direction. Current endpoint guidance: at most 10 unique `voice_id` values and 2,000 total input characters per request.

### Long-form
Split at semantic/emotional boundaries, not equal character counts. Use current Studio when paragraph-level editing/continuity is the real need.

# Conservation gates

## Communication Conservation

Pass only when required facts remain audible, exclusions remain respected, terminology/result/timing truth remain intact, and polish introduces no unsupported project fact.

## Expression Conservation

Pass only when material emotion/subtext/projection/pacing/reaction/transitions remain directed, tags do not contradict the actor/project, generation boundaries do not silently reset required acting, and the landing remains clear.

## Character Continuity Conservation

For recurring Speakers, pass only when:

- actor identity/timbre/persona remain recognizable;
- local emotion remains plausible relative to baseline;
- no line exceeds the actor envelope merely because a tag requests it;
- no-drift boundaries remain intact;
- language/accent behavior stays compatible;
- variation does not collapse into a repetitive template.

## Pronunciation Conservation

Pass only when critical terms have an intentional spoken strategy, language/accent choice is compatible, numbers/acronyms are not materially ambiguous, and unverified pronunciation is not claimed as approved.

These are semantic/craft gates inside Voice Script Readiness, not persisted schema fields.

# Per-line script-ready gate

A line is ready when:

- Voice Intent Completeness is sufficient;
- Owner/Type/Speaker remain exact to Voice Requirements;
- actor baseline/fit is clear enough for preparation;
- wording is natural for register;
- thought-group rhythm/landing are deliberate;
- Expression Coverage is complete;
- critical pronunciation/language risks have a strategy;
- Estimated Duration is plausible and source timing truth is respected;
- continuity/re-anchoring is planned when needed;
- Communication Conservation = PASS;
- Expression Conservation = PASS;
- Character Continuity Conservation = PASS when recurring Speaker context exists;
- Pronunciation Conservation = PASS;
- exact canonical wording revision is known.

Generation readiness additionally requires the intended actual voice and current settings.

# Integrated Voice Script Readiness

Review the current scope once; do not create scorecards.

| Lens | Ready when... |
|---|---|
| Communication | Required meaning survives; unsupported meaning was not added. |
| Naturalness | Speech is speakable and register-correct. |
| Actor | Voice fit covers required range and recurring identity remains stable. |
| Expression | Material acting states/transitions have sufficient direction. |
| Pronunciation | Critical spoken forms have an intentional production strategy. |
| Timing | Density/duration are plausible without sacrificing meaning/expression. |
| Continuity | Narrative, dialogue, and acting arcs survive boundaries. |
| Operator | Exact prompt, voice, surface, settings, and special context are usable without guessing. |

Conceptual result: **Voice Script Readiness: PASS | FAIL**.

# Generation handoff

Before actual generation, know:

```text
Model: eleven_v4 by default; eleven_v3 by approved/calibrated exception
Surface: Create Speech | Create Dialogue | Studio (or verified real-time v4 Turbo)
Speaker(s): exact project Speaker(s)
Voice(s): actual ElevenLabs voice_id(s)
Voice source/type: when useful for reproducibility
Actor fit: reviewed
Model-supported Stability/Similarity and optional PVC Clone Strength
Do not copy v3 Stability labels or assume v4 Speed/Style controls
Explicit `model_id` on any API generation
Prompt(s): exact canonical payload(s)
Expression Coverage
Timing mode
Continuity context
Language / pronunciation setup
Enhance: OFF unless rewritten output is re-reviewed
```

Do not rely on a voice display name alone as durable production identity. Current ElevenLabs Default voices are scheduled to expire on **2026-12-31**; projects using one should be re-cast intentionally before expiry rather than treating a suggested replacement as identical.

# Candidate iteration after generation

ElevenLabs output is nondeterministic. One weak take does not prove a prompt defect.

```text
reviewed prompt + same voice/settings/context
→ same-content candidate/regeneration first
→ repeated defect?
   no  → choose best acceptable take
   yes → diagnose first wrong owner
```

Freeze the comparison unit during initial candidate review:

```text
text + tags
voice_id
model
settings
language/pronunciation setup
surface
continuity context
```

After a repeated defect is established, change **one variable class at a time**:

```text
wording
OR expression direction
OR voice
OR settings
OR pronunciation/language
OR surface/context
```

Do not require a ritual number of takes. `seed` is best-effort consistency, not guaranteed determinism.

Detailed owner for current default: `references/elevenlabs/v4-production-reference.md`; retained v3 candidate craft: `references/elevenlabs/v3-candidate-iteration.md`.

# Heard-problem routing

| Heard problem | First action |
|---|---|
| isolated glitch | same-content candidate/regeneration |
| flat / missing emotion | Expression Coverage / tag placement |
| state change missing | transition direction |
| overacted / synthetic | redundant tags/punctuation + actor fit + Stability |
| cue repeatedly ignored | actor fit before more tags |
| character sounds like a different person | Actor Baseline / no-drift boundary |
| accent consistently wrong | voice-language fit |
| critical name/acronym wrong | pronunciation control |
| short connected clip detached | continuity context + opening re-anchor |
| dialogue interaction disconnected | Text to Dialogue / dialogue candidate review |
| too long | spoken load first |

# Blind-spot fallback: when the model cannot solve the issue

This is a bounded decision ladder, **not** another persisted machine state. Do not mistake `voice_script_ready` for audible speech quality.

| Repeated observation | Diagnose first | If still unsolved |
|---|---|---|
| Wrong facts, unsupported new rewards or missing instructions | Voice Requirements / accepted PRD meaning | Return to authoritative project decision; never fabricate facts to fix audio |
| Flat, overacted or ignored emotion tag | Same-text candidate → expression beat → voice fit, one change class at a time | Authorized voice recast or human recording; never infinite tag stacking |
| Character identity or accent changes | Actual `voice_id`, language, settings, context | Approved recasting or human pickup; a seed is not a voice-identity guarantee |
| Pronunciation keeps failing | Approved spoken form → alias → correct v4 IPA/dictionary; then heard review | Different voice or human pickup; invented IPA is not a fix |
| Tag creates SFX | Precise vocal tag instead of ambiguous sound-event tag | Remove tag and generate non-dialogue SFX under Production Assets |
| Dialogue truncates or loses reaction | Explicit model, supported endpoint, <=2,000 total characters / <=10 unique voice IDs, continuity/privacy compatibility | Split exact approved turns at semantic boundaries; edit and verify joined audio |
| Hard timing cannot fit intact meaning | Remove unneeded spoken load, measure real audio | Change trigger/sequence only after upstream approval or use approved edited take |
| Audio clean standalone but inaudible in Minecraft | Downstream game audio mix / format / playback | Implementation/audio QA, not more script rewrites |
| Voice/model inaccessible or privacy blocks stitching | Exact request/entitlement, retention and rights | Supported alternative or remain BLOCKED; never bypass privacy/authorization |

Do not force a PASS when an authorized solution is unavailable. The documented problem must retain one first-wrong-owner, evidence and a concrete next decision. The optional **source-blind 12-case benchmark** and controlled audio A/B procedure are in `tests/voice-evaluation-protocol.md`; its fixtures are not real project facts or another mandatory production stage.

# Approval lock

After actual audio approval:

1. approved exact prompt remains canonical for that Voice ID;
2. synchronize user-edited prompt if applicable;
3. rebuild only affected derived scope;
4. retain actual `voice_id`, settings, pronunciation, timing, seed/context, and selected-take evidence only when useful;
5. retain proven actor/expression/pronunciation behavior as project calibration, never as new project facts.

# Stop rule

Preparation stops when:

```text
Communication Conservation = PASS
Expression Conservation = PASS
Character Continuity Conservation = PASS when applicable
Pronunciation Conservation = PASS
Voice Script Readiness = PASS
```

Do not add schemas, manifests, scorecards, approval layers, alternate workflow names, or more theory after the requested scope is ready.

# References

- current model-specific v4 behavior → `references/elevenlabs/v4-production-reference.md`
- the `v3-*` sources below remain for transferable craft/legacy projects, but not for inherited v4 controls
- naturalness → `references/elevenlabs/v3-naturalness.md`
- expression → `references/elevenlabs/v3-expression-direction.md`
- actor casting/continuity → `references/elevenlabs/v3-voice-casting-continuity.md`
- pronunciation/language → `references/elevenlabs/v3-pronunciation-language.md`
- candidate iteration → `references/elevenlabs/v3-candidate-iteration.md`
- tag/text controls → `references/elevenlabs/v3-performance-writing.md`
- duration → `references/elevenlabs/v3-duration-planning.md`
- Dialogue → `references/elevenlabs/v3-dialogue-generation.md`
- settings/Studio/API → `references/elevenlabs/v3-production-reference.md`
- source authority → `references/elevenlabs/source-register.md`