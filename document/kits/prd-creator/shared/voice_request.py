"""Offline ElevenLabs speech/dialogue preview bound to approved Voice source.

No provider calls, credentials, paid requests, saved output, or audio claims.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from .voice import VOICE_MODEL_LABELS, parse_production, parse_requirements

# Reviewed ElevenLabs model/endpoint documentation: 2026-11-03.
SPEECH_LIMITS = {"eleven_v4": 10_000, "eleven_v3": 5_000}
DIALOGUE_RECOMMENDED_CHARS = 2_000
DIALOGUE_MAX_VOICES = 10
PROVIDER_ID = re.compile(r"^[A-Za-z0-9_-]{10,128}$")


def _blocked(message: str, next_step: str) -> dict[str, Any]:
    return {
        "status": "blocked",
        "message": message,
        "next_step": next_step,
        "paid_requests_made": 0,
        "generation_authorized": False,
        "audio_verified": False,
    }


def prepare_preview(
    project: Path, selections: list[str], requested_model: str | None
) -> dict[str, Any]:
    """Return an exact native provider body, never send it to ElevenLabs."""
    production = parse_production(project / "work" / "voice-production.md")
    requirements = parse_requirements(project / "work" / "voice-requirements.md")
    recorded = production.generation_model
    if recorded and requested_model and recorded != requested_model:
        return _blocked(
            "Chosen model differs from the model recorded in Voice Production.",
            "Use the recorded model or revise the canonical model choice first.",
        )
    model = requested_model or recorded
    if not model:
        return _blocked(
            "Generation model is not selected. Legacy scripts remain valid.",
            "Add 'Generation Model: eleven_v4' or pass --model eleven_v4.",
        )
    if model not in SPEECH_LIMITS:
        return _blocked(
            "This preview supports Eleven v4 or approved legacy Eleven v3.",
            "Select a supported pre-produced model, not real-time Turbo.",
        )

    entries = {
        entry.voice_id: (entry, section.owner_id)
        for section in production.sections
        for entry in section.entries
    }
    turns: list[dict[str, str]] = []
    moments: set[tuple[str, str]] = set()
    seen: set[str] = set()
    actor_voices: dict[str, str] = {}
    for selection in selections:
        source_id, separator, real_id = selection.partition("=")
        if not separator or not source_id or not PROVIDER_ID.fullmatch(real_id):
            return _blocked(
                "A map Voice ID and an actual ElevenLabs voice ID are required.",
                "Use --voice VO-INTRO-01=ACTUAL_ELEVENLABS_VOICE_ID.",
            )
        if source_id in seen:
            return _blocked(
                "Map Voice ID was selected twice.",
                "Select each map Voice ID once, in speaking order.",
            )
        seen.add(source_id)
        match = entries.get(source_id)
        requirement = requirements.get(source_id)
        if match is None or requirement is None:
            return _blocked(
                "Selected map Voice ID is absent from approved Voice sources.",
                "Choose a VO-... ID shown in the current project.",
            )
        entry, owner = match
        if entry.speaker.casefold() != requirement.speaker.casefold():
            return _blocked(
                "The Speaker differs from the approved Voice requirement.",
                "Repair Voice Production before preparing a request.",
            )
        if owner != requirement.owner_id:
            return _blocked(
                "The Voice Owner differs from the approved requirement.",
                "Repair the source Owner before preparing a request.",
            )
        actor_key = requirement.speaker.casefold()
        known_voice_id = actor_voices.get(actor_key)
        if known_voice_id is not None and known_voice_id != real_id:
            return _blocked(
                "The same Speaker has different ElevenLabs voice IDs in one dialogue.",
                "Use one consistent provider voice ID for this Speaker; any intended "
                "recast requires an approved casting decision before generation.",
            )
        actor_voices[actor_key] = real_id
        turns.append({
            "voice_id": source_id,
            "speaker": entry.speaker,
            "provider_id": real_id,
            "text": entry.performance,
        })
        moments.add((requirement.owner_id, requirement.moment_id))
    if not turns:
        return _blocked(
            "No Voice line selected.",
            "Pass --voice VO-ID=ACTUAL_ELEVENLABS_VOICE_ID.",
        )

    if len(turns) > 1 and len(moments) != 1:
        return _blocked(
            "Selected Voice lines belong to different game moments.",
            "Use only the same Owner + Moment for one dialogue request.",
        )
    if len(turns) == 1:
        turn = turns[0]
        if len(turn["text"]) > SPEECH_LIMITS[model]:
            return _blocked(
                "The source text exceeds this model's documented character limit.",
                "Split at approved language boundaries and retain the required meaning.",
            )
        request_path = "/v1/text-to-speech/" + turn["provider_id"]
        body: dict[str, Any] = {"text": turn["text"], "model_id": model}
        kind = "Single voice"
    else:
        if len({t["provider_id"] for t in turns}) > DIALOGUE_MAX_VOICES:
            return _blocked(
                "More than ten different provider voices are selected.",
                "Split the scene at an approved turn boundary.",
            )
        if sum(len(t["text"]) for t in turns) > DIALOGUE_RECOMMENDED_CHARS:
            return _blocked(
                "Dialogue exceeds the local 2,000-character reliability threshold.",
                "Split at an approved turn boundary and review continuity.",
            )
        request_path = "/v1/text-to-dialogue"
        body = {
            "inputs": [
                {"text": t["text"], "voice_id": t["provider_id"]}
                for t in turns
            ],
            "model_id": model,
        }
        kind = "Dialogue"
    return {
        "status": "prepared",
        "message": (
            f"{len(turns)} Voice line(s) prepared for review; no audio generated."
        ),
        "kind": kind,
        "model_id": model,
        "model_label": VOICE_MODEL_LABELS[model],
        "voice_lines": [
            {"map_voice_id": t["voice_id"], "speaker": t["speaker"]}
            for t in turns
        ],
        "path": request_path,
        "body": body,
        "next_step": (
            "Confirm real voice IDs, model availability, rights, privacy and costs; "
            "then copy the request and listen before approving audio."
        ),
        "source_proof": "mechanical Voice validator passed",
        "provider_checked": False,
        "paid_requests_made": 0,
        "generation_authorized": False,
        "audio_verified": False,
    }
