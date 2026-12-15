from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from prd_fixture import asset_model_text, render_data, set_completion_only, write_base_project, write_render_data
from tools import prd as operator
from validator import api as prd_api
from validator import traceability
from validator.traceability import assess

ROOT = Path(__file__).resolve().parents[1]
OPERATOR = ROOT / "tools" / "prd.py"
MARKED_CONTENT = (
    "# Contract Fixture\n\n"
    "<!-- PRD-TRACE: REQ-001 -->\n"
    "Preserve the approved fixture experience, including the full Core Trial journey.\n"
)


class RequirementTraceContracts(unittest.TestCase):
    def make_project(self) -> Path:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        project = Path(temp.name)
        write_base_project(project)
        return project

    def update_content(self, project: Path, content: str) -> None:
        (project / "work" / "content.md").write_text(content, encoding="utf-8")
        data = json.loads((project / "work" / "render-data.json").read_text(encoding="utf-8"))
        write_render_data(project, data)

    def test_unannotated_legacy_input_is_not_claimed_semantically_verified(self) -> None:
        project = self.make_project()
        payload = assess(project)
        self.assertEqual(payload["status"], "unreviewed")
        self.assertEqual(payload["unmapped"], ["REQ-001"])
        self.assertFalse(payload["semantic_verified"])
        self.assertEqual(payload["review_cases"][0]["semantic_status"], "NOT_VERIFIED")
        self.assertEqual(payload["review_cases"][0]["result_mode"], "scored")
        self.assertEqual(payload["review_cases"][0]["source_requirement_ids"], [])
        self.assertEqual(payload["source_scope_review"]["unscoped_requirement_ids"], ["REQ-001"])

        from renderer.delivery import build_delivery

        build_delivery(project)
        validated = prd_api.validate(project)
        self.assertEqual(validated["status"], "pass", validated["errors"])
        self.assertEqual(validated["traceability"]["status"], "unreviewed")
        self.assertFalse(validated["traceability"]["semantic_verified"])
        self.assertTrue(any("traceability is unreviewed" in warning for warning in validated["warnings"]))

    def test_mechanical_validation_reuses_projection_bytes_and_keeps_trace_gate(self) -> None:
        project = self.make_project().resolve()
        self.update_content(project, MARKED_CONTENT)
        from renderer.delivery import build_delivery

        build_delivery(project)
        projection = project / "work/render-data.json"
        reads: list[Path] = []
        original_open = Path.open

        def track_open(path: Path, *args, **kwargs):
            if path == projection:
                reads.append(path)
            return original_open(path, *args, **kwargs)

        with patch.object(Path, "open", track_open):
            validated = prd_api.validate(project)
        self.assertEqual(validated["status"], "pass", validated["errors"])
        self.assertEqual(validated["traceability"]["status"], "mapped_unverified")
        # Core, purity and HTML SHA share one read; standalone trace still checks current bindings.
        self.assertEqual(reads, [projection, projection])

        # Formatting-only changes still invalidate the exact HTML source binding.
        projection.write_bytes(projection.read_bytes() + b"\n")
        stale = prd_api.validate(project)
        self.assertEqual(stale["status"], "fail")
        self.assertIn("PRD_HTML_RENDER_SHA_STALE", {issue["code"] for issue in stale["issues"]})

    def test_html_validation_reuses_one_canonical_page_plan(self) -> None:
        project = self.make_project()
        (project / "work/asset-requirements.md").write_text(asset_model_text(), encoding="utf-8")
        from renderer.delivery import build_delivery
        from validator import html_contract

        build_delivery(project)
        with (
            patch.object(html_contract, "reader_pages", wraps=html_contract.reader_pages) as reader,
            patch.object(html_contract, "projected_pages", wraps=html_contract.projected_pages) as assets,
        ):
            validated = prd_api.validate(project)
        self.assertEqual(validated["status"], "pass", validated["errors"])
        self.assertEqual(reader.call_count, 1)
        self.assertEqual(assets.call_count, 1)

    def test_bound_marker_locates_claim_but_never_claims_meaning(self) -> None:
        project = self.make_project()
        self.update_content(project, MARKED_CONTENT)
        payload = assess(project)
        self.assertEqual(payload["status"], "mapped_unverified")
        self.assertEqual(payload["mapped_count"], 1)
        self.assertEqual(payload["unmapped"], [])
        location = payload["requirements"][0]["locations"][0]
        self.assertEqual(location["heading"], "Contract Fixture")
        self.assertIn("Core Trial", location["excerpt"])

        from renderer.delivery import build_delivery

        build_delivery(project)
        validated = prd_api.validate(project)
        self.assertEqual(validated["status"], "pass", validated["errors"])
        self.assertEqual(validated["traceability"]["status"], "mapped_unverified")
        self.assertFalse(validated["traceability"]["semantic_verified"])

    def test_wrapped_requirement_claim_preserves_full_visible_rule(self) -> None:
        project = self.make_project()
        self.update_content(
            project,
            "# Contract Fixture\n\n"
            "<!-- PRD-TRACE: REQ-001 -->\n"
            "On reconnect, retain the player's arena assignment\n"
            "but clear unfinished progress and start a new attempt.\n\n"
            "A separate unrelated design paragraph follows.\n",
        )
        location = assess(project)["requirements"][0]["locations"][0]
        self.assertEqual(location["claim_line"], 4)
        self.assertEqual(location["claim_end_line"], 5)
        self.assertIn("retain the player's arena assignment", location["claim_text"])
        self.assertIn("clear unfinished progress", location["claim_text"])
        self.assertNotIn("unrelated", location["claim_text"])
        self.assertFalse(location["claim_truncated"])

    def test_review_claim_stops_at_another_list_item(self) -> None:
        project = self.make_project()
        self.update_content(
            project,
            "# Contract Fixture\n\n"
            "<!-- PRD-TRACE: REQ-001 -->\n"
            "- Arena A resets after its own match finishes.\n"
            "- Arena B remains active.\n",
        )
        location = assess(project)["requirements"][0]["locations"][0]
        self.assertEqual(location["claim_text"], "- Arena A resets after its own match finishes.")
        self.assertEqual(location["claim_end_line"], 4)
        self.assertFalse(location["claim_truncated"])

    def test_long_claim_preview_discloses_its_bound(self) -> None:
        project = self.make_project()
        continuation = "\n".join(f"Continuation rule {i} is retained." for i in range(20)) + "\n"
        self.update_content(
            project, "# Contract Fixture\n\n<!-- PRD-TRACE: REQ-001 -->\n" + continuation
        )
        location = assess(project)["requirements"][0]["locations"][0]
        self.assertTrue(location["claim_truncated"])
        self.assertEqual(location["claim_line"], 4)
        self.assertEqual(location["claim_end_line"], 15)
        self.assertIn("Continuation rule 11", location["claim_text"])
        self.assertNotIn("Continuation rule 12", location["claim_text"])
        self.assertFalse(assess(project)["semantic_verified"])

    def test_marker_does_not_certify_unrelated_semantics(self) -> None:
        project = self.make_project()
        self.update_content(
            project,
            "# Contract Fixture\n\n"
            "<!-- PRD-TRACE: REQ-001 -->\n"
            "This claim describes an unrelated game with no Core Trial.\n",
        )
        payload = assess(project)
        self.assertEqual(payload["status"], "mapped_unverified")
        self.assertFalse(payload["semantic_verified"])

    def test_unknown_marker_is_rejected_even_when_render_succeeds(self) -> None:
        project = self.make_project()
        self.update_content(
            project,
            MARKED_CONTENT + "\n<!-- PRD-TRACE: REQ-999 -->\nThis claim has no matching register entry.\n",
        )
        payload = assess(project)
        self.assertEqual(payload["status"], "invalid")
        self.assertIn("PRD_TRACE_UNKNOWN_REQUIREMENT", {issue["code"] for issue in payload["issues"]})

        from renderer.delivery import build_delivery

        build_delivery(project)
        validated = prd_api.validate(project)
        self.assertEqual(validated["status"], "fail")
        self.assertIn("PRD_TRACE_UNKNOWN_REQUIREMENT", {issue["code"] for issue in validated["issues"]})

    def test_incomplete_opt_in_trace_is_explicit_not_a_false_pass(self) -> None:
        project = self.make_project()
        req_path = project / "state" / "requirement-register.yaml"
        req_path.write_text(
            req_path.read_text(encoding="utf-8")
            + "  - id: REQ-002\n"
            + "    area: developer\n"
            + "    statement: Reset the session after interruption.\n"
            + "    provenance: [SRC-001]\n",
            encoding="utf-8",
        )
        self.update_content(project, MARKED_CONTENT)
        payload = assess(project)
        self.assertEqual(payload["status"], "incomplete")
        self.assertEqual(payload["unmapped"], ["REQ-002"])
        self.assertIn("PRD_TRACE_UNMAPPED", {issue["code"] for issue in payload["issues"]})

    def test_trace_markers_in_example_code_fences_are_ignored(self) -> None:
        project = self.make_project()
        self.update_content(
            project,
            "# Contract Fixture\n\n"
            "~~~markdown\n"
            "<!-- PRD-TRACE: REQ-999 -->\n"
            "~~~\n"
            "<!-- PRD-TRACE: REQ-001 -->\n"
            "The approved Core Trial remains intact.\n",
        )
        payload = assess(project)
        self.assertEqual(payload["status"], "mapped_unverified")
        self.assertEqual(payload["mapped_count"], 1)
        self.assertEqual(payload["issues"], [])

    def test_long_code_fences_cannot_expose_example_requirement_markers(self) -> None:
        project = self.make_project()
        samples = (
            "````markdown\n```python\n<!-- PRD-TRACE: REQ-999 -->\n```\n<!-- PRD-TRACE: REQ-999 -->\n````\n",
            "~~~python\n~~not-a-close\n<!-- PRD-TRACE: REQ-999 -->\n~~~\n",
            "~~~~markdown\n~~~\n<!-- PRD-TRACE: REQ-999 -->\n~~~~\n",
            "```python\n```not-a-close\n<!-- PRD-TRACE: REQ-999 -->\n```\n",
            "```python\n    ```\n<!-- PRD-TRACE: REQ-999 -->\n```\n",
        )
        for sample in samples:
            with self.subTest(sample=sample):
                self.update_content(project, "# Contract Fixture\n\n" + sample)
                report = assess(project)
                self.assertEqual(report["status"], "unreviewed")
                self.assertEqual(report["mapped_count"], 0)
                self.assertEqual(report["issues"], [])

    def test_longer_closing_fence_restores_live_requirement_markers(self) -> None:
        project = self.make_project()
        self.update_content(
            project,
            "# Contract Fixture\n\n"
            "````markdown\n"
            "<!-- PRD-TRACE: REQ-999 -->\n"
            "`````\n"
            "<!-- PRD-TRACE: REQ-001 -->\n"
            "The accepted Core Trial remains intact.\n",
        )
        report = assess(project)
        self.assertEqual(report["status"], "mapped_unverified")
        self.assertEqual(report["mapped_count"], 1)
        self.assertEqual(report["issues"], [])

    def test_trace_markers_inside_indented_code_are_not_evidence(self) -> None:
        project = self.make_project()
        for indent in ("    ", "\t", "  \t"):
            with self.subTest(indent=repr(indent)):
                self.update_content(
                    project,
                    "# Contract Fixture\n\n"
                    + indent + "<!-- PRD-TRACE: REQ-001 -->\n"
                    + indent + "An example, not a live requirement claim.\n",
                )
                payload = assess(project)
                self.assertEqual(payload["status"], "unreviewed")
                self.assertEqual(payload["mapped_count"], 0)
                self.assertEqual(payload["issues"], [])

    def test_marker_cannot_bind_to_following_indented_code(self) -> None:
        project = self.make_project()
        self.update_content(
            project,
            "# Contract Fixture\n\n"
            "<!-- PRD-TRACE: REQ-001 -->\n"
            "    This is code, not a substantive Markdown paragraph.\n",
        )
        payload = assess(project)
        self.assertEqual(payload["status"], "invalid")
        self.assertIn("PRD_TRACE_DETACHED", {issue["code"] for issue in payload["issues"]})

    def test_html_code_example_does_not_count_as_requirement_evidence(self) -> None:
        project = self.make_project()
        self.update_content(
            project,
            "# Contract Fixture\n\n"
            "<pre class=\"language-markdown\">\n"
            "<!-- PRD-TRACE: REQ-001 -->\n"
            "An example, not a requirement.\n"
            "</pre>\n",
        )
        payload = assess(project)
        self.assertEqual(payload["status"], "unreviewed")
        self.assertEqual(payload["mapped_count"], 0)
        self.assertEqual(payload["issues"], [])

    def test_marker_does_not_bind_to_fence_or_thematic_break(self) -> None:
        project = self.make_project()
        for non_claim in ("~~~python", "---", "<pre>"):
            with self.subTest(non_claim=non_claim):
                self.update_content(
                    project,
                    "# Contract Fixture\n\n"
                    "<!-- PRD-TRACE: REQ-001 -->\n" + non_claim + "\n",
                )
                payload = assess(project)
                self.assertEqual(payload["status"], "invalid")
                self.assertIn("PRD_TRACE_DETACHED", {item["code"] for item in payload["issues"]})

    def test_detached_and_malformed_markers_are_structural_errors(self) -> None:
        project = self.make_project()
        for sample, expected_code in (
            ("# Fixture\n<!-- PRD-TRACE: REQ-001 -->\n## Another Section\nProse\n", "PRD_TRACE_DETACHED"),
            ("# Fixture\n<!-- PRD-TRACE: REQ-1 -->\nProse\n", "PRD_TRACE_FORMAT_INVALID"),
        ):
            with self.subTest(sample=sample):
                self.update_content(project, sample)
                payload = assess(project)
                self.assertEqual(payload["status"], "invalid")
                self.assertIn(expected_code, {issue["code"] for issue in payload["issues"]})

    def test_existing_evidence_metadata_is_preserved_for_review(self) -> None:
        project = self.make_project()
        register = project / "state" / "requirement-register.yaml"
        register.write_text(
            register.read_text(encoding="utf-8")
            + "    evidence_locator: design-note.md#reconnect\n"
            + "    evidence_status: conflict\n",
            encoding="utf-8",
        )
        payload = assess(project)
        requirement = payload["requirements"][0]
        self.assertEqual(requirement["evidence_locator"], "design-note.md#reconnect")
        self.assertEqual(requirement["evidence_status"], "conflict")
        self.assertEqual(
            requirement["source_evidence"][0],
            {
                "id": "SRC-001",
                "role": "authoritative",
                "status": "current",
                "inspection": "full",
                "retention": "",
                "path": "",
            },
        )
        self.assertFalse(payload["semantic_verified"])

    def test_source_review_exposes_retained_path_without_claiming_semantics(self) -> None:
        project = self.make_project()
        evidence = project / "source-note.md"
        evidence.write_text("Approved fixture source.\n", encoding="utf-8")
        inventory = project / "state/source-inventory.yaml"
        inventory.write_text(
            inventory.read_text(encoding="utf-8")
            + "    retention: repository\n"
            + "    path: source-note.md\n"
            + f"    sha256: {hashlib.sha256(evidence.read_bytes()).hexdigest()}\n",
            encoding="utf-8",
        )
        report = assess(project)
        source = report["requirements"][0]["source_evidence"][0]
        self.assertEqual(source["path"], "source-note.md")
        self.assertEqual(source["retention"], "repository")
        self.assertEqual(source["inspection"], "full")
        self.assertEqual(source["role"], "authoritative")
        self.assertEqual(report["status"], "unreviewed")
        self.assertFalse(report["semantic_verified"])

    def test_retained_line_locator_previews_exact_text_without_semantic_proof(self) -> None:
        project = self.make_project()
        source_path = project / "source-note.md"
        source_path.write_text("Session rules\nArena assignment persists\nRun progress resets\n", encoding="utf-8")
        inventory = project / "state/source-inventory.yaml"
        inventory.write_text(
            inventory.read_text(encoding="utf-8")
            + "    retention: repository\n"
            + "    path: source-note.md\n"
            + f"    sha256: {hashlib.sha256(source_path.read_bytes()).hexdigest()}\n",
            encoding="utf-8",
        )
        register = project / "state/requirement-register.yaml"
        base_register = register.read_text(encoding="utf-8")
        for locator, expected in (
            ("source-note.md#L2-L3", "Arena assignment persists\nRun progress resets"),
            ("source-note.md#L2", "Arena assignment persists"),
            ("another.md#L2", None),
            ("source-note.md#L4", None),
            ("source-note.md#L3-L2", None),
            ("source-note.md#L1-L9", None),
            ("source-note.md#L999999999999999999999999999999999999999999999999", None),
            ("../source-note.md#L2", None),
            ("source-note.md#reconnect", None),
        ):
            with self.subTest(locator=locator):
                register.write_text(base_register + f"    evidence_locator: {locator}\n", encoding="utf-8")
                report = assess(project)
                source = report["requirements"][0]["source_evidence"][0]
                self.assertFalse(report["semantic_verified"])
                if expected is None:
                    self.assertNotIn("source_excerpt", source)
                else:
                    self.assertEqual(source["source_excerpt"], expected)
                    self.assertEqual(source["source_excerpt_lines"], [2, 3] if "L2-L3" in locator else [2, 2])
                    mechanical = assess(project, include_review=False)
                    self.assertNotIn("source_excerpt", mechanical["requirements"][0]["source_evidence"][0])

        source_path.write_text("Source changed after inventory approval.\n", encoding="utf-8")
        stale = assess(project)
        self.assertEqual(stale["status"], "unavailable")
        self.assertEqual(stale["requirements"], [])

    def test_source_preview_rejects_superseded_external_and_blocked_evidence(self) -> None:
        project = self.make_project()
        source_path = project / "source-note.md"
        source_path.write_text("Keep arena assignment.\n", encoding="utf-8")
        inventory = project / "state/source-inventory.yaml"
        original_inventory = inventory.read_text(encoding="utf-8")
        source_sha = hashlib.sha256(source_path.read_bytes()).hexdigest()
        register = project / "state/requirement-register.yaml"
        register.write_text(
            register.read_text(encoding="utf-8") + "    evidence_locator: source-note.md#L1\n",
            encoding="utf-8",
        )
        for status, retention, inspection in (
            ("superseded", "repository", "full"),
            ("current", "external", "full"),
            ("current", "repository", "blocked"),
        ):
            with self.subTest(status=status, retention=retention, inspection=inspection):
                modified = original_inventory.replace("    status: current", f"    status: {status}")
                modified = modified.replace("    inspection: full", f"    inspection: {inspection}")
                metadata = (
                    f"    retention: {retention}\n"
                    "    path: source-note.md\n"
                    f"    sha256: {source_sha}\n"
                )
                inventory.write_text(modified + metadata, encoding="utf-8")
                report = assess(project)
                self.assertEqual(report["status"], "unreviewed")
                self.assertFalse(report["semantic_verified"])
                self.assertNotIn("source_excerpt", report["requirements"][0]["source_evidence"][0])

    def test_current_hashes_do_not_override_pending_requirement(self) -> None:
        project = self.make_project()
        register = project / "state/requirement-register.yaml"
        register.write_text(
            register.read_text(encoding="utf-8")
            + "    recovery_class: proposal\n    approval_status: pending\n"
            + "    resolution: Await the owner decision.\n",
            encoding="utf-8",
        )
        sha = hashlib.sha256(register.read_bytes()).hexdigest()
        (project / "state/intake-state.yaml").write_text(
            f"status: ready_for_prd\npreview_approved: true\napproved_requirement_sha256: {sha}\n"
            f"approved_source_inventory_sha256: {hashlib.sha256((project / 'state/source-inventory.yaml').read_bytes()).hexdigest()}\n",
            encoding="utf-8",
        )
        data = render_data()
        write_render_data(project, data)
        report = assess(project)
        self.assertEqual(report["review_approval_binding"], "current")
        self.assertEqual(report["review_projection_binding"], "current")
        self.assertEqual(report["review_source_state"], "blocked")
        self.assertIn("REQUIREMENT_APPROVAL_PENDING", [issue["code"] for issue in report["review_source_issues"]])
        self.assertEqual(report["review_cases"], [])
        selected = operator.focused_trace_payload(report, requirement_id="REQ-001", package_id="core")
        self.assertFalse(selected["view"]["package_review_available"])
        self.assertEqual(selected["review_source_state"], "blocked")

    def test_review_exposes_result_summary_notes_and_shared_context_once(self) -> None:
        project = self.make_project()
        data = json.loads((project / "work/render-data.json").read_text(encoding="utf-8"))
        report = assess(project)
        compare = report["review_cases"][0]["compare"]
        package = data["packages"][0]
        self.assertEqual(compare["gameplay.result_model"], package["gameplay"]["result_model"])
        self.assertEqual(compare["developer.notes"], package["developer"]["notes"])
        self.assertEqual(compare["level_design.notes"], package["level_design"]["notes"])
        self.assertEqual(compare["level_design.technical_tables"], [])
        self.assertEqual(compare["developer.technical_tables"], [])
        self.assertEqual(compare["level_design.spatial_layouts"], [])
        self.assertEqual(compare["developer.spatial_layouts"], [])
        self.assertEqual(report["shared_review_context"]["global_development"], data["global_development"])
        focused = operator.focused_trace_payload(report, requirement_id=None, package_id="core")
        self.assertEqual(focused["shared_review_context"]["global_development"], data["global_development"])
        self.assertFalse(focused["shared_review_context"]["semantic_verified"])
        mechanical = assess(project, include_review=False)
        self.assertEqual(mechanical["status"], report["status"])
        self.assertEqual(mechanical["review_cases"], [])

    def test_review_keeps_introductory_journey_and_named_package_context(self) -> None:
        project = self.make_project()
        data = json.loads((project / "work/render-data.json").read_text(encoding="utf-8"))
        intro, flow = data["gameplay_flow"]
        overview = data["overview"]
        package = data["packages"][0]
        full = assess(project)
        limited = assess(project, package_id="core")
        focused = operator.focused_trace_payload(limited, requirement_id=None, package_id="core")
        for report in (full, focused):
            shared = report["shared_review_context"]
            self.assertEqual(shared["introductory_gameplay_flow"], [intro])
            for key in ("project_context", "main_experience", "document_scope", "intended_use"):
                self.assertEqual(shared["overview_" + key], overview[key])
            case = report["review_cases"][0]
            self.assertEqual(case["package_title"], package["title"])
            self.assertEqual(case["package_label"], package["package_label"])
            for key in ("title", "eyebrow", "narrative_context", "beats", "next_destination"):
                self.assertEqual(case["compare"]["gameplay_flow." + key], flow[key])
            self.assertFalse(shared["semantic_verified"])
            self.assertFalse(report["semantic_verified"])

        # A valid package-only journey has no invented introductory flow.
        data["gameplay_flow"] = [flow]
        write_render_data(project, data)
        without_intro = assess(project, package_id="core")
        self.assertEqual(without_intro["shared_review_context"]["introductory_gameplay_flow"], [])
        self.assertEqual(without_intro["review_cases"][0]["gameplay_flow_link"], "matched_by_id")

        # Duplicate identities must not be silently resolved in a read-only review.
        data["gameplay_flow"] = [intro, {**intro, "title": "Ambiguous intro"}, flow, {**flow}]
        write_render_data(project, data)
        ambiguous = assess(project, package_id="core")
        self.assertEqual(ambiguous["shared_review_context"]["introductory_gameplay_flow"], data["gameplay_flow"][:2])
        case = ambiguous["review_cases"][0]
        self.assertEqual(case["gameplay_flow_link"], "ambiguous_id")
        self.assertIsNone(case["compare"]["gameplay_flow.narrative_context"])
        self.assertEqual(case["semantic_status"], "NOT_VERIFIED")

    def test_review_exposes_current_technical_tables_without_semantic_pass(self) -> None:
        project = self.make_project()
        data = json.loads((project / "work/render-data.json").read_text(encoding="utf-8"))
        table = {"title": "Profile values", "columns": ["Profile", "Count"], "rows": [["A", "0"]]}
        layout = {
            "title": "Entry",
            "coordinate_space": "World XYZ",
            "points": [{"id": "entry", "label": "Entry", "xyz": [0, 64, -16]}],
            "routes": [],
        }
        data["packages"][0]["developer"]["technical_tables"] = [table]
        data["packages"][0]["developer"]["spatial_layouts"] = [layout]
        write_render_data(project, data)
        case = assess(project)["review_cases"][0]
        self.assertEqual(case["compare"]["developer.technical_tables"], [table])
        self.assertEqual(case["compare"]["developer.spatial_layouts"], [layout])
        self.assertEqual(case["semantic_status"], "NOT_VERIFIED")

    def test_asset_review_uses_existing_owner_and_resource_identity(self) -> None:
        project = self.make_project()
        path = project / "work/asset-requirements.md"
        path.write_text(asset_model_text(), encoding="utf-8")
        report = assess(project)
        assets = report["shared_review_context"]["production_assets"]
        self.assertEqual(assets["status"], "available")
        self.assertEqual(assets["owners"][0]["owner_id"], "package:core")
        resource = assets["owners"][0]["resources"][0]
        self.assertEqual(resource["asset_id"], "AST-CORE-CONSOLE")
        self.assertEqual(resource["moment_id"], "MOM-TRIAL-INTERACTION")
        self.assertFalse(assets["semantic_verified"])
        focused = operator.focused_trace_payload(report, requirement_id=None, package_id="core")
        self.assertEqual(focused["shared_review_context"]["production_assets"]["owners"], assets["owners"])
        path.write_text(asset_model_text().replace("package:core", "package:unknown"), encoding="utf-8")
        invalid = assess(project)["shared_review_context"]["production_assets"]
        self.assertEqual(invalid["status"], "invalid")
        self.assertTrue(invalid["issues"])
        self.assertFalse(invalid["semantic_verified"])

    def test_voice_requirement_review_preserves_optional_source_scope_and_guards(self) -> None:
        from test_voice_contracts import requirements

        project = self.make_project()
        path = project / "work/voice-requirements.md"
        absent = assess(project)["shared_review_context"]["voice_requirements"]
        self.assertEqual(absent["status"], "not_present")
        self.assertFalse(absent["voice_readiness_verified"])

        path.write_text(requirements(), encoding="utf-8")
        full = assess(project)
        voice = full["shared_review_context"]["voice_requirements"]
        self.assertEqual(voice["status"], "available")
        self.assertEqual([owner["owner_id"] for owner in voice["owners"]],
                         ["journey:journey-begins", "package:core"])
        intro = voice["owners"][0]["requirements"][0]
        self.assertEqual(intro["voice_id"], "VO-INTRO-01")
        self.assertEqual(intro["timing_constraint"], "Must fit the 3-second opening slot.")
        focused = operator.focused_trace_payload(full, requirement_id=None, package_id="core")
        selected = focused["shared_review_context"]["voice_requirements"]
        self.assertEqual([owner["owner_id"] for owner in selected["owners"]], ["package:core"])
        entry = selected["owners"][0]["requirements"][0]
        self.assertEqual(entry["voice_id"], "VO-END-01")
        self.assertEqual(entry["moment_id"], "MOM-CORE-COMPLETE")
        self.assertEqual(entry["trigger"], "Trial completion after the final objective resolves.")
        self.assertEqual(entry["must_communicate"], ["The trial is complete."])
        self.assertEqual(entry["must_not_add_repeat"], ["No additional reward."])
        self.assertEqual(entry["source_refs"], ["REQ-001"])
        self.assertFalse(selected["semantic_verified"])
        self.assertFalse(selected["voice_readiness_verified"])
        self.assertEqual(selected["voice_source_binding"], "not_checked")
        self.assertFalse(focused["semantic_verified"])
        self.assertEqual(
            operator.focused_trace_payload(assess(project, package_id="core"), requirement_id=None, package_id="core"),
            focused,
        )

        path.write_text(requirements().replace("journey:journey-begins", "shared"), encoding="utf-8")
        shared = operator.focused_trace_payload(assess(project), requirement_id=None, package_id="core")
        self.assertEqual([owner["owner_id"] for owner in shared["shared_review_context"]["voice_requirements"]["owners"]],
                         ["shared", "package:core"])

        path.write_text(requirements().replace("journey:journey-begins", "journey:unknown"), encoding="utf-8")
        invalid = operator.focused_trace_payload(assess(project), requirement_id=None, package_id="core")
        invalid_voice = invalid["shared_review_context"]["voice_requirements"]
        self.assertEqual(invalid_voice["status"], "invalid")
        self.assertTrue(invalid_voice["issues"])
        self.assertEqual(invalid_voice["owners"], [])
        self.assertFalse(invalid_voice["voice_readiness_verified"])

        (project / "work/content.md").write_text("# Changed after approval", encoding="utf-8")
        stale = assess(project)
        self.assertEqual(stale["review_cases"], [])
        self.assertEqual(stale["shared_review_context"], {})

    def test_review_cases_refuse_stale_content_projection(self) -> None:
        project = self.make_project()
        current = assess(project)
        self.assertEqual(current["review_approval_binding"], "current")
        self.assertEqual(current["review_projection_binding"], "current")
        self.assertEqual(len(current["review_cases"]), 1)

        (project / "work/content.md").write_text(
            "# Updated canonical meaning\n\nThe session has changed.\n", encoding="utf-8"
        )
        stale = assess(project)
        self.assertEqual(stale["review_approval_binding"], "current")
        self.assertEqual(stale["review_projection_binding"], "stale")
        self.assertEqual(stale["review_cases"], [])
        self.assertFalse(stale["semantic_verified"])

    def test_review_cases_refuse_stale_project_requirements(self) -> None:
        project = self.make_project()
        register = project / "state/requirement-register.yaml"
        register.write_text(register.read_text(encoding="utf-8") + "\n# Changed since approval\n", encoding="utf-8")
        stale = assess(project)
        self.assertEqual(stale["review_approval_binding"], "stale")
        self.assertEqual(stale["review_projection_binding"], "stale")
        self.assertEqual(stale["review_cases"], [])
        self.assertEqual(stale["status"], "unreviewed")

    def test_review_cases_refuse_unreadable_render_projection(self) -> None:
        project = self.make_project()
        (project / "work/render-data.json").write_text("{broken", encoding="utf-8")
        report = assess(project)
        self.assertEqual(report["review_approval_binding"], "current")
        self.assertEqual(report["review_projection_binding"], "unreadable")
        self.assertEqual(report["review_cases"], [])

    def test_review_cases_refuse_stale_intake_approval_with_current_projection(self) -> None:
        project = self.make_project()
        intake_path = project / "state/intake-state.yaml"
        current_hash = json.loads((project / "work/render-data.json").read_text(encoding="utf-8"))[
            "approved_requirement_sha256"
        ]
        intake_path.write_text(
            intake_path.read_text(encoding="utf-8").replace(current_hash, "f" * 64), encoding="utf-8"
        )
        report = assess(project)
        self.assertEqual(report["review_approval_binding"], "stale")
        self.assertEqual(report["review_projection_binding"], "current")
        self.assertEqual(report["review_cases"], [])

    def test_completion_only_exposes_the_correct_developer_review_surface(self) -> None:
        project = self.make_project()
        data = json.loads((project / "work/render-data.json").read_text(encoding="utf-8"))
        set_completion_only(data)
        write_render_data(project, data)
        payload = assess(project)
        case = payload["review_cases"][0]
        self.assertEqual(case["result_mode"], "completion_only")
        self.assertFalse(case["semantic_status"] == "PASS")
        self.assertFalse(case["compare"]["developer.result"]["produces_score"])
        self.assertIn("developer.reset", case["compare"])
        self.assertIn("gameplay.player_flow", case["compare"])
        self.assertIn("level_design.requirements", case["compare"])
        self.assertIn("developer.requirements", case["compare"])

    def test_declared_source_scope_routes_cross_role_review_without_semantic_pass(self) -> None:
        project = self.make_project()
        register = project / "state" / "requirement-register.yaml"
        current = register.read_text(encoding="utf-8").replace(
            "    area: gameplay\n",
            "    area: gameplay\n    affects: package:core\n",
            1,
        )
        current += (
            "  - id: REQ-002\n"
            "    area: global\n"
            "    statement: Preserve independent result ownership across approved packages.\n"
            "    provenance: [SRC-001]\n"
            "  - id: REQ-003\n"
            "    area: gameplay\n"
            "    statement: Review a declared missing package owner instead of assuming it exists.\n"
            "    provenance: [SRC-001]\n"
            "    affects: package:missing\n"
            "  - id: REQ-004\n"
            "    area: gameplay\n"
            "    statement: A scope without an explicit hint must remain unresolved for review.\n"
            "    provenance: [SRC-001]\n"
        )
        register.write_text(current, encoding="utf-8")
        current_sha = hashlib.sha256(register.read_bytes()).hexdigest()
        (project / "state" / "intake-state.yaml").write_text(
            f"status: ready_for_prd\npreview_approved: true\napproved_requirement_sha256: {current_sha}\n"
            f"approved_source_inventory_sha256: {hashlib.sha256((project / 'state/source-inventory.yaml').read_bytes()).hexdigest()}\n",
            encoding="utf-8",
        )
        data = json.loads((project / "work" / "render-data.json").read_text(encoding="utf-8"))
        write_render_data(project, data)
        self.update_content(
            project,
            "# Approved Design\n\n"
            "<!-- PRD-TRACE: REQ-001 -->\n"
            "Preserve the approved fixture experience under the current package rules.\n",
        )

        report = assess(project)
        self.assertEqual(report["review_projection_binding"], "current")
        self.assertEqual(report["source_scope_review"]["status"], "explicit_hints_only")
        self.assertEqual(report["source_scope_review"]["shared_requirement_ids"], ["REQ-002"])
        self.assertEqual(report["source_scope_review"]["unscoped_requirement_ids"], ["REQ-004"])
        self.assertEqual(report["source_scope_review"]["unknown_package_refs"], ["missing"])
        self.assertEqual(report["review_cases"][0]["source_requirement_ids"], ["REQ-001", "REQ-002"])
        self.assertFalse(report["review_cases"][0]["source_candidates_semantic_verified"])
        self.assertFalse(report["semantic_verified"])

        focused = operator.focused_trace_payload(report, requirement_id=None, package_id="core")
        self.assertEqual(focused["source_scope_review"]["unknown_package_refs"], ["missing"])
        self.assertEqual(focused["review_cases"][0]["source_requirement_ids"], ["REQ-001", "REQ-002"])
        self.assertEqual([item["id"] for item in focused["requirements"]], ["REQ-001", "REQ-002"])
        self.assertEqual(
            focused["requirements"][1]["statement"],
            "Preserve independent result ownership across approved packages.",
        )
        self.assertEqual(focused["requirements"][1]["source_evidence"][0]["id"], "SRC-001")
        self.assertNotIn("REQ-003", [item["id"] for item in focused["requirements"]])
        self.assertNotIn("REQ-004", [item["id"] for item in focused["requirements"]])
        self.assertFalse(focused["semantic_verified"])

        # Focused review places current source, canonical claim, and the
        # projected Gameplay/Builder/Developer fields in one comparison.
        case = focused["review_cases"][0]
        evidence = case["source_to_projection_review"]
        self.assertEqual([item["requirement_id"] for item in evidence], ["REQ-001", "REQ-002"])
        self.assertEqual(evidence[0]["approved_statement"], "Preserve the approved fixture experience.")
        self.assertEqual(evidence[0]["content_location_status"], "LOCATED_NOT_SEMANTICALLY_VERIFIED")
        self.assertIn(
            "Preserve the approved fixture experience under",
            evidence[0]["canonical_claim_locations"][0]["claim_text"],
        )
        self.assertEqual(evidence[0]["source_evidence"][0]["id"], "SRC-001")
        self.assertEqual(evidence[1]["content_location_status"], "UNMAPPED")
        self.assertEqual(evidence[1]["canonical_claim_locations"], [])
        self.assertEqual(
            [item["scope_review_basis"] for item in evidence],
            ["declared_hint", "declared_hint"],
        )
        self.assertFalse(evidence[0]["semantic_verified"])
        self.assertIn("gameplay.start_condition", case["compare"])
        self.assertIn("level_design.requirements", case["compare"])
        self.assertIn("developer.requirements", case["compare"])
        self.assertIn("package.acceptance", case["compare"])

        # A requirement-only view now reaches the declared package review;
        # a global REQ is included, but unknown/unscoped scope never expands.
        by_local_req = operator.focused_trace_payload(report, requirement_id="REQ-001", package_id=None)
        self.assertEqual([case["package_id"] for case in by_local_req["review_cases"]], ["core"])
        self.assertEqual([item["id"] for item in by_local_req["requirements"]], ["REQ-001"])
        self.assertEqual(
            [item["requirement_id"] for item in by_local_req["review_cases"][0]["source_to_projection_review"]],
            ["REQ-001"],
        )
        self.assertEqual(by_local_req["review_cases"][0]["requested_requirement_scope"], "explicit_hint")
        self.assertFalse(by_local_req["semantic_verified"])
        by_global_req = operator.focused_trace_payload(report, requirement_id="REQ-002", package_id=None)
        self.assertEqual([case["package_id"] for case in by_global_req["review_cases"]], ["core"])
        for unresolved in ("REQ-003", "REQ-004"):
            with self.subTest(requirement=unresolved):
                by_req = operator.focused_trace_payload(report, requirement_id=unresolved, package_id=None)
                self.assertEqual(by_req["review_cases"], [])
                self.assertEqual(by_req["source_scope_review"]["unknown_package_refs"], ["missing"])
                self.assertEqual(by_req["source_scope_review"]["unscoped_requirement_ids"], ["REQ-004"])
        # A deliberate REQ + package investigation can inspect source/claim
        # beside a package without claiming the REQ applies to that package.
        manually_selected = operator.focused_trace_payload(report, requirement_id="REQ-004", package_id="core")
        self.assertEqual([case["package_id"] for case in manually_selected["review_cases"]], ["core"])
        self.assertEqual([item["id"] for item in manually_selected["requirements"]], ["REQ-004"])
        manual_case = manually_selected["review_cases"][0]
        self.assertEqual(manual_case["source_requirement_ids"], ["REQ-001", "REQ-002"])
        self.assertEqual(manual_case["requested_requirement_scope"], "not_declared")
        self.assertEqual(len(manual_case["source_to_projection_review"]), 1)
        manual_evidence = manual_case["source_to_projection_review"][0]
        self.assertEqual(manual_evidence["requirement_id"], "REQ-004")
        self.assertEqual(manual_evidence["scope_review_basis"], "manual_investigation_only")
        self.assertEqual(
            manual_evidence["approved_statement"],
            "A scope without an explicit hint must remain unresolved for review.",
        )
        self.assertEqual(manual_evidence["source_evidence"][0]["id"], "SRC-001")
        self.assertEqual(manual_evidence["content_location_status"], "UNMAPPED")
        self.assertEqual(manual_evidence["canonical_claim_locations"], [])
        self.assertFalse(manual_evidence["semantic_verified"])
        self.assertFalse(manually_selected["semantic_verified"])

        # Even an explicit hint to a different/nonexistent package is not
        # silently reinterpreted as applicability to the manually chosen one.
        mismatched = operator.focused_trace_payload(
            report, requirement_id="REQ-003", package_id="core"
        )
        mismatched_case = mismatched["review_cases"][0]
        self.assertEqual(mismatched_case["requested_requirement_scope"], "not_declared")
        self.assertEqual(mismatched_case["source_requirement_ids"], ["REQ-001", "REQ-002"])
        self.assertEqual(
            mismatched_case["source_to_projection_review"][0]["scope_review_basis"],
            "manual_investigation_only",
        )
        self.assertEqual(
            mismatched["source_scope_review"]["unknown_package_refs"], ["missing"]
        )
        self.assertFalse(mismatched["semantic_verified"])

        # Every focused result must retain identical global errors, scope and selected evidence.
        for requirement_id, package_id in (
            (None, "core"), ("REQ-001", None), ("REQ-002", None), ("REQ-003", None),
            ("REQ-004", None), ("REQ-004", "core"), ("REQ-003", "core"),
        ):
            with self.subTest(requirement_id=requirement_id, package_id=package_id):
                selectors = {"requirement_id": requirement_id, "package_id": package_id}
                expected = operator.focused_trace_payload(report, **selectors)
                actual = operator.focused_trace_payload(assess(project, **selectors), **selectors)
                self.assertEqual(actual, expected)

        with patch.object(
            traceability, "_retained_source_excerpt", wraps=traceability._retained_source_excerpt
        ) as excerpt:
            limited = assess(project, requirement_id="REQ-004")
        excerpt.assert_called_once()
        self.assertEqual(limited["total_requirements"], 4)
        self.assertEqual(limited["review_cases"], [])
        self.assertEqual(limited["issues"], report["issues"])

    def test_focused_trace_preserves_unselected_package_scope_and_marker_errors(self) -> None:
        project = self.make_project()
        data = json.loads((project / "work/render-data.json").read_text(encoding="utf-8"))
        # Trace compares actual projected fields, not schema or semantic validity.
        data["packages"].append({**data["packages"][0], "id": "other"})
        write_render_data(project, data)
        register = project / "state/requirement-register.yaml"
        register.write_text(
            register.read_text(encoding="utf-8")
            + "  - id: REQ-002\n"
            + "    area: gameplay\n"
            + "    statement: Preserve the other package rule.\n"
            + "    provenance: [SRC-001]\n"
            + "    affects: package:other\n",
            encoding="utf-8",
        )
        intake = project / "state/intake-state.yaml"
        intake.write_text(
            f"status: ready_for_prd\npreview_approved: true\n"
            f"approved_requirement_sha256: {hashlib.sha256(register.read_bytes()).hexdigest()}\n"
            f"approved_source_inventory_sha256: {hashlib.sha256((project / 'state/source-inventory.yaml').read_bytes()).hexdigest()}\n",
            encoding="utf-8",
        )
        self.update_content(
            project,
            MARKED_CONTENT + "\n<!-- PRD-TRACE: REQ-002 -->\nPreserve the other rule.\n"
            + "\n<!-- PRD-TRACE: REQ-999 -->\nUnregistered rule.\n",
        )
        full = assess(project)
        with patch.object(traceability, "_claim_span", wraps=traceability._claim_span) as span:
            limited = assess(project, package_id="other")
        span.assert_called_once()
        self.assertEqual(limited["mapped_count"], 2)
        self.assertEqual(limited["status"], "invalid")
        self.assertEqual(limited["source_scope_review"]["unknown_package_refs"], [])
        self.assertEqual([case["package_id"] for case in limited["review_cases"]], ["other"])
        self.assertEqual(
            operator.focused_trace_payload(limited, requirement_id=None, package_id="other"),
            operator.focused_trace_payload(full, requirement_id=None, package_id="other"),
        )

    def test_source_scope_cannot_use_stale_projection_as_owner_evidence(self) -> None:
        project = self.make_project()
        (project / "work" / "content.md").write_text("# Changed after approval\n", encoding="utf-8")
        report = assess(project)
        self.assertEqual(report["review_cases"], [])
        self.assertEqual(report["source_scope_review"]["status"], "unavailable")
        self.assertFalse(report["source_scope_review"]["semantic_verified"])
        selected = operator.focused_trace_payload(report, requirement_id="REQ-001", package_id=None)
        self.assertEqual(selected["review_cases"], [])
        self.assertEqual(selected["review_approval_binding"], "current")
        self.assertEqual(selected["review_projection_binding"], "stale")
        stale_package = operator.focused_trace_payload(report, requirement_id=None, package_id="core")
        self.assertEqual(stale_package["review_cases"], [])
        self.assertEqual(stale_package["requirements"], [])
        self.assertEqual(stale_package["review_projection_binding"], "stale")

    def test_operator_trace_reports_unreviewed_without_claiming_success(self) -> None:
        project = self.make_project()
        command = subprocess.run(
            [sys.executable, str(OPERATOR), "trace", str(project)],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(command.returncode, 1, command.stderr)
        payload = json.loads(command.stdout)
        self.assertEqual(payload["status"], "unreviewed")
        self.assertFalse(payload["semantic_verified"])

        self.update_content(project, MARKED_CONTENT)
        command = subprocess.run(
            [sys.executable, str(OPERATOR), "trace", str(project)],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(command.returncode, 0, command.stderr)
        self.assertEqual(json.loads(command.stdout)["status"], "mapped_unverified")


if __name__ == "__main__":
    unittest.main()
