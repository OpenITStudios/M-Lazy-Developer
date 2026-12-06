from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from tools.source_impact import SourceImpactError, source_graph, source_impact, source_mermaid, source_trace


class SourceImpactContracts(unittest.TestCase):
    def _root(self, folder: str) -> Path:
        root = Path(folder)
        files = {
            "tools/a.py": "from tools import b\n\ndef use():\n    return b.value\n",
            "tools/b.py": "from .c import value\n",
            "tools/c.py": "value = 1\n",
            "tests/__init__.py": "",
            "tests/test_a.py": "from tools.a import use\n",
            "tests/prd_fixture.py": "fixture = 1\n",
            "tests/test_fixture.py": "from prd_fixture import fixture\n",
            "kits/prd-creator/renderer/__init__.py": "",
            "kits/prd-creator/renderer/run.py": "from . import helper\nfrom shared import schema\n",
            "kits/prd-creator/renderer/helper.py": "pass\n",
            "kits/prd-creator/shared/__init__.py": "",
            "kits/prd-creator/shared/schema.py": "Schema = dict\n",
            "tools/unrelated.py": "# from tools import c\ns = 'from . import c'\n",
        }
        for path, content in files.items():
            target = root / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding="utf-8")
        return root

    def test_witnessed_imports_and_transitive_impact(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            paths, edges = source_graph(self._root(temp))
            trace = source_trace(paths, edges, "tests/test_a.py", "tools/c.py")
            self.assertEqual(trace["status"], "FOUND")
            self.assertEqual([(item["source"], item["target"]) for item in trace["witnesses"]], [
                ("tests/test_a.py", "tools/a.py"),
                ("tools/a.py", "tools/b.py"),
                ("tools/b.py", "tools/c.py"),
            ])
            self.assertEqual(trace["witnesses"][0]["line"], 1)
            self.assertIn("flowchart LR", source_mermaid(trace))
            impact = source_impact(paths, edges, "tools/c.py")
            self.assertEqual({entry["path"]: entry["hops"] for entry in impact["potential_dependents"]}, {
                "tools/b.py": 1, "tools/a.py": 2, "tests/test_a.py": 3,
            })
            self.assertEqual(impact["scope"], "STATIC_PYTHON_IMPORTS_ONLY")
            self.assertEqual(source_trace(paths, edges, "tools/unrelated.py", "tools/c.py")["status"], "NO_PATH")

    def test_kit_package_and_test_discovery_alias(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            paths, edges = source_graph(self._root(temp))
            kit_trace = source_trace(paths, edges, "kits/prd-creator/renderer/run.py", "kits/prd-creator/shared/schema.py")
            self.assertEqual(kit_trace["status"], "FOUND")
            self.assertTrue(any(edge["target"] == "kits/prd-creator/renderer/helper.py" for edge in edges))
            fixture_trace = source_trace(paths, edges, "tests/test_fixture.py", "tests/prd_fixture.py")
            self.assertEqual(fixture_trace["status"], "FOUND")

    def test_unknown_or_unsafe_paths_fail_closed(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            paths, edges = source_graph(self._root(temp))
            for value in ("../secret.py", "/etc/passwd", "tools/../tools/c.py", "tools\\c.py", "workspace/private.py"):
                with self.subTest(value=value), self.assertRaises(SourceImpactError):
                    source_impact(paths, edges, value)
            with self.assertRaises(SourceImpactError):
                source_mermaid(source_impact(paths, edges, "tools/c.py"))

    def test_never_inspects_workspace_or_symlink_sources(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = self._root(temp)
            (root / "workspace").mkdir()
            (root / "workspace" / "private.py").write_text("raise RuntimeError('SHOULD NOT LOAD')", encoding="utf-8")
            try:
                (root / "tools" / "shadow.py").symlink_to(root / "workspace" / "private.py")
            except (OSError, NotImplementedError):
                pass
            paths, _ = source_graph(root)
            self.assertNotIn("workspace/private.py", paths)
            self.assertNotIn("tools/shadow.py", paths)


if __name__ == "__main__":
    unittest.main()
