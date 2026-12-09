from __future__ import annotations

import hashlib
import io
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from typing import Any
from unittest.mock import patch

from prd_fixture import acceptance_text, handoff_state_text, write_base_project

from tools import prd as prd_operator
from validator import api as prd_api
from validator import validate_handoff as handoff_validator

ROOT = Path(__file__).resolve().parents[1]
OPERATOR = ROOT / "tools" / "prd.py"


def run_operator(*args: Path | str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(OPERATOR), *(str(arg) for arg in args)],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )


class PrdOperatorCliContracts(unittest.TestCase):
    def make_project(self) -> Path:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        project = Path(temp.name)
        write_base_project(project)
        return project

    def test_merged_production_uses_existing_identity_without_map(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            workspace = Path(temp).resolve()
            package = workspace / "demo" / "design" / "prd"
            package.mkdir(parents=True)
            identity_path = workspace / "demo" / "project.json"
            identity = {"schemaVersion": 1, "projectId": "demo", "projectName": "Demo"}
            identity_path.write_text(json.dumps(identity), encoding="utf-8")
            self.assertEqual(prd_operator.resolve_production_project(package, workspace), package)
            with self.assertRaisesRegex(ValueError, "canonical project or level"):
                prd_operator.resolve_production_project(workspace / "demo", workspace)
            level = workspace / "demo" / "levels" / "level-1" / "design" / "prd"
            level.mkdir(parents=True)
            with self.assertRaisesRegex(ValueError, "recorded level"):
                prd_operator.resolve_production_project(level, workspace)
            identity_path.write_text(json.dumps({**identity, "levels": [{"level": 1}]}), encoding="utf-8")
            self.assertEqual(prd_operator.resolve_production_project(level, workspace), level)
            identity_path.write_text(json.dumps({**identity, "projectId": "other"}), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "identity"):
                prd_operator.resolve_production_project(package, workspace)

    def test_merged_production_rejects_external_and_symlink_package(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            base = Path(temp).resolve()
            workspace = base / "projects"
            workspace.mkdir()
            external = base / "outside"
            external.mkdir()
            with self.assertRaisesRegex(ValueError, "shared private workspace"):
                prd_operator.resolve_production_project(external, workspace)
            package = workspace / "demo" / "design" / "prd"
            package.parent.mkdir(parents=True)
            try:
                package.symlink_to(external, target_is_directory=True)
            except (OSError, NotImplementedError):
                self.skipTest("symlinks unavailable")
            with self.assertRaisesRegex(ValueError, "symbolic links"):
                prd_operator.resolve_production_project(package, workspace)

    def test_technical_report_scope_requires_exact_level(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            workspace = Path(temp).resolve()
            project = workspace / "demo"
            level = project / "levels" / "level-1"
            level.mkdir(parents=True)
            binding = {"artifactFingerprint": "a" * 64}
            identity = {"schemaVersion": 1, "projectId": "demo", "projectName": "Demo",
                        "levels": [{"level": 1, "artifact": binding}]}
            (project / "project.json").write_text(json.dumps(identity), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "exact selected level"):
                prd_operator.resolve_production_scope(project, workspace, report=True)
            scope, selected = prd_operator.resolve_production_scope(level, workspace, report=True)
            self.assertEqual(scope, level)
            self.assertEqual(selected["artifact"], binding)
            for invalid_levels in ([], [{"level": "1"}], [{"level": 1}, {"level": 1}]):
                (project / "project.json").write_text(json.dumps({**identity, "levels": invalid_levels}), encoding="utf-8")
                with self.subTest(levels=invalid_levels), self.assertRaisesRegex(ValueError, "exactly one recorded level"):
                    prd_operator.resolve_production_scope(level, workspace, report=True)
            unsafe = project / "levels" / "level-9007199254740992"
            unsafe.mkdir()
            (project / "project.json").write_text(json.dumps({**identity, "levels": [{"level": 9_007_199_254_740_992}]}), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "safely representable"):
                prd_operator.resolve_production_scope(unsafe, workspace, report=True)

    def test_technical_report_requires_consistent_current_artifact_binding(self) -> None:
        sha = "a" * 64
        artifact = {"artifactId": "drive:current", "artifactFingerprint": sha, "version": "1.0.0"}
        world = {"fileId": "current", "artifactFingerprint": "sha256:" + sha, "version": "1.0.0"}
        valid = {"artifact": artifact, "publication": {"drive": {"currentWorld": world}}}
        prd_operator.assert_technical_report_binding(valid, sha, level_scope=False)
        prd_operator.assert_technical_report_binding(valid, "SHA256:" + sha.upper(), level_scope=False)
        for invalid_sha in (sha + "\n", " " + sha, "sha256:sha256:" + sha):
            with self.subTest(invalid_sha=invalid_sha), self.assertRaises(ValueError):
                prd_operator.assert_technical_report_binding(valid, invalid_sha, level_scope=False)
        prd_operator.assert_technical_report_binding(
            {"artifact": {**artifact, "artifactId": "local:archive"}}, sha, level_scope=False
        )
        prd_operator.assert_technical_report_binding(
            {"artifact": artifact, "drive": {"currentWorld": world}}, sha, level_scope=True
        )
        for invalid in (
            {},
            {"artifact": {"artifactFingerprint": sha}},
            {"artifact": {**artifact, "artifactFingerprint": "b" * 64}},
            {"artifact": artifact, "publication": []},
        ):
            with self.subTest(invalid=invalid), self.assertRaises(ValueError):
                prd_operator.assert_technical_report_binding(invalid, sha, level_scope=False)
        for wrong in (
            {**world, "fileId": "previous"},
            {**world, "artifactFingerprint": "b" * 64},
            {**world, "version": "0.9.0"},
            {**world, "artifactFingerprint": None},
        ):
            with self.subTest(wrong=wrong), self.assertRaises(ValueError):
                prd_operator.assert_technical_report_binding(
                    {"artifact": artifact, "publication": {"drive": {"currentWorld": wrong}}},
                    sha, level_scope=False,
                )
            with self.subTest(level=wrong), self.assertRaises(ValueError):
                prd_operator.assert_technical_report_binding(
                    {"artifact": artifact, "drive": {"currentWorld": wrong}}, sha, level_scope=True
                )

    def test_technical_report_uses_golden_and_preserves_source_limits(self) -> None:
        from renderer.technical_report import deliver_report, render_report

        sha = "a" * 64
        analysis = {
            "policy": "selected-map-source-analysis",
            "proofBoundary": "SOURCE_ANALYSIS_NOT_GAMEPLAY_OR_AUDIT_PROOF",
            "identity": {"artifactId": "map:demo", "artifactFingerprint": sha, "levelName": "Demo <Map>"},
            "targetCompatibility": {"edition": "bedrock"},
            "coverage": {"status": "PARTIAL", "reasons": ["Unknown source activation"]},
            "demand": {"stable": False, "missingDomains": ["state"]},
            "gameplay": {"artifactId": "map:demo", "gameplayClosure": {"status": "PARTIAL"}},
            "intent": {
                "artifactId": "map:demo",
                "evidence": [{"id": "e1", "origin": "source-code", "scope": "selected-artifact",
                              "locator": "scripts/main.js:1", "summary": "<script>alert(1)</script>"}],
                "nodes": [{"id": "m1", "label": "Capture", "kind": "mechanic", "status": "inferred",
                           "evidenceIds": ["e1"]}],
                "edges": [],
                "invariants": [{
                    "id": "inv1", "statement": "Keep capture state per arena",
                    "strength": "must", "status": "inferred", "subjectIds": ["m1"], "evidenceIds": ["e1"],
                }],
                "unknowns": [{"id": "u1", "question": "When does capture start?", "blockedSubjectIds": ["m1"]}],
            },
            "configuration": {"resolvedBindings": [], "failedBindings": []},
            "world": {
                "packs": [{
                    "root": "behavior_packs/demo", "type": "behavior_pack", "worldAttachment": "listed",
                    "uuid": "pack-identity-example", "packVersion": "2.1.0", "minEngineVersion": "1.21.0",
                    "scriptModules": [{"moduleName": "@minecraft/server", "version": "2.0.0", "track": "stable"}],
                    "manifestSource": {"artifactId": "map:demo", "relativePath": "manifest.json", "jsonPointer": ""},
                }],
                "database": {},
                "structurePlacements": [{
                    "target": "demo:arena", "position": {"x": 1, "y": 2, "z": 3},
                    "options": {"rotation": "90_degrees"}, "functionId": "load", "line": 7,
                }],
            },
            "mechanicReconstructions": [{
                "featureId": "m1", "name": "Capture", "meaningStatus": "INFERRED",
                "exactSourceFlowIds": ["flow1"], "disconnectedSourceFlowIds": ["orphan-flow"],
                "exactSourceStepIds": ["step1"], "authoredBehaviorRelationIds": ["behavior:exact"],
                "sourceGuardedTransitionCandidateIds": ["read:write"],
                "sourceGuardedTransitionContexts": [{"candidateStatus": "UNRESOLVED"}],
                "sourceGuardedTransitionContextOmitted": 2, "runtimeStatus": "NOT_OBSERVED",
            }],
            "sourceFlowCandidates": [{
                "id": "flow1", "entryRegionId": "entry", "sourceTraceStatus": "SOURCE_ROOT_TRACE",
                "sourceSteps": [{
                    "id": "step1", "executionRegionId": "callback", "kind": "state",
                    "source": {"artifactId": "map:demo", "relativePath": "scripts/bundle.js",
                               "range": {"lineStart": 1, "columnStart": 21, "lineEnd": 1, "columnEnd": 39}},
                }],
                "sourceHandoffs": [{
                    "edgeId": "edge1", "fromRegionId": "entry", "toRegionId": "callback",
                    "kind": "scheduled", "scheduler": "runTimeout", "generationGuard": "UNRESOLVED",
                    "directTargetStepIds": ["step1"], "omittedDirectTargetSteps": 2,
                    "source": {"artifactId": "map:demo", "relativePath": "scripts/bundle.js",
                               "range": {"lineStart": 1, "columnStart": 5, "lineEnd": 1, "columnEnd": 19}},
                    "proof": "RESOLVED_SOURCE_EDGE_NOT_RUNTIME_EXECUTION",
                }],
            }, {
                "id": "legacy-flow", "entryRegionId": "legacy", "sourceSteps": [],
            }],
            "gameplayJourneyCandidates": [{"subjectIds": ["m1"], "meaningStatus": "SOURCE_INFERRED",
                "boundary": "SOURCE_JOIN_UNPROVEN", "relationIds": ["relation:gap"],
                "exactSourceFlowIds": ["flow1"], "interpretation": {
                    "missingUnderstanding": ["CROSS_SOURCE_JOIN_UNPROVEN"],
                }}], "gameplayJourneyTruncated": True,
            "guardedSourceTransitions": None, "authoredWaveStages": [],
            "authoredGameplayCatalog": [], "authoredContentCollections": [],
        }
        with tempfile.TemporaryDirectory() as temp:
            scope = Path(temp)
            source = scope / "analysis.json"
            source.write_text(json.dumps(analysis), encoding="utf-8")
            fingerprint = hashlib.sha256(source.read_bytes()).hexdigest()
            options = dict(expected_analysis_sha=fingerprint, expected_map_sha=sha, source_commit="b" * 40)
            target = deliver_report(scope, source, **options)
            self.assertEqual(target, scope / "output" / "technical-report.html")
            html = target.read_text(encoding="utf-8")
            for text in ("Map Guide", "Capture", "inferred", "scripts/main.js:1",
                         "When does capture start?", "PARTIAL", "surface not available",
                         "&lt;script&gt;alert(1)&lt;/script&gt;", fingerprint, sha,
                         "Keep capture state per arena", "columnStart=21", "columnEnd=39",
                         "columnStart=5", "columnEnd=19", "edge1", "runTimeout", "UNRESOLVED",
                         "RESOLVED_SOURCE_EDGE_NOT_RUNTIME_EXECUTION", "1 flow(s) did not supply a handoff surface",
                         "pack-identity-example", "2.1.0", "@minecraft/server", "manifest.json#",
                         "90_degrees", "orphan-flow", "flow1 / step1", "behavior:exact", "read:write",
                         "sourceGuardedTransitionContextOmitted", "CROSS_SOURCE_JOIN_UNPROVEN", "relation:gap"):
                self.assertIn(text, html)
            self.assertNotIn('>Technical Report</p>', html)
            self.assertNotIn(' — Technical Report</title>', html)
            self.assertIn(' — Map Guide</title>', html)
            self.assertIn("Structural state assessment: source surface not available", html)
            self.assertIn("Release observation surface not available", html)
            self.assertIn('class="version-tag">Map Version: Unconfirmed', html)
            # A source route can reach a sink without establishing a win/loss rule.
            current = {**analysis, "stateClosure": {
                "sourceRouteCoverageComplete": True, "structuralEntryStateIds": ["entry-state"],
                "sourceSinkStateIds": ["sink-state"], "authoredTerminalOutcomeIds": [],
                "terminalOutcomeGrounded": False, "complete": False, "openSubjectIds": [],
                "partialSubjectIds": ["sink-state"], "records": [{
                    "subjectId": "sink-state", "kind": "state", "hasEntry": True,
                    "hasExit": False, "unknown": False, "status": "partial",
                    "reasons": ["No explicit win/loss exit is proved."],
                }],
            }}
            current["identity"] = {**analysis["identity"], "releaseIdentityStatus": "conflict",
                                   "releaseVersion": "1.0.1"}
            current["releaseObservations"] = [
                {"component": "artifact-filename", "releaseVersion": "1.0.1"},
                {"component": "levelname.txt", "releaseVersion": "1.0.2",
                 "source": {"artifactId": "map:demo", "relativePath": "levelname.txt"}},
            ]
            current_fingerprint = hashlib.sha256(json.dumps(current).encode("utf-8")).hexdigest()
            current_html = render_report(current, current_fingerprint, sha, "b" * 40)
            for text in ("Structural state assessment (source only)", "sourceRouteCoverageComplete",
                         "terminalOutcomeGrounded", "entry-state", "sink-state",
                         "No explicit win/loss exit is proved.", "not runtime reachability"):
                self.assertIn(text, current_html)
            self.assertNotIn("Structural state assessment: source surface not available", current_html)
            for text in ("Explicit release observations (not distribution proof)", "artifact-filename",
                         "1.0.1", "1.0.2", "levelname.txt", "conflict",
                         "External label / no artifact source locator", "raw/released build equivalence"):
                self.assertIn(text, current_html)
            self.assertNotIn("Release observation surface not available", current_html)
            self.assertIn('class="version-tag">Map Version: Unconfirmed', current_html)
            self.assertNotIn('class="version-tag">Map Version: 1.0.1', current_html)
            confirmed = {**analysis, "identity": {**analysis["identity"],
                         "releaseIdentityStatus": "consistent", "releaseVersion": "1.0.1"}}
            confirmed_sha = hashlib.sha256(json.dumps(confirmed).encode("utf-8")).hexdigest()
            confirmed_html = render_report(confirmed, confirmed_sha, sha, "b" * 40)
            self.assertIn('class="version-tag">Map Version: 1.0.1', confirmed_html)
            self.assertNotIn("<script>alert(1)</script>", html)
            self.assertNotIn("__PRD_STORAGE_PREFIX__", html)
            before = target.read_bytes()
            with self.assertRaisesRegex(ValueError, "Analysis SHA-256 mismatch"):
                deliver_report(scope, source, **{**options, "expected_analysis_sha": "0" * 64})
            with self.assertRaisesRegex(ValueError, "fingerprint does not match"):
                deliver_report(scope, source, **{**options, "expected_map_sha": "0" * 64})
            self.assertEqual(target.read_bytes(), before)
            self.assertEqual(deliver_report(scope, source, **options).read_bytes(), before)

            # A mismatched publication must not report successful composition.
            target.write_text("stale", encoding="utf-8")
            with patch("renderer.delivery.os.replace", return_value=None):
                with self.assertRaisesRegex(ValueError, "output readback differs"):
                    deliver_report(scope, source, **options)
            self.assertEqual(deliver_report(scope, source, **options).read_bytes(), before)

            reader = scope / "reader.json"
            reader_content: dict[str, Any] = {"analysisSha256": fingerprint, "sections": {
                "overview": [{"title": "Objective", "paragraphs": ["Reader <script> text."], "sourceRefs": ["private:fixture"]}],
                "gameplay": [{"title": "Play", "paragraphs": ["Synthetic rule."], "sourceRefs": ["e1"],
                              "tables": [{"title": "Values", "columns": ["Rule", "Value"], "rows": [["Time", "10 s"]]}]}],
                "admin": [],
            }}
            reader.write_text(json.dumps(reader_content), encoding="utf-8")
            reader_sha = hashlib.sha256(reader.read_bytes()).hexdigest()
            with self.assertRaisesRegex(ValueError, "reader content SHA-256 mismatch"):
                deliver_report(scope, source, **options, reader_path=reader, expected_reader_sha="0" * 64)
            self.assertEqual(target.read_bytes(), before)
            reader_html = deliver_report(scope, source, **options, reader_path=reader,
                                         expected_reader_sha=reader_sha).read_text(encoding="utf-8")
            base_css = (ROOT / "kits/prd-creator/renderer/static/reader-base.css").read_text(encoding="utf-8")
            self.assertIn("<style>" + base_css, reader_html)
            self.assertEqual(reader_html.count("*{box-sizing:border-box}"), 1)
            self.assertIn("--muted:#596873;--canvas:#f3f5f7;--sidebar-bg:#f7f9fa;--active-nav:#e1edf6", base_css)
            palette = (ROOT / "kits/prd-creator/renderer/static/reader-palette.css").read_text(encoding="utf-8")
            self.assertIn("<style>" + base_css + palette, reader_html)
            self.assertIn("@media screen{\n  :root{\n    color-scheme:dark;", palette)
            self.assertIn("--muted:#a0adb9;--canvas:#11161c;--sidebar-bg:#161d25;--active-nav:#253647", palette)
            self.assertIn(".version-tag,thead th{background:var(--active-nav)}", base_css)
            self.assertIn('--font:"Aptos","Segoe UI",Arial,sans-serif', base_css)
            self.assertIn(":root{--body-size:15px;--body-line-height:1.6}", reader_html)
            self.assertIn("body{background:var(--canvas);overflow-wrap:break-word}", reader_html)
            self.assertIn(".sidebar{background:var(--sidebar-bg);overflow:auto;", reader_html)
            self.assertIn("--sidebar:252px", base_css)
            self.assertIn("a:focus-visible,summary:focus-visible{outline:2px solid var(--blue);outline-offset:3px}", base_css)
            self.assertIn("@media print{.sidebar,.reader-nav-toggle{display:none!important}h2,h3,summary{break-after:avoid}tr{break-inside:avoid}}", base_css)
            self.assertIn("@media(max-width:900px){main{padding:var(--space-16)}.mast,.chapter{padding:24px}}", reader_html)
            self.assertIn("@media print{body{background:white}main{margin:0;padding:0}.mast,.chapter{max-width:none;border:0;box-shadow:none;margin:0;padding:12px}}", reader_html)
            self.assertIn("window.addEventListener('beforeprint'", reader_html)
            self.assertIn("window.addEventListener('afterprint'", reader_html)
            self.assertIn("a{color:var(--navy)}", base_css)
            self.assertIn(".mast,.sheet,.chapter{background:var(--paper);max-width:1160px;margin:0 auto 24px;padding:24px 30px;", base_css)
            self.assertIn(".sidebar-title{font-size:20px;", base_css)
            self.assertIn('<p class="sidebar-label">Map Guide</p>', reader_html)
            self.assertIn('<span class="version-tag">Map Version: Unconfirmed</span>', reader_html)
            self.assertIn('<span class="nav-label">01. Overview</span>', reader_html)
            self.assertIn('<a href="#chapter-overview">Section overview</a>', reader_html)
            self.assertIn("summary{cursor:pointer}", base_css)
            self.assertIn(".mast{border-top:4px solid var(--navy)}", base_css)
            self.assertIn(".topic summary{list-style:none;color:var(--navy);display:flex;align-items:center;gap:8px;font-weight:700}", reader_html)
            self.assertIn(".topic summary{font-size:16px}", reader_html)
            self.assertIn("tbody tr:nth-child(even){background:var(--soft)}", reader_html)
            self.assertIn(".chapter h2>.category-icon{stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}", reader_html)
            self.assertIn(".topic summary>.chevron{width:12px;height:12px;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}", reader_html)
            self.assertIn("footer{color:var(--muted);text-align:right;border-top:1px solid var(--line);padding-top:10px;margin-top:22px;font-size:12px}", base_css)
            self.assertIn("table{width:100%;border-collapse:collapse;text-align:left;font-size:14px;line-height:1.55}", base_css)
            self.assertIn("th,td{vertical-align:top;padding:10px 11px;overflow-wrap:anywhere;word-break:normal}", base_css)
            self.assertIn("thead th{background:#e4edf3;color:var(--navy);font-weight:650}", base_css)
            self.assertIn(".production-table-wrap{max-width:100%;overflow-x:auto;margin:12px 0}", reader_html)
            self.assertIn("th,td{border-bottom:1px solid var(--line)}", reader_html)
            self.assertIn(".sidebar{position:fixed;inset:0 auto 0 0;width:var(--sidebar);border-right:1px solid var(--line)}", base_css)
            self.assertIn(".nav-group{border-top:1px solid var(--line);padding:4px 0}", base_css)
            self.assertIn("@media(max-width:680px){.sidebar{width:auto;max-height:none;border-right:0;border-bottom:1px solid var(--line)}}", base_css)
            self.assertIn("@media(max-width:680px){.sidebar{position:static;padding:16px}", reader_html)
            self.assertIn(".reader-enhanced .sidebar{display:none;position:fixed;inset:48px auto 0 0;width:min(290px,88vw)", base_css)
            self.assertNotIn("reader-compact", base_css)
            self.assertNotIn("Collapse contents", reader_html)
            self.assertIn('class="reader-nav-toggle" type="button" aria-expanded="true" aria-controls="map-details-sidebar"', reader_html)
            self.assertIn('function closeMobile()', reader_html)
            self.assertIn('sidebar.inert=narrow&&!mobileOpen;', reader_html)
            self.assertIn('if(mobileOpen)sidebar.querySelector("a[href],summary")?.focus();', reader_html)
            self.assertIn('const focusWasInside=sidebar.contains(document.activeElement);', reader_html)
            self.assertIn('if(mobile.matches&&focusWasInside)toggle.focus();', reader_html)
            self.assertIn("window.addEventListener('hashchange'", reader_html)
            self.assertIn("selectedPosition=window.scrollY", reader_html)
            self.assertIn('if(mobile.matches){', reader_html)
            self.assertIn('.sidebar a[aria-current="location"]{background:var(--active-nav);color:var(--navy);box-shadow:inset 3px 0 var(--blue)}', base_css)
            self.assertIn('.nav-group a[aria-current="location"]{font-weight:700}', reader_html)
            self.assertIn("details[open]>summary>.fold-icon,details[open]>summary>.chevron{transform:rotate(90deg)}", base_css)
            self.assertEqual(reader_html.count("transform:rotate(90deg)"), 1)
            self.assertIn('<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>', reader_html)
            self.assertIn("--space-8:8px;--space-12:12px;--space-16:16px;--space-24:24px", base_css)
            self.assertIn("font:var(--body-size)/var(--body-line-height) var(--font)", reader_html)
            self.assertIn("main{margin-left:var(--sidebar);padding:var(--space-24) var(--space-24) 48px", reader_html)
            self.assertIn("main{margin:0;padding:var(--space-12) var(--space-8) 24px}", reader_html)
            self.assertNotIn('rel="stylesheet"', reader_html)
            self.assertEqual(deliver_report(scope, source, **options, reader_path=reader,
                                            expected_reader_sha=reader_sha).read_text(encoding="utf-8"), reader_html)
            for text in ("Map Guide", "chapter-overview", "chapter-gameplay", "Unconfirmed",
                         "Reader &lt;script&gt; text.", "10 s", 'class="production-table technical-data-table"', "<details open>"):
                self.assertIn(text, reader_html)
            self.assertNotIn('class="sidebar-label">Map Details</p>', reader_html)
            self.assertNotIn(' — Map Details</title>', reader_html)
            self.assertIn(' — Map Guide</title>', reader_html)
            self.assertNotIn('class="lookup"', reader_html)
            self.assertEqual(reader_html.count('<caption class="table-caption">'), 1)
            self.assertIn('<th scope="col">', reader_html)
            for text in ("private:fixture", "chapter-admin", "Evidence register", fingerprint, sha, "Reader <script>"):
                self.assertNotIn(text, reader_html)
            # The private CLI receipt binds the selected inputs and output
            # readback without adding hashes or source references to the reader.
            argv = ["prd.py", "--production", "technical-report", str(scope),
                    "--analysis", str(source), "--expected-analysis-sha256", fingerprint,
                    "--expected-map-sha256", sha, "--source-commit", "b" * 40,
                    "--reader-content", str(reader), "--expected-reader-sha256", reader_sha]
            binding = {"artifact": {"artifactId": "map:demo", "artifactFingerprint": sha}}
            with patch.object(prd_operator, "resolve_production_scope", return_value=(scope, binding)), \
                    patch.object(sys, "argv", argv), patch("sys.stdout", new_callable=io.StringIO) as stdout:
                self.assertEqual(prd_operator.main(), 0)
            receipt = json.loads(stdout.getvalue())
            self.assertEqual(receipt["map_sha256"], sha)
            self.assertEqual(receipt["analysis_sha256"], fingerprint)
            self.assertEqual(receipt["reader_sha256"], reader_sha)
            self.assertEqual(receipt["source_commit"], "b" * 40)
            self.assertEqual(receipt["output_readback_sha256"], hashlib.sha256(target.read_bytes()).hexdigest())
            self.assertTrue(receipt["semantic_review_required"])
            self.assertFalse(receipt["runtime_verified"])
            self.assertFalse(receipt["audit_approved"])
            reader_content["sections"]["overview"][0]["sourceRefs"] = []
            reader.write_text(json.dumps(reader_content), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "private source references"):
                deliver_report(scope, source, **options, reader_path=reader,
                               expected_reader_sha=hashlib.sha256(reader.read_bytes()).hexdigest())
            self.assertEqual(target.read_text(encoding="utf-8"), reader_html)
            reader_content["sections"]["overview"][0]["sourceRefs"] = ["private:fixture"]
            reader_content["analysisSha256"] = "0" * 64
            reader.write_text(json.dumps(reader_content), encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "bind the exact analysis"):
                deliver_report(scope, source, **options, reader_path=reader,
                               expected_reader_sha=hashlib.sha256(reader.read_bytes()).hexdigest())
            self.assertEqual(target.read_text(encoding="utf-8"), reader_html)
            self.assertEqual(deliver_report(scope, source, **options).read_bytes(), before)

    def test_design_context_reads_approved_source_before_prd(self) -> None:
        project = self.make_project()
        (project / "work" / "content.md").unlink()
        result = run_operator("design-context", project, "--requirement", "REQ-001")
        self.assertEqual(result.returncode, 0, result.stderr or result.stdout)
        context = json.loads(result.stdout)
        self.assertEqual(context["status"], "source_context_only")
        self.assertEqual(context["requirements"][0]["id"], "REQ-001")
        self.assertFalse(context["actual_user_approval_authenticated"])

    def test_design_check_rejects_unquoted_ai_claims_in_strict_mode(self) -> None:
        project = self.make_project()
        requirement_sha = hashlib.sha256(
            (project / "state" / "requirement-register.yaml").read_bytes()
        ).hexdigest()
        model = {
            "requirement_sha256": requirement_sha,
            "domains": {"door": ["closed", "open"]},
            "initial": {"door": "closed"},
            "transitions": [
                {
                    "id": "open",
                    "requirement_ids": ["REQ-001"],
                    "when": {"door": "closed"},
                    "set": {"door": "open"},
                }
            ],
            "properties": [
                {
                    "id": "open_reachable",
                    "kind": "reachable",
                    "requirement_ids": ["REQ-001"],
                    "state": {"door": "open"},
                }
            ],
        }
        result = subprocess.run(
            [
                sys.executable, str(OPERATOR), "design-check", str(project),
                "--model", "-", "--require-evidence",
            ],
            cwd=ROOT,
            input=json.dumps(model),
            text=True,
            capture_output=True,
            check=False,
        )
        self.assertEqual(result.returncode, 2, result.stderr or result.stdout)
        self.assertIn("requirement_quotes", json.loads(result.stdout)["error"])

    def test_design_check_uses_caller_supplied_focus_not_model_selected_ids(self) -> None:
        project = self.make_project()
        model = {
            "requirement_sha256": hashlib.sha256(
                (project / "state" / "requirement-register.yaml").read_bytes()
            ).hexdigest(),
            "domains": {"door": [False, True]},
            "initial": {"door": False},
            "transitions": [{
                "id": "open", "requirement_ids": ["REQ-001"],
                "when": {"door": False}, "set": {"door": True},
            }],
            "properties": [{
                "id": "door_reachable", "kind": "reachable",
                "requirement_ids": ["REQ-001"], "state": {"door": True},
            }],
        }
        result = subprocess.run(
            [
                sys.executable, str(OPERATOR), "design-check", str(project),
                "--model", "-", "--focus-requirement", "REQ-999",
            ],
            cwd=ROOT, input=json.dumps(model), text=True, capture_output=True, check=False,
        )
        self.assertEqual(result.returncode, 2, result.stderr or result.stdout)
        self.assertIn("unknown current focused requirement", json.loads(result.stdout)["error"])

    def test_design_check_exposes_opt_in_maintenance_impact(self) -> None:
        project = self.make_project()
        model = {
            "requirement_sha256": hashlib.sha256(
                (project / "state" / "requirement-register.yaml").read_bytes()
            ).hexdigest(),
            "domains": {"key": [False, True], "gate": [False, True]},
            "initial": {"key": False, "gate": False},
            "transitions": [
                {
                    "id": "collect", "requirement_ids": ["REQ-001"],
                    "when": {"key": False}, "set": {"key": True},
                },
                {
                    "id": "open_gate", "requirement_ids": ["REQ-001"],
                    "when": {"key": True}, "set": {"gate": True},
                },
            ],
            "properties": [
                {
                    "id": "gate_reachable", "kind": "reachable",
                    "requirement_ids": ["REQ-001"], "state": {"gate": True},
                },
            ],
        }
        process = subprocess.run(
            [
                sys.executable, str(OPERATOR), "design-check", str(project),
                "--model", "-", "--impact-event", "collect",
            ],
            cwd=ROOT, input=json.dumps(model), text=True, capture_output=True, check=False,
        )
        self.assertEqual(process.returncode, 0, process.stderr or process.stdout)
        report = json.loads(process.stdout)
        self.assertEqual(report["maintenance_impact"]["event_id"], "collect")
        self.assertEqual(
            report["maintenance_impact"]["direct_guard_dependents"][0]["id"], "open_gate"
        )
        self.assertFalse(report["maintenance_impact"]["implementation_dependencies_verified"])

    def test_status_reports_first_wrong_owner_before_delivery(self) -> None:
        project = self.make_project()
        status = run_operator("status", project, "--json")
        self.assertEqual(status.returncode, 1, status.stderr or status.stdout)
        payload = json.loads(status.stdout)
        self.assertEqual(payload["mechanical_status"], "blocked")
        self.assertEqual(payload["prd"]["status"], "fail")
        self.assertEqual(payload["first_issue"]["code"], "PRD_HTML_MISSING")
        self.assertEqual(payload["first_issue"]["owner"], "flow3.renderer")
        self.assertIn("first wrong owner", payload["next_action"])

    def test_build_then_status_is_compact_and_clear(self) -> None:
        project = self.make_project()
        built = run_operator("build", project)
        self.assertEqual(built.returncode, 0, built.stderr or built.stdout)
        build_result = json.loads(built.stdout)
        self.assertEqual(build_result["operation"], "build")
        self.assertEqual(build_result["proof_scope"], "generated_artifacts_only")
        self.assertFalse(build_result["handoff_verified"])
        outputs = build_result["outputs"]
        self.assertEqual(outputs, {"prd": "output/v1.0.0/prd.html"})

        status = run_operator("status", project, "--json")
        self.assertEqual(status.returncode, 0, status.stderr or status.stdout)
        payload = json.loads(status.stdout)
        self.assertEqual(payload["mechanical_status"], "clear")
        self.assertEqual(payload["prd"]["status"], "pass")
        self.assertEqual(payload["handoff"]["status"], "not_present")
        self.assertEqual(payload["proof_scope"], "mechanical_only")
        self.assertEqual(payload["voice"]["status"], "not_present")
        self.assertIsNone(payload["first_issue"])
        self.assertIn("no handoff readiness is claimed", payload["next_action"])


    def test_build_admission_blocks_unready_project_without_output(self) -> None:
        project = self.make_project()
        state = project / "state" / "intake-state.yaml"
        state.write_text(
            state.read_text(encoding="utf-8").replace(
                "status: ready_for_prd", "status: needs_decision"
            ),
            encoding="utf-8",
        )
        result = run_operator("build", project)
        self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
        payload = json.loads(result.stdout)
        self.assertEqual(payload["status"], "blocked")
        self.assertEqual(payload["first_issue"]["code"], "FLOW2_NOT_READY")
        self.assertFalse((project / "output" / "v1.0.0" / "prd.html").exists())

    def test_build_admission_requires_canonical_content(self) -> None:
        project = self.make_project()
        (project / "work" / "content.md").unlink()
        result = run_operator("build", project)
        self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
        payload = json.loads(result.stdout)
        self.assertEqual(payload["first_issue"]["code"], "PRD_CONTENT_MISSING")
        self.assertFalse((project / "output" / "v1.0.0" / "prd.html").exists())

    def test_deliver_blocks_unbuilt_prd_without_releasing_html_path(self) -> None:
        project = self.make_project()
        result = run_operator("deliver", project, "--preview")
        self.assertEqual(result.returncode, 1, result.stderr or result.stdout)
        payload = json.loads(result.stdout)
        self.assertEqual(payload["status"], "blocked")
        self.assertEqual(payload["first_issue"]["code"], "PRD_HTML_MISSING")
        self.assertNotIn("html", payload)

    def test_deliver_preview_never_impersonates_handoff(self) -> None:
        project = self.make_project()
        self.assertEqual(run_operator("build", project).returncode, 0)
        blocked = run_operator("deliver", project)
        self.assertEqual(blocked.returncode, 1, blocked.stderr or blocked.stdout)
        denied = json.loads(blocked.stdout)
        self.assertEqual(denied["first_issue"]["code"], "HANDOFF_STATE_MISSING")
        self.assertNotIn("html", denied)

        preview = run_operator("deliver", project, "--preview")
        self.assertEqual(preview.returncode, 0, preview.stderr or preview.stdout)
        payload = json.loads(preview.stdout)
        self.assertEqual(payload["html"], "output/v1.0.0/prd.html")
        self.assertEqual(payload["delivery_scope"], "preview")
        self.assertEqual(payload["proof_scope"], "prd_mechanical_only")
        self.assertFalse(payload["handoff_verified"])
        self.assertFalse(payload["semantic_review_authenticated"])
        self.assertFalse(payload["browser_visual_verified"])

    def test_deliver_handoff_reuses_exact_existing_validator(self) -> None:
        project = self.make_project()
        (project / "work" / "acceptance.md").write_text(
            acceptance_text(project), encoding="utf-8"
        )
        (project / "state" / "handoff-state.yaml").write_text(
            handoff_state_text(), encoding="utf-8"
        )
        self.assertEqual(run_operator("build", project).returncode, 0)
        delivered = run_operator("deliver", project)
        self.assertEqual(delivered.returncode, 0, delivered.stderr or delivered.stdout)
        payload = json.loads(delivered.stdout)
        self.assertEqual(payload["status"], "pass")
        self.assertEqual(payload["html"], "output/v1.0.0/prd.html")
        self.assertEqual(payload["delivery_scope"], "handoff")
        self.assertEqual(payload["proof_scope"], "handoff_mechanical_only")
        self.assertTrue(payload["handoff_verified"])
        self.assertFalse(payload["human_approval_authenticated"])
        self.assertFalse(payload["semantic_review_authenticated"])
        self.assertFalse(payload["browser_visual_verified"])

    def test_deliver_rejects_tampered_html_after_handoff(self) -> None:
        project = self.make_project()
        (project / "work" / "acceptance.md").write_text(
            acceptance_text(project), encoding="utf-8"
        )
        (project / "state" / "handoff-state.yaml").write_text(
            handoff_state_text(), encoding="utf-8"
        )
        self.assertEqual(run_operator("build", project).returncode, 0)
        current = project / "output" / "v1.0.0" / "prd.html"
        current.write_text("<html><body>Unapproved substitute</body></html>", encoding="utf-8")

        refused = run_operator("deliver", project)
        self.assertEqual(refused.returncode, 1, refused.stderr or refused.stdout)
        payload = json.loads(refused.stdout)
        self.assertEqual(payload["status"], "blocked")
        self.assertNotIn("html", payload)

    def test_operator_exposes_unreviewed_trace_and_semantic_proof_limits(self) -> None:
        project = self.make_project()
        self.assertEqual(run_operator("build", project).returncode, 0)
        status = run_operator("status", project, "--json")
        self.assertEqual(status.returncode, 0, status.stderr or status.stdout)
        payload = json.loads(status.stdout)
        self.assertFalse(payload["semantic_review_authenticated"])
        self.assertEqual(payload["prd"]["requirement_trace"]["status"], "unreviewed")
        self.assertEqual(payload["prd"]["requirement_trace"]["total_requirements"], 1)
        self.assertTrue(any("traceability is unreviewed" in item for item in payload["warnings"]))
        self.assertTrue(any("mechanical-only" in item for item in payload["warnings"]))

        (project / "work" / "acceptance.md").write_text(acceptance_text(project), encoding="utf-8")
        (project / "state" / "handoff-state.yaml").write_text(handoff_state_text(), encoding="utf-8")
        accepted = run_operator("status", project, "--json")
        self.assertEqual(accepted.returncode, 0, accepted.stderr or accepted.stdout)
        accepted_payload = json.loads(accepted.stdout)
        self.assertEqual(accepted_payload["handoff"]["status"], "pass")
        self.assertEqual(accepted_payload["handoff"]["requirement_trace"]["status"], "unreviewed")
        self.assertTrue(any("does not authenticate" in item for item in accepted_payload["warnings"]))
        self.assertFalse(accepted_payload["semantic_review_authenticated"])

    def test_status_fails_closed_without_structured_validator_issue(self) -> None:
        project = self.make_project()
        with patch.object(
            prd_api, "validate", return_value={"status": "fail", "errors": [], "issues": []}
        ):
            payload = prd_operator.status_payload(project)

        self.assertEqual(payload["mechanical_status"], "blocked")
        self.assertEqual(payload["prd"]["status"], "fail")
        self.assertEqual(payload["first_issue"]["code"], "VALIDATION_FAILURE_WITHOUT_ISSUE")
        self.assertEqual(payload["first_issue"]["owner"], "prd.validation")
        self.assertIn("first wrong owner", payload["next_action"])

    def test_status_reuses_handoff_prd_proof(self) -> None:
        project = self.make_project()
        self.assertEqual(run_operator("build", project).returncode, 0)
        (project / "work" / "acceptance.md").write_text(acceptance_text(project), encoding="utf-8")
        (project / "state" / "handoff-state.yaml").write_text(handoff_state_text(), encoding="utf-8")

        original_validate = prd_api.validate
        with patch.object(prd_api, "validate", wraps=original_validate) as validate_prd:
            payload = prd_operator.status_payload(project)

        self.assertEqual(payload["mechanical_status"], "clear")
        self.assertEqual(payload["prd"]["status"], "pass")
        self.assertEqual(payload["handoff"]["status"], "pass")
        self.assertEqual(validate_prd.call_count, 1)

    def test_status_reuses_failed_upstream_results_without_inferred_pass(self) -> None:
        project = self.make_project()
        (project / "work" / "acceptance.md").write_text(acceptance_text(project), encoding="utf-8")
        (project / "state" / "handoff-state.yaml").write_text(handoff_state_text(), encoding="utf-8")
        render_sha = hashlib.sha256((project / "work" / "render-data.json").read_bytes()).hexdigest()
        (project / "state" / "voice-state.yaml").write_text(
            "status: no_voice_required\n"
            "source_handoff: state/handoff-state.yaml\n"
            "source_prd_revision: 1.0.0\n"
            f"source_prd_sha256: {render_sha}\n"
            "canonical_prd: work/content.md\n"
            "requirements: work/voice-requirements.md\n"
            "production: work/voice-production.md\n",
            encoding="utf-8",
        )
        # No HTML yet: PRD, Handoff and Voice must remain blocked.
        with (
            patch.object(prd_api, "validate", wraps=prd_api.validate) as prd_check,
            patch.object(
                handoff_validator, "validate", wraps=handoff_validator.validate
            ) as handoff_check,
        ):
            payload = prd_operator.status_payload(project)
        self.assertEqual(prd_check.call_count, 1)
        self.assertEqual(handoff_check.call_count, 1)
        self.assertEqual(payload["mechanical_status"], "blocked")
        self.assertEqual(payload["first_issue"]["code"], "PRD_HTML_MISSING")
        for stage in ("prd", "handoff", "voice"):
            self.assertEqual(payload[stage]["status"], "fail")

        # A later operation must read current files again, not reuse old proof.
        self.assertEqual(run_operator("build", project).returncode, 0)
        with patch.object(
            prd_api, "validate", wraps=prd_api.validate
        ) as prd_check:
            current = prd_operator.status_payload(project)
        self.assertEqual(prd_check.call_count, 1)
        self.assertEqual(current["mechanical_status"], "clear")
        self.assertEqual(current["prd"]["requirement_trace"]["status"], "unreviewed")
        self.assertFalse(current["semantic_review_authenticated"])

        # If Handoff throws after completing PRD validation, Voice catches
        # the failure; status must preserve it without retrying either gate.
        with (
            patch.object(prd_api, "validate", wraps=prd_api.validate) as prd_check,
            patch.object(
                handoff_validator, "acceptance_issues", side_effect=OSError("acceptance read failed")
            ) as acceptance_check,
            patch.object(
                handoff_validator, "validate", wraps=handoff_validator.validate
            ) as handoff_check,
        ):
            failed = prd_operator.status_payload(project)
        self.assertEqual(prd_check.call_count, 1)
        self.assertEqual(handoff_check.call_count, 1)
        self.assertEqual(acceptance_check.call_count, 1)
        self.assertEqual(failed["mechanical_status"], "blocked")
        self.assertEqual(failed["prd"]["status"], "pass")
        self.assertEqual(failed["handoff"]["status"], "fail")
        self.assertEqual(failed["voice"]["status"], "fail")
        self.assertEqual(failed["first_issue"]["code"], "HANDOFF_VALIDATION_EXCEPTION")
        self.assertEqual(failed["first_issue"]["owner"], "flow4.validation")

    def test_status_checks_prd_when_handoff_returns_before_upstream(self) -> None:
        project = self.make_project()
        (project / "state" / "handoff-state.yaml").write_text("invalid: true\n", encoding="utf-8")
        with patch.object(
            prd_api, "validate", wraps=prd_api.validate
        ) as prd_check:
            payload = prd_operator.status_payload(project)
        self.assertEqual(prd_check.call_count, 1)
        self.assertEqual(payload["prd"]["status"], "fail")
        self.assertEqual(payload["handoff"]["status"], "fail")

    def test_lightweight_impact_does_not_import_production_modules(self) -> None:
        # Isolate module loading from this test process's already-loaded fixtures.
        process = subprocess.run(
            [
                sys.executable, "-S", "-c",
                "import sys; from tools import prd; "
                "sys.argv = ['prd.py', 'impact', 'work/content.md', '--json']; "
                "code = prd.main(); "
                "assert not any(name == 'yaml' or name.startswith(('renderer.', 'validator.', 'shared.')) "
                "or name == 'tools.browser_verify' for name in sys.modules); "
                "sys.exit(code)",
            ],
            cwd=ROOT, capture_output=True, text=True, check=False,
        )
        self.assertEqual(process.returncode, 0, process.stderr or process.stdout)
        self.assertEqual(json.loads(process.stdout)["recommended_checks"], ["prd"])

    def test_lightweight_help_does_not_require_runtime_dependencies(self) -> None:
        process = subprocess.run(
            [sys.executable, "-S", str(OPERATOR), "--help"],
            cwd=ROOT, capture_output=True, text=True, check=False,
        )
        self.assertEqual(process.returncode, 0, process.stderr)
        self.assertIn("impact", process.stdout)
        self.assertIn("deliver", process.stdout)

    def test_impact_routes_only_affected_domains(self) -> None:
        impact = run_operator(
            "impact",
            "work/voice-production.md",
            "kits/prd-creator/renderer/static/production-assets.css",
            "--json",
        )
        self.assertEqual(impact.returncode, 0, impact.stderr or impact.stdout)
        payload = json.loads(impact.stdout)
        self.assertEqual(payload["recommended_checks"], ["repository", "prd", "voice", "browser"])
        self.assertTrue(payload["browser_required"])
        self.assertFalse(payload["full_regression_required"])

    def test_impact_rejects_direct_derived_output_as_work_owner(self) -> None:
        impact = run_operator("impact", "output/v1.0.0/prd.html", "--json")
        self.assertEqual(impact.returncode, 0, impact.stderr or impact.stdout)
        payload = json.loads(impact.stdout)
        self.assertEqual(payload["derived_edits"], ["output/v1.0.0/prd.html"])
        self.assertIn("canonical owner", payload["next_action"])

    def test_impact_scopes_optional_downstream_checks_to_real_project(self) -> None:
        project = self.make_project()
        changed = ["state/requirement-register.yaml"]
        before = prd_operator.impact_payload(changed, project=project)
        self.assertEqual(before["recommended_checks"], ["prd"])
        self.assertIn("PRD Handoff", before["potential_downstream"])
        self.assertIn("semantic acceptance", before["not_proven"])
        self.assertIsNotNone(before["project_scope"])

        (project / "state" / "handoff-state.yaml").write_text(handoff_state_text(), encoding="utf-8")
        with_handoff = prd_operator.impact_payload(changed, project=project)
        self.assertEqual(with_handoff["recommended_checks"], ["prd", "handoff"])
        self.assertNotIn("voice", with_handoff["recommended_checks"])

        (project / "state" / "voice-state.yaml").write_text("status: pending_extraction\n", encoding="utf-8")
        with_voice = prd_operator.impact_payload(changed, project=project)
        self.assertEqual(with_voice["recommended_checks"], ["prd", "handoff", "voice"])

    def test_impact_cli_project_is_read_only_and_additive(self) -> None:
        project = self.make_project()
        result = run_operator("impact", "work/asset-requirements.md", "--project", project, "--json")
        self.assertEqual(result.returncode, 0, result.stderr)
        payload = json.loads(result.stdout)
        self.assertIn("stale_if_present", payload)
        self.assertIn("project_scope", payload)
        self.assertNotIn("voice", payload["recommended_checks"])

    def test_impact_recognizes_repository_policy_and_shared_dependencies(self) -> None:
        policy = prd_operator.impact_payload(["planning/development.md", "workspace/README.md"])
        self.assertEqual(policy["recommended_checks"], ["repository"])
        self.assertNotIn("unknown", policy["owners"])

        dependencies = prd_operator.impact_payload(["requirements.lock.txt"])
        self.assertEqual(dependencies["recommended_checks"], ["repository", "prd", "voice"])
        self.assertIn("shared_toolchain", dependencies["owners"])

    def test_impact_marks_html_production_paths_for_browser_review(self) -> None:
        for path in (
            "kits/prd-creator/renderer/render.py",
            "kits/prd-creator/renderer/delivery.py",
            "kits/prd-creator/renderer/production_assets.py",
            "kits/prd-creator/renderer/production_assets_compositor.py",
        ):
            with self.subTest(path=path):
                result = prd_operator.impact_payload([path])
                self.assertTrue(result["browser_required"])
                self.assertIn("browser", result["recommended_checks"])

    def test_impact_project_paths_are_scoped_by_exact_project(self) -> None:
        project = self.make_project()
        changed = str(project / "state" / "requirement-register.yaml")
        payload = prd_operator.impact_payload([changed], project=project)
        self.assertEqual(payload["changed"], ["state/requirement-register.yaml"])
        self.assertEqual(payload["recommended_checks"], ["prd"])

        (project / "work" / "voice-requirements.md").write_text("# Voice\n", encoding="utf-8")
        downstream = prd_operator.impact_payload([changed], project=project)
        self.assertEqual(downstream["recommended_checks"], ["prd", "handoff", "voice"])

    def test_impact_rejects_missing_explicit_project(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            missing = Path(temp_dir) / "missing-project"
            with self.assertRaisesRegex(ValueError, "existing directory"):
                prd_operator.impact_payload(["work/content.md"], project=missing)

    def test_validate_command_preserves_canonical_validator_exit(self) -> None:
        project = self.make_project()
        self.assertEqual(run_operator("build", project).returncode, 0)
        validated = run_operator("validate", project)
        self.assertEqual(validated.returncode, 0, validated.stderr or validated.stdout)
        payload = json.loads(validated.stdout)
        self.assertEqual(payload["status"], "pass")

    def test_browser_refuses_visual_proof_until_current_prd_validates(self) -> None:
        project = self.make_project()
        browser = run_operator("browser", project)
        self.assertEqual(browser.returncode, 1, browser.stderr or browser.stdout)
        payload = json.loads(browser.stdout)
        self.assertEqual(payload["status"], "fail")
        self.assertEqual(payload["issues"][0]["code"], "PRD_HTML_MISSING")
        self.assertEqual(payload["issues"][0]["owner"], "flow3.renderer")


if __name__ == "__main__":
    unittest.main()
