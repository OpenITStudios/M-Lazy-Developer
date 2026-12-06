from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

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

    def test_current_repository_routing_contract(self) -> None:
        root = Path(__file__).resolve().parents[1]
        self.assertEqual(validate_repository_docs(root), [])


if __name__ == "__main__":
    unittest.main()
