from __future__ import annotations

import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
KIT_ROOT = ROOT / "kits" / "prd-creator"
if str(KIT_ROOT) not in sys.path:
    sys.path.insert(0, str(KIT_ROOT))

from prd_fixture import asset_model_text, write_base_project  # noqa: E402
from renderer import delivery  # noqa: E402
from renderer import prd_render_engine as engine  # noqa: E402


class PrdDeliveryContracts(unittest.TestCase):
    def make_project(self, *, version: str = "1.2.0") -> Path:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        project = Path(temp.name) / "clockwork"
        (project / "work").mkdir(parents=True)
        (project / "work" / "content.md").write_text("# Canonical fixture\n", encoding="utf-8")
        (project / "work" / "render-data.json").write_text(
            json.dumps({"document": {"title": "The Clockwork Vault", "version": version}}, indent=2) + "\n",
            encoding="utf-8",
        )
        return project

    @staticmethod
    def fake_html_renderer(template: Path | None, render_data: Path, output: Path) -> None:
        del template, render_data
        output.write_text("<!doctype html><title>Clockwork</title>\n", encoding="utf-8")

    def test_build_delivery_writes_only_versioned_html(self) -> None:
        project = self.make_project()
        outputs = delivery.build_delivery(project, html_renderer=self.fake_html_renderer)
        target = project / "output" / "v1.2.0" / "prd.html"
        self.assertEqual(outputs, {"prd": target})
        self.assertEqual([path for path in (project / "output").rglob("*") if path.is_file()], [target])

    def test_default_build_reuses_exact_projection_with_and_without_assets(self) -> None:
        for with_assets in (False, True):
            with self.subTest(with_assets=with_assets), tempfile.TemporaryDirectory() as tmp:
                project = Path(tmp).resolve()
                write_base_project(project)
                projection = project / "work" / "render-data.json"
                digest = hashlib.sha256(projection.read_bytes()).hexdigest()
                if with_assets:
                    (project / "work" / "asset-requirements.md").write_text(
                        asset_model_text(), encoding="utf-8"
                    )
                reads: list[Path] = []
                original_open = Path.open

                def track_open(path: Path, *args, **kwargs):
                    if path == projection:
                        reads.append(path)
                    return original_open(path, *args, **kwargs)

                with (
                    mock.patch.object(Path, "open", track_open),
                    mock.patch.object(engine, "validated_render_data", wraps=engine.validated_render_data) as validate,
                ):
                    output = delivery.build_delivery(project)["prd"]

                self.assertEqual(reads, [projection])
                validate.assert_called_once()
                html = output.read_text(encoding="utf-8")
                self.assertIn(f'<meta content="{digest}" name="render-data-sha256"/>', html)
                self.assertEqual("AST-CORE-CONSOLE" in html, with_assets)

    def test_identical_html_skips_replacement(self) -> None:
        project = self.make_project()
        target = delivery.build_delivery(project, html_renderer=self.fake_html_renderer)["prd"]
        before = target.stat().st_mtime_ns
        with mock.patch.object(delivery.os, "replace") as replace:
            self.assertEqual(delivery.build_delivery(project, html_renderer=self.fake_html_renderer), {"prd": target})
            replace.assert_not_called()
        self.assertEqual(target.stat().st_mtime_ns, before)

    def test_rebuild_does_not_delete_old_or_unrelated_files(self) -> None:
        project = self.make_project()
        old = self.seed_old_delivery(project)
        result = delivery.build_delivery(project, html_renderer=self.fake_html_renderer)
        self.assertEqual(set(result), {"prd"})
        for path, value in old.items():
            if path != result["prd"]:
                self.assertEqual(path.read_text(encoding="utf-8"), value)
        self.assertNotEqual(result["prd"].read_text(encoding="utf-8"), old[result["prd"]])

    def test_delivery_requires_semantic_document_version(self) -> None:
        project = self.make_project(version="Final Review")
        with self.assertRaisesRegex(ValueError, "X.Y.Z"):
            delivery.build_delivery(project, html_renderer=self.fake_html_renderer)

    def test_missing_canonical_content_does_not_publish(self) -> None:
        project = self.make_project()
        (project / "work" / "content.md").unlink()
        with self.assertRaisesRegex(ValueError, "missing canonical PRD content"):
            delivery.build_delivery(project, html_renderer=self.fake_html_renderer)
        self.assertFalse((project / "output").exists())

    def test_failed_generation_preserves_last_delivery(self) -> None:
        project = self.make_project()
        old = self.seed_old_delivery(project)

        def failing_renderer(template: Path | None, render_data: Path, output: Path) -> None:
            del template, render_data
            output.write_text("NEW BUT INCOMPLETE HTML\n", encoding="utf-8")
            raise ValueError("synthetic render failure")

        with self.assertRaisesRegex(ValueError, "synthetic render failure"):
            delivery.build_delivery(project, html_renderer=failing_renderer)
        self.assert_old_delivery(old)

    def test_empty_staging_cannot_replace_previous_html(self) -> None:
        project = self.make_project()
        old = self.seed_old_delivery(project)

        def empty_renderer(template: Path | None, render_data: Path, output: Path) -> None:
            del template, render_data
            output.touch()

        with self.assertRaisesRegex(ValueError, "staged HTML is incomplete"):
            delivery.build_delivery(project, html_renderer=empty_renderer)
        self.assert_old_delivery(old)

    def test_publish_failure_preserves_existing_html(self) -> None:
        project = self.make_project()
        old = self.seed_old_delivery(project)
        with mock.patch.object(delivery.os, "replace", side_effect=OSError("synthetic publish failure")):
            with self.assertRaisesRegex(OSError, "synthetic publish failure"):
                delivery.build_delivery(project, html_renderer=self.fake_html_renderer)
        self.assert_old_delivery(old)

    def test_readback_mismatch_rejects_false_success(self) -> None:
        project = self.make_project()
        old = self.seed_old_delivery(project)
        with mock.patch.object(delivery.os, "replace", return_value=None):
            with self.assertRaisesRegex(ValueError, "output readback differs"):
                delivery.build_delivery(project, html_renderer=self.fake_html_renderer)
        self.assert_old_delivery(old)

    @staticmethod
    def seed_old_delivery(project: Path) -> dict[Path, str]:
        version_dir = project / "output" / "v1.2.0"
        version_dir.mkdir(parents=True, exist_ok=True)
        previous = project / "output" / "v1.1.0"
        previous.mkdir()
        old = {
            project / "output" / "README.md": "OLD README\n",
            version_dir / "prd.html": "OLD HTML\n",
            version_dir / "context.md": "OLD CONTEXT\n",
            version_dir / "index.json": "OLD INDEX\n",
            previous / "prd.html": "OLDER ACCEPTED HTML\n",
        }
        for path, value in old.items():
            path.write_text(value, encoding="utf-8")
        return old

    def assert_old_delivery(self, old: dict[Path, str]) -> None:
        for path, value in old.items():
            self.assertEqual(path.read_text(encoding="utf-8"), value)


if __name__ == "__main__":
    unittest.main()
