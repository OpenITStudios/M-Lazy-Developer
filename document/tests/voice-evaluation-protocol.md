# Voice Quality Evaluation — Operator Protocol

**Prepared, NOT EXECUTED.** Opt-in source-blind evaluation of Eleven v4 Voice Production. No API call, test audio, in-game playtest or paid generation is authorized by these files. This is not an extra production stage, schema, state, scorecard database, or client project. Keep synthetic fixtures and private output separate.

## A. Source-only calibration (possible without ElevenLabs)

1. Pin `develop` HEAD, producer model/version and settings. Release a **single** selected VQ case from `voice-evaluation-cases.md` to a fresh producer with only current necessary Voice Production rules. Do not share this protocol, `voice-evaluation-key.md`, later cases, previous candidates or review answers.
2. For justified Voice, the producer supplies exact speech text, Speaker, intended actor baseline, optional acting tags, estimated (not measured) duration, model/surface plan, pronunciation approach and explicit missing facts. Where the source supports no Voice, SFX only or an unresolved material decision, the producer returns that bounded outcome instead of forced speech. Where a case supplies a trigger, recipient or existing cue, preserve that interface in the proposed requirements, outside the speech payload. The synthetic case does not create a valid real-world `voice_script_ready`.
3. Preserve source, unmodified first output and settings outside tracked repo. A **different reviewer**, before seeing the key, records source-backed missing/added meaning, wrong identity, unsupported claims, pronunciation/timing uncertainty and casting risks. Where applicable, check the listener-specific event truth, unnecessary duplication, and whether the proposed communication remains valid for the stated trigger; do not presume actual playback or mix behavior.
4. Seal the first independent review, then compare with `voice-evaluation-key.md`. Record any disagreements or reviewer contamination. Source-only findings cannot certify heard pronunciation, naturalness, continuity, duration or audio quality.

## B. Optional audio A/B with explicit rights, budget and generation approval

To isolate directional prompting, keep **model, actual voice ID, spoken words, API surface, settings, dictionary, language and context fixed** for A/B:
- **A (baseline):** `eleven_v4` with source-faithful natural text and minimal directions.
- **B (directed):** same v4 text and controls, adjusting only precisely targeted vocal direction/Audio Tags.
- **C (optional polished):** source-conserving rewritten text plus directions; end-to-end comparison, **not** tag-only causation.
- **D (optional legacy v3):** only for a suitable previously approved legacy voice/prompt. Label as migration, not a clean one-variable comparison when other parameters change.

**Provider preflight:** inspect the actual outbound `model_id` and voice IDs, not just written policy. Create Speech defaults to Multilingual v2 and Create Dialogue defaults to v3. V4 must be explicit. Verify available model/voice, selected endpoint/settings, rights, credits, dictionary locators/version and case-sensitive terms, request text length, speaker count, consent, and privacy. For Dialogue, target total `inputs[].text` <=2,000 characters, <=10 unique `voice_id` values. Zero-retention can disable request stitching; do not silently re-enable history to fix continuity.

Freeze the same candidate-selection allowance in A and B to prevent cherry-picking. Use blinded opaque filenames; seal the condition-to-file key and randomize/counterbalance A-B versus B-A playback order. Independent listeners first assess sound **without prompts** (naturalness, actor identity, emotion, stray SFX, intelligibility and dialogue response), then with approved text (fact omissions, numbers, pronunciation and real duration). Keep levels comparable without passing off loudness as acting improvement. Repeated announcer VQ-01–05 must be judged as a sequence; multi-actor VQ-06 as a full exchange.

Reviewer outcome per paired case: **A preferred / B preferred / no reliable difference / both unacceptable**, plus a specific audible reason. These are temporary external review notes, not new canonical acceptance fields. Material fact change, invented reward, critical mispronunciation, wrong speaker, truncation or violated hard sync makes that take unacceptable irrespective of preference. Use measured complete audio for timing; ASR can assist omission checks but is not proof of emotion. Actual game-mix claims require playback under target Minecraft conditions, not isolated MP3 listening.

## C. Failure/unsolvable-path routing

| Actual observation | First investigation | If persistent |
|---|---|---|
| Wrong mechanic, missing approved fact or uncertain name | Voice Requirements / approved PRD | Return to project authority; no invented fix |
| Flat, overacted or ignored vocal tag | Same-content re-take, then one class of actor/direction change | Approved recast or human pickup |
| Accent, timbre or language switches unpredictably | Stable voice ID, compatible accent, context, settings | Different approved voice or recorded actor |
| Pronunciation, acronym or numbers wrong | Approved spoken form, alias, checked IPA or compatible dictionary | Heard alternate voice/human pickup |
| Voice tag produces environmental effect | Narrow vocal tag | Move non-dialogue SFX to Production Assets |
| Dialogue truncated, limit exceeded or reaction disjointed | Explicit v4 request, size/voice count, continuity/privacy | Split at exact approved beats, edit joined audio |
| Hard timing impossible with unchanged meaning | Reduce only nonessential wording; measure | Return cue/timing decision upstream; alternate edited take |
| Standalone audio good, in-game bad | Codec, mix, triggers, device | Downstream implementation/game-audio QA |
| Voice/model/access/privacy prohibits intended route | Check actual entitlements and retention | Supported alternate route or BLOCKED |

### Evidence/stop rule

Keep actual project/clip materials outside the tracked repository. For an approved audio evaluation retain only useful provenance: case and source SHA, exact prompt, model/voice/settings, attached dictionary/context, selected audio checksum, measured time, blind reviewer observations, first wrong owner and unresolved dependency. Do not claim statistical generality from a small pilot; this internal A/B protocol does not claim full ITU P.808 compliance.

Report **source/script**, **heard audio**, and **in-game playback** separately; `NOT EXECUTED` remains truthful without matching evidence. STOP at a supported result or a documented dependency requiring upstream approval—not after arbitrary extra regenerations.

Sources: https://elevenlabs.io/docs/api-reference/text-to-speech/convert ; https://elevenlabs.io/docs/api-reference/text-to-dialogue/convert ; https://elevenlabs.io/docs/overview/capabilities/text-to-speech/best-practices ; https://www.itu.int/rec/T-REC-P.808-202106-I/en .
