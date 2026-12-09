from __future__ import annotations

import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "kits" / "prd-creator"
GOLDEN = KIT / "template" / "golden-reference.html"
RETIRED_RUNTIME = KIT / "template" / "runtime-template.html"
PACKAGES = ("docks", "quarry", "ascent", "beacon", "relay", "ending")
GLOBAL_PAGES = ("development-overview", "shared-systems", "shared-data-reset", "phase-development")


def section_html(document: str, section_id: str) -> str:
    match = re.search(
        rf'<section\b[^>]*\bid="{re.escape(section_id)}"[^>]*>(.*?)</section>',
        document,
        re.S,
    )
    if match is None:
        raise AssertionError(f"Golden section not found: {section_id}")
    return match.group(1)


def article_count_in_class(section: str, class_value: str) -> int:
    match = re.search(
        rf'<div class="{re.escape(class_value)}">(.*?)</div>',
        section,
        re.S,
    )
    if match is None:
        raise AssertionError(f"Golden component not found: {class_value}")
    return match.group(1).count("<article")


class GoldenReferenceArtifactTests(unittest.TestCase):
    def test_full_approved_golden_reference_is_retained(self) -> None:
        html = GOLDEN.read_text(encoding="utf-8")

        self.assertIn("AFTERSHOCK — Full Production Development Document V1.3", html)
        self.assertEqual(html.count('<tr class="quarry-group-row">'), html.count('<th scope="row" colspan="3">'))
        self.assertEqual(html.count('<td colspan="3"><b>'), 0)
        self.assertIn('<body class="view-professional">', html)
        self.assertIn('<div class="nav-group">', html)
        self.assertIn('<div class="nav-group professional-nav">', html)
        self.assertNotIn('<div class="nav-group is-open', html)
        self.assertNotIn('id="viewModeSwitch"', html)
        self.assertNotIn('id="themeModeSwitch"', html)
        self.assertNotIn('id="languageSwitch"', html)
        self.assertNotIn('class="language-panel"', html)
        self.assertIn('name="golden-sample-id" content="aftershock"', html)
        self.assertIn('name="golden-sample-version" content="1.0"', html)

        for marker in (
            'id="flow-start"',
            'id="development-overview"',
            'id="shared-systems"',
            'id="shared-data-reset"',
            'id="phase-development"',
            'class="nav-submenu phase-navigation"',
            'class="phase-nav-item"',
            'class="phase-page-link professional-nav-item"',
        ):
            self.assertIn(marker, html)

        for marker in (
            'class="sheet clean-visible story-page glossary-enabled-page"',
            'class="sheet professional-only quarry-package-page phase-package-page global-development-page glossary-enabled-page"',
            'class="phase-context-grid"',
            'class="flow quarry-development-flow"',
            'class="production-table quarry-build-table"',
            'class="production-table quarry-development-table"',
            'class="outcome quarry-note-grid"',
            'class="role-sequence quarry-sequence"',
            'class="definition-list quarry-definition-list glossary-definition-list"',
        ):
            self.assertIn(marker, html)

        self.assertIn("Repairing the Broken Gangway", html)
        self.assertIn("Game System Setup", html)
        self.assertIn("Support several active players at the same time", html)

    def test_reverse_maps_the_fixed_golden_fill_pattern(self) -> None:
        """Prove the fill contract from the exact approved Sample before testing generation."""
        html = GOLDEN.read_text(encoding="utf-8")

        summary = section_html(html, "summary")
        for marker in (
            '<h2 class="journey-heading">',
            '<h2 class="summary-note-heading">',
            'class="facts three"',
            "Session Model",
            "Target Playtime",
            "Game Structure",
            "Complete Gameplay Journey",
            "Global Gameplay Direction",
        ):
            self.assertIn(marker, summary)
        self.assertEqual(article_count_in_class(summary, "journey"), len(PACKAGES))

        flow_pages = ("flow-start",) + tuple(f"flow-{package}" for package in PACKAGES)
        for page_id in flow_pages:
            flow = section_html(html, page_id)
            self.assertIn('class="section-intro"', flow)
            self.assertIn('class="story-flow"', flow)
            self.assertIn('class="terms-used-collapsible"', flow)

        for page_id in GLOBAL_PAGES:
            page = section_html(html, page_id)
            self.assertEqual(article_count_in_class(page, "flow quarry-development-flow"), 4)
            self.assertEqual(article_count_in_class(page, "outcome quarry-note-grid"), 4)
            self.assertIn('class="production-table quarry-dev-table"', page)
            for heading in ("No.", "Setup", "Development Requirements", "System Result"):
                self.assertIn(heading, page)
            self.assertIn('class="terms-used-collapsible"', page)

        gameplay_information = (
            "Game Purpose",
            "Gameplay Time",
            "Starting Condition",
            "End Condition",
            "Fail Condition",
            "Scoring Criteria",
        )
        build_headers = (
            "No.",
            "Object",
            "Area Size",
            "Build and Visual Requirements",
            "Gameplay Function",
        )
        developer_headers = ("No.", "Setup", "Development Requirements", "Gameplay Function")

        for package in PACKAGES:
            gameplay = section_html(html, f"dev-{package}-requirement")
            self.assertEqual(article_count_in_class(gameplay, "phase-context-grid"), 3)
            for marker in ("Gameplay Context", "Main Objective", "Result", *gameplay_information):
                self.assertIn(marker, gameplay)
            self.assertEqual(gameplay.count('class="role-step"'), 5)
            self.assertIn('class="production-table phase-overview-table quarry-overview-table"', gameplay)
            self.assertEqual(gameplay.count('<th scope="row" class="info-row-label">'), 6)
            self.assertIn('class="terms-used-collapsible"', gameplay)

            level = section_html(html, f"dev-{package}-level")
            self.assertEqual(article_count_in_class(level, "flow quarry-design-flow"), 4)
            self.assertEqual(article_count_in_class(level, "outcome quarry-note-grid"), 4)
            self.assertIn('class="production-table quarry-build-table"', level)
            for heading in build_headers:
                self.assertIn(heading, level)
            self.assertNotIn('class="terms-used-collapsible"', level)

            developer = section_html(html, f"dev-{package}-developer")
            self.assertEqual(article_count_in_class(developer, "flow quarry-development-flow"), 4)
            self.assertEqual(article_count_in_class(developer, "outcome quarry-note-grid"), 4)
            self.assertIn('class="production-table quarry-development-table"', developer)
            for heading in developer_headers:
                self.assertIn(heading, developer)
            self.assertNotIn('class="terms-used-collapsible"', developer)

        # Exact Sample signature. These counts verify our derived pattern, not new-project facts.
        self.assertEqual(html.count('class="story-flow"'), 7)
        self.assertEqual(html.count('class="phase-context-grid"'), 6)
        self.assertEqual(html.count('class="role-step"'), 30)
        self.assertEqual(html.count('class="flow quarry-design-flow"'), 6)
        self.assertEqual(html.count('class="flow quarry-development-flow"'), 10)
        self.assertEqual(html.count('class="outcome quarry-note-grid"'), 16)
        self.assertEqual(html.count('class="terms-used-collapsible"'), 17)

    def test_single_runtime_template_and_screen_dark_contract(self) -> None:
        golden = GOLDEN.read_bytes()
        self.assertFalse(RETIRED_RUNTIME.exists())
        self.assertNotIn(b"__PRD_STORAGE_PREFIX__", golden)

        self.assertIn(b"@media screen{body.theme-dark", golden)
        self.assertIn(b"--sidebar-expanded:252px;", golden)
        self.assertNotIn(b"id=\"sidebarToggle\"", golden)
        self.assertNotIn(b"aftershock-sidebar-collapsed", golden)
        self.assertIn(b".doc-sidebar .sidebar-title{display:block;font-size:20px", golden)
        self.assertIn(b".document-main #summary>.document-identity h1{margin:0 0 4px;font-size:28px!important", golden)
        self.assertIn(b".document-main #summary:has(>.overview-content)", golden)
        self.assertIn(b"@media print{.overview-content{display:contents}}", golden)
        self.assertIn(b".document-main .sheet .facts.three>.fact{display:grid", golden)
        self.assertIn(b"box-shadow:inset 3px 0 0 var(--blue) !important;", golden)
        self.assertIn(b"body.theme-dark .phase-page-link.is-active b", golden)
        self.assertIn(b".doc-sidebar .nav-copy{white-space:normal;overflow-wrap:anywhere;text-overflow:clip;font-size:14px", golden)
        self.assertIn(b"width:min(300px,86vw) !important;", golden)
        self.assertIn(b"width:calc(100% - 48px);\n      max-width:1160px;\n      margin:0 auto 24px;\n      padding-left:30px;\n      padding-right:30px;", golden)
        self.assertIn(b"min-height:0;\n    padding-top:24px;\n    padding-bottom:24px;\n    margin-bottom:24px;", golden)
        self.assertNotIn(b"max-width:1080px;", golden)
        self.assertNotIn(b"max-width:1120px;", golden)
        self.assertIn(b"padding:15mm 16mm 18mm;", golden)
        self.assertIn(b".document-main .sheet .journey-heading{font-size:22px}", golden)
        self.assertIn(b".document-main .sheet .summary-note-heading{font-size:18px}", golden)
        self.assertIn(b".document-main .sheet .page-head{font-size:12px;line-height:1.5}", golden)
        self.assertIn(b".document-main .sheet .quarry-inline-score-table .score-table{font-size:14px;line-height:1.55}", golden)
        self.assertIn(b".document-main .sheet .score-table th{font-size:14px;line-height:1.55}", golden)
        self.assertIn(b"body.theme-dark .quarry-group-row th{\n  background:var(--active-nav)!important;\n  color:var(--navy);", golden)
        self.assertIn(b"th.info-row-label{padding:10px 11px;line-height:1.55}", golden)
        reader_base = (KIT / "renderer/static/reader-base.css").read_text(encoding="utf-8")
        self.assertIn(".mast p:not(.sidebar-label){font-size:14px}", reader_base)
        self.assertIn(b".document-main .sheet .score-table td{padding:10px 11px;line-height:1.55}", golden)
        self.assertIn(b".document-main .sheet .score-table thead th{\n    font-weight:650;text-transform:none;letter-spacing:normal;text-align:left;vertical-align:top;", golden)
        self.assertIn(b"body.theme-dark .document-main .sheet .score-table thead th{\n    background:var(--active-nav);color:var(--navy);", golden)
        self.assertIn(b".score-table-wrap,.production-table-wrap{margin-top:12px;overflow-x:auto}", golden)
        self.assertIn(b".document-main .sheet .story-flow h3{font-size:18px;line-height:1.4}", golden)
        self.assertNotIn(b".document-main .production-table,.document-main .score-table{font-size:.94rem}", golden)
        self.assertIn(b'<body class="view-professional">', golden)
        palette = (KIT / "renderer/static/reader-palette.css").read_text(encoding="utf-8")
        self.assertIn("color-scheme:dark;", palette)
        self.assertIn("--canvas:#11161c", palette)


if __name__ == "__main__":
    unittest.main()
