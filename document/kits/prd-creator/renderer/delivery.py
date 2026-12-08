#!/usr/bin/env python3
"""Build the single versioned PRD HTML for humans and coding AI."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import tempfile
from pathlib import Path
from typing import Callable

HERE = Path(__file__).resolve().parent
KIT_ROOT = HERE.parent
if __package__ in (None, ""):
    if str(KIT_ROOT) not in sys.path:
        sys.path.insert(0, str(KIT_ROOT))
    from shared.state import StateError

    from renderer import prd_render_engine as engine
    from renderer import render as html_renderer_module
else:
    from shared.state import StateError

    from . import prd_render_engine as engine
    from . import render as html_renderer_module

SEMVER_RE = re.compile(r"^v?(\d+)\.(\d+)\.(\d+)$")


def _semver(value: object) -> str:
    raw = str(value or "").strip()
    match = SEMVER_RE.fullmatch(raw)
    if not match:
        raise ValueError(f"document.version must use semantic X.Y.Z form for delivery, got {raw!r}")
    return ".".join(match.groups())


def publish_staged_html(staged: Path, target: Path) -> None:
    """Publish one complete staged HTML file and verify exact readback.

    Callers own the selected scope, input binding and authorization. Stage on
    the target filesystem; this does not provide multi-file transactions,
    concurrent-writer exclusion or semantic acceptance.
    """
    if staged.is_symlink() or not staged.is_file():
        raise ValueError("staged HTML is incomplete; current delivery was not modified")
    expected = staged.read_bytes()
    if not expected:
        raise ValueError("staged HTML is incomplete; current delivery was not modified")
    if target.is_symlink() or (target.exists() and not target.is_file()):
        raise ValueError("HTML delivery target must be a regular file")
    if target.is_file() and target.read_bytes() == expected:
        return
    os.replace(staged, target)
    if target.is_symlink() or not target.is_file() or target.read_bytes() != expected:
        raise ValueError("HTML output readback differs from the staged HTML")


def build_delivery(
    project: Path,
    *,
    template: Path | None = None,
    html_renderer: Callable[[Path | None, Path, Path], None] | None = None,
) -> dict[str, Path]:
    project = project.resolve()
    render_data_path = project / "work" / "render-data.json"
    if not render_data_path.is_file():
        raise ValueError(f"missing render data: {render_data_path}")
    content_path = project / "work" / "content.md"
    if not content_path.is_file():
        raise ValueError(f"missing canonical PRD content: {content_path}")
    data, digest = engine.read_render_data(render_data_path)
    document = data.get("document")
    if not isinstance(document, dict):
        raise ValueError("render-data.json must contain document metadata")
    title_value = document.get("title")
    title = str(title_value.get("en") if isinstance(title_value, dict) else title_value or "").strip()
    if not title:
        raise ValueError("render-data.document.title is required for delivery")
    version = _semver(document.get("version"))
    output_root = project / "output"
    version_dir = output_root / f"v{version}"
    target = version_dir / "prd.html"
    if any(path.is_symlink() for path in (output_root, version_dir, target)):
        raise ValueError("canonical HTML delivery must not use symbolic links")
    if target.exists() and not target.is_file():
        raise ValueError("canonical HTML delivery target must be a regular file")

    version_dir.mkdir(parents=True, exist_ok=True)
    # Stage beside the target so os.replace can publish atomically on the same filesystem.
    # Preserve other files and historical versions; old auxiliary outputs are not deliverables.
    with tempfile.TemporaryDirectory(prefix=".prd-delivery-", dir=version_dir) as tmp:
        staged_prd = Path(tmp) / "prd.html"
        if html_renderer is None:
            html_renderer_module.render_loaded(
                template or KIT_ROOT / "template" / "golden-reference.html",
                render_data_path,
                data,
                digest,
                staged_prd,
            )
        else:
            html_renderer(template, render_data_path, staged_prd)
        publish_staged_html(staged_prd, target)
    return {"prd": target}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path, help="workspace/active/<project> directory")
    parser.add_argument("--template", type=Path, default=None)
    args = parser.parse_args()
    try:
        outputs = build_delivery(args.project, template=args.template)
    except (OSError, StateError, ValueError, json.JSONDecodeError) as exc:
        print(f"PRD DELIVERY FAILED: {exc}", file=sys.stderr)
        return 2
    for label, path in outputs.items():
        print(f"{label}: {path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
