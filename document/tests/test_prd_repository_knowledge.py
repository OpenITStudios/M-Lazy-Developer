from __future__ import annotations

import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

from tools import repository_knowledge
from tools.repository_knowledge import (
    dependent_documents,
    load_catalog,
    route_index,
    search_documents,
    trace_documents,
    trace_mermaid,
    validate_repository_docs,
)


def doc(resource: str, domain: str, role: str, text: str) -> str:
    return (
        "---\n"
        f"id: {resource}\n"
        "class: DOCUMENT\n"
        f"domain: {domain}\n"
        f"role: {role}\n"
        "authority: CANONICAL\n"
        "lifecycle: ACTIVE\n"
        "---\n\n" + text
    )


class RepositoryKnowledgeContracts(unittest.TestCase):
    def _root(self, directory: str) -> Path:
        root = Path(directory)
        files = {
            "docs/README.md": doc(
                "document.docs.game-design-router",
                "docs",
                "ROUTER",
                "# Docs\n[Foundation](foundation/README.md)\n",
            ),
            "docs/foundation/README.md": doc(
                "document.foundation.router",
                "foundation",
                "ROUTER",
                "# Foundation\n[PRD](prd.md)\n",
            ),
            "docs/foundation/prd.md": doc(
                "document.foundation.prd",
                "foundation",
                "CONTRACT",
                "# PRD\nApproved requirements drive production.\n",
            ),
        }
        for path, content in files.items():
            target = root / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content, encoding="utf-8")
        return root

    def test_registered_routes_are_reachable(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            self.assertEqual(validate_repository_docs(root), [])
            catalog = load_catalog(root)
            edges, routes = route_index(catalog, root)
            self.assertEqual(len(edges), 3)
            self.assertEqual(routes["document.foundation.prd"][-1], "document.foundation.prd")
            self.assertEqual(search_documents("approved requirements", root)[0]["path"], "docs/foundation/prd.md")

    def test_duplicate_ids_fail_closed(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            (root / "docs/foundation/copy.md").write_text(
                doc("document.foundation.prd", "foundation", "CONTRACT", "# Another PRD"),
                encoding="utf-8",
            )
            self.assertIn("duplicate document identity", " ".join(validate_repository_docs(root)))

    def test_unrouted_canonical_is_not_accepted(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            (root / "docs/foundation/unused.md").write_text(
                doc("document.foundation.unused", "foundation", "CONTRACT", "# Hidden"),
                encoding="utf-8",
            )
            self.assertIn("unreachable canonical document", " ".join(validate_repository_docs(root)))

    def test_historical_documents_are_opt_in(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            old = root / "docs/knowledge/reviews/history/previous.md"
            old.parent.mkdir(parents=True, exist_ok=True)
            old.write_text("# Frozen history\n", encoding="utf-8")
            self.assertEqual(validate_repository_docs(root), [])
            self.assertEqual(len(load_catalog(root)), 3)
            history = load_catalog(root, include_history=True)
            self.assertTrue(any(d.authority == "HISTORICAL" for d in history.values()))

    def test_missing_frontmatter_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            (root / "docs/foundation/prd.md").write_text("# No metadata", encoding="utf-8")
            self.assertIn("missing six-field metadata", " ".join(validate_repository_docs(root)))

    def test_nonprose_links_cannot_make_unrouted_document_reachable(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            unused = root / "docs/foundation/unused.md"
            unused.write_text(doc("document.foundation.unused", "foundation", "CONTRACT", "# Unused"), encoding="utf-8")
            foundation = root / "docs/foundation/README.md"
            foundation.write_text(
                foundation.read_text(encoding="utf-8") +
                f"\n{chr(96) * 3}\n[In fence](unused.md)\n{chr(96) * 3}\n" +
                "<!-- [In comment](unused.md) -->\n" +
                f"{chr(96)}[In inline](unused.md){chr(96)}\n" +
                "    [Indented](unused.md)\n" +
                "![Image](unused.md)\n" +
                "[[unused]]\n",
                encoding="utf-8",
            )
            issues = validate_repository_docs(root)
            self.assertTrue(any("unreachable canonical document" in issue for issue in issues))
            trace = trace_documents(load_catalog(root), "document.docs.game-design-router", "document.foundation.unused", root)
            self.assertEqual(trace["status"], "NO_PATH")
            self.assertIn("NO_PATH", trace_mermaid(trace))

    def test_dangling_explicit_wikilink_fails_validation(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            foundation = root / "docs/foundation/README.md"
            foundation.write_text(
                foundation.read_text(encoding="utf-8") + "\n[[docs/foundation/missing.md|Broken]]\n",
                encoding="utf-8",
            )
            issues = validate_repository_docs(root)
            self.assertTrue(any("broken explicit document wikilink" in issue for issue in issues))

    def test_explicit_wikilink_has_witness_and_reverse_document_dependents(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            guide = root / "docs/knowledge/guide.md"
            guide.parent.mkdir(parents=True)
            guide.write_text(doc("document.knowledge.guide", "knowledge", "GUIDE", "# Guide"), encoding="utf-8")
            foundation = root / "docs/foundation/README.md"
            foundation.write_text(
                foundation.read_text(encoding="utf-8") + "\n[[docs/knowledge/guide.md|Guide]]\n",
                encoding="utf-8",
            )
            self.assertEqual(validate_repository_docs(root), [])
            catalog = load_catalog(root)
            trace = trace_documents(catalog, "document.docs.game-design-router", "document.knowledge.guide", root)
            self.assertEqual(trace["status"], "FOUND")
            self.assertEqual(trace["witnesses"][-1]["syntax"], "OBSIDIAN_WIKILINK")
            self.assertEqual(trace["witnesses"][-1]["target"], "docs/knowledge/guide.md")
            self.assertGreater(trace["witnesses"][-1]["line"], 1)
            self.assertIn("flowchart LR", trace_mermaid(trace))
            impact = dependent_documents(catalog, "document.foundation.router", root)
            self.assertEqual(impact["scope"], "AUTHORED_DOC_LINKS_ONLY")
            self.assertIn(
                "document.docs.game-design-router",
                [item["id"] for item in impact["potential_document_dependents"]],
            )

    def test_cli_builds_catalog_and_routes_once_per_active_request(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            cases = [
                (["--query", "approved requirements"], "matches"),
                (["--id", "document.foundation.prd"], "route"),
                (["--trace", "document.docs.game-design-router", "document.foundation.prd"], "witnesses"),
                (["--dependents", "document.foundation.prd"], "potential_document_dependents"),
                (["--summary"], "validation"),
            ]
            for args, key in cases:
                with (
                    self.subTest(args=args),
                    patch.object(repository_knowledge, "ROOT", root),
                    patch("sys.argv", ["repository_knowledge.py", *args]),
                    patch.object(repository_knowledge, "load_catalog", wraps=load_catalog) as load,
                    patch.object(repository_knowledge, "route_index", wraps=route_index) as routes,
                    redirect_stdout(io.StringIO()) as output,
                ):
                    self.assertEqual(repository_knowledge.main(), 0)
                    self.assertEqual(load.call_count, 1)
                    self.assertEqual(routes.call_count, 1)
                    result = json.loads(output.getvalue())
                    self.assertIn(key, result)
                    if key == "validation":
                        self.assertEqual(result[key], [])
                    elif key == "witnesses":
                        self.assertEqual(result["status"], "FOUND")
                        self.assertEqual(len(result[key]), 2)
                    else:
                        self.assertTrue(result[key])

    def test_history_summary_does_not_validate_active_routes_through_history(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = self._root(folder)
            router = root / "docs/README.md"
            router.write_text(
                router.read_text(encoding="utf-8") + "\n[Old](knowledge/reviews/history/old.md)\n",
                encoding="utf-8",
            )
            history = root / "docs/knowledge/reviews/history/old.md"
            history.parent.mkdir(parents=True)
            history.write_text("# Old\n[Unused](../../../foundation/unused.md)\n", encoding="utf-8")
            unused = root / "docs/foundation/unused.md"
            unused.write_text(
                doc("document.foundation.unused", "foundation", "CONTRACT", "# Unused"),
                encoding="utf-8",
            )
            with (
                patch.object(repository_knowledge, "ROOT", root),
                patch("sys.argv", ["repository_knowledge.py", "--summary", "--include-history"]),
                patch.object(repository_knowledge, "load_catalog", wraps=load_catalog) as load,
                patch.object(repository_knowledge, "route_index", wraps=route_index) as routes,
                redirect_stdout(io.StringIO()) as output,
            ):
                self.assertEqual(repository_knowledge.main(), 0)
                result = json.loads(output.getvalue())
                self.assertEqual(result["documents"], 5)
                self.assertEqual(result["reachable"], 5)
                self.assertEqual(load.call_count, 2)
                self.assertEqual(routes.call_count, 2)
                self.assertIn("unreachable canonical document document.foundation.unused: docs/foundation/unused.md",
                              result["validation"])

    def test_current_repository_routing_contract(self) -> None:
        root = Path(__file__).resolve().parents[1]
        self.assertEqual(validate_repository_docs(root), [])


if __name__ == "__main__":
    unittest.main()
