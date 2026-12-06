---
id: document.knowledge.decisions.listener-first-voice-announcements
class: DOCUMENT
domain: knowledge
role: GUIDE
authority: CANONICAL
lifecycle: ACTIVE
---

# Listener-First Voice Announcements — CTF Lessons

Date: 2026-11-04
Status: durable cross-owner learning, **not** approval of any CTF script or generated audio.

## Context

Multiple user revisions of a CTF Level 2.0 draft and copyable Voice HTML exposed **semantic and communication failures before synthesis**. Attractive text and Audio Tags did not guarantee that a player hearing the cue could understand the object, situation or required action.

| Rejected or weak example | Failure | Reusable lesson |
|---|---|---|
| `Enemy flag acquired! Return to your scoring area!` | Spoken system log; unclear whether carrier or whole team is addressed | Resolve listener and communication job first |
| `Their flag is down!` | Ambiguous referent in fast gameplay | Name `Enemy flag` or `Your flag` when ownership matters |
| `They've scored! Fight back!` | Scoreboard narration replacing the objective event | Prefer confirmed objective-state language |
| `Control Point unlocked!` / `Control Point locked! Golem returned!` | Internal labels and repetitive stages | Say the useful confirmed consequence or immediate action; consolidate duplicate moments |
| `Enemy at your flag! Defend the base!` | Inverted threat/location and thing to protect | Threat/location before action, without broadening the real trigger |
| Voice for every flag return, buff, progress and reappearance | Audio clutter and events better handled through HUD/SFX | Screen for actual VO necessity |
| Overbuilt TTS HTML with side gameplay panels | Operator cannot rapidly copy the needed prompt | Honor a minimal copy surface when requested; retain developer data in the canonical owner |

## Decision and ownership

**Voice Requirements** — [EXTRACTION.md](../../../kits/prd-creator/voice/EXTRACTION.md) determines `whether / when / for whom`: valid event, scope, role/team perspective, channel, source truth, listener purpose, exclusions and source timing. One gameplay event may justify two audience-specific cues, one shared cue, or none. Do not add lines for symmetry or narrate every internal state.

**Voice Production** — [PERFORMANCE-WRITING.md](../../../kits/prd-creator/voice/PERFORMANCE-WRITING.md) determines `what it sounds like`: a direct, accurate, speakable sentence with correctly named objective, action-oriented order where helpful, no invented gameplay, and only useful acting direction. A script may be brief without becoming vague.

**Voice Delivery / implementation** keeps the exact TTS provider payload separate from developer trigger/recipient metadata. Downstream playback must not announce obsolete transient states or bleed a team-relative announcement into the wrong audience. Do not invent an additional workflow, machine status, registry or playback engine on the strength of this text-only review.

## Reusable listening review (not a new acceptance schema)

Ask once, for each candidate:

1. **Truth:** Which approved state transition caused this cue? Could an invalid state also trigger it?
2. **Audience:** Which player/team hears it, and can the possessive or pronoun be misunderstood?
3. **Utility:** Is live speech more useful than the HUD or a brief SFX?
4. **Meaning:** Does the wording report the objective and any useful next action, rather than a score/log label?
5. **Timing:** Will this claim remain true when audio actually plays, especially if another event interrupts it?
6. **Performance:** Can a consistent announcer deliver the line naturally with only needed direction?

Examples of source-dependent exclusions: instant flag return on disconnect is not a dropped-flag window; Control Point ownership need not award flag points; Base Alert requires the relevant purchased upgrade and area; Overtime need not mean next capture instantly wins. **Never transfer those example mechanics to another project.**

## What stays project-specific

The reviewed CTF shortlist used **14 core + 7 optional** Voice lines and relegated other events to HUD/SFX. This is not an engine-required number or universal prioritization model. The requested companion HTML was **English-only, one column, Copy TTS only, and no gameplay side panel**. Those are deliverable preferences, not changes to the canonical PRD/Production Assets HTML contract.

Do not commit live project source files, recordings, approved Voice state or generated client HTML to the system repository merely to preserve this learning. The active project's approved source remains authoritative.

## Evidence and stop boundary

This decision is grounded in conversation-level critique of a draft specification and successive HTML/scripts. **No accepted CTF PRD Handoff, actual voice synthesis, acoustic review, measured clip timing, in-game playback, or runtime trigger verification occurred.** The current repository change is documentation-only and may be checked by source inspection; it does not certify audio or production acceptance.

Stop with existing Voice Requirements and Voice Production owners. Add a specific test or implementer guard only for an observed repeatable executable defect that these owners cannot address.
