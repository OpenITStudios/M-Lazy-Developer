from __future__ import annotations

import hashlib
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from prd_fixture import (
    acceptance_text,
    handoff_state_text,
    render_data,
    write_base_project,
    write_render_data,
)

ROOT = Path(__file__).resolve().parents[1]
OPERATOR = ROOT / "tools" / "prd.py"
VALIDATOR = ROOT / "kits" / "prd-creator" / "validator" / "validate_voice.py"
DELIVERY = ROOT / "kits" / "prd-creator" / "renderer" / "delivery.py"


def run_cli(*args: Path | str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, *(str(arg) for arg in args)],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )


def requirements(extra_id: bool = False, type_override: str | None = None) -> str:
    intro_type = type_override or "Main Story"
    text = f"""# Contract Fixture Voice Requirements

Source PRD revision: 1.0.0
Voice system: Narrator and Guide direct communication.

## Intro
Owner ID: journey:journey-begins

### VO-INTRO-01 — Welcome
- Type: {intro_type}
- Function: briefing
- Necessity: required
- Speaker: Narrator
- Channel: Direct
- Trigger: Trial start before active play begins.
- Purpose: Tell the player to begin the trial.
- Moment ID: MOM-INTRO-ARRIVAL
- Moment: Introduction Arrival
- Timing Constraint: Must fit the 3-second opening slot.
- Must communicate:
  - Begin the trial.
- Must not add/repeat:
  - No additional project facts.
- Source refs:
  - REQ-001

## Ending
Owner ID: package:core

### VO-END-01 — Complete
- Type: Direct NPC Dialogue
- Function: completion
- Necessity: required
- Speaker: Guide
- Channel: Direct
- Trigger: Trial completion after the final objective resolves.
- Purpose: Acknowledge that the trial is complete.
- Moment ID: MOM-CORE-COMPLETE
- Moment: Core Trial Completion
- Must communicate:
  - The trial is complete.
- Must not add/repeat:
  - No additional reward.
- Source refs:
  - REQ-001
"""
    if extra_id:
        text += """
### VO-EXTRA-01 — Unsupported Extra
- Type: Main Story
- Function: reminder
- Necessity: supporting
- Speaker: Guide
- Channel: Direct
- Trigger: A later completion reminder would play.
- Purpose: Exercise missing-ID parity.
- Moment ID: MOM-CORE-COMPLETE
- Moment: Core Trial Completion
- Must communicate:
  - The trial remains complete.
- Must not add/repeat:
  - No new reward.
- Source refs:
  - REQ-001
"""
    return text


SCRIPT = """# Contract Fixture Voice Production
Source Voice Requirements: 1.0.0 / work/voice-requirements.md | sha256:{requirements_sha}

Voice Cast:
- Narrator: William Shanks - Rich and Deep
- Guide: Clara - Calm and Clear

## Intro
Owner ID: journey:journey-begins

### VO-INTRO-01 — Welcome
Type: Main Story
Speaker: Narrator
Estimated Duration: 2–3 seconds
```performance
[calm]
Begin the trial.
```

## Ending
Owner ID: package:core

### VO-END-01 — Complete
Type: Direct NPC Dialogue
Speaker: Guide
Estimated Duration: 2–3 seconds
```performance
[clear]
The trial is complete.
```
"""


def voice_state(project: Path, status: str = "voice_script_ready", *, include_html: bool = False) -> str:
    source_sha = hashlib.sha256((project / "work" / "render-data.json").read_bytes()).hexdigest()
    lines = [
        f"status: {status}",
        "source_handoff: state/handoff-state.yaml",
        "source_prd_revision: 1.0.0",
        f"source_prd_sha256: {source_sha}",
        "canonical_prd: work/content.md",
        "requirements: work/voice-requirements.md",
        "production: work/voice-production.md",
    ]
    if include_html:
        lines.append("project_html: output/v1.0.0/prd.html")
    return "\n".join(lines) + "\n"


def voice_acceptance(production_path: Path) -> str:
    digest = hashlib.sha256(production_path.read_bytes()).hexdigest()
    return (
        "# Voice Acceptance\n"
        "Status: voice_delivery_ready\n"
        "Mechanical: PASS\n"
        "Voice Script Readiness: PASS\n"
        "Communication Conservation: PASS\n"
        "Project HTML Visual: NOT PROVEN\n"
        "Audio Evidence: not_provided\n"
        "Critical: 0\n"
        "Major: 0\n"
        f"Accepted Voice Production SHA256: {digest}\n"
    )


class VoiceProductionContracts(unittest.TestCase):
    def refresh_prd_handoff(self, project: Path) -> None:
        delivered = run_cli(DELIVERY, project)
        self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        (project / "work" / "acceptance.md").write_text(
            acceptance_text(project),
            encoding="utf-8",
        )
        (project / "state" / "handoff-state.yaml").write_text(
            handoff_state_text(),
            encoding="utf-8",
        )

    def make_project(
        self,
        requirements_text: str | None = None,
        script_text: str = SCRIPT,
        *,
        status: str = "voice_script_ready",
        include_html: bool = False,
        include_acceptance: bool = False,
    ) -> Path:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        project = Path(temp.name)
        write_base_project(project, render_data())

        self.refresh_prd_handoff(project)

        req_text = requirements_text if requirements_text is not None else requirements()
        req_path = project / "work" / "voice-requirements.md"
        req_path.write_text(req_text, encoding="utf-8")
        bound_script = script_text.replace(
            "{requirements_sha}",
            hashlib.sha256(req_path.read_bytes()).hexdigest(),
        )
        production_path = project / "work" / "voice-production.md"
        production_path.write_text(bound_script, encoding="utf-8")
        (project / "state" / "voice-state.yaml").write_text(
            voice_state(project, status, include_html=include_html),
            encoding="utf-8",
        )

        if include_html:
            delivered = run_cli(DELIVERY, project)
            self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        if include_acceptance:
            (project / "work" / "voice-acceptance.md").write_text(
                voice_acceptance(production_path),
                encoding="utf-8",
            )
        return project

    def test_operator_status_keeps_upstream_trace_warning_with_voice_present(self) -> None:
        project = self.make_project(status="voice_script_ready")
        status = run_cli(OPERATOR, "status", project, "--json")
        self.assertEqual(status.returncode, 0, status.stderr or status.stdout)
        payload = json.loads(status.stdout)
        self.assertEqual(payload["mechanical_status"], "clear")
        self.assertEqual(payload["handoff"]["status"], "pass")
        self.assertEqual(payload["voice"]["status"], "pass")
        self.assertTrue(
            any("traceability is unreviewed" in warning for warning in payload["warnings"])
        )
        self.assertTrue(
            any("does not authenticate" in warning for warning in payload["warnings"])
        )
        self.assertFalse(payload["semantic_review_authenticated"])

    def test_operator_status_keeps_upstream_warning_before_voice_production(self) -> None:
        project = self.make_project(status="voice_requirements_ready")
        (project / "work" / "voice-production.md").unlink()
        status = run_cli(OPERATOR, "status", project, "--json")
        self.assertEqual(status.returncode, 0, status.stderr or status.stdout)
        payload = json.loads(status.stdout)
        self.assertTrue(
            any("traceability is unreviewed" in warning for warning in payload["warnings"])
        )
        self.assertEqual(payload["voice"]["status"], "pass")

    def test_validator_happy_path_needs_no_docx_export(self) -> None:
        project = self.make_project()
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        self.assertIn("VOICE VALIDATION PASS", validated.stdout)
        self.assertIn("project_html=not_provided", validated.stdout)
        self.assertNotIn("docx=", validated.stdout.casefold())

    def test_flow5_requirements_can_be_validated_before_script_readiness(self) -> None:
        project = self.make_project(status="voice_requirements_ready")
        (project / "work" / "voice-production.md").unlink()
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        self.assertIn("status=voice_requirements_ready", validated.stdout)
        self.assertIn("script_entries=0", validated.stdout)

    def test_validator_accepts_current_project_html_identity_contract(self) -> None:
        project = self.make_project(include_html=True)
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        self.assertIn("project_html=passed", validated.stdout)

    def test_voice_delivery_requires_only_current_html_and_internal_acceptance(self) -> None:
        project = self.make_project(status="voice_delivery_ready", include_html=True, include_acceptance=True)
        output = project / "output"
        self.assertEqual(
            [path.relative_to(output).as_posix() for path in output.rglob("*") if path.is_file()],
            ["v1.0.0/prd.html"],
        )
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        self.assertIn("project_html=passed", validated.stdout)
        (output / "v1.0.0" / "prd.html").unlink()
        self.assertEqual(run_cli(VALIDATOR, project).returncode, 1)

    def test_voice_channel_and_scope_remain_in_single_html(self) -> None:
        project = self.make_project(status="voice_delivery_ready", include_html=True, include_acceptance=True)
        path = project / "output" / "v1.0.0" / "prd.html"
        source = path.read_text(encoding="utf-8")
        self.assertIn("<b>Voice Type</b><span>Main Story</span>", source)
        self.assertIn("<b>Necessity</b><span>required</span>", source)
        channel = "<b>Channel</b><span>Direct</span>"
        self.assertIn(channel, source)
        path.write_text(source.replace(channel, "<b>Channel</b><span>Radio</span>", 1), encoding="utf-8")
        self.assertEqual(run_cli(VALIDATOR, project).returncode, 1)

    def test_validator_rejects_missing_voice_prompt_in_project_html(self) -> None:
        project = self.make_project(include_html=True)
        html_path = project / "output" / "v1.0.0" / "prd.html"
        source = html_path.read_text(encoding="utf-8")
        source, count = re.subn(
            r'<pre class="voice-script-text" id="voice-prompt-vo-intro-01">.*?</pre>',
            "",
            source,
            count=1,
            flags=re.S,
        )
        self.assertEqual(count, 1)
        html_path.write_text(source, encoding="utf-8")
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1)
        self.assertIn("VOICE_HTML_PROMPT_COUNT_INVALID", validated.stdout)

    def test_validator_rejects_tampered_readable_voice_summary(self) -> None:
        project = self.make_project(status="voice_script_ready", include_html=True)
        output = project / "output" / "v1.0.0" / "prd.html"
        original = output.read_text(encoding="utf-8")
        for old, new, code in (
            (
                '<ul class="pa-voice-required"><li>Begin the trial.</li></ul>',
                '<ul class="pa-voice-required"><li>Skip the trial.</li></ul>',
                "VOICE_HTML_COMMUNICATION_STALE",
            ),
            (
                '<ul class="pa-voice-guardrails"><li>No additional project facts.</li></ul>',
                '<ul class="pa-voice-guardrails"><li>Add a new reward.</li></ul>',
                "VOICE_HTML_GUARDRAILS_STALE",
            ),
        ):
            with self.subTest(code=code):
                self.assertIn(old, original)
                output.write_text(original.replace(old, new, 1), encoding="utf-8")
                validated = run_cli(VALIDATOR, project)
                self.assertEqual(validated.returncode, 1, validated.stdout or validated.stderr)
                self.assertIn(code, validated.stdout)
        output.write_text(original, encoding="utf-8")

    def test_validator_rejects_tampered_acting_rationale(self) -> None:
        script = SCRIPT.replace(
            "Estimated Duration: 2–3 seconds\n```performance\n[calm]",
            "Estimated Duration: 2–3 seconds\n"
            "Performance Intent: Calm to keep the opening instructions understandable.\n"
            "```performance\n[calm]",
            1,
        )
        project = self.make_project(
            script_text=script, status="voice_script_ready", include_html=True
        )
        output = project / "output" / "v1.0.0" / "prd.html"
        original = output.read_text(encoding="utf-8")
        phrase = "Calm to keep the opening instructions understandable."
        self.assertIn(phrase, original)
        output.write_text(
            original.replace(phrase, "Excited and shouting for no reason.", 1),
            encoding="utf-8",
        )
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stdout or validated.stderr)
        self.assertIn("VOICE_HTML_PERFORMANCE_INTENT_STALE", validated.stdout)

    def test_validator_rejects_same_revision_requirement_bytes_changed_after_script_binding(self) -> None:
        project = self.make_project()
        req = project / "work" / "voice-requirements.md"
        req.write_text(
            req.read_text(encoding="utf-8").replace(
                "Tell the player to begin the trial.",
                "Tell the player to begin the trial immediately.",
                1,
            ),
            encoding="utf-8",
        )
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_PRODUCTION_SOURCE_SHA_STALE", validated.stdout)

    def test_validator_rejects_voice_state_from_stale_prd_revision(self) -> None:
        project = self.make_project()
        state = project / "state" / "voice-state.yaml"
        state.write_text(
            state.read_text(encoding="utf-8").replace(
                "source_prd_revision: 1.0.0",
                "source_prd_revision: 0.9.0",
            ),
            encoding="utf-8",
        )
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_STATE_REVISION_STALE", validated.stdout)

    def test_validator_rejects_same_version_prd_bytes_changed_after_flow5_binding(self) -> None:
        project = self.make_project()
        original_state = (project / "state" / "voice-state.yaml").read_text(encoding="utf-8")
        payload = json.loads((project / "work" / "render-data.json").read_text(encoding="utf-8"))
        payload["overview"]["project_context"] = "A changed same-version accepted fixture context."
        write_render_data(project, payload)
        self.refresh_prd_handoff(project)
        (project / "state" / "voice-state.yaml").write_text(original_state, encoding="utf-8")

        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_STATE_PRD_SHA_STALE", validated.stdout)

    def test_no_voice_required_is_bound_to_exact_prd_bytes(self) -> None:
        project = self.make_project(status="no_voice_required")
        (project / "work" / "voice-production.md").unlink()
        original_state = (project / "state" / "voice-state.yaml").read_text(encoding="utf-8")
        payload = json.loads((project / "work" / "render-data.json").read_text(encoding="utf-8"))
        payload["overview"]["project_context"] = "A same-version revision that may change Voice need."
        write_render_data(project, payload)
        self.refresh_prd_handoff(project)
        (project / "state" / "voice-state.yaml").write_text(original_state, encoding="utf-8")

        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_STATE_PRD_SHA_STALE", validated.stdout)

    def test_no_voice_required_rejects_active_production_source(self) -> None:
        project = self.make_project(status="no_voice_required")
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_NO_VOICE_PRODUCTION_PRESENT", validated.stdout)

    def test_validator_rejects_unknown_voice_state_field(self) -> None:
        project = self.make_project()
        state = project / "state" / "voice-state.yaml"
        state.write_text(state.read_text(encoding="utf-8") + 'note: "voice #1"\n', encoding="utf-8")
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_STATE_INVALID", validated.stdout)

    def test_validator_rejects_unsafe_voice_state_path(self) -> None:
        project = self.make_project()
        state = project / "state" / "voice-state.yaml"
        state.write_text(
            state.read_text(encoding="utf-8").replace(
                "requirements: work/voice-requirements.md",
                "requirements: ../outside.md",
            ),
            encoding="utf-8",
        )
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_STATE_INVALID", validated.stdout)

    def test_validator_rejects_nonready_upstream_handoff(self) -> None:
        project = self.make_project()
        handoff = project / "state" / "handoff-state.yaml"
        handoff.write_text(
            handoff.read_text(encoding="utf-8").replace("status: handoff_ready", "status: needs_revision"),
            encoding="utf-8",
        )
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_UPSTREAM_HANDOFF_INVALID", validated.stdout)

    def test_validator_rejects_missing_voice_id_parity(self) -> None:
        project = self.make_project(requirements(extra_id=True))
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_PRODUCTION_IDS_MISSING", validated.stdout)

    def test_validator_rejects_type_mismatch(self) -> None:
        project = self.make_project(requirements(type_override="Direct NPC Dialogue"))
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_TYPE_MISMATCH", validated.stdout)

    def test_validator_rejects_speaker_mismatch(self) -> None:
        script = SCRIPT.replace("Speaker: Narrator", "Speaker: Guide", 1)
        project = self.make_project(script_text=script)
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_SPEAKER_MISMATCH", validated.stdout)

    def test_validator_rejects_owner_mismatch(self) -> None:
        script = SCRIPT.replace("Owner ID: package:core", "Owner ID: shared", 1)
        project = self.make_project(script_text=script)
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_OWNER_MISMATCH", validated.stdout)

    def test_validator_rejects_duplicate_owner_id(self) -> None:
        script = SCRIPT.replace("Owner ID: package:core", "Owner ID: journey:journey-begins", 1)
        project = self.make_project(script_text=script)
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1)
        self.assertIn("VOICE_OWNER_DUPLICATE", validated.stdout)

    def test_validator_accepts_natural_baseline_without_initial_performance_tag(self) -> None:
        script = SCRIPT.replace("[calm]\nBegin the trial.", "Begin the trial.", 1)
        project = self.make_project(script_text=script)
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        self.assertIn("VOICE VALIDATION PASS", validated.stdout)

    def test_validator_rejects_unsupported_ssml_in_performance(self) -> None:
        for tag in ('<break time="1s" />', '<phoneme alphabet="ipa" ph="təˈsteɪ">test</phoneme>'):
            with self.subTest(tag=tag):
                script = SCRIPT.replace("Begin the trial.", tag + "\nBegin the trial.", 1)
                project = self.make_project(script_text=script)
                validated = run_cli(VALIDATOR, project)
                self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
                self.assertIn("VOICE_PERFORMANCE_UNSUPPORTED_SSML", validated.stdout)

    def test_validator_accepts_v4_vocal_tag_and_inline_ipa(self) -> None:
        script = SCRIPT.replace("[calm]\nBegin the trial.", "[low, steady voice]\nBegin the /traɪəl/.", 1)
        project = self.make_project(script_text=script)
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        self.assertIn("VOICE VALIDATION PASS", validated.stdout)

    def test_generation_model_header_validation(self) -> None:
        script = SCRIPT.replace(
            "Voice Cast:", "Generation Model: eleven_v4\n\nVoice Cast:", 1
        )
        project = self.make_project(script_text=script)
        self.assertEqual(run_cli(VALIDATOR, project).returncode, 0)
        bad_script = SCRIPT.replace(
            "Voice Cast:", "Generation Model: false_model\n\nVoice Cast:", 1
        )
        bad = self.make_project(script_text=bad_script)
        checked = run_cli(VALIDATOR, bad)
        self.assertEqual(checked.returncode, 1)
        self.assertIn("VOICE_MODEL_UNSUPPORTED", checked.stdout)

    def test_voice_preview_exact_text_and_model(self) -> None:
        script = SCRIPT.replace(
            "Voice Cast:", "Generation Model: eleven_v4\n\nVoice Cast:", 1
        )
        project = self.make_project(script_text=script)
        result = run_cli(
            OPERATOR, "voice-preview", project,
            "--voice", "VO-INTRO-01=AbCdEf12345678901234", "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        data = json.loads(result.stdout)
        self.assertEqual(data["status"], "prepared")
        self.assertEqual(data["body"]["text"], "[calm]\nBegin the trial.")
        self.assertEqual(data["model_id"], "eleven_v4")
        self.assertFalse(data["generation_authorized"])
        self.assertFalse(data["audio_verified"])

    def test_voice_preview_model_missing_or_conflict(self) -> None:
        project = self.make_project()
        absent = run_cli(
            OPERATOR, "voice-preview", project,
            "--voice", "VO-INTRO-01=AbCdEf12345678901234", "--json",
        )
        self.assertEqual(absent.returncode, 1)
        self.assertIn(
            "Generation Model: eleven_v4",
            json.loads(absent.stdout)["next_step"],
        )
        legacy = run_cli(
            OPERATOR, "voice-preview", project,
            "--model", "eleven_v3",
            "--voice", "VO-INTRO-01=AbCdEf12345678901234", "--json",
        )
        self.assertEqual(legacy.returncode, 0, legacy.stderr or legacy.stdout)
        self.assertEqual(json.loads(legacy.stdout)["model_id"], "eleven_v3")

    def test_voice_preview_same_moment_dialogue_preserves_turns(self) -> None:
        script = SCRIPT + (
            "\n### VO-EXTRA-01 — Reminder\n"
            "Type: Main Story\n"
            "Speaker: Guide\n"
            "Estimated Duration: 2–3 seconds\n"
            "```performance\n"
            "The trial remains complete.\n"
            "```\n"
        )
        project = self.make_project(
            requirements_text=requirements(extra_id=True),
            script_text=script,
        )
        checked = run_cli(VALIDATOR, project)
        self.assertEqual(checked.returncode, 0, checked.stdout or checked.stderr)
        preview = run_cli(
            OPERATOR, "voice-preview", project, "--model", "eleven_v4",
            "--voice", "VO-END-01=QwErTy12345678901234",
            "--voice", "VO-EXTRA-01=QwErTy12345678901234", "--json",
        )
        self.assertEqual(preview.returncode, 0, preview.stderr or preview.stdout)
        data = json.loads(preview.stdout)
        self.assertEqual(data["kind"], "Dialogue")
        self.assertEqual(data["path"], "/v1/text-to-dialogue")
        self.assertEqual(
            [turn["text"] for turn in data["body"]["inputs"]],
            ["[clear]\nThe trial is complete.", "The trial remains complete."],
        )

    def test_voice_preview_prevents_unintended_same_actor_recasting(self) -> None:
        script = SCRIPT + (
            "\n### VO-EXTRA-01 — Reminder\n"
            "Type: Main Story\n"
            "Speaker: Guide\n"
            "Estimated Duration: 2–3 seconds\n"
            "```performance\n"
            "The trial remains complete.\n"
            "```\n"
        )
        project = self.make_project(
            requirements_text=requirements(extra_id=True), script_text=script
        )
        inconsistent = run_cli(
            OPERATOR, "voice-preview", project, "--model", "eleven_v4",
            "--voice", "VO-END-01=QwErTy12345678901234",
            "--voice", "VO-EXTRA-01=AbCdEf12345678901234", "--json",
        )
        self.assertEqual(inconsistent.returncode, 1, inconsistent.stderr or inconsistent.stdout)
        blocked = json.loads(inconsistent.stdout)
        self.assertEqual(blocked["status"], "blocked")
        self.assertIn("same Speaker", blocked["message"])
        self.assertIn("one consistent provider voice ID", blocked["next_step"])
        self.assertFalse(blocked["generation_authorized"])

    def test_voice_preview_blocks_cross_moment_dialogue(self) -> None:
        project = self.make_project()
        attempt = run_cli(
            OPERATOR, "voice-preview", project, "--model", "eleven_v4",
            "--voice", "VO-INTRO-01=AbCdEf12345678901234",
            "--voice", "VO-END-01=QwErTy12345678901234", "--json",
        )
        self.assertEqual(attempt.returncode, 1)
        self.assertIn("different game moments", json.loads(attempt.stdout)["message"])

    def test_optional_performance_intent_does_not_change_provider_payload(self) -> None:
        script = SCRIPT.replace(
            "Estimated Duration: 2–3 seconds\n```performance\n[calm]",
            "Estimated Duration: 2–3 seconds\n"
            "Performance Intent: Calm to help the player follow the first briefing.\n"
            "```performance\n[calm]",
            1,
        )
        project = self.make_project(script_text=script)
        checked = run_cli(VALIDATOR, project)
        self.assertEqual(checked.returncode, 0, checked.stderr or checked.stdout)
        preview = run_cli(
            OPERATOR, "voice-preview", project, "--model", "eleven_v4",
            "--voice", "VO-INTRO-01=AbCdEf12345678901234", "--json",
        )
        self.assertEqual(preview.returncode, 0, preview.stderr or preview.stdout)
        payload = json.loads(preview.stdout)["body"]["text"]
        self.assertEqual(payload, "[calm]\nBegin the trial.")
        self.assertNotIn("Calm to help the player", payload)

    def test_blank_performance_intent_is_rejected(self) -> None:
        script = SCRIPT.replace(
            "Estimated Duration: 2–3 seconds\n```performance\n[calm]",
            "Estimated Duration: 2–3 seconds\nPerformance Intent:\n"
            "```performance\n[calm]",
            1,
        )
        project = self.make_project(script_text=script)
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1)
        self.assertIn("VOICE_PERFORMANCE_INTENT_EMPTY", validated.stdout)

    def test_voice_context_requirements_ready_before_any_script(self) -> None:
        project = self.make_project(status="voice_requirements_ready")
        (project / "work" / "voice-production.md").unlink()
        result = run_cli(
            OPERATOR, "voice-context", project, "--voice", "VO-INTRO-01", "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        brief = json.loads(result.stdout)
        self.assertEqual(brief["must_say"], ["Begin the trial."])
        self.assertEqual(brief["do_not_add"], ["No additional project facts."])
        self.assertEqual(brief["speaker"], "Narrator")
        self.assertIn("3-second opening slot", brief["timing_constraint"])
        self.assertIsNone(brief["current_production"]["final_script"])
        self.assertFalse(brief["audio_verified"])

    def test_voice_context_preserves_exact_authored_intent_and_script(self) -> None:
        script = SCRIPT.replace(
            "Estimated Duration: 2–3 seconds\n```performance\n[calm]",
            "Estimated Duration: 2–3 seconds\n"
            "Performance Intent: Calm for the first briefing.\n"
            "```performance\n[calm]",
            1,
        )
        project = self.make_project(script_text=script)
        result = run_cli(
            OPERATOR, "voice-context", project, "--voice", "VO-INTRO-01", "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        data = json.loads(result.stdout)
        self.assertEqual(
            data["current_production"]["performance_intent"], "Calm for the first briefing."
        )
        self.assertEqual(
            data["current_production"]["final_script"], "[calm]\nBegin the trial."
        )
        self.assertFalse(data["semantic_review_authenticated"])

    def test_voice_context_human_output_does_not_claim_audio_approval(self) -> None:
        project = self.make_project(status="voice_requirements_ready")
        (project / "work" / "voice-production.md").unlink()
        review = run_cli(
            OPERATOR, "voice-context", project, "--voice", "VO-INTRO-01",
        )
        self.assertEqual(review.returncode, 0, review.stderr or review.stdout)
        self.assertIn("semantic review not certified", review.stdout)
        self.assertIn("Must say:", review.stdout)
        self.assertIn("No additional project facts.", review.stdout)
        self.assertIn("NO AUDIO GENERATED", review.stdout)

    def test_voice_context_missing_id_and_stale_source_block(self) -> None:
        project = self.make_project()
        missing = run_cli(
            OPERATOR, "voice-context", project, "--voice", "VO-UNKNOWN-99", "--json",
        )
        self.assertEqual(missing.returncode, 1)
        self.assertEqual(json.loads(missing.stdout)["status"], "blocked")
        path = project / "work" / "voice-requirements.md"
        path.write_text(
            path.read_text(encoding="utf-8").replace("Begin the trial.", "New unsourced rule.", 1),
            encoding="utf-8",
        )
        stale = run_cli(
            OPERATOR, "voice-context", project, "--voice", "VO-INTRO-01", "--json",
        )
        self.assertEqual(stale.returncode, 1)
        self.assertEqual(json.loads(stale.stdout)["status"], "blocked")

    def test_voice_context_related_actor_lines_stay_linked(self) -> None:
        script = SCRIPT + (
            "\n### VO-EXTRA-01 — Reminder\n"
            "Type: Main Story\n"
            "Speaker: Guide\n"
            "Estimated Duration: 2–3 seconds\n"
            "```performance\nThe trial remains complete.\n```\n"
        )
        project = self.make_project(
            requirements_text=requirements(extra_id=True), script_text=script
        )
        result = run_cli(
            OPERATOR, "voice-context", project, "--voice", "VO-END-01", "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        context = json.loads(result.stdout)
        self.assertEqual(
            context["speaker_continuity"]["other_voice_ids"], ["VO-EXTRA-01"]
        )
        self.assertTrue(any("other VO ID" in x for x in context["attention"]))

    def test_voice_composer_is_source_bound_before_script_exists(self) -> None:
        project = self.make_project(status="voice_requirements_ready")
        (project / "work" / "voice-production.md").unlink()
        result = run_cli(
            OPERATOR, "voice-context", project,
            "--voice", "VO-INTRO-01", "--compose", "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        data = json.loads(result.stdout)
        prompt = data["composer_prompt"]
        self.assertIn("Begin the trial.", prompt)
        self.assertIn("No additional project facts.", prompt)
        self.assertIn("3-second opening slot", prompt)
        self.assertIn("No canonical performance script exists yet.", prompt)
        self.assertIn("not a measured result", prompt)
        self.assertIn("NOT an independent", prompt)
        self.assertLess(len(prompt), 5500)
        self.assertNotIn("audio_verified: true", prompt.lower())
        self.assertFalse(data["audio_verified"])

    def test_voice_composer_review_keeps_existing_candidate(self) -> None:
        project = self.make_project()
        result = run_cli(
            OPERATOR, "voice-context", project,
            "--voice", "VO-INTRO-01", "--compose", "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        payload = json.loads(result.stdout)
        prompt = payload["composer_prompt"]
        self.assertIn("A canonical performance candidate already exists", prompt)
        self.assertIn("[calm]\\nBegin the trial.", prompt)
        self.assertIn("Do not rewrite it for cosmetic", prompt)
        self.assertEqual(payload["current_production"]["final_script"], "[calm]\nBegin the trial.")
        self.assertFalse(payload["semantic_review_authenticated"])

    def test_voice_composer_human_mode_explains_next_copy_step(self) -> None:
        project = self.make_project(status="voice_requirements_ready")
        (project / "work" / "voice-production.md").unlink()
        result = run_cli(
            OPERATOR, "voice-context", project,
            "--voice", "VO-INTRO-01", "--compose",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        self.assertIn("COPY INTO THE AI WRITING CONVERSATION", result.stdout)
        self.assertIn("Copy-ready entry excerpt", result.stdout)
        self.assertIn("NEEDS UPSTREAM DECISION", result.stdout)
        self.assertNotIn("VOICE BRIEF — NO AUDIO GENERATED", result.stdout)

    def test_voice_composer_not_prepared_for_unknown_id(self) -> None:
        project = self.make_project()
        result = run_cli(
            OPERATOR, "voice-context", project,
            "--voice", "VO-UNKNOWN-99", "--compose", "--json",
        )
        self.assertEqual(result.returncode, 1)
        data = json.loads(result.stdout)
        self.assertEqual(data["status"], "blocked")
        self.assertNotIn("composer_prompt", data)

    def test_candidate_review_preserves_source_and_requires_human_review(self) -> None:
        project = self.make_project()
        canonical = project / "work" / "voice-production.md"
        original = canonical.read_bytes()
        draft = project / "work" / "voice-candidate.md"
        fence = chr(96) * 3
        draft.write_text(
            "Performance Intent: Calm for the first briefing.\n"
            + fence + "performance\n[calm]\nBegin the trial.\n" + fence + "\n",
            encoding="utf-8",
        )
        result = run_cli(
            OPERATOR, "voice-context", project,
            "--voice", "VO-INTRO-01", "--review-candidate", draft, "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        checked = json.loads(result.stdout)
        self.assertEqual(checked["status"], "review_required")
        self.assertEqual(checked["literal_source_matches"], ["Begin the trial."])
        self.assertEqual(checked["performance_script"], "[calm]\nBegin the trial.")
        self.assertEqual(checked["do_not_add_needing_review"], ["No additional project facts."])
        self.assertIn("3-second opening slot", checked["timing_not_measured"])
        self.assertFalse(checked["semantic_review_authenticated"])
        self.assertFalse(checked["audio_verified"])
        self.assertEqual(canonical.read_bytes(), original)

    def test_candidate_review_paraphrase_is_flagged_not_rejected(self) -> None:
        project = self.make_project()
        draft = project / "work" / "voice-candidate.md"
        fence = chr(96) * 3
        draft.write_text(fence + "performance\nStart the trial.\n" + fence, encoding="utf-8")
        result = run_cli(
            OPERATOR, "voice-context", project,
            "--voice", "VO-INTRO-01", "--review-candidate", draft, "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        checked = json.loads(result.stdout)
        self.assertEqual(checked["status"], "review_required")
        self.assertEqual(checked["must_say_needing_semantic_review"], ["Begin the trial."])

    def test_candidate_review_flags_negated_must_say(self) -> None:
        project = self.make_project()
        draft = project / "work" / "voice-candidate.md"
        fence = chr(96) * 3
        for spoken in (
            "Do not begin the trial.",
            "Don't begin the trial.",
            "Never begin the trial.",
            "Jangan begin the trial.",
        ):
            with self.subTest(spoken=spoken):
                draft.write_text(
                    fence + "performance\n" + spoken + "\n" + fence,
                    encoding="utf-8",
                )
                result = run_cli(
                    OPERATOR, "voice-context", project, "--voice", "VO-INTRO-01",
                    "--review-candidate", draft, "--json",
                )
                self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
                review = json.loads(result.stdout)
                self.assertEqual(review["status"], "review_required")
                self.assertEqual(review["literal_source_matches"], [])
                self.assertEqual(review["must_say_needing_semantic_review"], ["Begin the trial."])
                self.assertIn("Possible negation", " ".join(review["review_notes"]))
                self.assertFalse(review["semantic_review_authenticated"])

    def test_candidate_review_keeps_next_sentence_independent(self) -> None:
        project = self.make_project()
        draft = project / "work" / "voice-candidate.md"
        fence = chr(96) * 3
        draft.write_text(
            fence + "performance\nNo reward. Begin the trial.\n" + fence,
            encoding="utf-8",
        )
        result = run_cli(
            OPERATOR, "voice-context", project, "--voice", "VO-INTRO-01",
            "--review-candidate", draft, "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        review = json.loads(result.stdout)
        self.assertEqual(review["status"], "review_required")
        self.assertEqual(review["literal_source_matches"], ["Begin the trial."])
        self.assertEqual(review["must_say_needing_semantic_review"], [])

    def test_candidate_review_rejects_invalid_format_and_ssml(self) -> None:
        project = self.make_project()
        draft = project / "work" / "voice-candidate.md"
        fence = chr(96) * 3
        for content in (
            "Begin the trial.",
            fence + "performance\nBegin the trial.\n" + fence
            + "\n" + fence + "performance\nAgain.\n" + fence,
            fence + 'performance\n<break time="1s"/>\nBegin the trial.\n' + fence,
            "Performance Intent:\n" + fence + "performance\nBegin the trial.\n" + fence,
        ):
            with self.subTest(content=content[:18]):
                draft.write_text(content, encoding="utf-8")
                result = run_cli(
                    OPERATOR, "voice-context", project,
                    "--voice", "VO-INTRO-01", "--review-candidate", draft, "--json",
                )
                self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
                self.assertEqual(json.loads(result.stdout)["status"], "blocked")

    def test_candidate_review_flags_change_to_existing_script(self) -> None:
        project = self.make_project()
        draft = project / "work" / "voice-candidate.md"
        fence = chr(96) * 3
        draft.write_text(fence + "performance\nBegin the trial.\n" + fence, encoding="utf-8")
        result = run_cli(
            OPERATOR, "voice-context", project,
            "--voice", "VO-INTRO-01", "--review-candidate", draft, "--json",
        )
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        checked = json.loads(result.stdout)
        self.assertTrue(checked["existing_canonical_script_changed"])
        self.assertIn("rebinding", " ".join(checked["review_notes"]))

    def test_voice_delivery_ready_requires_current_acceptance(self) -> None:
        project = self.make_project(
            status="voice_delivery_ready",
            include_html=True,
            include_acceptance=True,
        )
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)

    def test_voice_delivery_ready_rejects_stale_production_acceptance(self) -> None:
        project = self.make_project(
            status="voice_delivery_ready",
            include_html=True,
            include_acceptance=True,
        )
        production = project / "work" / "voice-production.md"
        production.write_text(
            production.read_text(encoding="utf-8").replace(
                "Estimated Duration: 2–3 seconds",
                "Estimated Duration: 2–4 seconds",
                1,
            ),
            encoding="utf-8",
        )
        delivered = run_cli(DELIVERY, project)
        self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_ACCEPTANCE_PRODUCTION_SHA_STALE", validated.stdout)

    def test_voice_delivery_ready_requires_cast_selection_for_every_speaker(self) -> None:
        script = SCRIPT.replace("- Guide: Clara - Calm and Clear\n", "", 1)
        project = self.make_project(
            script_text=script,
            status="voice_script_ready",
            include_html=True,
        )
        state = project / "state" / "voice-state.yaml"
        state.write_text(
            state.read_text(encoding="utf-8").replace(
                "status: voice_script_ready",
                "status: voice_delivery_ready",
                1,
            ),
            encoding="utf-8",
        )
        production = project / "work" / "voice-production.md"
        (project / "work" / "voice-acceptance.md").write_text(
            voice_acceptance(production),
            encoding="utf-8",
        )
        validated = run_cli(VALIDATOR, project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("VOICE_CAST_SELECTION_MISSING", validated.stdout)

    def test_delivery_ready_renderer_rejects_pending_cast_selection(self) -> None:
        script = SCRIPT.replace("- Guide: Clara - Calm and Clear\n", "", 1)
        project = self.make_project(script_text=script, status="voice_script_ready")
        state = project / "state" / "voice-state.yaml"
        state.write_text(
            voice_state(project, "voice_delivery_ready", include_html=True),
            encoding="utf-8",
        )
        delivered = run_cli(DELIVERY, project)
        self.assertNotEqual(delivered.returncode, 0)
        self.assertIn("cannot render unresolved Voice Cast", delivered.stderr)

    def test_validator_has_no_docx_runtime_path(self) -> None:
        source = VALIDATOR.read_text(encoding="utf-8")
        self.assertNotIn("from docx import", source)
        self.assertNotIn("def validate_docx(", source)
        self.assertNotIn("Voice Production.docx", source)


if __name__ == "__main__":
    unittest.main()
