from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from prd_fixture import render_data, spatial_layout, write_base_project
from tools.browser_verify import _dom_errors

ROOT = Path(__file__).resolve().parents[1]
PRD_OPERATOR = ROOT / "tools" / "prd.py"


def chrome_driver_available() -> bool:
    configured = shutil.which("chromedriver")
    if configured:
        return True
    return Path("/usr/local/share/chromedriver-linux64/chromedriver").is_file()


def browser_test_enabled() -> bool:
    forced = os.environ.get("PRD_BROWSER_TEST", "").casefold() in {"1", "true", "yes"}
    if forced:
        return True
    if os.environ.get("CI", "").casefold() == "true":
        return False
    return chrome_driver_available()


class ReaderDomDecisionContracts(unittest.TestCase):
    def valid_dom(self) -> dict:
        return {
            "readyState": "complete",
            "title": "PRD",
            "sheetCount": 4,
            "language": "en",
            "currentSidebarLocationCount": 1,
            "overviewHeadingTag": "H2",
            "journeyHeadingTag": "H3",
            "namedRequirementTableCount": 2,
            "invalidNamedRequirementTables": 0,
            "summaryDirectionPresent": False,
            "summaryDirectionHeadingTag": "",
            "gameplayInfoTableCount": 1,
            "gameplayInfoRowCount": 7,
            "screenFooterVisible": True,
            "invalidReaderFooters": [],
            "readingFontSizePx": 16,
            "tableFontSizePx": 14,
            "tableHeaderFontSizePx": 12,
            "viewportWidth": 1920,
            "viewportHeight": 1080,
        }

    def test_overview_hierarchy_and_retired_direction_block(self) -> None:
        dom = self.valid_dom()
        self.assertEqual(_dom_errors(dom, "fixture"), [])
        for change in (
            {"overviewHeadingTag": "H3"},
            {"journeyHeadingTag": "H2"},
            {"summaryDirectionPresent": True, "summaryDirectionHeadingTag": "H3"},
        ):
            with self.subTest(change=change):
                self.assertTrue(any("heading hierarchy" in error for error in _dom_errors({**dom, **change}, "fixture")))

    def test_named_requirements_cannot_pass_without_coverage(self) -> None:
        dom = self.valid_dom()
        for change in ({"namedRequirementTableCount": 0}, {"invalidNamedRequirementTables": 1}):
            with self.subTest(change=change):
                self.assertTrue(any("named requirement table" in error
                    for error in _dom_errors({**dom, **change}, "fixture")))

    def test_full_hd_is_the_only_visual_target(self) -> None:
        self.assertEqual(_dom_errors(self.valid_dom(), "fixture"), [])
        for width, height in ((1440, 1080), (1920, 900), (390, 844)):
            with self.subTest(width=width, height=height):
                observed = {**self.valid_dom(), "viewportWidth": width, "viewportHeight": height}
                self.assertTrue(any("actual viewport" in error for error in _dom_errors(observed, "fixture")))

    def test_gameplay_table_row_header_check_cannot_pass_without_coverage(self) -> None:
        dom = self.valid_dom()
        for change in (
            {"gameplayInfoTableCount": 0},
            {"gameplayInfoRowCount": 0},
            {"emptyGameplayInfoTables": 1},
        ):
            with self.subTest(change=change):
                self.assertTrue(any("coverage is missing" in error for error in _dom_errors({**dom, **change}, "fixture")))
        self.assertTrue(any(
            "labels are not row headers" in error
            for error in _dom_errors({**dom, "invalidInfoRowHeaders": 1}, "fixture")
        ))


@unittest.skipUnless(browser_test_enabled(), "ChromeDriver proof is reserved for local visual QA or explicit CI gates")
class PrdBrowserVerificationContracts(unittest.TestCase):
    def test_rendered_prd_passes_real_browser_contract(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            project = Path(temp_dir) / "project"
            data = render_data()
            data["packages"][0]["developer"]["technical_tables"] = [{
                "title": "Synthetic configuration matrix",
                "columns": ["Level", "Profile", "Wave", "Direction", "Quantity", "Delay (s)", "Notes"],
                "rows": [
                    [str(level), profile, str(wave), direction, str(level + wave + count), str(wave * 5),
                     "The declared direction and timing apply to this configuration only."]
                    for level in range(1, 5)
                    for profile, count in (("Small", 2), ("Large", 4))
                    for wave in range(1, 4)
                    for direction in ("Forward", "Return")
                    if (level, profile, wave, direction) != (4, "Small", 3, "Return")
                ],
                "filter_columns": [0, 1, 2, 3],
                "collapsed": True,
            }]
            data["packages"][0]["developer"]["spatial_layouts"] = [spatial_layout()]
            write_base_project(project, data)

            build = subprocess.run(
                [sys.executable, str(PRD_OPERATOR), "build", str(project)],
                cwd=ROOT,
                text=True,
                capture_output=True,
                check=False,
            )
            self.assertEqual(build.returncode, 0, build.stderr or build.stdout)
            screenshot = project / "work" / "browser-evidence.png"

            verify = subprocess.run(
                [
                    sys.executable,
                    str(PRD_OPERATOR),
                    "browser",
                    str(project),
                    "--screenshot",
                    str(screenshot),
                ],
                cwd=ROOT,
                text=True,
                capture_output=True,
                check=False,
            )
            self.assertEqual(verify.returncode, 0, verify.stderr or verify.stdout)
            result = json.loads(verify.stdout)
            self.assertEqual(result["status"], "pass")
            self.assertGreater(result["screenshot_bytes"], 5_000)
            self.assertEqual(result["severe_console_count"], 0)
            self.assertEqual(result["dom"]["duplicateIds"], [])
            self.assertEqual(result["dom"]["missingTargets"], [])
            self.assertEqual(result["dom"]["invalidTabGroups"], [])
            self.assertEqual(result["dom"]["oldReaderControls"], 0)
            self.assertEqual(result["dom"]["hiddenSheets"], 0)
            self.assertEqual(result["dom"]["repeatedGlossaryButtons"], [])
            self.assertEqual(result["dom"]["uncaptionedTables"], 0)
            self.assertEqual(result["dom"]["invalidInfoRowHeaders"], 0)
            self.assertEqual(result["dom"]["gameplayInfoTableCount"], len(data["packages"]))
            self.assertEqual(result["dom"]["gameplayInfoRowCount"], 7 * len(data["packages"]))
            self.assertEqual(result["dom"]["emptyGameplayInfoTables"], 0)
            self.assertEqual(result["dom"]["currentSidebarLocationCount"], 1)
            self.assertFalse(result["dom"]["invalidSidebarCurrent"])
            self.assertEqual(result["dom"]["invalidGroupRowHeaders"], 0)
            self.assertTrue(result["dom"]["screenFooterVisible"])
            self.assertEqual(result["dom"]["invalidReaderFooters"], [])
            self.assertLessEqual(result["dom"]["screenSheetMinHeightPx"], 1)
            self.assertEqual(result["dom"]["overviewHeadingTag"], "H2")
            self.assertEqual(result["dom"]["journeyHeadingTag"], "H3")
            self.assertEqual(result["dom"]["summaryDirectionHeadingTag"], "")
            self.assertFalse(result["dom"]["summaryDirectionPresent"])
            self.assertGreaterEqual(result["dom"]["namedRequirementTableCount"], 2)
            self.assertEqual(result["dom"]["invalidNamedRequirementTables"], 0)
            self.assertGreaterEqual(result["dom"]["readingFontSizePx"], 16)
            self.assertGreaterEqual(result["dom"]["tableFontSizePx"], 14)
            self.assertGreaterEqual(result["dom"]["tableHeaderFontSizePx"], 12)
            self.assertEqual(result["interaction"]["hashFailures"], [])
            self.assertEqual(result["interaction"]["testedHashLinks"], result["interaction"]["availableHashLinks"])
            self.assertEqual(result["dom"]["language"], "en")
            self.assertEqual(result["dom"]["languageControlCount"], 0)
            self.assertEqual(result["dom"]["alternateTextAttributes"], 0)
            self.assertEqual(result["interaction"]["cleanHiddenTargets"], [])
            self.assertEqual(result["interaction"]["technical_reader"], {
                "failures": [], "filter_tables": 1, "instance_tables": 1, "disclosures": 2,
            })
            self.assertNotIn("print_a4", result)
            self.assertFalse(screenshot.with_name(f"{screenshot.stem}-print-a4.pdf").exists())
            self.assertEqual(len(result["viewports"]), 1)
            item = result["viewports"][0]
            self.assertEqual((item["requested_width"], item["requested_height"]), (1920, 1080))
            self.assertEqual((item["actual_width"], item["actual_height"]), (1920, 1080))
            self.assertEqual(item["horizontal_overflow_px"], 0)
            self.assertGreater(item["screenshot_bytes"], 5_000)
            self.assertGreater(item["requirements_screenshot_bytes"], 5_000)
            self.assertTrue(item["requirements"]["present"])
            self.assertTrue(item["requirements"]["visible"])
            self.assertTrue(item["requirements"]["horizontal_scroll_ok"])
            self.assertNotIn("mobile_navigation", item)
            expected_tables = 2 * len(data["packages"]) + sum(
                bool(item["requirements"]) for item in data["global_development"]
            )
            expected_tables += 4  # Technical data table plus waypoint, route and translation tables.
            audit = item["requirements"]
            self.assertEqual(audit["tables_checked"], expected_tables)
            self.assertEqual(audit["build_tables_checked"], len(data["packages"]))
            self.assertEqual(audit["spatial_plots_checked"], 1)
            self.assertEqual(audit["expanded_horizontal_overflow_px"], 0)
            self.assertEqual(audit["failures"], [])
            self.assertTrue(screenshot.is_file())
            self.assertTrue(screenshot.with_name(f"{screenshot.stem}-requirements-1920{screenshot.suffix}").is_file())

            print(f"DESKTOP VERIFY PASSED 1920x1080:{item['screenshot_sha256']}")


if __name__ == "__main__":
    unittest.main()
