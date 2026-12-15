from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from prd_fixture import (
    asset_model_text,
    asset_ui_text,
    render_data,
    set_completion_only,
    spatial_layout,
    write_base_project,
    write_render_data,
)

ROOT = Path(__file__).resolve().parents[1]
RENDERER = ROOT / "kits" / "prd-creator" / "renderer" / "render.py"
DELIVERY = ROOT / "kits" / "prd-creator" / "renderer" / "delivery.py"
VALIDATOR = ROOT / "kits" / "prd-creator" / "validator" / "validate.py"
GOLDEN_TEMPLATE = ROOT / "kits" / "prd-creator" / "template" / "golden-reference.html"

BILINGUAL_SCALARS = {
    "approved_requirement_sha256",
    "canonical_content_sha256",
    "id",
    "key",
    "code",
    "version",
    "brand_mark",
    "languages",
    "roles",
    "weight",
    "step",
    "formula",
    "mode",
}


def run_cli(*args: Path | str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, *(str(arg) for arg in args)],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )


def bilingual_render_data() -> dict:
    def localized(value: object, field: str | None = None) -> object:
        if isinstance(value, dict):
            keys = set(value)
            if keys and keys.issubset({"en", "id"}):
                return value
            return {key: localized(child, key) for key, child in value.items()}
        if isinstance(value, list):
            return [localized(child, field) for child in value]
        if isinstance(value, str) and value and field not in BILINGUAL_SCALARS:
            indonesian = f"ID · {value}".replace("without", "tanpa")
            return {"en": value, "id": indonesian}
        return value

    data = localized(render_data())
    assert isinstance(data, dict)
    data["document"]["languages"] = ["en", "id"]
    return data


class ProjectDocumentContracts(unittest.TestCase):
    def make_project(self, data: dict | None = None) -> Path:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        project = Path(temp.name)
        write_base_project(project, data)
        return project

    def render(
        self,
        project: Path,
        template: Path | None = None,
    ) -> subprocess.CompletedProcess[str]:
        args: list[Path | str] = [
            RENDERER,
            project / "work" / "render-data.json",
            project / "output" / "v1.0.0" / "prd.html",
        ]
        if template is not None:
            args.extend(["--template", template])
        return run_cli(*args)

    def validate(self, project: Path) -> subprocess.CompletedProcess[str]:
        return run_cli(VALIDATOR, project)

    def test_full_golden_contract_renders_and_validates(self) -> None:
        project = self.make_project()
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        for marker in (
            "Game Concept",
            "Game Information",
            "Gameplay Journey",
            '<caption class="table-caption">',
            '<th scope="col">',
            '<th scope="row" colspan="3">',
            '<th scope="row" class="info-row-label">',
            "Objective",
            "Player Action",
            "Game Response",
            "Design Overview",
            "System Overview",
            "System Flow",
            "Gameplay Information",
            "Build and Visual Requirements",
            "Development Requirements",
            'id="flow-start"',
            'id="development-overview"',
            'id="dev-core-developer"',
            'class="flow quarry-development-flow"',
            'class="production-table quarry-build-table"',
            'class="production-table quarry-development-table"',
        ):
            self.assertIn(marker, html)
        for source_value in (
            "The player enters one isolated session, completes the Core Trial",
            "The completed state opens the exit after the result is stored once.",
        ):
            self.assertIn(source_value, html)
        for omitted in ("Document Scope", "Intended Use", "Global Gameplay Direction", 'class="story-transition"'):
            self.assertNotIn(omitted, html)
        # The existing machine acceptance is now visible in the same PRD HTML.
        self.assertIn('id="dev-core-acceptance"', html)
        self.assertNotIn("Expected Outcomes / Acceptance", html)
        self.assertIn("Valid completion stores one Fixture Score and opens the exit.", html)
        self.assertIn("Timer Start", html)
        self.assertIn("Timer Stop", html)
        self.assertIn("Telemetry / Export", html)
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        result = json.loads(validated.stdout)
        self.assertEqual(result["status"], "pass")
        self.assertEqual(len(result["expected_pages"]), 10)

    def test_default_render_is_byte_identical_to_explicit_canonical_golden(self) -> None:
        default_project = self.make_project()
        explicit_project = self.make_project()
        default_render = self.render(default_project)
        explicit_render = self.render(explicit_project, GOLDEN_TEMPLATE)
        self.assertEqual(default_render.returncode, 0, default_render.stderr or default_render.stdout)
        self.assertEqual(explicit_render.returncode, 0, explicit_render.stderr or explicit_render.stdout)
        default_html = default_project / "output" / "v1.0.0" / "prd.html"
        explicit_html = explicit_project / "output" / "v1.0.0" / "prd.html"
        self.assertEqual(default_html.read_bytes(), explicit_html.read_bytes())

    def test_renderer_rejects_missing_mandatory_functions(self) -> None:
        variants = {
            "unknown global function": lambda data: data["global_development"][0].update({"id": "not-approved"}),
            "missing all gameplay flow": lambda data: data.update({"gameplay_flow": []}),
            "missing document scope": lambda data: data["overview"].update({"document_scope": ""}),
            "missing gameplay time": lambda data: data["packages"][0]["gameplay"].update({"gameplay_time": ""}),
            "missing design flow": lambda data: data["packages"][0]["level_design"].update({"flow": []}),
            "missing developer reset": lambda data: data["packages"][0]["developer"].update({"reset": []}),
            "missing acceptance": lambda data: data["packages"][0].update({"acceptance": []}),
        }
        for name, mutate in variants.items():
            with self.subTest(name=name):
                data = render_data()
                mutate(data)
                project = self.make_project(data)
                self.assertEqual(self.render(project).returncode, 2)

    def test_render_schema_rejects_nontext_project_prose(self) -> None:
        cases = (
            ("document.title", lambda data: data["document"].update({"title": ["Bad title"]})),
            ("document.title", lambda data: data["document"].update({"title": {"id": "No English"}})),
            ("overview.project_context", lambda data: data["overview"].update({"project_context": True})),
            ("overview.facts[0].value", lambda data: data["overview"]["facts"][0].update({"value": [123]})),
            (
                "packages[0].gameplay.start_condition",
                lambda data: data["packages"][0]["gameplay"].update({"start_condition": {"wrong": "shape"}}),
            ),
            ("packages[0].developer.reset", lambda data: data["packages"][0]["developer"].update({"reset": [1]})),
            (
                "packages[0].developer.scoring.timer_start",
                lambda data: data["packages"][0]["developer"]["scoring"].update({"timer_start": ["Wrong"]}),
            ),
            (
                "packages[0].level_design.flow[0].description",
                lambda data: data["packages"][0]["level_design"]["flow"][0].update({"description": {"bogus": "x"}}),
            ),
            (
                "packages[0].level_design.requirements[0].items[0].area_size[0]",
                lambda data: data["packages"][0]["level_design"]["requirements"][0]["items"][0].update(
                    {"area_size": [{"unsupported": "value"}]}
                ),
            ),
            (
                "packages[0].acceptance[0]",
                lambda data: data["packages"][0]["acceptance"].__setitem__(0, {"en": "  ", "id": "Invalid"}),
            ),
        )
        for location, mutation in cases:
            with self.subTest(location=location):
                data = render_data()
                mutation(data)
                project = self.make_project(data)
                rendered = self.render(project)
                self.assertEqual(rendered.returncode, 2, rendered.stdout)
                self.assertIn(location, rendered.stderr)

    def test_invalid_projection_arrays_keep_structured_schema_and_purity_errors(self) -> None:
        for section, key in (
            ("overview", "main_systems"),
            ("root", "global_development"),
            ("root", "packages"),
        ):
            for value in (None, 42, {"unexpected": "object"}):
                with self.subTest(section=section, key=key, value=value):
                    data = render_data()
                    owner = data if section == "root" else data[section]
                    owner[key] = value
                    data["overview"]["project_context"] = "Golden HTML process leakage."
                    project = self.make_project(data)
                    result = self.validate(project)
                    self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
                    payload = json.loads(result.stdout)
                    self.assertEqual(payload["status"], "fail")
                    codes = {issue["code"] for issue in payload["issues"]}
                    self.assertIn("PRD_PROJECTION_SCHEMA_INVALID", codes)
                    self.assertIn("PRD_CONTENT_PURITY_FAILED", codes)

    def test_render_schema_preserves_list_cells_with_valid_text(self) -> None:
        data = render_data()
        data["packages"][0]["gameplay"]["start_condition"] = [
            "Use the assigned arena.",
            "Start only when the join pad is ready.",
        ]
        data["packages"][0]["level_design"]["requirements"][0]["items"][0]["area_size"] = [
            "Main area: 25 x 25 blocks",
            "Spawn margin: 3 blocks",
        ]
        data["packages"][0]["developer"]["reset"] = [
            "Clear the session state.",
            "Restore the assigned arena.",
        ]
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        self.assertIn("Main area: 25 x 25 blocks", html)
        self.assertIn("Clear the session state.", html)

    def test_technical_tables_render_in_owning_pages_and_detect_drift(self) -> None:
        data = render_data()
        table = {
            "title": "Instance translation",
            "columns": ["Instance", "X (blocks)", "Z (blocks)"],
            "rows": [["Alpha", "0", "0"], ["Beta & Co", "80", "-16"]],
        }
        data["packages"][0]["developer"]["technical_tables"] = [table]
        data["packages"][0]["level_design"]["technical_tables"] = [
            {"title": "Build dimensions", "columns": ["Area", "Width"], "rows": [["Atrium", "20"]]}
        ]
        data["global_development"][0]["technical_tables"] = [
            {"title": "Shared profile", "columns": ["Profile", "Capacity"], "rows": [["Small", "2"]]}
        ]
        project = self.make_project(data)
        result = self.render(project)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        path = project / "output" / "v1.0.0" / "prd.html"
        html = path.read_text(encoding="utf-8")
        self.assertEqual(html.count('class="production-table technical-data-table"'), 3)
        for marker in ("Instance translation", "Beta &amp; Co", 'data-en="-16"', 'data-en="0"'):
            self.assertIn(marker, html)
        for section_id, title in (
            ("dev-core-developer", "Instance translation"),
            ("dev-core-level", "Build dimensions"),
            ("development-overview", "Shared profile"),
        ):
            start = html.index(f'id="{section_id}"')
            end = html.index("</section>", start)
            self.assertIn(title, html[start:end])
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        path.write_text(html.replace('data-en="-16">-16', 'data-en="-16">-15', 1), encoding="utf-8")
        drift = self.validate(project)
        self.assertEqual(drift.returncode, 1, drift.stderr or drift.stdout)
        self.assertIn("PRD_HTML_CORE_CONTENT_DRIFT", drift.stdout)

    def test_technical_tables_reject_invalid_shapes(self) -> None:
        valid = {"title": "Offsets", "columns": ["ID", "X"], "rows": [["A", "0"]]}
        variants = (
            None,
            [dict(valid, columns=["ID"])],
            [dict(valid, columns=["ID", " id "])],
            [dict(valid, rows=[])],
            [dict(valid, rows=[["A"]])],
            [dict(valid, rows=[["A", ""]])],
            [dict(valid, rows=[["A", 0]])],
            [dict(valid, rows=[["A", {"html": "<b>0</b>"}]])],
            [dict(valid, unsupported=True)],
            [valid, dict(valid, title=" offsets ")],
        )
        for tables in variants:
            with self.subTest(tables=tables):
                data = render_data()
                data["packages"][0]["developer"]["technical_tables"] = tables
                project = self.make_project(data)
                result = self.render(project)
                self.assertEqual(result.returncode, 2, result.stdout)
                self.assertIn("technical_tables", result.stderr)

    def test_empty_optional_technical_fields_preserve_plain_reader(self) -> None:
        plain = render_data()
        explicit = render_data()
        for package in explicit["packages"]:
            for role in ("level_design", "developer"):
                package[role].update(technical_tables=[], spatial_layouts=[])
        for section in explicit["global_development"]:
            section.update(technical_tables=[], spatial_layouts=[])

        documents = []
        for data in (plain, explicit):
            project = self.make_project(data)
            result = self.render(project)
            self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
            html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
            self.assertNotIn('id="technical-reader-script"', html)
            self.assertNotIn('class="production-table technical-data-table"', html)
            self.assertNotIn('class="spatial-layout-plot"', html)
            start = html.index('<main class="document-main">')
            end = html.index("</main>", start)
            documents.append(html[start:end])
        self.assertEqual(documents[0], documents[1])

    def test_technical_filters_are_optional_and_runtime_is_verified(self) -> None:
        data = render_data()
        table = {
            "title": "Wave configuration",
            "columns": ["Level", "Profile", "Count"],
            "rows": [["1", "Small", "3"], ["1", "Large", "6"], ["2", "Small", "4"]],
            "filter_columns": [0, 1],
            "collapsed": True,
        }
        data["packages"][0]["developer"]["technical_tables"] = [table]
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        path = project / "output" / "v1.0.0" / "prd.html"
        html = path.read_text(encoding="utf-8")
        self.assertEqual(html.count('id="technical-reader-script"'), 1)
        self.assertIn('data-filter-column="0"', html)
        self.assertIn('data-filter-column="1"', html)
        self.assertIn('data-technical-disclosure=""', html)
        self.assertIn('<details open class="terms-used-collapsible technical-disclosure"', html)
        self.assertIn('data-technical-controls="" hidden', html)
        self.assertIn('data-en="6">6', html)
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        path.write_text(html.replace('id="technical-reader-script"', 'id="changed-reader-script"', 1), encoding="utf-8")
        drift = self.validate(project)
        self.assertEqual(drift.returncode, 1, drift.stderr or drift.stdout)
        self.assertIn("PRD_HTML_TECHNICAL_READER_DRIFT", drift.stdout)

    def test_technical_reader_rejects_invalid_options(self) -> None:
        for options in (
            {"filter_columns": [True]}, {"filter_columns": [-1]}, {"filter_columns": [2]},
            {"filter_columns": [0, 0]}, {"filter_columns": ["0"]}, {"collapsed": "yes"},
        ):
            with self.subTest(options=options):
                data = render_data()
                data["packages"][0]["developer"]["technical_tables"] = [{
                    "title": "Configuration", "columns": ["Level", "Count"],
                    "rows": [["1", "2"]], **options,
                }]
                project = self.make_project(data)
                result = self.render(project)
                self.assertEqual(result.returncode, 2, result.stdout)
                self.assertIn("technical_tables", result.stderr)

    def test_spatial_layout_projects_exact_points_routes_and_translations(self) -> None:
        data = render_data()
        data["packages"][0]["developer"]["spatial_layouts"] = [spatial_layout()]
        project = self.make_project(data)
        result = self.render(project)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        path = project / "output" / "v1.0.0" / "prd.html"
        html = path.read_text(encoding="utf-8")
        self.assertEqual(html.count('class="spatial-layout-plot"'), 1)
        self.assertIn('data-instance-select=""', html)
        key_start = html.index('<div class="spatial-marker-key">')
        key_end = html.index("</div>", key_start)
        key = html[key_start:key_end]
        self.assertIn("Entry (entry); Upper landing (rise)", key)
        self.assertIn("Turn (turn)", key)
        self.assertIn("Exit (exit)", key)
        self.assertLess(key_start, html.index('data-spatial-instance=""'))
        self.assertNotIn("data-coordinate-values", key)
        self.assertIn('data-coordinate-values="[&quot;-12.5&quot;,&quot;-12.5&quot;,&quot;67.5&quot;]"', html)
        self.assertIn('data-coordinate-values="[&quot;8&quot;,&quot;8&quot;,&quot;-24&quot;]"', html)
        start = html.index('id="dev-core-developer"')
        end = html.index("</section>", start)
        role = html[start:end]
        for marker in (
            "Approach geometry", "X+ right, Z+ down", "Upper landing", 'data-en="-12.5"',
            'data-en="64"', 'data-en="68"', "entry → rise → turn → exit",
            "exit → turn → entry", 'data-en="-32"', "does not rotate or mirror",
        ):
            self.assertIn(marker, role)
        # The vertical-only pair shares a plotted position, not a lost XYZ record.
        svg = role[role.index('<svg class="spatial-layout-plot"'):role.index("</svg>") + 6]
        self.assertEqual(svg.count("<circle "), 3)
        self.assertIn("<polygon ", svg)
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        path.write_text(html.replace('data-en="-12.5">-12.5', 'data-en="-12.5">-12', 1), encoding="utf-8")
        drift = self.validate(project)
        self.assertEqual(drift.returncode, 1, drift.stderr or drift.stdout)
        self.assertIn("PRD_HTML_CORE_CONTENT_DRIFT", drift.stdout)

    def test_spatial_point_only_layout_does_not_invent_routes(self) -> None:
        layout = spatial_layout()
        layout["points"] = [layout["points"][0]]
        layout["routes"] = []
        del layout["translations"]
        data = render_data()
        data["packages"][0]["level_design"]["spatial_layouts"] = [layout]
        project = self.make_project(data)
        result = self.render(project)
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        svg = html[html.index('<svg class="spatial-layout-plot"'):]
        svg = svg[:svg.index("</svg>") + 6]
        self.assertEqual(svg.count("<circle "), 1)
        self.assertNotIn("<line ", svg)
        self.assertNotIn("Ordered routes", html)
        self.assertNotIn("Instance translations", html)
        self.assertNotIn('class="spatial-marker-key"', html)
        self.assertNotIn('id="technical-reader-script"', html)

    def test_spatial_layout_rejects_invalid_shape_and_references(self) -> None:
        cases = (
            lambda layout: layout.update(points=[]),
            lambda layout: layout["points"].append(layout["points"][0]),
            lambda layout: layout["points"][0].update(xyz=[True, 64, 8]),
            lambda layout: layout["points"][0].update(xyz=[0, 64]),
            lambda layout: layout["points"][0].update(xyz=[10**400, 64, 8]),
            lambda layout: layout["routes"][0].update(points=["entry", "missing"]),
            lambda layout: layout["routes"][0].update(points=["entry", "entry"]),
            lambda layout: layout["translations"][0].update(offset=[0, "0", 0]),
            lambda layout: layout["translations"].append(layout["translations"][0]),
            lambda layout: layout.update(terrain="invented"),
        )
        for mutate in cases:
            layout = spatial_layout()
            mutate(layout)
            with self.subTest(layout=layout):
                data = render_data()
                data["packages"][0]["level_design"]["spatial_layouts"] = [layout]
                project = self.make_project(data)
                result = self.render(project)
                self.assertEqual(result.returncode, 2, result.stdout)
                self.assertIn("spatial_layouts", result.stderr)

    def test_non_scored_package_uses_completion_not_scoring_language(self) -> None:
        data = render_data()
        set_completion_only(data)
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        self.assertIn("No Objective Score", html)
        self.assertIn("Completion Criteria", html)
        self.assertNotIn(">Scoring Criteria</b><", html)

    def test_scored_result_without_timing_or_export_remains_buildable(self) -> None:
        data = render_data()
        scoring = data["packages"][0]["developer"]["scoring"]
        for field in ("timer_start", "timer_stop", "telemetry_export"):
            scoring.pop(field)
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)

        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        developer_page = html.split('id="dev-core-developer"', 1)[1].split("</section>", 1)[0]
        for forbidden in ("Timer Start", "Timer Stop", "Telemetry / Export"):
            self.assertNotIn(forbidden, developer_page)
        self.assertIn("No-Score Condition", developer_page)
        self.assertIn("Duplicate Prevention", developer_page)
        self.assertNotIn("Expected Outcomes / Acceptance", developer_page)
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)

    def test_scoring_timing_requires_an_explicit_pair(self) -> None:
        for missing_field in ("timer_start", "timer_stop"):
            with self.subTest(missing_field=missing_field):
                data = render_data()
                data["packages"][0]["developer"]["scoring"].pop(missing_field)
                project = self.make_project(data)
                rendered = self.render(project)
                self.assertEqual(rendered.returncode, 2)
                self.assertIn("timer_start and timer_stop must be supplied together", rendered.stderr)

    def test_completion_without_export_preserves_actual_result_policy(self) -> None:
        data = render_data()
        set_completion_only(data)
        data["packages"][0]["developer"]["completion_data"].pop("telemetry_export")
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)

        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        developer_page = html.split('id="dev-core-developer"', 1)[1].split("</section>", 1)[0]
        self.assertNotIn("Telemetry / Export", developer_page)
        self.assertIn("Recorded Data", developer_page)
        self.assertNotIn("Expected Outcomes / Acceptance", developer_page)
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)

    def test_percentage_string_does_not_render_double_percent(self) -> None:
        data = render_data()
        data["packages"][0]["developer"]["scoring"]["components"][0]["weight"] = "100%"
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        self.assertIn("100%", html)
        self.assertNotIn("100%%", html)

    def test_scoring_rejects_nonfinite_or_out_of_range_weights(self) -> None:
        for weight in (float("nan"), float("inf"), -20, 120, "9" * 400):
            with self.subTest(weight=repr(weight)[:40]):
                data = render_data()
                data["packages"][0]["developer"]["scoring"]["components"][0]["weight"] = weight
                project = self.make_project(data)
                result = self.validate(project)
                self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
                self.assertIn("PRD_SCORING_WEIGHT_INVALID", result.stdout)
                self.assertIn("PRD_SCORING_WEIGHT_INVALID", self.render(project).stderr)

    def test_scoring_rejects_negative_and_over_100_weights_even_if_total_is_100(self) -> None:
        data = render_data()
        components = data["packages"][0]["developer"]["scoring"]["components"]
        components[0]["weight"] = -20
        second = dict(components[0])
        second["name"] = "Unbounded second component"
        second["weight"] = 120
        components.append(second)
        project = self.make_project(data)
        result = self.validate(project)
        self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
        self.assertIn("PRD_SCORING_WEIGHT_INVALID", result.stdout)

    def test_bilingual_document_output_mode_is_rejected(self) -> None:
        data = bilingual_render_data()
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 2)
        self.assertIn('document.languages must be ["en"]', rendered.stderr)
        checked = self.validate(project)
        self.assertEqual(checked.returncode, 1)
        self.assertIn("document.languages must be", checked.stdout)

    def test_english_only_output_uses_english_from_localized_inputs(self) -> None:
        data = bilingual_render_data()
        data["document"]["languages"] = ["en"]
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        self.assertIn('data-document-languages="en"', html)
        self.assertIn('lang="en"', html)
        self.assertNotIn('id="languageSwitch"', html)
        self.assertNotIn(' data-id="', html)
        self.assertNotIn('prd-single-language-enforcer', html)
        self.assertIn('"core":[', html)
        self.assertNotIn('ID · ', html)


    def test_validator_rejects_stale_html_after_projection_change(self) -> None:
        project = self.make_project()
        self.assertEqual(self.render(project).returncode, 0)
        updated = render_data()
        updated["overview"]["project_context"] = "Updated controlled fixture context."
        write_render_data(project, updated)
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 1)
        self.assertIn("html_matches_current_render_data", validated.stdout)

    def test_mutated_html_core_text_is_rejected_with_unchanged_render_hash(self) -> None:
        project = self.make_project()
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html_path = project / "output" / "v1.0.0" / "prd.html"
        html = html_path.read_text(encoding="utf-8")
        marker = '<main class="document-main">'
        prefix, separator, body = html.partition(marker)
        phrase = render_data()["overview"]["project_context"]
        self.assertTrue(separator)
        self.assertIn(phrase, body)
        html_path.write_text(
            prefix + separator + body.replace(phrase, "Unapproved core objective change.", 1),
            encoding="utf-8",
        )
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("PRD_HTML_CORE_CONTENT_DRIFT", validated.stdout)
        self.assertIn('"check": "html_matches_current_render_data"', validated.stdout)

    def test_renderer_and_validator_share_projection_invariants(self) -> None:
        for mutate in (
            lambda data: data["overview"]["facts"].reverse(),
            lambda data: data["gameplay_flow"].reverse(),
            lambda data: data["global_development"][0].update({"title": "Wrong title"}),
            lambda data: data["overview"].update({"project_context": "TBD"}),
        ):
            data = render_data()
            mutate(data)
            project = self.make_project(data)
            self.assertEqual(self.render(project).returncode, 2)
            self.assertIn("PRD_PROJECTION_SCHEMA_INVALID", self.validate(project).stdout)

    def test_mutated_glossary_is_rejected(self) -> None:
        project = self.make_project()
        self.assertEqual(self.render(project).returncode, 0)
        path = project / "output" / "v1.0.0" / "prd.html"
        html = path.read_text(encoding="utf-8")
        before, marker, after = html.partition("const glossary = ")
        self.assertTrue(marker)
        path.write_text(before + marker + "{};\n  const tooltip =" + after.split("const tooltip =", 1)[1], encoding="utf-8")
        self.assertIn("PRD_HTML_GLOSSARY_DRIFT", self.validate(project).stdout)

    def test_mutated_html_navigation_is_rejected_with_unchanged_render_hash(self) -> None:
        project = self.make_project()
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
        html_path = project / "output" / "v1.0.0" / "prd.html"
        html = html_path.read_text(encoding="utf-8")
        marker = '<nav class="sidebar-nav">'
        prefix, separator, nav_and_after = html.partition(marker)
        self.assertTrue(separator)
        self.assertIn("Core Trial", nav_and_after)
        html_path.write_text(
            prefix + separator + nav_and_after.replace("Core Trial", "Tampered Core Trial", 1),
            encoding="utf-8",
        )
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("PRD_HTML_NAV_CONTENT_DRIFT", validated.stdout)

    def test_appended_core_markup_fails_when_no_extension_is_expected(self) -> None:
        project = self.make_project()
        self.assertEqual(self.render(project).returncode, 0)
        path = project / "output" / "v1.0.0" / "prd.html"
        original = path.read_text(encoding="utf-8")
        prefix, marker, body = original.partition('<main class="document-main">')
        self.assertTrue(marker)
        self.assertIn("</main>", body)
        path.write_text(
            prefix + marker + body.replace("</main>", "<p>Unsupported promise</p></main>", 1),
            encoding="utf-8",
        )
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("PRD_HTML_CORE_CONTENT_DRIFT", validated.stdout)

    def test_appended_navigation_markup_fails_when_no_extension_is_expected(self) -> None:
        project = self.make_project()
        self.assertEqual(self.render(project).returncode, 0)
        path = project / "output" / "v1.0.0" / "prd.html"
        original = path.read_text(encoding="utf-8")
        prefix, marker, navigation = original.partition('<nav class="sidebar-nav">')
        self.assertTrue(marker)
        self.assertIn("</nav>", navigation)
        path.write_text(
            prefix + marker + navigation.replace("</nav>", '<a href="#summary">Unsupported link</a></nav>', 1),
            encoding="utf-8",
        )
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("PRD_HTML_NAV_CONTENT_DRIFT", validated.stdout)

    def test_voice_source_alone_cannot_exempt_unapproved_html_additions(self) -> None:
        for closing, extra, finding in (
            ("</main>", "<p>Unsupported gameplay requirement</p>", "PRD_HTML_CORE_CONTENT_DRIFT"),
            ("</nav>", '<a href="#summary">Unapproved nav entry</a>', "PRD_HTML_NAV_CONTENT_DRIFT"),
        ):
            with self.subTest(closing=closing):
                project = self.make_project()
                self.assertEqual(self.render(project).returncode, 0)
                (project / "work" / "voice-production.md").write_text(
                    "# Voice Production draft not yet rendered\n", encoding="utf-8"
                )
                # A later Voice draft does not invalidate a clean PRD core.
                self.assertEqual(self.validate(project).returncode, 0)

                path = project / "output" / "v1.0.0" / "prd.html"
                original = path.read_text(encoding="utf-8")
                self.assertIn(closing, original)
                path.write_text(original.replace(closing, extra + closing, 1), encoding="utf-8")
                result = self.validate(project)
                self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
                self.assertIn(finding, result.stdout)

    def test_renderer_rejects_stale_content_hash(self) -> None:
        project = self.make_project()
        (project / "work" / "content.md").write_text(
            "# Contract Fixture\n\nChanged after projection.\n",
            encoding="utf-8",
        )
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("canonical_content_sha256", rendered.stderr)

    def test_renderer_rejects_stale_flow2_approval_hash(self) -> None:
        project = self.make_project()
        state = project / "state" / "intake-state.yaml"
        state.write_text(
            state.read_text(encoding="utf-8").replace(
                "approved_requirement_sha256: ",
                "approved_requirement_sha256: " + ("0" * 64) + " # stale ",
                1,
            ),
            encoding="utf-8",
        )
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("approved_requirement_sha256", rendered.stderr)

    def test_renderer_rejects_changed_requirement_bytes_before_writing_html(self) -> None:
        project = self.make_project()
        first = self.render(project)
        self.assertEqual(first.returncode, 0, first.stderr or first.stdout)
        html_path = project / "output" / "v1.0.0" / "prd.html"
        old_html = html_path.read_bytes()

        requirement_path = project / "state" / "requirement-register.yaml"
        requirement_path.write_text(
            requirement_path.read_text(encoding="utf-8") + "\n# Changed after approval\n",
            encoding="utf-8",
        )
        rejected = self.render(project)
        self.assertEqual(rejected.returncode, 2)
        self.assertIn("current Project Requirements register bytes", rejected.stderr)
        self.assertEqual(html_path.read_bytes(), old_html)

    def test_projection_rejects_unknown_compatibility_field(self) -> None:
        data = render_data()
        data["packages"][0]["gameplay"]["estimated_time"] = "legacy alias"
        project = self.make_project(data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("unsupported projection field", rendered.stderr)

    def test_package_flow_glossary_must_use_the_owning_package(self) -> None:
        data = render_data()
        flow = next(item for item in data["gameplay_flow"] if item["id"] == data["packages"][0]["id"])
        term = data["packages"][0]["terms"][0]
        flow["terms"] = [dict(term)]
        project = self.make_project(data)
        self.assertEqual(self.render(project).returncode, 0)
        self.assertEqual(self.validate(project).returncode, 0)

        flow["terms"] = [{"key": "hidden", "label": "Hidden Term", "definition": "Not in the package."}]
        write_render_data(project, data)
        rendered = self.render(project)
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("owning package", rendered.stderr)
        validated = self.validate(project)
        self.assertNotEqual(validated.returncode, 0)
        self.assertIn("owning package", validated.stdout)

    def test_glossary_validation_covers_global_and_nonintro_flow_terms(self) -> None:
        for section in ("global", "flow"):
            with self.subTest(section=section):
                data = render_data()
                owner = data["global_development"][0] if section == "global" else data["gameplay_flow"][-1]
                owner["terms"] = [{"key": "term", "label": "Term", "definition": "Meaning", "roles": ["invalid"]}]
                project = self.make_project(data)
                self.assertIn("unsupported role", self.render(project).stderr)
                self.assertIn("unsupported role", self.validate(project).stdout)

    def test_glossary_rejects_conflicting_shared_keys_and_reserved_phases(self) -> None:
        data = render_data()
        term = {"key": "shared", "label": "Shared Term", "definition": "First meaning"}
        data["global_development"][0]["terms"] = [term]
        data["global_development"][1]["terms"] = [{**term, "definition": "Different meaning"}]
        project = self.make_project(data)
        self.assertIn("conflicts with the shared glossary", self.render(project).stderr)
        self.assertIn("conflicts with the shared glossary", self.validate(project).stdout)

        for reserved in ("flow", "system"):
            with self.subTest(reserved=reserved):
                data = render_data()
                package = data["packages"][0]
                for flow in data["gameplay_flow"]:
                    if flow["id"] == package["id"]:
                        flow["id"] = reserved
                package["id"] = reserved
                project = self.make_project(data)
                self.assertIn("reserved glossary phase", self.render(project).stderr)
                self.assertIn("reserved glossary phase", self.validate(project).stdout)

    def test_null_glossary_aliases_render_and_conflicts_are_rejected(self) -> None:
        data = render_data()
        terms = data["packages"][0]["terms"]
        terms[0]["aliases"] = None
        project = self.make_project(data)
        self.assertEqual(self.render(project).returncode, 0)
        self.assertEqual(self.validate(project).returncode, 0)
        terms[1]["aliases"] = [terms[0]["label"]]
        project = self.make_project(data)
        self.assertIn("ambiguous glossary alias", self.render(project).stderr)
        self.assertIn("ambiguous glossary alias", self.validate(project).stdout)

    def test_reserved_asset_page_ids_cannot_be_package_ids(self) -> None:
        for reserved in ("global-shared", "journey-journey-begins"):
            data = render_data()
            original = data["packages"][0]["id"]
            data["packages"][0]["id"] = reserved
            for flow in data["gameplay_flow"]:
                if flow["id"] == original:
                    flow["id"] = reserved
            project = self.make_project(data)
            self.assertIn("reserved Production Assets page", self.render(project).stderr)
            self.assertIn("reserved Production Assets page", self.validate(project).stdout)

    def test_glossary_json_is_script_safe(self) -> None:
        data = render_data()
        payload = "Before </script><script>window.injected=true</script> after"
        data["packages"][0]["terms"][0]["definition"] = payload
        project = self.make_project(data)
        self.assertEqual(self.render(project).returncode, 0)
        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        self.assertNotIn(payload, html)
        self.assertIn(r"\u003c/script\u003e", html)

    def test_default_golden_strips_sample_identity_but_keeps_golden_runtime(self) -> None:
        project = self.make_project()
        self.assertEqual(self.render(project).returncode, 0)
        html = (project / "output" / "v1.0.0" / "prd.html").read_text(encoding="utf-8")
        self.assertNotIn('name="golden-sample-id"', html)
        self.assertIn('data-document-languages="en"', html)
        self.assertNotIn('id="languageSwitch"', html)
        self.assertNotIn('prd-single-language-enforcer', html)
        self.assertNotIn('id="viewModeSwitch"', html)
        self.assertNotIn('id="themeModeSwitch"', html)
        self.assertIn('<body class="view-professional">', html)

    def test_template_requires_current_golden_shell_markers(self) -> None:
        project = self.make_project()
        broken = project / "broken-template.html"
        broken.write_text(
            GOLDEN_TEMPLATE.read_text(encoding="utf-8").replace(
                '<nav class="sidebar-nav">',
                '<nav class="sidebar-nav-broken">',
                1,
            ),
            encoding="utf-8",
        )
        rendered = self.render(project, broken)
        self.assertEqual(rendered.returncode, 2)
        self.assertIn("sidebar navigation marker", rendered.stderr)

    def test_versioned_delivery_and_validator_share_prd_path(self) -> None:
        project = self.make_project()
        delivered = run_cli(DELIVERY, project)
        self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        current_prd = project / "output" / "v1.0.0" / "prd.html"
        self.assertTrue(current_prd.is_file())
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        payload = json.loads(validated.stdout)
        rendered_check = next(item for item in payload["checks"] if item["check"] == "rendered_html_exists")
        self.assertIn("v1.0.0/prd.html", rendered_check["detail"].replace("\\", "/"))

    def test_validator_accepts_valid_additive_production_assets_pages(self) -> None:
        project = self.make_project()
        (project / "work" / "asset-requirements.md").write_text(asset_model_text(), encoding="utf-8")
        delivered = run_cli(DELIVERY, project)
        self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        payload = json.loads(validated.stdout)
        page_check = next(
            item for item in payload["checks"] if item["check"] == "generated_page_set_matches_current_render_data"
        )
        self.assertIn("additive Production Assets pages: 1", page_check["detail"])

    def test_validator_rejects_modified_production_assets_extension_without_source_changes(self) -> None:
        mutations = (
            ("page", "Central interaction target", "Unapproved interaction target"),
            (
                "navigation",
                '<span class="production-assets-objective-name">Core Trial</span>',
                '<span class="production-assets-objective-name">Unapproved Trial</span>',
            ),
            (
                "style",
                '<style id="production-assets-style">',
                '<style id="production-assets-style" data-injected="true">',
            ),
            ("appended content", "</main>", "<p>Injected asset instruction</p></main>"),
        )
        for label, before, after in mutations:
            with self.subTest(label=label):
                project = self.make_project()
                (project / "work" / "asset-requirements.md").write_text(asset_model_text(), encoding="utf-8")
                delivered = run_cli(DELIVERY, project)
                self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
                path = project / "output" / "v1.0.0" / "prd.html"
                original = path.read_text(encoding="utf-8")
                self.assertIn(before, original)
                path.write_text(original.replace(before, after, 1), encoding="utf-8")
                validated = self.validate(project)
                self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
                self.assertIn("PRD_HTML_ASSET_EXTENSION_DRIFT", validated.stdout)

    def test_validator_rejects_asset_source_added_without_rerendering(self) -> None:
        project = self.make_project()
        self.assertEqual(self.render(project).returncode, 0)
        (project / "work" / "asset-requirements.md").write_text(asset_model_text(), encoding="utf-8")
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 1, validated.stderr or validated.stdout)
        self.assertIn("PRD_HTML_ASSET_EXTENSION_DRIFT", validated.stdout)

    def test_unrendered_voice_draft_does_not_invalidate_existing_asset_extension(self) -> None:
        project = self.make_project()
        (project / "work" / "asset-requirements.md").write_text(asset_model_text(), encoding="utf-8")
        delivered = run_cli(DELIVERY, project)
        self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        self.assertEqual(self.validate(project).returncode, 0)
        (project / "work" / "voice-production.md").write_text("# Voice draft not yet rendered\n", encoding="utf-8")
        validated = self.validate(project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)

    def test_validator_rejects_stale_non_voice_asset_requirements(self) -> None:
        project = self.make_project()
        asset_path = project / "work" / "asset-requirements.md"
        asset_path.write_text(asset_model_text(), encoding="utf-8")
        delivered = run_cli(DELIVERY, project)
        self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        self.assertEqual(self.validate(project).returncode, 0)
        asset_path.write_text(
            asset_model_text().replace("Central interaction target", "Revised central interaction target"),
            encoding="utf-8",
        )
        stale = self.validate(project)
        self.assertEqual(stale.returncode, 1)
        payload = json.loads(stale.stdout)
        check = next(item for item in payload["checks"] if item["check"] == "html_matches_current_asset_requirements")
        self.assertIn("stale", check["detail"])

    def test_validator_rejects_stale_asset_binding_after_source_removal(self) -> None:
        project = self.make_project()
        asset_path = project / "work" / "asset-requirements.md"
        asset_path.write_text(asset_ui_text(), encoding="utf-8")
        delivered = run_cli(DELIVERY, project)
        self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        asset_path.unlink()
        stale = self.validate(project)
        self.assertEqual(stale.returncode, 1)
        payload = json.loads(stale.stdout)
        check = next(item for item in payload["checks"] if item["check"] == "html_matches_current_asset_requirements")
        self.assertIn("binding", check["detail"])

    def test_current_validator_and_renderer_use_named_package_engines(self) -> None:
        kit = ROOT / "kits" / "prd-creator"
        validator_dir = kit / "validator"
        renderer_dir = kit / "renderer"
        self.assertTrue((validator_dir / "prd_validation_engine.py").is_file())
        self.assertTrue((validator_dir / "html_contract.py").is_file())
        self.assertTrue((validator_dir / "voice_validation.py").is_file())
        self.assertTrue((renderer_dir / "prd_render_engine.py").is_file())
        self.assertTrue((renderer_dir / "template_adapter.py").is_file())
        self.assertFalse((validator_dir / "_engine.py").exists())
        self.assertFalse((renderer_dir / "_engine.py").exists())
        validator_source = (validator_dir / "prd_validation_engine.py").read_text(encoding="utf-8")
        renderer_source = (renderer_dir / "prd_render_engine.py").read_text(encoding="utf-8")
        compositor_source = (renderer_dir / "production_assets_compositor.py").read_text(encoding="utf-8")
        self.assertNotIn("sys.path.insert", validator_source)
        self.assertNotIn("sys.path.insert", renderer_source)
        self.assertNotIn("apply_result_summaries", renderer_source)
        self.assertIn("TemplateAdapter", compositor_source)
        self.assertNotIn("def _insert(", compositor_source)


if __name__ == "__main__":
    unittest.main()
