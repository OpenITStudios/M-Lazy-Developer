from __future__ import annotations

import hashlib
import re
import tempfile
import unittest
from pathlib import Path

from prd_fixture import render_data, write_base_project
from test_prd_contracts import RENDERER, VALIDATOR, run_cli
from test_voice_contracts import SCRIPT as BASE_SCRIPT
from test_voice_contracts import requirements

ROOT = Path(__file__).resolve().parents[1]
REQ = requirements()


def bound_script(requirements_text: str, script_text: str = BASE_SCRIPT) -> str:
    digest = hashlib.sha256(requirements_text.encode("utf-8")).hexdigest()
    return script_text.replace("{requirements_sha}", digest)


TRIAL_CONSOLE_BLOCK = """#### Trial Console
ID: AST-CORE-CONSOLE
Moment ID: MOM-CORE-ENTRY
Moment: Entering the Core Trial
Type: MODEL
Function: Central interaction target used to complete the Core Trial.
Visual Brief: Compact trial console with one clear interaction face and a completion light on the same object.
Size: 2 × 1 × 2 blocks

"""

ASSETS = f"""# Production Asset Requirements

## Global / Shared Assets
Owner ID: shared

### UI & Information

#### Objective HUD
ID: AST-SHARED-OBJECTIVE-HUD
Moment ID: MOM-SHARED-JOURNEY
Moment: During the Journey
Type: UI / TEXT
Function: Shows the current objective during the journey.
Content:
```text
OBJECTIVE UPDATED
```

## Core Trial
Owner ID: package:core

### 3D Models

{TRIAL_CONSOLE_BLOCK}### UI & Information

#### Trial Hologram
ID: AST-CORE-HOLOGRAM
Moment ID: MOM-CORE-ENTRY
Moment: Entering the Core Trial
Type: UI / TEXT
Function: Shows the current Core Trial instruction and its completion copy.
Content:
```text
BEGIN THE CORE TRIAL

TRIAL COMPLETE
```

### Visual Effects & Presentation

#### Trial Completion Reveal
ID: AST-CORE-COMPLETE-FX
Moment ID: MOM-CORE-COMPLETE
Moment: Core Trial Completion
Type: PARTICLE
Function: Marks successful completion of the Core Trial.
Visual Brief: Brief ring of particles around the trial console after valid completion.
"""


GRAPHIC_BLOCK = """#### Objective State Graphic
ID: AST-SHARED-OBJECTIVE-GRAPHIC
Moment ID: MOM-SHARED-JOURNEY
Moment: During the Journey
Type: UI / GRAPHIC
Function: Distinguishes active and completed objective states.
Visual Brief: Two distinct state icons; no literal text.

"""


class ProjectHtmlProductionAssets(unittest.TestCase):
    def make_project(
        self,
        *,
        include_voice: bool = True,
        include_assets: bool = False,
        voice_text: str = BASE_SCRIPT,
        requirements_text: str = REQ,
        asset_text: str = ASSETS,
    ) -> Path:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        project = Path(temp.name)
        write_base_project(project, render_data())
        if include_voice:
            req_path = project / "work" / "voice-requirements.md"
            req_path.write_text(requirements_text, encoding="utf-8")
            (project / "work" / "voice-production.md").write_text(
                bound_script(requirements_text, voice_text),
                encoding="utf-8",
            )
        if include_assets:
            (project / "work" / "asset-requirements.md").write_text(asset_text, encoding="utf-8")
        return project

    def render(self, project: Path):
        output = project / "output" / "final.html"
        return run_cli(RENDERER, project / "work" / "render-data.json", output), output

    @staticmethod
    def section_page(html: str, page_id: str) -> str:
        id_position = html.index(f'id="{page_id}"')
        start = html.rfind("<section", 0, id_position)
        end = html.index("</section>", id_position) + len("</section>")
        return html[start:end]

    def production_page(self, html: str, page_id: str) -> str:
        page = self.section_page(html, page_id)
        self.assertIn('data-page-role="production-assets"', page)
        return page

    def test_voice_uses_stable_owner_and_moment_identity(self) -> None:
        rendered, output = self.render(self.make_project())
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = output.read_text(encoding="utf-8")
        self.assertIn('id="production-assets-journey-journey-begins"', html)
        self.assertIn('id="production-assets-core"', html)
        intro_page = self.production_page(html, "production-assets-journey-journey-begins")
        core_page = self.production_page(html, "production-assets-core")
        self.assertIn("Narrator — Welcome", intro_page)
        self.assertIn('data-moment-id="MOM-INTRO-ARRIVAL"', intro_page)
        self.assertIn("Guide — Complete", core_page)
        self.assertIn('data-moment-id="MOM-CORE-COMPLETE"', core_page)
        self.assertIn("Briefing", intro_page)

    def test_voice_model_and_operator_next_step_are_source_based(self) -> None:
        original, output = self.render(self.make_project())
        self.assertEqual(original.returncode, 0, original.stderr or original.stdout)
        page = self.production_page(
            output.read_text(encoding="utf-8"),
            "production-assets-journey-journey-begins",
        )
        self.assertIn("Generation model", page)
        self.assertIn("Not selected", page)
        self.assertIn("Map Voice ID", page)
        self.assertIn("When it plays", page)
        self.assertIn("Trial start before active play begins.", page)
        self.assertIn("What the player should know", page)
        self.assertIn("Tell the player to begin the trial.", page)
        self.assertIn("Confirm model + real ElevenLabs voice ID", page)
        self.assertNotIn("<span>Eleven v3</span>", page)

        model_script = BASE_SCRIPT.replace(
            "Voice Cast:", "Generation Model: eleven_v4\n\nVoice Cast:", 1
        )
        rendered, model_output = self.render(
            self.make_project(voice_text=model_script)
        )
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        model_page = self.production_page(
            model_output.read_text(encoding="utf-8"),
            "production-assets-journey-journey-begins",
        )
        self.assertIn("<span>Eleven v4</span>", model_page)

    def test_voice_prioritizes_must_say_intent_and_exact_final_script(self) -> None:
        voice = BASE_SCRIPT.replace(
            "Estimated Duration: 2–3 seconds\n```performance\n[calm]",
            "Estimated Duration: 2–3 seconds\n"
            "Performance Intent: Calm and welcoming, because this is the first briefing.\n"
            "```performance\n[calm]",
            1,
        )
        rendered, output = self.render(self.make_project(voice_text=voice))
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        page = self.production_page(
            output.read_text(encoding="utf-8"), "production-assets-journey-journey-begins"
        )
        self.assertIn("1. What must be communicated", page)
        self.assertIn('<ul class="pa-voice-required"><li>Begin the trial.</li></ul>', page)
        self.assertIn("2. Delivery and reason", page)
        self.assertIn("Calm and welcoming, because this is the first briefing.", page)
        self.assertIn("3. Final Voice Script", page)
        self.assertIn('id="voice-prompt-vo-intro-01">[calm]\nBegin the trial.</pre>', page)
        self.assertIn("Production details and guardrails", page)
        self.assertIn("No additional project facts.", page)
        self.assertLess(page.index("1. What must be communicated"), page.index("2. Delivery and reason"))
        self.assertLess(page.index("2. Delivery and reason"), page.index("3. Final Voice Script"))

    def test_undocumented_intent_is_not_fabricated_and_source_is_escaped(self) -> None:
        source = REQ.replace(
            "  - Begin the trial.",
            "  - Begin the trial. <script>alert('surprise')</script>",
            1,
        )
        rendered, output = self.render(self.make_project(requirements_text=source))
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        page = self.production_page(
            output.read_text(encoding="utf-8"), "production-assets-journey-journey-begins"
        )
        self.assertIn("No separate acting explanation recorded.", page)
        self.assertIn("&lt;script&gt;alert(", page)
        self.assertNotIn("<script>alert(", page)

    def test_non_voice_assets_merge_by_owner_moment_and_stable_asset_id(self) -> None:
        rendered, output = self.render(self.make_project(include_assets=True))
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = output.read_text(encoding="utf-8")
        shared_page = self.production_page(html, "production-assets-global-shared")
        core_page = self.production_page(html, "production-assets-core")
        self.assertIn("Objective HUD", shared_page)
        self.assertIn('data-moment-id="MOM-SHARED-JOURNEY"', shared_page)
        self.assertIn("Trial Console", core_page)
        self.assertIn('data-asset-id="AST-CORE-CONSOLE"', core_page)
        self.assertNotIn("<b>Asset ID</b>", core_page)
        self.assertIn('<svg class="reader-icon"', core_page)
        self.assertIn("Trial Hologram", core_page)
        self.assertIn("Trial Completion Reveal", core_page)
        self.assertIn('data-moment-id="MOM-CORE-ENTRY"', core_page)
        self.assertIn('data-moment-id="MOM-CORE-COMPLETE"', core_page)
        self.assertIn("BEGIN THE CORE TRIAL", core_page)
        self.assertIn("voice-prompt-vo-end-01", core_page)

    def test_04_preserves_core_content_except_logical_page_numbers(self) -> None:
        baseline_result, baseline_output = self.render(self.make_project(include_voice=False, include_assets=False))
        completed_result, completed_output = self.render(self.make_project(include_voice=True, include_assets=True))
        self.assertEqual(baseline_result.returncode, 0, baseline_result.stderr or baseline_result.stdout)
        self.assertEqual(completed_result.returncode, 0, completed_result.stderr or completed_result.stdout)
        baseline_html = baseline_output.read_text(encoding="utf-8")
        completed_html = completed_output.read_text(encoding="utf-8")
        for page_id in (
            "summary",
            "flow-start",
            "flow-core",
            "development-overview",
            "shared-systems",
            "shared-data-reset",
            "phase-development",
            "dev-core-requirement",
            "dev-core-level",
            "dev-core-developer",
        ):
            self.assertEqual(
                re.sub(r'Page \d+ / \d+', 'Page N/N', self.section_page(baseline_html, page_id)),
                re.sub(r'Page \d+ / \d+', 'Page N/N', self.section_page(completed_html, page_id)),
            )

    def test_voice_and_asset_html_are_validated_against_the_same_projection(self) -> None:
        project = self.make_project(include_voice=True, include_assets=True)
        output = project / "output" / "v1.0.0" / "prd.html"
        rendered = run_cli(RENDERER, project / "work" / "render-data.json", output)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        valid = run_cli(VALIDATOR, project)
        self.assertEqual(valid.returncode, 0, valid.stderr or valid.stdout)

        html = output.read_text(encoding="utf-8")
        self.assertIn("Narrator — Welcome", html)
        output.write_text(html.replace("Narrator — Welcome", "Unapproved Voice", 1), encoding="utf-8")
        invalid = run_cli(VALIDATOR, project)
        self.assertEqual(invalid.returncode, 1, invalid.stderr or invalid.stdout)
        self.assertIn("PRD_HTML_ASSET_EXTENSION_DRIFT", invalid.stdout)

    def test_asset_only_project_can_publish_production_assets(self) -> None:
        rendered, output = self.render(self.make_project(include_voice=False, include_assets=True))
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = output.read_text(encoding="utf-8")
        self.assertIn('id="production-assets-style"', html)
        self.assertIn('id="production-assets-script"', html)
        self.assertIn('aria-live="polite"', html)
        self.assertIn('Copy failed', html)
        nav = html.split('<nav class="sidebar-nav">', 1)[1].split('</nav>', 1)[0]
        self.assertIn('B. Asset Design', nav)
        self.assertLess(nav.index('A. Map Design'), nav.index('B. Asset Design'))
        self.assertLess(nav.index('B. Asset Design'), nav.index('C. Game Development'))
        self.assertLess(html.index('id="dev-core-level"'), html.index('id="production-assets-core"'))
        self.assertLess(html.index('id="production-assets-core"'), html.index('id="dev-core-developer"'))
        self.assertIn("Trial Console", html)
        self.assertNotIn('class="pa-row pa-row-voice"', html)

    def test_asset_brief_fields_cannot_silently_discard_instructions(self) -> None:
        for mutation, expected in (
            (ASSETS.replace("Visual Brief: Compact", "Asset Brief: Alternative.\nVisual Brief: Compact", 1),
             "multiple brief fields"),
            (ASSETS.replace("Visual Brief: Compact", "Audio Brief: Compact", 1),
             "brief incompatible"),
        ):
            with self.subTest(expected=expected):
                rendered, _ = self.render(self.make_project(
                    include_voice=False, include_assets=True, asset_text=mutation
                ))
                self.assertEqual(rendered.returncode, 2)
                self.assertIn(expected, rendered.stderr)

    def test_empty_first_content_block_does_not_bypass_duplicate_check(self) -> None:
        duplicated = ASSETS.replace(
            "Content:\n```text\nOBJECTIVE UPDATED",
            "Content:\n```text\n```\nContent:\n```text\nOBJECTIVE UPDATED",
            1,
        )
        rendered, _ = self.render(self.make_project(
            include_voice=False, include_assets=True, asset_text=duplicated
        ))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("Duplicate Content block", rendered.stderr)

    def test_asset_exact_text_and_size_are_conserved_in_projection(self) -> None:
        asset_text = ASSETS.replace(
            "Content:\n```text\nOBJECTIVE UPDATED",
            "Size: 2 blocks\nContent:\n```text\n  OBJECTIVE UPDATED  ",
            1,
        )
        rendered, output = self.render(self.make_project(
            include_voice=False, include_assets=True, asset_text=asset_text
        ))
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        page = self.production_page(output.read_text(encoding="utf-8"), "production-assets-global-shared")
        self.assertIn("<b>Size</b><span>2 blocks</span>", page)
        self.assertIn(">\n  OBJECTIVE UPDATED  </pre>", page)

    def test_graphics_only_ui_preserves_brief_and_legacy_text(self) -> None:
        asset_text = ASSETS.replace("#### Objective HUD", GRAPHIC_BLOCK + "#### Objective HUD", 1)
        project = self.make_project(include_voice=False, include_assets=True, asset_text=asset_text)
        output = project / "output" / "v1.0.0" / "prd.html"
        rendered = run_cli(RENDERER, project / "work" / "render-data.json", output)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = output.read_text(encoding="utf-8")
        page = self.production_page(html, "production-assets-global-shared")
        self.assertIn('class="pa-type pa-type-ui-text">UI / GRAPHIC</span>', page)
        self.assertIn("AST-SHARED-OBJECTIVE-GRAPHIC", page)
        self.assertIn("Two distinct state icons; no literal text.", page)
        self.assertEqual(page.count("<span>Player Text</span>"), 1)
        self.assertIn("OBJECTIVE UPDATED", page)
        valid = run_cli(VALIDATOR, project)
        self.assertEqual(valid.returncode, 0, valid.stderr or valid.stdout)

        output.write_text(html.replace("Two distinct state icons; no literal text.", "Altered graphic brief.", 1),
                          encoding="utf-8")
        invalid = run_cli(VALIDATOR, project)
        self.assertEqual(invalid.returncode, 1, invalid.stderr or invalid.stdout)
        self.assertIn("PRD_HTML_ASSET_EXTENSION_DRIFT", invalid.stdout)

    def test_graphics_only_ui_rejects_missing_brief_and_content(self) -> None:
        for block, expected in (
            (GRAPHIC_BLOCK.replace("Visual Brief: Two distinct state icons; no literal text.\n", ""),
             "requires a production brief"),
            (GRAPHIC_BLOCK + "Content:\n```text\nLabel\n```\n\n",
             "must not supply Content"),
            (GRAPHIC_BLOCK + "Content:\n```text\n```\n\n",
             "must not supply Content"),
        ):
            with self.subTest(expected=expected, block=block):
                asset_text = ASSETS.replace("#### Objective HUD", block + "#### Objective HUD", 1)
                rendered, _ = self.render(self.make_project(
                    include_voice=False, include_assets=True, asset_text=asset_text
                ))
                self.assertEqual(rendered.returncode, 2)
                self.assertIn(expected, rendered.stderr)

    def test_text_ui_still_requires_exact_content_with_visual_brief(self) -> None:
        asset_text = ASSETS.replace(
            "Content:\n```text\nOBJECTIVE UPDATED\n```",
            "Visual Brief: Objective panel.", 1,
        )
        rendered, _ = self.render(self.make_project(
            include_voice=False, include_assets=True, asset_text=asset_text
        ))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("requires exact Content", rendered.stderr)

    def test_production_brief_details_render_without_changing_exact_text(self) -> None:
        asset_text = ASSETS.replace(
            "Function: Shows the current objective during the journey.\nContent:",
            "Function: Shows the current objective during the journey.\n"
            "Visual Brief: One objective panel.\n"
            "  - HUD: Current objective & status.\n"
            "  - Icon: Distinct active and completed states.\n"
            "  - Graphic: Show <completed> as literal brief text.\nContent:",
            1,
        )
        project = self.make_project(include_voice=False, include_assets=True, asset_text=asset_text)
        output = project / "output" / "v1.0.0" / "prd.html"
        rendered = run_cli(RENDERER, project / "work" / "render-data.json", output)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = output.read_text(encoding="utf-8")
        page = self.production_page(html, "production-assets-global-shared")
        self.assertIn("<b>Requirements</b><span>One objective panel.</span>", page)
        self.assertIn(
            "<ul><li>HUD: Current objective &amp; status.</li>"
            "<li>Icon: Distinct active and completed states.</li>"
            "<li>Graphic: Show &lt;completed&gt; as literal brief text.</li></ul>",
            page,
        )
        self.assertIn(">\nOBJECTIVE UPDATED</pre>", page)
        valid = run_cli(VALIDATOR, project)
        self.assertEqual(valid.returncode, 0, valid.stderr or valid.stdout)
        output.write_text(html.replace("Icon: Distinct active and completed states.",
                                       "Icon: Altered state.", 1), encoding="utf-8")
        invalid = run_cli(VALIDATOR, project)
        self.assertEqual(invalid.returncode, 1, invalid.stderr or invalid.stdout)
        self.assertIn("PRD_HTML_ASSET_EXTENSION_DRIFT", invalid.stdout)

    def test_production_brief_details_reject_empty_or_misplaced_bullets(self) -> None:
        for asset_text, expected in (
            (ASSETS.replace("Size: 2 × 1 × 2 blocks", "  -\nSize: 2 × 1 × 2 blocks", 1),
             "Empty production brief detail"),
            (ASSETS.replace("Size: 2 × 1 × 2 blocks", "Size: 2 × 1 × 2 blocks\n  - Orphan detail", 1),
             "Unrecognized Production Asset line"),
        ):
            with self.subTest(expected=expected):
                rendered, _ = self.render(self.make_project(
                    include_voice=False, include_assets=True, asset_text=asset_text
                ))
                self.assertEqual(rendered.returncode, 2)
                self.assertIn(expected, rendered.stderr)

    def test_production_brief_can_contain_only_detail_bullets(self) -> None:
        asset_text = ASSETS.replace(
            "Visual Brief: Compact trial console with one clear interaction face and a completion light on the same object.",
            "Visual Brief:\n  - Model: One console.\n  - Texture: Completion light.",
            1,
        )
        rendered, output = self.render(self.make_project(
            include_voice=False, include_assets=True, asset_text=asset_text
        ))
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        page = self.production_page(output.read_text(encoding="utf-8"), "production-assets-core")
        self.assertIn("<b>Requirements</b><ul><li>Model: One console.</li>"
                      "<li>Texture: Completion light.</li></ul>", page)
        self.assertIn("<b>Size</b><span>2 × 1 × 2 blocks</span>", page)

    def test_renderer_rejects_duplicate_asset_id(self) -> None:
        duplicate = ASSETS.replace("AST-CORE-HOLOGRAM", "AST-CORE-CONSOLE")
        rendered, _ = self.render(self.make_project(include_voice=False, include_assets=True, asset_text=duplicate))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("Duplicate Production Asset ID: AST-CORE-CONSOLE", rendered.stderr)

    def test_renderer_rejects_duplicate_owner_id(self) -> None:
        duplicate = ASSETS.replace("Owner ID: package:core", "Owner ID: shared")
        rendered, _ = self.render(self.make_project(include_voice=False, include_assets=True, asset_text=duplicate))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("Duplicate Production Asset Owner ID: shared", rendered.stderr)

    def test_renderer_rejects_missing_asset_id(self) -> None:
        missing = ASSETS.replace("ID: AST-CORE-HOLOGRAM\n", "", 1)
        rendered, _ = self.render(self.make_project(include_voice=False, include_assets=True, asset_text=missing))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("requires stable ID", rendered.stderr)

    def test_renderer_rejects_retired_flow_field(self) -> None:
        legacy = ASSETS.replace(
            "Moment ID: MOM-CORE-ENTRY\nMoment: Entering the Core Trial\n",
            "Moment ID: MOM-CORE-ENTRY\nMoment: Entering the Core Trial\nFlow: Entering the Core Trial\n",
            1,
        )
        rendered, _ = self.render(self.make_project(include_voice=False, include_assets=True, asset_text=legacy))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("Retired Production Asset field is not allowed: Flow", rendered.stderr)

    def test_voice_rendering_rejects_missing_trigger(self) -> None:
        without_trigger = REQ.replace("- Trigger: Trial start before active play begins.\n", "", 1)
        rendered, _ = self.render(self.make_project(requirements_text=without_trigger))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("missing requirement metadata: Trigger", rendered.stderr)

    def test_voice_rendering_rejects_missing_function(self) -> None:
        without_function = REQ.replace("- Function: briefing\n", "", 1)
        rendered, _ = self.render(self.make_project(requirements_text=without_function))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("missing requirement metadata: Function", rendered.stderr)

    def test_moment_order_uses_stable_first_occurrence_not_wording(self) -> None:
        ordered_assets = """# Production Asset Requirements

## Core Trial
Owner ID: package:core

### UI & Information

#### Entry Message
ID: AST-CORE-ENTRY
Moment ID: MOM-CORE-ENTRY
Moment: Entering the Core Trial
Type: UI / TEXT
Function: Introduces the trial.
Content:
```text
ENTER
```

#### Persistent Status
ID: AST-CORE-STATUS
Moment ID: MOM-CORE-ACTIVE
Moment: Throughout the Core Trial
Type: UI / TEXT
Function: Shows the active trial status.
Content:
```text
ACTIVE
```
"""
        rendered, output = self.render(
            self.make_project(include_voice=False, include_assets=True, asset_text=ordered_assets)
        )
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        page = self.production_page(output.read_text(encoding="utf-8"), "production-assets-core")
        self.assertLess(page.index("Entering the Core Trial"), page.index("Throughout the Core Trial"))

    def test_same_moment_id_rejects_conflicting_display_titles(self) -> None:
        conflict = ASSETS.replace(
            "Moment ID: MOM-CORE-ENTRY\nMoment: Entering the Core Trial\nType: UI / TEXT",
            "Moment ID: MOM-CORE-ENTRY\nMoment: Renamed Different Moment\nType: UI / TEXT",
            1,
        )
        rendered, _ = self.render(self.make_project(include_voice=False, include_assets=True, asset_text=conflict))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("conflicting titles", rendered.stderr)

    def test_voice_and_asset_same_moment_id_must_use_same_title(self) -> None:
        assets = ASSETS.replace(
            "Moment ID: MOM-CORE-COMPLETE\nMoment: Core Trial Completion",
            "Moment ID: MOM-CORE-COMPLETE\nMoment: Different Completion Label",
            1,
        )
        rendered, _ = self.render(self.make_project(include_assets=True, asset_text=assets))
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("conflicting Asset/Voice titles", rendered.stderr)

    def test_objective_page_id_is_stable_when_shared_assets_are_added(self) -> None:
        core_section = (
            "# Production Asset Requirements\n\n## Core Trial\nOwner ID: package:core\n\n"
            + ASSETS.split("## Core Trial\nOwner ID: package:core\n\n", 1)[1]
        )
        without_shared, output_without = self.render(
            self.make_project(include_voice=False, include_assets=True, asset_text=core_section)
        )
        with_shared, output_with = self.render(self.make_project(include_voice=False, include_assets=True))
        self.assertEqual(without_shared.returncode, 0, without_shared.stderr or without_shared.stdout)
        self.assertEqual(with_shared.returncode, 0, with_shared.stderr or with_shared.stdout)
        self.assertIn('id="production-assets-core"', output_without.read_text(encoding="utf-8"))
        html_with = output_with.read_text(encoding="utf-8")
        self.assertIn('id="production-assets-global-shared"', html_with)
        self.assertIn('id="production-assets-core"', html_with)

    def test_voice_presentation_uses_shared_parser_and_static_resources(self) -> None:
        source = (ROOT / "kits" / "prd-creator" / "renderer" / "production_assets.py").read_text(encoding="utf-8")
        compositor = (ROOT / "kits" / "prd-creator" / "renderer" / "production_assets_compositor.py").read_text(
            encoding="utf-8"
        )
        self.assertIn("from shared.voice import", compositor)
        self.assertNotIn("def parse_voice_production(", source)
        self.assertIn('_static_text("production-assets.css")', source)
        self.assertIn('_static_text("production-assets.js")', source)
        self.assertTrue((ROOT / "kits" / "prd-creator" / "renderer" / "static" / "production-assets.css").is_file())
        self.assertTrue((ROOT / "kits" / "prd-creator" / "renderer" / "static" / "production-assets.js").is_file())


if __name__ == "__main__":
    unittest.main()
