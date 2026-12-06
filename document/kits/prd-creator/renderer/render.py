#!/usr/bin/env python3
"""Render PRD data through the exact approved Golden presentation shell."""

from __future__ import annotations

import argparse
import hashlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIT_ROOT = HERE.parent
if __package__ in (None, ""):
    if str(KIT_ROOT) not in sys.path:
        sys.path.insert(0, str(KIT_ROOT))
    from shared.intake import load_intake_state, sha256_file
    from shared.state import StateError

    from renderer import prd_render_engine as engine
    from renderer import production_assets_compositor as production_assets
    from renderer.core import slug, txt
    from renderer.template_adapter import TemplateAdapter
else:
    from shared.intake import load_intake_state, sha256_file
    from shared.state import StateError

    from . import prd_render_engine as engine
    from . import production_assets_compositor as production_assets
    from .core import slug, txt
    from .template_adapter import TemplateAdapter


def _validate_source_bindings(render_data: Path, data: dict) -> None:
    work = render_data.parent
    project = work.parent
    content_path = work / "content.md"
    if content_path.is_file():
        actual_content_sha = hashlib.sha256(content_path.read_bytes()).hexdigest()
        if data["canonical_content_sha256"] != actual_content_sha:
            raise ValueError(
                "render-data canonical_content_sha256 does not match current sibling work/content.md bytes"
            )

    intake_path = project / "state" / "intake-state.yaml"
    if intake_path.is_file():
        try:
            intake = load_intake_state(intake_path)
        except StateError as exc:
            raise ValueError(f"current Project Requirements intake state is invalid: {exc}") from exc
        if data["approved_requirement_sha256"] != intake.approved_requirement_sha256:
            raise ValueError(
                "render-data approved_requirement_sha256 does not match current Project Requirements approval"
            )
        requirement_path = project / "state" / "requirement-register.yaml"
        try:
            actual_requirement_sha = hashlib.sha256(requirement_path.read_bytes()).hexdigest()
        except OSError as exc:
            raise ValueError(f"current Project Requirements register cannot be read: {requirement_path}") from exc
        if actual_requirement_sha != intake.approved_requirement_sha256:
            raise ValueError("current Project Requirements register bytes do not match approved_requirement_sha256")
        if sha256_file(project / "state" / "source-inventory.yaml") != intake.approved_source_inventory_sha256:
            raise ValueError("current source inventory bytes do not match approved_source_inventory_sha256")


def render_loaded(
    template: Path, render_data: Path, raw: dict, digest: str, output: Path
) -> None:
    """Render one already-read projection, retaining all source and schema checks."""
    data, languages = engine.validate_data(raw)
    _validate_source_bindings(render_data, raw)
    source = template.read_text(encoding="utf-8")
    if engine.STORAGE_PREFIX_TOKEN not in source:
        namespace = slug(txt(data["document"]["title"])["en"])
        source = TemplateAdapter.prepare_reference_shell(
            source,
            namespace=namespace,
            runtime_token=engine.STORAGE_PREFIX_TOKEN,
        ).source
    engine.render_validated(source, data, languages, digest, output)
    production_assets.augment_project_html(
        render_data, output, render_data.parent / "voice-production.md", render_data=raw
    )


def render(template: Path, render_data: Path, output: Path) -> None:
    raw, digest = engine.read_render_data(render_data)
    render_loaded(template, render_data, raw, digest, output)


def main() -> int:
    default_template = KIT_ROOT / "template" / "golden-reference.html"
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("render_data", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--template", type=Path, default=default_template)
    args = parser.parse_args()
    try:
        render(args.template, args.render_data, args.output)
        print(args.output)
        return 0
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f"PRD RENDER FAILED: {exc}", file=sys.stderr)
        return 2


validate = engine.validate


if __name__ == "__main__":
    raise SystemExit(main())
