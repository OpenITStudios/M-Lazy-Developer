from __future__ import annotations

import hashlib
import json
import re
from pathlib import Path
from typing import Any

from shared.localization import document_languages
from shared.render_schema import OPEN_RE, RenderData, validated_render_data

from .core import esc, i18n, join_text, slug, txt
from .pages import flow_pages, global_pages, glossary, navigation, overview, package_pages
from .technical import runtime_needed, technical_reader_script
from .template_adapter import TemplateAdapter

STORAGE_PREFIX_TOKEN = "__PRD_STORAGE_PREFIX__"


def script_safe_json(value: Any) -> str:
    text = json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return (
        text.replace("&", "\\u0026")
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )


def validate_data(data: dict[str, Any]) -> tuple[RenderData, list[str]]:
    typed = validated_render_data(data)
    languages = document_languages(data)
    return typed, languages


def validate(data: dict[str, Any]) -> list[str]:
    _, languages = validate_data(data)
    return languages


def read_render_data(path: Path) -> tuple[dict[str, Any], str]:
    """Read the projection and bind its exact bytes in one operation."""
    source = path.read_bytes()
    data = json.loads(source.decode("utf-8"))
    if not isinstance(data, dict):
        raise ValueError("render-data root must be an object")
    return data, hashlib.sha256(source).hexdigest()


def render(template: Path, render_data: Path, output: Path) -> None:
    if not template.is_file():
        raise FileNotFoundError(f"Approved template not found: {template}")
    raw, digest = read_render_data(render_data)
    data, languages = validate_data(raw)
    render_validated(template.read_text(encoding="utf-8"), data, languages, digest, output)


def render_validated(
    source: str, data: RenderData, languages: list[str], render_data_sha: str, output: Path
) -> None:
    adapter = TemplateAdapter(source)
    adapter.require_once(STORAGE_PREFIX_TOKEN, "storage-prefix template token")
    adapter.set_document_languages(languages)
    adapter.apply_reader_palette()

    pages = [overview(data)] + flow_pages(data) + package_pages(data) + global_pages(data)
    nav = navigation(data)

    title = txt(data["document"]["title"])
    mark = str(data["document"].get("brand_mark") or title["en"][:1] or "P").upper()
    brand_metadata = join_text(
        data["document"]["document_type"], f"PRD Revision: {data['document']['version']}", sep=" · "
    )
    brand = (
        f'<a aria-label="{esc(title["en"])} overview" class="sidebar-brand" href="#summary">'
        f'<span class="brand-mark">{i18n(mark)}</span>'
        f'<span class="brand-copy"><strong>{i18n(title)}</strong>'
        f"<small>{i18n(brand_metadata)}</small></span></a>"
    )
    adapter.set_sidebar_brand(brand)
    adapter.set_navigation(nav)
    core = "".join(pages)
    adapter.set_document_main(core)
    if runtime_needed(core):
        adapter.inject_body(technical_reader_script())
    adapter.set_glossary_assignment(script_safe_json(glossary(data)))

    document = data["document"]
    namespace = slug(title["en"])
    adapter.replace_token(STORAGE_PREFIX_TOKEN, f"prd-{namespace}-", "storage-prefix template token")
    subtitle = txt(document.get("subtitle") or "Production Specification")["en"]
    page_title = f"{title['en']} — {subtitle}"
    adapter.set_title(page_title)
    description = txt(document.get("description") or data["overview"]["project_context"])["en"]
    adapter.set_description(description)
    adapter.set_specification_version(f"prd-{namespace}-v{document['version']}")
    adapter.inject_head(f'<meta content="{render_data_sha}" name="render-data-sha256"/>')

    source = adapter.source
    section_ids = set(re.findall(r'<section\b[^>]*\bid="([^"]+)"', source))
    targets = set(re.findall(r'data-target="([^"]+)"', nav))
    missing = sorted(targets - section_ids)
    if missing:
        raise ValueError(f"Navigation targets missing from generated pages: {missing}")
    if OPEN_RE.search("".join(pages)):
        raise ValueError("Generated pages contain unresolved placeholders")

    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(source, encoding="utf-8")
