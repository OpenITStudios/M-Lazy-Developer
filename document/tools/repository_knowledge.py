#!/usr/bin/env python3
"""Read-only, in-memory routing for the repository's canonical documents."""

from __future__ import annotations

import argparse
import json
import re
from collections import deque
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
FIELDS = ("id", "class", "domain", "role", "authority", "lifecycle")
ROLES = {"ROUTER", "WORKFLOW", "CONTRACT", "DOMAIN", "ARCHITECTURE", "GUIDE"}
AUTHORITIES = {"CANONICAL", "REFERENCE", "HISTORICAL", "DERIVED"}
ROUTER_ID = "document.docs.game-design-router"
LINK_RE = re.compile(r"(?<!!)\[[^\]]+\]\(([^)]+)\)")
WIKI_RE = re.compile(r"(?<!!)\[\[([^\]\n]+)\]\]")
FENCE_RE = re.compile(r"^ {0,3}(" + re.escape(chr(96)) + r"{3,}|~{3,})(.*)$")
ID_RE = re.compile(r"^document\.[a-z0-9]+(?:[.-][a-z0-9]+)*$")
LEGACY_HISTORY = {
    "docs/knowledge/decisions/buildit-parity-reassessment.md",
    "docs/knowledge/decisions/operating-parity-gates.md",
    "docs/knowledge/reviews/astra-routing-pilot.md",
}


class KnowledgeError(ValueError):
    """Invalid repository document identity or routing contract."""


@dataclass(frozen=True)
class Document:
    id: str
    path: str
    domain: str
    role: str
    authority: str
    lifecycle: str
    body: str
    body_start_line: int = 1


def _historical(path: str) -> bool:
    return "/reviews/history/" in path or path in LEGACY_HISTORY


def _metadata(text: str, path: str) -> tuple[dict[str, str], str, int]:
    normalized = text.replace("\r\n", "\n")
    lines = normalized.split("\n")
    if not lines or lines[0] != "---":
        raise KnowledgeError(f"{path}: active document missing six-field metadata")
    try:
        end = lines.index("---", 1)
    except ValueError as exc:
        raise KnowledgeError(f"{path}: unterminated document metadata") from exc
    values: dict[str, str] = {}
    for line in lines[1:end]:
        if not line.strip() or ":" not in line:
            raise KnowledgeError(f"{path}: invalid document metadata line {line!r}")
        key, value = (part.strip() for part in line.split(":", 1))
        if not key or not value or key in values:
            raise KnowledgeError(f"{path}: missing/duplicate metadata field {key!r}")
        values[key] = value
    if set(values) != set(FIELDS):
        raise KnowledgeError(f"{path}: expected exactly {FIELDS}, got {sorted(values)}")
    if not ID_RE.fullmatch(values["id"]) or values["class"] != "DOCUMENT":
        raise KnowledgeError(f"{path}: invalid document class/id")
    domain = path.split("/")[1] if path != "docs/README.md" else "docs"
    if values["domain"] != domain or values["role"] not in ROLES:
        raise KnowledgeError(f"{path}: invalid document domain/role")
    if values["authority"] not in AUTHORITIES or values["lifecycle"] not in {"ACTIVE", "RETIRED"}:
        raise KnowledgeError(f"{path}: invalid document authority/lifecycle")
    return values, "\n".join(lines[end + 1 :]), end + 2


def load_catalog(root: Path = ROOT, *, include_history: bool = False) -> dict[str, Document]:
    """Return one deterministic catalog derived from current document files."""
    result: dict[str, Document] = {}
    directory = root / "docs"
    if not directory.is_dir():
        raise KnowledgeError("docs/ directory missing")
    for file in sorted(directory.rglob("*.md")):
        path = file.relative_to(root).as_posix()
        if _historical(path):
            if not include_history:
                continue
            historical_id = "document.history." + re.sub(r"[^a-z0-9]+", ".", path.lower().removesuffix(".md")).strip(
                "."
            )
            doc = Document(
                historical_id,
                path,
                "history",
                "GUIDE",
                "HISTORICAL",
                "ACTIVE",
                file.read_text(encoding="utf-8"),
            )
        else:
            metadata, body, body_start_line = _metadata(file.read_text(encoding="utf-8"), path)
            if metadata["authority"] == "HISTORICAL" and not include_history:
                continue
            if metadata["lifecycle"] != "ACTIVE":
                continue
            doc = Document(
                metadata["id"],
                path,
                metadata["domain"],
                metadata["role"],
                metadata["authority"],
                metadata["lifecycle"],
                body,
                body_start_line,
            )
        if doc.id in result:
            raise KnowledgeError(f"duplicate document identity {doc.id}: {result[doc.id].path} and {path}")
        result[doc.id] = doc
    return result


def _escaped(text: str, at: int) -> bool:
    count = 0
    while at > 0 and text[at - 1] == "\\":
        count += 1
        at -= 1
    return count % 2 != 0


def _prose_lines(body: str):
    """Yield body-relative line numbers and authored prose, excluding code/comments."""
    fence: tuple[str, int] | None = None
    comment = False
    inline_ticks = 0
    for lineno, line in enumerate(body.splitlines(), 1):
        marker = FENCE_RE.match(line)
        if fence:
            if marker and marker.group(1)[0] == fence[0] and len(marker.group(1)) >= fence[1] and not marker.group(2).strip():
                fence = None
            continue
        if not comment and inline_ticks == 0 and marker:
            fence = (marker.group(1)[0], len(marker.group(1)))
            continue
        if not comment and inline_ticks == 0 and line.startswith(("    ", "\t")):
            continue
        chars = list(line)
        pos = 0
        while pos < len(line):
            if comment:
                end = line.find("-->", pos)
                stop = len(line) if end < 0 else end + 3
                chars[pos:stop] = " " * (stop - pos)
                pos = stop
                if end >= 0:
                    comment = False
                continue
            if inline_ticks:
                if line[pos] == chr(96):
                    stop = pos
                    while stop < len(line) and line[stop] == chr(96):
                        stop += 1
                    if stop - pos == inline_ticks:
                        inline_ticks = 0
                else:
                    stop = pos + 1
                chars[pos:stop] = " " * (stop - pos)
                pos = stop
                continue
            if line.startswith("<!--", pos):
                comment = True
                continue
            if line[pos] == chr(96) and not _escaped(line, pos):
                stop = pos
                while stop < len(line) and line[stop] == chr(96):
                    stop += 1
                inline_ticks = stop - pos
                chars[pos:stop] = " " * (stop - pos)
                pos = stop
                continue
            pos += 1
        yield lineno, "".join(chars)


def _resolved_link(root: Path, doc: Document, raw: str, syntax: str) -> str | None:
    target = unquote(raw.strip().strip("<>").split("#", 1)[0].split("?", 1)[0].strip())
    if not target:
        return None
    if syntax == "OBSIDIAN_WIKILINK":
        target = target.split("|", 1)[0].strip()
        if not target.startswith("docs/") or not target.endswith(".md"):
            return None  # Ambiguous Obsidian filename/alias resolution is not authority.
        candidate = root / target
    else:
        if re.match(r"^[a-z][a-z0-9+.-]*:", target, re.I):
            return None
        candidate = root / target.lstrip("/") if target.startswith("/") else (root / doc.path).parent / target
    try:
        rel = candidate.resolve().relative_to(root.resolve()).as_posix()
    except ValueError:
        return None  # Prevent path escape and symlink escape.
    return rel if rel.startswith("docs/") and rel.endswith(".md") else None


def _authored_targets(root: Path, doc: Document) -> dict[str, dict]:
    """Extract only witnessed document links; no semantic or runtime edges."""
    witnesses: dict[str, dict] = {}
    for body_line, prose in _prose_lines(doc.body):
        for syntax, pattern in (("MARKDOWN", LINK_RE), ("OBSIDIAN_WIKILINK", WIKI_RE)):
            for match in pattern.finditer(prose):
                if _escaped(prose, match.start()):
                    continue
                target = _resolved_link(root, doc, match.group(1), syntax)
                if target and target not in witnesses:
                    witnesses[target] = {
                        "path": doc.path,
                        "line": doc.body_start_line + body_line - 1,
                        "target": target,
                        "syntax": syntax,
                    }
    return witnesses


def _targets(root: Path, doc: Document) -> list[str]:
    return sorted(_authored_targets(root, doc))


def route_index(catalog: dict[str, Document], root: Path = ROOT) -> tuple[dict[str, list[str]], dict[str, list[str]]]:
    """Build explicit edges and shortest root-router paths; no persistent graph."""
    by_path = {doc.path: doc.id for doc in catalog.values()}
    edges = {doc.id: sorted({by_path[p] for p in _targets(root, doc) if p in by_path}) for doc in catalog.values()}
    routes: dict[str, list[str]] = {}
    if ROUTER_ID in catalog:
        routes[ROUTER_ID] = [ROUTER_ID]
        pending = deque([ROUTER_ID])
        while pending:
            current = pending.popleft()
            for nxt in edges[current]:
                if nxt not in routes:
                    routes[nxt] = [*routes[current], nxt]
                    pending.append(nxt)
    return edges, routes


def trace_documents(catalog: dict[str, Document], source: str, target: str, root: Path = ROOT) -> dict:
    """Shortest explicit authored-document path with verifiable file/line witnesses."""
    if source not in catalog or target not in catalog:
        raise KnowledgeError(f"unknown trace document ID: {source} or {target}")
    edges, _ = route_index(catalog, root)
    parents: dict[str, str | None] = {source: None}
    queue = deque([source])
    while queue and target not in parents:
        current = queue.popleft()
        for neighbor in edges[current]:
            if neighbor not in parents:
                parents[neighbor] = current
                queue.append(neighbor)
    if target not in parents:
        return {"status": "NO_PATH", "source": source, "target": target, "ids": [], "witnesses": []}
    chain = [target]
    while parents[chain[-1]] is not None:
        chain.append(parents[chain[-1]])
    chain.reverse()
    witnesses = []
    for origin, destination in zip(chain, chain[1:]):
        witness = _authored_targets(root, catalog[origin]).get(catalog[destination].path)
        if witness is None:
            raise KnowledgeError(f"missing authored witness: {origin} -> {destination}")
        witnesses.append({"from": origin, "to": destination, **witness})
    return {"status": "FOUND", "source": source, "target": target, "ids": chain, "witnesses": witnesses}


def dependent_documents(catalog: dict[str, Document], source: str, root: Path = ROOT) -> dict:
    """Potentially affected document referrers only; never code/module impact."""
    if source not in catalog:
        raise KnowledgeError(f"unknown document ID: {source}")
    edges, _ = route_index(catalog, root)
    reverse: dict[str, list[str]] = {key: [] for key in catalog}
    for origin, targets in edges.items():
        for target in targets:
            reverse[target].append(origin)
    distance = {source: 0}
    queue = deque([source])
    while queue:
        current = queue.popleft()
        for origin in sorted(reverse[current]):
            if origin not in distance:
                distance[origin] = distance[current] + 1
                queue.append(origin)
    dependents = [
        {"id": key, "path": catalog[key].path, "hops": value}
        for key, value in sorted(distance.items(), key=lambda item: (item[1], item[0]))
        if key != source
    ]
    return {"source": source, "potential_document_dependents": dependents, "scope": "AUTHORED_DOC_LINKS_ONLY"}


def trace_mermaid(trace: dict) -> str:
    """Portable Mermaid source; no Obsidian, Graphify or Pele execution."""
    if trace["status"] != "FOUND":
        return "flowchart LR\n  no_path[\"NO_PATH\"]"
    lines = ["flowchart LR"]
    for index, identifier in enumerate(trace["ids"]):
        lines.append(f'  n{index}["{identifier}"]')
    for index, witness in enumerate(trace["witnesses"]):
        lines.append(f'  n{index} -->|{witness["syntax"]}| n{index + 1}')
    return "\n".join(lines)


def validate_repository_docs(root: Path = ROOT) -> list[str]:
    """Validate canonical document reachability and identity, not product semantics."""
    try:
        catalog = load_catalog(root)
        edges, routes = route_index(catalog, root)
    except (KnowledgeError, OSError, UnicodeError) as exc:
        return [str(exc)]
    return _validate_catalog(root, catalog, edges, routes)


def _validate_catalog(
    root: Path,
    catalog: dict[str, Document],
    edges: dict[str, list[str]],
    routes: dict[str, list[str]],
) -> list[str]:
    """Check the same active catalog and routes already loaded by the caller."""
    errors: list[str] = []
    by_path = {doc.path for doc in catalog.values()}
    # Explicit Obsidian document links are authored navigation, not fuzzy aliases.
    for doc in catalog.values():
        for body_line, prose in _prose_lines(doc.body):
            for match in WIKI_RE.finditer(prose):
                if _escaped(prose, match.start()):
                    continue
                target = match.group(1).split("|", 1)[0].split("#", 1)[0].strip()
                if not target.startswith("docs/"):
                    continue
                resolved = _resolved_link(root, doc, match.group(1), "OBSIDIAN_WIKILINK")
                if resolved not in by_path:
                    errors.append(
                        f"broken explicit document wikilink {doc.path}:{doc.body_start_line + body_line - 1}: {target}"
                    )
    if ROUTER_ID not in catalog or catalog[ROUTER_ID].path != "docs/README.md":
        errors.append("missing canonical docs/README.md router")
    for doc in catalog.values():
        if doc.authority == "CANONICAL" and doc.id not in routes:
            errors.append(f"unreachable canonical document {doc.id}: {doc.path}")
        if doc.role == "ROUTER" and not edges[doc.id]:
            errors.append(f"document router has no current registered destinations: {doc.path}")
    return sorted(errors)


def search_documents(
    query: str,
    root: Path = ROOT,
    *,
    domain: str | None = None,
    include_history: bool = False,
) -> list[dict]:
    catalog = load_catalog(root, include_history=include_history)
    _, routes = route_index(catalog, root)
    tokens = set(re.findall(r"[a-z0-9]+", query.casefold()))
    matches: list[dict] = []
    for doc in catalog.values():
        if domain and doc.domain != domain:
            continue
        title = next((line[2:].casefold() for line in doc.body.splitlines() if line.startswith("# ")), "")
        searchable = doc.body.lower()
        score = sum(
            6 * (term in doc.id) + 3 * (term in doc.path.lower()) + 2 * (term in title) + (term in searchable)
            for term in tokens
        )
        if tokens and score > 0:
            matches.append(
                {
                    "id": doc.id,
                    "path": doc.path,
                    "domain": doc.domain,
                    "authority": doc.authority,
                    "score": score,
                    "route": routes.get(doc.id, []),
                }
            )
    return sorted(matches, key=lambda row: (-row["score"], row["id"]))[:10]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    selector = parser.add_mutually_exclusive_group(required=True)
    selector.add_argument("--summary", action="store_true")
    selector.add_argument("--id")
    selector.add_argument("--query")
    selector.add_argument("--trace", nargs=2, metavar=("FROM_ID", "TO_ID"))
    selector.add_argument("--dependents")
    parser.add_argument("--domain", choices=("docs", "foundation", "knowledge", "history"))
    parser.add_argument("--include-history", action="store_true")
    parser.add_argument("--format", choices=("json", "mermaid"), default="json")
    args = parser.parse_args()
    if args.format == "mermaid" and not args.trace:
        parser.error("--format mermaid requires --trace")
    try:
        if args.query is not None:
            result = {
                "query": args.query,
                "matches": search_documents(
                    args.query,
                    ROOT,
                    domain=args.domain,
                    include_history=args.include_history,
                ),
            }
        else:
            catalog = load_catalog(ROOT, include_history=args.include_history)
            if args.trace:
                result = trace_documents(catalog, args.trace[0], args.trace[1], ROOT)
            elif args.dependents is not None:
                result = dependent_documents(catalog, args.dependents, ROOT)
            else:
                edges, routes = route_index(catalog, ROOT)
                if args.summary:
                    result = {
                        "documents": len(catalog),
                        "explicit_edges": sum(map(len, edges.values())),
                        "reachable": len(routes),
                        "by_domain": {
                            domain: sum(d.domain == domain for d in catalog.values())
                            for domain in sorted({d.domain for d in catalog.values()})
                        },
                        # History must not make an active document reachable.
                        "validation": (
                            validate_repository_docs(ROOT)
                            if args.include_history
                            else _validate_catalog(ROOT, catalog, edges, routes)
                        ),
                    }
                else:
                    if args.id not in catalog:
                        parser.error("unknown document id: " + args.id)
                    doc = catalog[args.id]
                    result = {
                        "id": doc.id,
                        "path": doc.path,
                        "domain": doc.domain,
                        "role": doc.role,
                        "authority": doc.authority,
                        "routes_to": edges[doc.id],
                        "route": routes.get(doc.id, []),
                    }
    except (KnowledgeError, OSError, UnicodeError) as exc:
        parser.error(str(exc))
    print(trace_mermaid(result) if args.format == "mermaid" else json.dumps(result, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
