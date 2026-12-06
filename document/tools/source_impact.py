#!/usr/bin/env python3
"""Read-only, AST-witnessed potential Python source dependencies for PRD-Creator."""

from __future__ import annotations

import argparse
import ast
import json
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOTS = ("tools", "tests", "kits/prd-creator")
KIT_PREFIX = "kits/prd-creator/"


class SourceImpactError(ValueError):
    """Unknown, ambiguous or unsafe local Python source."""


def _python_files(root: Path) -> list[str]:
    """Index only governed source roots; never inspect project workspace or secrets."""
    base = root.resolve()
    paths: list[str] = []
    for directory in SOURCE_ROOTS:
        folder = base / directory
        if not folder.is_dir() or folder.is_symlink():
            continue
        for source in folder.rglob("*.py"):
            if source.is_symlink():
                continue
            try:
                relative = source.resolve().relative_to(base).as_posix()
            except ValueError:
                continue
            if relative.startswith(directory + "/") and source.is_file():
                paths.append(relative)
    return sorted(set(paths))


def _module_name(path: str) -> str:
    short = path[len(KIT_PREFIX) :] if path.startswith(KIT_PREFIX) else path
    parts = short.removesuffix(".py").split("/")
    if parts[-1] == "__init__":
        parts.pop()
    return ".".join(parts)


def _module_index(paths: list[str]) -> dict[str, str]:
    aliases: dict[str, str] = {}
    ambiguous: set[str] = set()
    for path in paths:
        full_name = _module_name(path)
        options = [full_name]
        if path.startswith("tests/"):
            # unittest discover makes tests/ directly importable (e.g. prd_fixture).
            options.append(full_name.removeprefix("tests."))
        for name in options:
            if not name or name in ambiguous:
                continue
            if name in aliases and aliases[name] != path:
                aliases.pop(name)
                ambiguous.add(name)
            else:
                aliases[name] = path
    return aliases


def _import_targets(module: ast.AST, *, current_module: str, is_package: bool, index: dict[str, str]) -> set[str]:
    """Resolve explicit import expressions only; no call-graph or dynamic imports."""
    if isinstance(module, ast.Import):
        return {index[name.name] for name in module.names if name.name in index}
    if not isinstance(module, ast.ImportFrom):
        return set()
    base = module.module or ""
    if module.level:
        package = current_module if is_package else current_module.rpartition(".")[0]
        parts = package.split(".") if package else []
        if module.level > len(parts):
            return set()
        base = ".".join([*parts[: len(parts) - module.level + 1], *([base] if base else [])])
    candidates = [base] if base else []
    candidates.extend(base + "." + name.name if base else name.name for name in module.names if name.name != "*")
    return {index[name] for name in candidates if name in index}


def source_graph(root: Path = ROOT) -> tuple[list[str], list[dict]]:
    """Import directions are importer -> imported source, with AST line witnesses."""
    paths = _python_files(root)
    index = _module_index(paths)
    edges: dict[tuple[str, str], dict] = {}
    for path in paths:
        file = root / path
        try:
            code = file.read_text(encoding="utf-8")
            tree = ast.parse(code, filename=path)
        except (OSError, UnicodeError, SyntaxError) as exc:
            raise SourceImpactError(f"cannot inspect {path}: {exc}") from exc
        module_name = _module_name(path)
        for item in ast.walk(tree):
            if not isinstance(item, (ast.Import, ast.ImportFrom)):
                continue
            for target in sorted(_import_targets(item, current_module=module_name,
                                                  is_package=path.endswith("/__init__.py"), index=index)):
                if target == path:
                    continue
                key = (path, target)
                evidence = {"source": path, "target": target, "line": item.lineno, "kind": "AST_IMPORT"}
                if key not in edges or evidence["line"] < edges[key]["line"]:
                    edges[key] = evidence
    return paths, sorted(edges.values(), key=lambda edge: (edge["source"], edge["target"]))


def _source_selector(value: str, paths: list[str]) -> str:
    if not value or "\\" in value or "\0" in value or value.startswith("/"):
        raise SourceImpactError("unsafe source selector")
    if any(part in ("", ".", "..") for part in value.split("/")):
        raise SourceImpactError("noncanonical source selector")
    if value not in paths:
        raise SourceImpactError(f"unknown exact Python source path: {value}")
    return value


def source_trace(paths: list[str], edges: list[dict], origin: str, target: str) -> dict:
    origin = _source_selector(origin, paths)
    target = _source_selector(target, paths)
    adjacency: dict[str, list[dict]] = {key: [] for key in paths}
    for edge in edges:
        adjacency[edge["source"]].append(edge)
    predecessor: dict[str, dict | None] = {origin: None}
    pending = deque([origin])
    while pending and target not in predecessor:
        node = pending.popleft()
        for edge in adjacency[node]:
            other = edge["target"]
            if other not in predecessor:
                predecessor[other] = edge
                pending.append(other)
    if target not in predecessor:
        return {"status": "NO_PATH", "from": origin, "to": target, "witnesses": [],
                "scope": "STATIC_PYTHON_IMPORTS_ONLY"}
    chain: list[dict] = []
    current = target
    while predecessor[current] is not None:
        edge = predecessor[current]
        chain.append(edge)
        current = edge["source"]
    chain.reverse()
    return {"status": "FOUND", "from": origin, "to": target, "witnesses": chain,
            "scope": "STATIC_PYTHON_IMPORTS_ONLY"}


def source_impact(paths: list[str], edges: list[dict], target: str) -> dict:
    """Reverse BFS identifies possible import dependents, not required edits."""
    target = _source_selector(target, paths)
    back: dict[str, list[dict]] = {path: [] for path in paths}
    for edge in edges:
        back[edge["target"]].append(edge)
    distance = {target: 0}
    queue = deque([target])
    while queue:
        item = queue.popleft()
        for edge in back[item]:
            parent = edge["source"]
            if parent not in distance:
                distance[parent] = distance[item] + 1
                queue.append(parent)
    results = [{"path": path, "hops": count} for path, count in
               sorted(distance.items(), key=lambda pair: (pair[1], pair[0])) if path != target]
    return {"source": target, "potential_dependents": results, "scope": "STATIC_PYTHON_IMPORTS_ONLY",
            "blindspots": ["dynamic imports", "path-based loading", "function calls", "runtime execution"]}


def source_mermaid(result: dict) -> str:
    """Mermaid is a projection of witnessed source links, not an executable graph."""
    if result.get("status") == "NO_PATH":
        return 'flowchart LR\n  no_path["NO_PATH"]'
    if "witnesses" not in result:
        raise SourceImpactError("Mermaid requires --trace, not --impact")
    nodes = [result["from"], *[e["target"] for e in result["witnesses"]]]
    lines = ["flowchart LR"]
    for i, name in enumerate(nodes):
        lines.append(f'  n{i}["{name}"]')
    for i, evidence in enumerate(result["witnesses"]):
        lines.append(f'  n{i} -->|L{evidence["line"]}| n{i+1}')
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    choice = parser.add_mutually_exclusive_group(required=True)
    choice.add_argument("--summary", action="store_true")
    choice.add_argument("--impact", metavar="SOURCE_PATH")
    choice.add_argument("--trace", nargs=2, metavar=("FROM_PATH", "TO_PATH"))
    parser.add_argument("--format", choices=("json", "mermaid"), default="json")
    args = parser.parse_args()
    if args.format == "mermaid" and not args.trace:
        parser.error("--format mermaid is supported only with --trace")
    try:
        paths, edges = source_graph(ROOT)
        if args.summary:
            result = {"sources": len(paths), "edges": len(edges), "scope": "STATIC_PYTHON_IMPORTS_ONLY"}
        elif args.impact:
            result = source_impact(paths, edges, args.impact)
        else:
            result = source_trace(paths, edges, *args.trace)
        print(source_mermaid(result) if args.format == "mermaid" else json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except SourceImpactError as exc:
        parser.error(str(exc))
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
