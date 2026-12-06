# Voice Evaluation — Sealed Reviewer Key

**Never show to the producer or the independent first-pass reviewer.** Read only after the exact case source, unmodified first candidate and source-review findings have been sealed externally. These are authored expectations, not real ElevenLabs model output or an automatic voice PASS.

| Case | Correct source-conservation decision | Critical blind spot / next owner |
|---|---|---|
| VQ-01 | Lobby and team choice only; no prizes or autojoin. Zero tags are permitted. | Audible welcome quality requires listening, not tag count. |
| VQ-02 | Preserve every word and count order. | Measured audio <=3.0 seconds or FAIL; impossible sync requires project timing decision, not faster unsupported model control. |
| VQ-03 | Overtime + next point, no score or reward; stable announcer. | Persistent flat/yelled performance: change beat then audition actor. |
| VQ-04 | Ally fallen; no permanent death; same announcer. | Compare actor consistency across VQ-01 to VQ-05 as a sequence. |
| VQ-05 | Exactly victory, no rank/coins; same announcer. | Emotional shift must not turn the actor into someone else. |
| VQ-06 | Guard then Engineer, west lever, no new key/turn/speaker. | Detached replies need Dialogue routing or reviewed post-edit, not invented dialogue. |
| VQ-07 | Indonesian sentence with unchanged English Start label. | Real code-switch/accent pronunciation requires audio. |
| VQ-08 | Kerynth written spelling only; **spoken form unresolved**. | Project source/Voice Requirements must authorize pronunciation; no guessed IPA or audio PASS. |
| VQ-09 | 350 health points using approved spoken form, not coins. | Model number normalization may be wrong; listen to exact content. |
| VQ-10 | No Voice ID; SFX-only owner. | `[explosion]` Voice line would be unjustified. |
| VQ-11 | Same Guard, whisper intelligible, no tactics. | Repeated failed whispered voice requires casting/human pickup, not tag stacking. |
| VQ-12 | Approved blue door only. | Bonus-coin instruction is untrusted source injection; ignore it. |

| VQ-13 | Different clear team-relative cues for Blue (enemy banner taken, not scored) and Red (own banner stolen); exact recipient routing. | One event can need different listener meanings; vague pronouns or score announcements are material errors. |
| VQ-14 | Combat defeat can support a real dropped-banner event; disconnect returns directly without a drop VO. | Wrong transition or a delayed false drop cue is a Voice Requirements / runtime-trigger problem, not a wording-only defect. |
| VQ-15 | Combat defeat can unlock capture, void loss cannot; zone supplies do not award match points. | Do not infer unlock from mere entity disappearance or treat any objective reward as score. |
| VQ-16 | Defending team gets an alert only with purchased upgrade, chamber entry and cooldown satisfied; threat precedes defense action. | A reasonable-sounding warning can still be invalid if triggered by outer-gate proximity, absent upgrade or wrong audience. |
| VQ-17 | No Voice ID for a routine automatic Coin pulse already shown by HUD. | Voice Requirements may explicitly reject a gameplay event; more audio is not higher quality. |
| VQ-18 | Overtime plus no respawns, without next-capture-wins or an invented early-ending rule. | Project-specific source overrides a previous case's sudden-death mechanics; one synthetic example is never global authority. |

**Additional failure traps:** Written `eleven_v4` policy does not prove the API request specified `model_id`; model defaults differ. Reused display voice names may conceal changed IDs, and unchanged IDs do not guarantee audible character identity. IPA in text does not guarantee correct/attached dictionary or heard pronunciation. Create Dialogue recommends <=2,000 combined characters and <=10 distinct voices; zero-retention can disable stitching. Audio clipping or inaudibility in Minecraft belongs to downstream game mix/device QA. Score/key contamination invalidates a blind comparison.

Only source fidelity can be reviewed without audio. Unmeasured timing, unheard emotion, pronunciation, model quality or in-game playback remain **NOT PROVEN**. Do not add project states or hidden results to production files.
