"""Seal-order and tampering contracts; no key or model-quality scoring."""
from __future__ import annotations

import json
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from unittest.mock import patch
import sys
import tempfile
import unittest
from pathlib import Path

import tools.semantic_calibration as calibration

from tools.semantic_calibration import (
    CalibrationError, inspect, inspect_role_pair, seal_producer, seal_review,
)


class SemanticCalibrationReceipts(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base = Path(self.temp.name)
        self.input = self.base / "source.txt"
        self.output = self.base / "producer-output.txt"
        self.review = self.base / "initial-independent-review.txt"
        self.receipt = self.base / "crossroads-campus-seal"
        self.input.write_text("Synthetic brief.\n", encoding="utf-8")
        self.output.write_text("Unedited production result.\n", encoding="utf-8")
        self.review.write_text("Reviewer findings from source and sealed output.\n", encoding="utf-8")

    def seal(self) -> dict:
        return seal_producer(
            self.receipt, scenario_name="Crossroads Campus", repo_sha="a" * 40,
            input_path=self.input, output_path=self.output,
            producer="producer-session", model="synthetic-producer",
        )

    def test_order_and_proof_limits(self) -> None:
        with self.assertRaises(CalibrationError):
            seal_review(self.receipt, reviewer="independent-reviewer", review_path=self.review)
        self.seal()
        first = inspect(self.receipt)
        self.assertFalse(first["key_comparison_permitted_by_protocol"])
        self.assertFalse(first["blind_conditions_authenticated"])
        seal_review(self.receipt, reviewer="independent-reviewer", review_path=self.review)
        final = inspect(self.receipt)
        self.assertTrue(final["key_comparison_permitted_by_protocol"])
        self.assertFalse(final["independent_reviewer_identity_authenticated"])
        self.assertFalse(final["semantic_quality_verified"])

    def test_producer_changes_are_rejected(self) -> None:
        self.seal()
        self.output.write_text("Changed after seal.\n", encoding="utf-8")
        with self.assertRaisesRegex(CalibrationError, "changed since sealing"):
            seal_review(self.receipt, reviewer="reviewer", review_path=self.review)
        with self.assertRaisesRegex(CalibrationError, "changed since sealing"):
            inspect(self.receipt)

    def test_reviewer_changes_are_rejected(self) -> None:
        self.seal()
        seal_review(self.receipt, reviewer="reviewer", review_path=self.review)
        self.review.write_text("Changed review after seal.\n", encoding="utf-8")
        with self.assertRaisesRegex(CalibrationError, "changed since sealing"):
            inspect(self.receipt)

    def test_identity_and_reuse_rejected(self) -> None:
        self.seal()
        with self.assertRaises(CalibrationError):
            self.seal()
        with self.assertRaises(CalibrationError):
            seal_review(self.receipt, reviewer="producer-session", review_path=self.review)
        seal_review(self.receipt, reviewer="reviewer", review_path=self.review)
        with self.assertRaises(CalibrationError):
            seal_review(self.receipt, reviewer="second-reviewer", review_path=self.review)

    def role_receipts(self) -> tuple[Path, Path, Path, Path]:
        builder = self.base / "builder-seal"
        developer = self.base / "developer-seal"
        for folder in (builder, developer):
            seal_producer(
                folder, scenario_name="Crossroads Campus", repo_sha="a" * 40,
                input_path=self.input, output_path=self.output,
                producer="producer-session", model="synthetic-producer",
            )
        builder_note = self.base / "builder-note.txt"
        developer_note = self.base / "developer-note.txt"
        builder_note.write_text("Builder observation.\n", encoding="utf-8")
        developer_note.write_text("Developer observation.\n", encoding="utf-8")
        return builder, developer, builder_note, developer_note

    def test_role_pair_requires_two_sealed_notes_of_one_output(self) -> None:
        b, d, bn, dn = self.role_receipts()
        with self.assertRaisesRegex(CalibrationError, "not sealed"):
            inspect_role_pair(b, d)
        seal_review(b, reviewer="builder-reviewer", review_path=bn)
        seal_review(d, reviewer="developer-reviewer", review_path=dn)
        result = inspect_role_pair(b, d)
        self.assertTrue(result["same_input_and_output"])
        self.assertTrue(result["sealed_bytes_verified"])
        self.assertFalse(result["semantic_quality_verified"])
        self.assertFalse(result["independence_authenticated"])

    def test_role_pair_detects_changed_sealed_review(self) -> None:
        b, d, bn, dn = self.role_receipts()
        seal_review(b, reviewer="builder-reviewer", review_path=bn)
        seal_review(d, reviewer="developer-reviewer", review_path=dn)
        dn.write_text("Tampered with after review.\n", encoding="utf-8")
        with self.assertRaisesRegex(CalibrationError, "changed since sealing"):
            inspect_role_pair(b, d)

    def test_role_pair_rejects_changed_producer_between_reviewers(self) -> None:
        b, d, bn, dn = self.role_receipts()
        other_output = self.base / "other-output.txt"
        other_output.write_text("Different source-derived design.\n", encoding="utf-8")
        extra = self.base / "other-developer-seal"
        seal_producer(
            extra, scenario_name="Crossroads Campus", repo_sha="a" * 40,
            input_path=self.input, output_path=other_output,
            producer="producer-session", model="synthetic-producer",
        )
        seal_review(b, reviewer="builder-reviewer", review_path=bn)
        seal_review(extra, reviewer="developer-reviewer", review_path=dn)
        with self.assertRaisesRegex(CalibrationError, "share exact input and producer output"):
            inspect_role_pair(b, extra)

    def test_role_pair_rejects_same_declared_reviewer(self) -> None:
        b, d, bn, dn = self.role_receipts()
        seal_review(b, reviewer="same-reviewer", review_path=bn)
        seal_review(d, reviewer="same-reviewer", review_path=dn)
        with self.assertRaisesRegex(CalibrationError, "distinct"):
            inspect_role_pair(b, d)
        with self.assertRaisesRegex(CalibrationError, "distinct receipt"):
            inspect_role_pair(b, b)

    def test_role_pair_cli_reports_integrity_not_quality(self) -> None:
        b, d, bn, dn = self.role_receipts()
        seal_review(b, reviewer="builder-reviewer", review_path=bn)
        seal_review(d, reviewer="developer-reviewer", review_path=dn)
        cli = Path(__file__).resolve().parents[1] / "tools" / "semantic_calibration.py"
        completed = subprocess.run(
            [
                sys.executable, str(cli), "inspect-role-pair",
                "--builder-receipt-dir", str(b), "--developer-receipt-dir", str(d),
            ],
            capture_output=True, text=True, check=False,
        )
        self.assertEqual(completed.returncode, 0, completed.stderr or completed.stdout)
        result = json.loads(completed.stdout)
        self.assertEqual(result["status"], "role_reviews_sealed_unverified")
        self.assertFalse(result["minecraft_runtime_verified"])

    def test_strict_reference_brief_accepts_exact_source_bytes(self) -> None:
        from tools.semantic_calibration import REFERENCE_BRIEF_PATH

        released = self.base / "released-crossroads-campus.md"
        released.write_bytes(REFERENCE_BRIEF_PATH.read_bytes())
        receipt = seal_producer(
            self.receipt, scenario_name="Crossroads Campus", repo_sha="a" * 40,
            input_path=released, output_path=self.output,
            producer="producer-session", model="synthetic-producer",
            strict_reference_brief=True,
        )
        self.assertTrue(receipt["reference_brief_matched_at_seal"])
        verified = inspect(self.receipt)
        self.assertTrue(verified["reference_brief_matched_at_seal"])
        self.assertFalse(verified["reference_brief_revision_authenticated"])

    def test_strict_reference_brief_rejects_contaminated_input(self) -> None:
        from tools.semantic_calibration import REFERENCE_BRIEF_PATH

        first = REFERENCE_BRIEF_PATH.read_text(
            encoding="utf-8"
        )
        leaked = self.base / "contaminated-reference-brief.md"
        leaked.write_text(
            first + "\nLater approved change: relay timer is seven minutes.\n",
            encoding="utf-8",
        )
        with self.assertRaisesRegex(CalibrationError, "canonical reference brief"):
            seal_producer(
                self.receipt, scenario_name="Crossroads Campus", repo_sha="a" * 40,
                input_path=leaked, output_path=self.output,
                producer="producer-session", model="synthetic-producer",
                strict_reference_brief=True,
            )
        self.assertFalse(self.receipt.exists())

    def test_reference_map_exercises_multiple_systems_without_future_revision(self) -> None:
        from tools.semantic_calibration import REFERENCE_BRIEF_PATH

        files = sorted(path.name for path in REFERENCE_BRIEF_PATH.parent.glob("*.md"))
        self.assertEqual(files, ["multi-system-map.md"])
        first = REFERENCE_BRIEF_PATH.read_text(
            encoding="utf-8"
        )
        for anchor in (
            "SRC-U101", "SRC-U103", "SRC-U105",
            "SRC-U108", "SRC-U110", "SRC-U111",
        ):
            self.assertIn(anchor, first)
        self.assertIn("Signal Trial", first)
        self.assertIn("Relay Round", first)
        self.assertIn("Guided Lab", first)
        self.assertIn("SRC-U111 — Material decision not yet approved", first)
        self.assertIn("it is **undecided** whether", first)
        self.assertNotIn(
            "Reset clears that cohort's own previously recorded completion flag",
            first,
        )
        # The future optional seven-minute update belongs to the hidden key,
        # never to the first-turn producer input or operator protocol.
        self.assertNotIn("seven minutes", first.casefold())
        protocol = (
            REFERENCE_BRIEF_PATH.parent.parent / "design-evaluation-briefs.md"
        ).read_text(encoding="utf-8")
        self.assertIn("PRD Design Quality Benchmark", protocol)
        self.assertNotIn("change the approved round countdown from six minutes", protocol)
        self.assertNotIn(
            "Reset clears that cohort's own previously recorded completion flag",
            protocol,
        )

    def test_reference_approval_is_hidden_from_first_turn(self) -> None:
        from tools.semantic_calibration import REFERENCE_BRIEF_PATH

        first = REFERENCE_BRIEF_PATH.read_text(encoding="utf-8")
        reference = (
            REFERENCE_BRIEF_PATH.parent.parent / "design-evaluation-key.md"
        ).read_text(encoding="utf-8")
        self.assertIn("SRC-U111", first)
        self.assertIn("SRC-U111", reference)
        self.assertIn("## Staged synthetic owner approval", reference)
        self.assertIn(
            "After the first producer output and independent first-pass review are sealed",
            reference,
        )
        # The reviewer-only approval is wrapped across Markdown lines.
        chosen_policy_prefix = "Reset clears that cohort's own previously"
        self.assertNotIn(chosen_policy_prefix, first)
        self.assertIn(chosen_policy_prefix, reference)
        self.assertIn("recorded completion flag and resets its progress", reference)

    def test_one_benchmark_accepts_other_authorized_scenarios(self) -> None:
        alternate = self.base / "custom-survival-map.md"
        alternate.write_text(
            "Design a single-player survival map without timers, scores or Voice.\n",
            encoding="utf-8",
        )
        receipt = seal_producer(
            self.receipt, scenario_name="Survival Workshop", repo_sha="a" * 40,
            input_path=alternate, output_path=self.output,
            producer="producer-session", model="synthetic-producer",
        )
        self.assertEqual(receipt["benchmark_id"], "PRD-DESIGN-QUALITY")
        self.assertEqual(receipt["scenario_name"], "Survival Workshop")
        self.assertFalse(receipt["reference_brief_matched_at_seal"])
        summary = inspect(self.receipt)
        self.assertEqual(summary["benchmark_id"], "PRD-DESIGN-QUALITY")
        self.assertEqual(summary["scenario_name"], "Survival Workshop")
        self.assertFalse(summary["semantic_quality_verified"])

        # Strict fixture matching is intentionally NOT suitable for a
        # different scenario, even with the single benchmark identity.
        strict_dir = self.base / "strict-other-scenario"
        with self.assertRaisesRegex(CalibrationError, "canonical reference brief"):
            seal_producer(
                strict_dir, scenario_name="Crossroads Campus", repo_sha="a" * 40,
                input_path=alternate, output_path=self.output,
                producer="producer-session", model="synthetic-producer",
                strict_reference_brief=True,
            )
        self.assertFalse(strict_dir.exists())

    def test_rejects_invalid_scenario_names_before_creating_receipt(self) -> None:
        for name in ("", "  ", "Map\nName", "M" * 121):
            with self.subTest(name=name), self.assertRaisesRegex(
                CalibrationError, "scenario_name"
            ):
                seal_producer(
                    self.receipt, scenario_name=name, repo_sha="a" * 40,
                    input_path=self.input, output_path=self.output,
                    producer="producer-session", model="synthetic-producer",
                )
        self.assertFalse(self.receipt.exists())

    def test_role_pair_rejects_mismatched_scenario_names(self) -> None:
        b, d, bn, dn = self.role_receipts()
        path = d / "calibration-receipt.json"
        payload = json.loads(path.read_text(encoding="utf-8"))
        payload["scenario_name"] = "Different Map"
        path.write_text(json.dumps(payload), encoding="utf-8")
        seal_review(b, reviewer="builder-reviewer", review_path=bn)
        seal_review(d, reviewer="developer-reviewer", review_path=dn)
        with self.assertRaisesRegex(CalibrationError, "different benchmark/scenario"):
            inspect_role_pair(b, d)

    def test_inspect_keeps_old_receipt_identity_distinct(self) -> None:
        self.seal()
        path = self.receipt / "calibration-receipt.json"
        payload = json.loads(path.read_text(encoding="utf-8"))
        payload["case"] = "UNIVERSAL-01"  # Historical receipt, not an active benchmark
        payload.pop("benchmark_id")
        payload.pop("scenario_name")
        payload.pop("reference_brief_matched_at_seal")
        payload["stage_input_matched_local_fixture_at_seal"] = True
        path.write_text(json.dumps(payload), encoding="utf-8")
        result = inspect(self.receipt)
        self.assertEqual(result["benchmark_id"], "UNIVERSAL-01")
        self.assertIsNone(result["scenario_name"])
        self.assertFalse(result["reference_brief_matched_at_seal"])
        self.assertTrue(result["historical_fixture_matched_at_seal"])
        self.assertFalse(result["semantic_quality_verified"])


    def test_unrecognized_historical_identity_rejected(self) -> None:
        self.seal()
        path = self.receipt / "calibration-receipt.json"
        payload = json.loads(path.read_text(encoding="utf-8"))
        payload.pop("benchmark_id")
        payload.pop("scenario_name")
        for invalid in ("FAKE-LEGACY-ID", "", {"unexpected": "value"}, ["SOLO-01"]):
            with self.subTest(identity=invalid):
                payload["case"] = invalid
                path.write_text(json.dumps(payload), encoding="utf-8")
                with self.assertRaisesRegex(CalibrationError, "unsupported historical case"):
                    inspect(self.receipt)


    def hard_link(self, origin: Path, alias: Path) -> None:
        try:
            os.link(origin, alias)
        except (OSError, NotImplementedError) as exc:
            self.skipTest(f"Hard links unavailable in this environment: {exc}")

    def test_rejects_input_and_output_as_hard_links(self) -> None:
        alias = self.base / "producer-alias.txt"
        self.hard_link(self.input, alias)
        with self.assertRaisesRegex(CalibrationError, "distinct physical"):
            seal_producer(
                self.receipt, scenario_name="Alias Evidence",
                repo_sha="a" * 40, input_path=self.input, output_path=alias,
                producer="producer-session", model="synthetic-producer",
            )
        self.assertFalse(self.receipt.exists())

    def test_rejects_review_as_hard_link_to_source(self) -> None:
        self.seal()
        alias = self.base / "review-alias.txt"
        self.hard_link(self.input, alias)
        with self.assertRaisesRegex(CalibrationError, "distinct physical"):
            seal_review(self.receipt, reviewer="independent-reviewer", review_path=alias)
        self.assertEqual(inspect(self.receipt)["stage"], "producer_sealed")

    def test_detects_hard_link_substitution_after_producer_seal(self) -> None:
        # Same content and hash, but two paths now refer to one physical file.
        self.output.write_bytes(self.input.read_bytes())
        self.seal()
        self.output.unlink()
        self.hard_link(self.input, self.output)
        with self.assertRaisesRegex(CalibrationError, "distinct physical"):
            inspect(self.receipt)

    def test_detects_hard_link_substitution_after_review_seal(self) -> None:
        self.review.write_bytes(self.input.read_bytes())
        self.seal()
        seal_review(self.receipt, reviewer="independent-reviewer", review_path=self.review)
        self.review.unlink()
        self.hard_link(self.input, self.review)
        with self.assertRaisesRegex(CalibrationError, "distinct physical"):
            inspect(self.receipt)

    def test_rejects_hard_linked_builder_and_developer_review_notes(self) -> None:
        builder, developer, builder_note, developer_note = self.role_receipts()
        developer_note.unlink()
        self.hard_link(builder_note, developer_note)
        seal_review(builder, reviewer="builder-reviewer", review_path=builder_note)
        seal_review(developer, reviewer="developer-reviewer", review_path=developer_note)
        with self.assertRaisesRegex(CalibrationError, "distinct physical"):
            inspect_role_pair(builder, developer)

    def test_concurrent_first_review_can_only_be_sealed_once(self) -> None:
        self.seal()
        another_review = self.base / "another-review.txt"
        another_review.write_text("Other note.\n", encoding="utf-8")
        loaded = Event()
        proceed = Event()
        original_load = calibration._load

        def paused_load(folder: Path) -> dict:
            record = original_load(folder)
            loaded.set()
            if not proceed.wait(timeout=5):
                raise AssertionError("review write did not resume")
            return record

        def writer(label: str, note: Path) -> tuple[str, str]:
            try:
                seal_review(self.receipt, reviewer=label, review_path=note)
                return "sealed", label
            except CalibrationError as exc:
                return "rejected", str(exc)

        with patch.object(calibration, "_load", side_effect=paused_load):
            with ThreadPoolExecutor(max_workers=2) as pool:
                first = pool.submit(writer, "reviewer-one", self.review)
                self.assertTrue(loaded.wait(timeout=5))
                competing = pool.submit(writer, "reviewer-two", another_review)
                rejected = competing.result(timeout=5)
                proceed.set()
                accepted = first.result(timeout=5)

        self.assertEqual(accepted[0], "sealed")
        self.assertEqual(rejected[0], "rejected")
        self.assertIn("already reserved", rejected[1])
        self.assertEqual(inspect(self.receipt)["stage"], "review_sealed")
        self.assertFalse((self.receipt / ".review-seal.lock").exists())

    def test_failed_review_releases_exclusive_reservation(self) -> None:
        self.seal()
        with self.assertRaisesRegex(CalibrationError, "differ"):
            seal_review(
                self.receipt, reviewer="producer-session", review_path=self.review
            )
        self.assertFalse((self.receipt / ".review-seal.lock").exists())
        response = seal_review(
            self.receipt, reviewer="reviewer-one", review_path=self.review
        )
        self.assertEqual(response["stage"], "review_sealed")

    def test_leftover_reservation_fails_closed(self) -> None:
        self.seal()
        lock = self.receipt / ".review-seal.lock"
        lock.write_text("Simulated interrupted review process", encoding="utf-8")
        with self.assertRaisesRegex(CalibrationError, "already reserved"):
            seal_review(
                self.receipt, reviewer="reviewer-one", review_path=self.review
            )
        self.assertTrue(lock.exists())
        self.assertEqual(calibration._load(self.receipt)["stage"], "producer_sealed")
        lock.unlink()  # test-only cleanup; never automatic stale-lock recovery

    def test_cli_requires_scenario_name_and_seals_one_benchmark(self) -> None:
        cli = Path(__file__).resolve().parents[1] / "tools" / "semantic_calibration.py"
        command = [
            sys.executable, str(cli), "seal-producer",
            "--receipt-dir", str(self.receipt),
            "--repo-sha", "a" * 40,
            "--input", str(self.input),
            "--output", str(self.output),
            "--producer", "producer-session",
            "--model", "test-model",
        ]
        missing = subprocess.run(command, capture_output=True, text=True, check=False)
        self.assertNotEqual(missing.returncode, 0)
        self.assertFalse(self.receipt.exists())
        valid = subprocess.run(
            [*command, "--scenario-name", "Crossroads Campus"],
            capture_output=True, text=True, check=False,
        )
        self.assertEqual(valid.returncode, 0, valid.stderr or valid.stdout)
        payload = json.loads(valid.stdout)
        self.assertEqual(payload["benchmark_id"], "PRD-DESIGN-QUALITY")
        self.assertEqual(payload["scenario_name"], "Crossroads Campus")
        self.assertFalse(payload["semantic_quality_verified"])
        self.assertEqual(inspect(self.receipt)["benchmark_id"], "PRD-DESIGN-QUALITY")

    def test_invalid_or_internal_inputs_rejected(self) -> None:
        with self.assertRaises(CalibrationError):
            seal_producer(self.receipt, scenario_name="Crossroads Campus", repo_sha="not-a-commit",
                          input_path=self.input, output_path=self.output,
                          producer="producer", model="model")
        with self.assertRaises(CalibrationError):
            seal_producer(self.receipt, scenario_name="", repo_sha="a" * 40,
                          input_path=self.input, output_path=self.output,
                          producer="producer", model="model")


if __name__ == "__main__":
    unittest.main()
