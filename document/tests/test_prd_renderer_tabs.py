from __future__ import annotations

import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from prd_fixture import write_base_project

ROOT = Path(__file__).resolve().parents[1]
RENDERER = ROOT / "kits" / "prd-creator" / "renderer" / "render.py"


def run_cli(*args: Path | str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, *(str(arg) for arg in args)],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )


class ReaderNavigationContracts(unittest.TestCase):
    def test_gameplay_rules_have_one_sidebar_destination(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            project = Path(temp)
            write_base_project(project)
            output = project / "output" / "v1.0.0" / "prd.html"
            rendered = run_cli(RENDERER, project / "work" / "render-data.json", output)
            self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
            html = output.read_text(encoding="utf-8")
            nav = html.split('<nav class="sidebar-nav">', 1)[1].split("</nav>", 1)[0]
            self.assertEqual(nav.count('data-target="dev-core-requirement"'), 1)
            self.assertIn("Rules &amp; Player Flow", nav)
            main = html.split('<main class="document-main">', 1)[1].split("</main>", 1)[0]
            self.assertNotIn('class="section-tabs package-tabs"', main)
            pages = re.findall(r'<section[^>]*data-reader-domain=', main)
            total = len(pages)
            self.assertGreater(total, 0)
            self.assertNotIn('class="page-foot"', main)
            self.assertNotIn('class="page-head"', main)
            self.assertEqual(main.count('class="reader-domain-heading"'), 3)

    def test_renderer_projects_golden_sidebar_groups_and_package_roles(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            project = Path(temp)
            write_base_project(project)
            output = project / "output" / "v1.0.0" / "prd.html"
            rendered = run_cli(RENDERER, project / "work" / "render-data.json", output)
            self.assertEqual(rendered.returncode, 0, rendered.stderr or rendered.stdout)
            html = output.read_text(encoding="utf-8")
            self.assertIn(
                '<span class="sidebar-label">Game Design</span>',
                html,
            )
            self.assertIn(' — Game Design</title>', html)
            self.assertIn('<span class="version-tag">Design Revision: 1.0.0</span>', html)
            self.assertIn('<header class="document-identity"><p class="sidebar-label">Game Design</p><h1>', html)
            self.assertIn('<h2 class="overview-heading">01. Overview</h2>', html)
            self.assertIn('data-en="Adventure Map"', html)
            self.assertNotIn('id="sidebarToggle"', html)
            self.assertIn('data-en="Game Design · v1.0.0"', html)
            self.assertNotIn('PRD Revision:', html)
            nav = html.split('<nav class="sidebar-nav">', 1)[1].split("</nav>", 1)[0]
            self.assertIn('class="nav-group"', nav)
            self.assertIn('class="nav-group professional-nav"', nav)
            self.assertNotIn('class="nav-group is-open', nav)
            self.assertEqual(nav.count('aria-expanded="false" class="nav-group-toggle"'), 2)
            self.assertIn('class="reader-production-label"', nav)
            self.assertIn('A. Map Design', nav)
            self.assertIn('C. Game Development', nav)
            self.assertNotIn('B. Asset Design', nav)
            self.assertLess(nav.index('data-target="dev-core-requirement"'), nav.index('data-target="dev-core-level"'))
            self.assertLess(nav.index('data-target="dev-core-level"'), nav.index('data-target="dev-core-developer"'))
            for target in (
                "summary", "flow-start", "flow-core",
                "development-overview", "shared-systems", "shared-data-reset",
                "phase-development", "dev-core-requirement", "dev-core-level",
                "dev-core-developer",
            ):
                self.assertIn(f'data-target="{target}"', nav)
            # Role links target sections; the internal trace fragment remains addressable.
            destinations = set(re.findall(r'\bid="([^"]+)"', html))
            self.assertNotIn('href="#dev-core-acceptance"', nav)
            self.assertIn('id="dev-core-acceptance"', html)
            for target in re.findall(r'href="#([^"]+)"', nav):
                self.assertIn(target, destinations)

if __name__ == "__main__":
    unittest.main()
