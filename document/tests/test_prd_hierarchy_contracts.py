from __future__ import annotations

from copy import deepcopy
import hashlib
import json
import re
import tempfile
import unittest
from pathlib import Path

from tests.test_prd_contracts import RENDERER, render_data, run_cli


class PrdHierarchyContracts(unittest.TestCase):
    def make_project(self, data: dict) -> tuple[Path, object]:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        project = Path(temp.name)
        (project / "work").mkdir(parents=True)
        (project / "output").mkdir(parents=True)
        content_path = project / "work" / "content.md"
        content_path.write_text("# Hierarchy Contract Fixture\n", encoding="utf-8")
        data["canonical_content_sha256"] = hashlib.sha256(content_path.read_bytes()).hexdigest()
        data_path = project / "work" / "render-data.json"
        data_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        rendered = run_cli(RENDERER, data_path, project / "output" / "final.html")
        return project, rendered

    def test_renderer_rejects_invalid_source_driven_hierarchy(self) -> None:
        variants = {
            "missing gameplay flow": lambda data: data.update({"gameplay_flow": []}),
            "unknown global category": lambda data: data["global_development"][0].update({"id": "unapproved"}),
            "wrong global order": lambda data: data["global_development"].reverse(),
            "duplicate package flow": lambda data: data["gameplay_flow"].append(dict(data["gameplay_flow"][1])),
            "unsupported flow identity": lambda data: data["gameplay_flow"][1].update({"id": "unapproved"}),
            "empty global page": lambda data: data["global_development"][0].update(
                {"flow": [], "requirements": [], "notes": []}
            ),
        }
        for name, mutate in variants.items():
            with self.subTest(name=name):
                data = render_data()
                mutate(data)
                project, rendered = self.make_project(data)
                self.assertEqual(rendered.returncode, 2)
                self.assertIn("PRD RENDER FAILED", rendered.stderr)
                self.assertFalse((project / "output" / "final.html").exists())

    def test_compact_package_only_journey_has_no_filler_global_pages(self) -> None:
        data = render_data()
        data["gameplay_flow"] = [data["gameplay_flow"][1]]
        data["global_development"] = []
        project, rendered = self.make_project(data)
        self.assertEqual(rendered.returncode, 0, rendered.stderr)
        html = (project / "output" / "final.html").read_text(encoding="utf-8")
        sections = re.findall(r'<section\b[^>]*\bid="([^"]+)"', html)
        self.assertEqual(
            sections,
            [
                "summary",
                "flow-core",
                "dev-core-requirement",
                "dev-core-level",
                "dev-core-developer",
            ],
        )
        self.assertIn('id="dev-core-acceptance"', html)
        self.assertNotIn('href="#dev-core-acceptance"', html)
        self.assertNotIn('id="flow-start"', html)
        self.assertNotIn('id="development-overview"', html)

    def test_sparse_narrative_preserves_complete_package_chronology(self) -> None:
        for with_intro in (False, True):
            with self.subTest(with_intro=with_intro):
                data = render_data()
                first, last = deepcopy(data["packages"][0]), deepcopy(data["packages"][0])
                first.update(id="first", title="First", package_label="First")
                last.update(id="last", title="Last", package_label="Last")
                data["packages"] = [first, data["packages"][0], last]
                data["gameplay_flow"] = data["gameplay_flow"] if with_intro else [data["gameplay_flow"][1]]
                data["global_development"] = []
                project, rendered = self.make_project(data)
                self.assertEqual(rendered.returncode, 0, rendered.stderr)
                html = (project / "output" / "final.html").read_text(encoding="utf-8")
                expected = [
                    "summary", *(["flow-start"] if with_intro else []),
                    "dev-first-requirement", "flow-core", "dev-core-requirement",
                    "dev-last-requirement", "dev-first-level", "dev-core-level",
                    "dev-last-level", "dev-first-developer", "dev-core-developer",
                    "dev-last-developer",
                ]
                sections = re.findall(r'<section\b[^>]*\bid="([^"]+)"', html)
                nav = html.split('<nav class="sidebar-nav">', 1)[1].split("</nav>", 1)[0]
                self.assertEqual(sections, expected)
                self.assertEqual(re.findall(r'data-target="([^"]+)"', nav), expected)
                self.assertIn('<svg class="reader-icon"', nav)

    def test_single_shared_category_can_omit_irrelevant_flow_and_notes(self) -> None:
        data = render_data()
        only_reset = data["global_development"][2]
        only_reset["flow"] = []
        only_reset["notes"] = []
        data["global_development"] = [only_reset]
        project, rendered = self.make_project(data)
        self.assertEqual(rendered.returncode, 0, rendered.stderr)
        html = (project / "output" / "final.html").read_text(encoding="utf-8")
        sections = re.findall(r'<section\b[^>]*\bid="([^"]+)"', html)
        self.assertEqual(sections[-1], "shared-data-reset")
        self.assertNotIn("shared-systems", sections)
        self.assertNotIn('class="flow quarry-development-flow"', html.split('id="shared-data-reset"', 1)[1])
        self.assertNotIn("Development section navigation", html.split('id="shared-data-reset"', 1)[1])


if __name__ == "__main__":
    unittest.main()
