---
id: document.foundation.voice-production
class: DOCUMENT
domain: foundation
role: CONTRACT
authority: CANONICAL
lifecycle: ACTIVE
---

# Voice Production — Eleven v4 default / Eleven v3 calibrated exception

Status: active policy

Voice Production turns mechanically ready Voice Requirements into model-aware ElevenLabs speech. New pre-produced Voice defaults to Eleven v4; approved and heard-calibrated legacy projects may retain v3. Script readiness is not an audible-quality claim.

Detailed craft lives in `kits/prd-creator/voice/PERFORMANCE-WRITING.md`.

## Entry

```text
Voice Requirements = voice_requirements_ready
→ Voice Production
```

## Ownership

```text
Voice Requirements
→ source-bound scene/listener/acting-beat review
→ Actor Baseline / Voice Fit across Moments
→ natural spoken-language pass
→ model-aware Expression Coverage / vocal Audio Tags
→ pronunciation/language strategy
→ duration + continuity planning
→ Communication / Expression / Character / Pronunciation conservation
→ Voice Script Readiness
→ work/voice-production.md
```

Voice Production preserves Owner ID, Moment ID, Type, Speaker, scope, required communication, exclusions, and authoritative timing truth from Voice Requirements.

## Canonical format

```text
# Voice Production
Source Voice Requirements: <revision> / work/voice-requirements.md | sha256:<sha>
Generation Model: eleven_v4

Voice Cast:
- <Speaker>: <selected ElevenLabs voice or target profile>

### VO-... — <Line Title>
Type: <Voice Requirements Type>
Speaker: <Voice Requirements Speaker>
Estimated Duration: <production estimate>
Performance Intent: <optional acting style + approved scene reason>

```performance
<exact approved model-specific performance payload>
```
```

Generation Model is a single optional canonical production header. Existing files without it remain valid and display **Not selected**; the renderer never silently claims Eleven v3/v4. The actual provider voice ID must be supplied when previewing a request because a Voice Cast entry may only be a target profile. `tools/prd.py voice-preview` produces a read-only provider request preview, never generated audio.

The optional `Performance Intent` expresses how and why a source-approved line should be spoken, for human review only. It is not an Audio Tag or part of the provider payload. The renderer displays actual Voice Requirements `Must communicate`, then the authored intention, then the exact copyable performance script. If absent, it shows that no separate explanation was recorded rather than inventing one.

Audio Tags are not mandatory syntax, but material expression must have sufficient direction.

## Craft boundaries

Voice Production may decide reversible craft such as wording, thought groups, punctuation/CAPS, Audio Tags for vocal delivery, actor fit, pronunciation representation, Estimated Duration, model-supported settings, generation surface, and adjacent context. Do not map v3 Creative/Natural/Robust Stability labels to v4 or assume v4 supports Speed/Style sliders.

It may not silently change Voice scope, Speaker, Channel, Trigger, Purpose, required communication, gameplay/lore/result/reward, or authoritative timing truth.

## Readiness

Set `voice_script_ready` only when:

- current Voice Requirements validate;
- every required Voice ID has one canonical production entry;
- Owner/Type/Speaker parity is exact;
- wording is natural for speaker/register;
- actor fit and Character Continuity are sound;
- Expression Coverage is complete;
- material pronunciation/language risks have a strategy;
- Estimated Duration is plausible and source timing truth is honored;
- connected narration/dialogue has appropriate continuity planning;
- Communication Conservation, Expression Conservation, Character Continuity Conservation when applicable, Pronunciation Conservation, and Voice Script Readiness pass;
- exact Voice Requirements SHA binding is current.

## Generation routing

```text
independent Voice ID → Eleven v4 Create Speech with explicit `model_id`
connected same-Speaker narration → documented same-model context only
responsive multiple Speakers → Eleven v4 Create Dialogue with explicit `model_id`
real-time only → assess `eleven_v4_turbo` on its documented real-time surface
calibrated legacy work → Eleven v3 with its verified surface/settings
long-form editorial work → current ElevenCreative Studio when useful
```

Generation grouping/context is production routing, not new canonical identity.

Both v4/v3 use bracketed Audio Tags and punctuation, not SSML `<break>`. V4 supports inline `/IPA/` or compatible dictionaries rather than SSML `<phoneme>`. Non-dialogue SFX remain in Production Assets. The Create Dialogue endpoint currently defaults to `eleven_v3` and recommends at most 10 unique voice IDs and 2,000 total input characters per request; specify `model_id` explicitly.

Compare same-content takes before rewriting a correct canonical prompt. Actual audio quality, emotional delivery, pronunciation, continuity and measured timing require heard evidence. Current v4 source: `kits/prd-creator/voice/references/elevenlabs/v4-production-reference.md`.

## Stop rule

Stop when requested Voice Production scope is current. Do not add parallel Voice schemas, expression manifests, settings databases, scorecards, or duplicate acceptance layers.