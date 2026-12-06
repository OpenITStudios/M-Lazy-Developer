# Eleven v4 Production Reference

Status: current for new pre-produced Voice. Official model/API sources checked **2026-11-03**, including the October 26 v4 PVC update.

## Model and surface route

| Need | Route | Guard |
|---|---|---|
| Independent produced VO | `eleven_v4` Create Speech | Explicit `model_id`; Create Speech defaults to `eleven_multilingual_v2` |
| Reactive multi-Speaker scene | `eleven_v4` Create Dialogue | Explicit `model_id`; Create Dialogue defaults to `eleven_v3` |
| Live interactive speech | consider `eleven_v4_turbo` on its documented real-time surface | Not the default for pre-produced Voice |
| Accepted legacy project | retained `eleven_v3` and approved settings | Migrate only with heard/project approval |
| Long-form editorial | current ElevenCreative Studio if useful | Preserve exact VO IDs and sources |

Current Create Dialogue endpoint: maximum **10 unique voice IDs**, recommended **<=2,000 total characters** across `inputs[].text` per request for reliable generation. Those endpoint limits differ from general TTS model character limits. Context request IDs/text are model-dependent; seeds offer only best-effort consistency.

## Direct the scene, not just the voice

For each accepted VO, determine Speaker identity, Moment, Trigger, Channel, player/listener need, source-supported emotional stakes, required and excluded messages, timing truth, opening state and intended landing. Make an ephemeral decision: **Actor Baseline → one communication job per spoken thought group → local acting delta → transition → landing**. Do not invent mechanics, lore, dialogue, relationships or rewards; escalate missing authority upstream. Keep `work/voice-production.md` as the one canonical performance source.

Use natural spoken sentences before adding tags. **Voice selection has the greatest influence, followed by model selection, then settings**, per the official ElevenCreative guide. Casting precedes tag stacking. For recurring voices where fit is uncertain, audition contrasting *approved* moments (calm, urgent and resolution if present) on the same `voice_id`; local emotion must not turn the Speaker into someone else. Within one dialogue request, keep the same actual provider `voice_id` for turns belonging to the same canonical Speaker. The offline preview now blocks a conflicting mapping, but cannot authenticate account voice access or audible identity.

## Audio Tags and prosody

- Use precise, short *vocal* Audio Tags near material beats, e.g. `[low, controlled urgency]`, not a fixed tag-count recipe.
- V4 may interpret an ambiguous tag as a sound effect. Game/environment non-dialogue SFX belong in Production Assets.
- Punctuation, thought groups and selective capitalization shape pacing; v4/v3 do not use SSML `<break>` tags. Never force pace with unsupported controls.
- Avoid changing too many variables during one candidate review. An isolated weak take does not prove a prompt defect.

## Settings and pronunciation

- V4-specific product guidance offers Stability and Similarity; Clone Strength is available for applicable Professional Voice Clones. Style/Speed sliders are not available for v4 in that guide. Generic API voice-setting schemas do not prove model/surface support. Do not inherit v3 Creative/Natural/Robust.
- **2026-10-26 PVC update:** For an actual v4 Professional Voice Clone, `clone_strength` is available from **0 to 1** in Create Speech `voice_settings` or Create Dialogue `settings`. The provider recommends starting at **0** for most cases. Higher values can increase adherence to training samples while limiting performance flexibility. On v4 Dialogue, this setting also governs PVC-versus-IVC use; `use_pvc_as_ivc` is deprecated. Do **not** automatically add clone strength to the minimal offline preview or to ordinary library/IVC/Voice Design assets. Adjust it only for an approved PVC with a specific casting reason.
- The v4 Create Speech model allows up to **10,000 characters**; v3 allows **5,000**. Do not confuse these per-model single-speech limits with the Create Dialogue recommendation of **2,000 characters total across all turns** and its cap of **10 distinct provider voice IDs**. Split a long scene at approved conversation boundaries rather than merging unrelated gameplay Moments.
- Eleven v4 supports inline IPA in forward slashes (for example `/təˈsteɪ/`) and compatible IPA/CMU pronunciation dictionaries, not SSML `<phoneme>`. Dictionary matching is **case-sensitive**, including proper names. Create Speech allows up to **three pronunciation dictionary locators** per request; the real locator and version must be verified separately from the canonical spoken script. Only use linguistically checked phonemes; confirm critical names and game terms by listening.
- Test Indonesian–English switches and abbreviations on the actual voice. `language_code` may help only when supported and consistent with the intended dominant language.
- Estimated Duration is script planning, not measured audio. For hard sync, review actual rendered audio.

## Candidate comparison and acceptance

Freeze text+tags, `voice_id`, `model_id`, settings, dictionary/language and surface/context for same-content regenerations. If a problem repeats, vary exactly one group: wording OR direction OR casting OR pronunciation OR generation settings. Keep selected-take evidence only where useful. Do not mark heard pronunciation, emotion, character continuity, audio artifacts or actual timing PASS from static script review.

## Official source register (checked 2026-11-03)

- https://elevenlabs.io/docs/changelog/2026/9/28
- https://elevenlabs.io/docs/changelog/2026/10/26
- https://elevenlabs.io/docs/overview/models
- https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices
- https://elevenlabs.io/docs/eleven-creative/playground/text-to-speech
- https://elevenlabs.io/docs/api-reference/text-to-speech/convert
- https://elevenlabs.io/docs/api-reference/text-to-dialogue/convert
- https://elevenlabs.io/docs/eleven-api/guides/how-to/text-to-speech/pronunciation-dictionaries
- https://elevenlabs.io/docs/help-center/product/voices/my-voices/what-are-default-voices

Default ElevenLabs voices expire **2026-12-31**; audition replacements before changing an accepted cast.
