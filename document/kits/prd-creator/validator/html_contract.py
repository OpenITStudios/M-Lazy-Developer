from __future__ import annotations

import hashlib
import html as html_lib
from collections import Counter
from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, cast

from renderer.pages import flow_page_id, glossary, navigation, reader_pages, reader_style, render_reader_pages
from renderer.prd_render_engine import script_safe_json
from renderer.production_assets import production_assets_script, production_assets_style
from renderer.production_assets_compositor import projected_pages
from renderer.technical import RUNTIME_MARKER, runtime_needed, technical_reader_script
from renderer.template_adapter import GLOSSARY_ASSIGN_RE
from shared.acceptance import SHA256_RE
from shared.issues import Issue
from shared.localization import text_en
from shared.render_schema import RenderData

GOLDEN_GLOBAL_PAGE_IDS = {
    "development-overview": "development-overview",
    "game-system": "shared-systems",
    "data-reset": "shared-data-reset",
    "gameplay-development": "phase-development",
}


@dataclass(frozen=True)
class HtmlCheck:
    name: str
    ok: bool
    detail: str
    issue: Issue | None = None


@dataclass(frozen=True)
class HtmlContractResult:
    checks: tuple[HtmlCheck, ...]
    expected_pages: tuple[str, ...]


class HtmlFacts(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: list[str] = []
        self.fragment_hrefs: list[str] = []
        self.title_parts: list[str] = []
        self.document_section_ids: list[str] = []
        self.section_classes: dict[str, set[str]] = {}
        self.render_data_sha256: list[str] = []
        self.asset_requirements_sha256: list[str] = []
        self._in_title = False
        self._in_document_main = False
        self._document_section_depth = 0
        self._current_document_section: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = dict(attrs)
        classes = set(str(data.get("class") or "").split())
        tag_name = tag.lower()
        if tag_name == "main" and "document-main" in classes:
            self._in_document_main = True
        if data.get("id"):
            self.ids.append(str(data["id"]))
        if tag_name == "section" and self._in_document_main:
            self._document_section_depth += 1
            if self._document_section_depth == 1 and data.get("id"):
                section_id = str(data["id"])
                self.document_section_ids.append(section_id)
                self._current_document_section = section_id
                self.section_classes.setdefault(section_id, set()).update(classes)
            elif self._current_document_section:
                self.section_classes.setdefault(self._current_document_section, set()).update(classes)
        elif self._current_document_section:
            self.section_classes.setdefault(self._current_document_section, set()).update(classes)
        if tag_name == "meta" and str(data.get("name") or "").casefold() == "render-data-sha256":
            self.render_data_sha256.append(str(data.get("content") or ""))
        if tag_name == "meta" and str(data.get("name") or "").casefold() == "asset-requirements-sha256":
            self.asset_requirements_sha256.append(str(data.get("content") or ""))
        href = data.get("href")
        if isinstance(href, str) and href.startswith("#") and len(href) > 1:
            self.fragment_hrefs.append(href[1:])
        if tag_name == "title":
            self._in_title = True

    def handle_endtag(self, tag: str) -> None:
        tag_name = tag.lower()
        if tag_name == "title":
            self._in_title = False
        if tag_name == "section" and self._in_document_main and self._document_section_depth:
            if self._document_section_depth == 1:
                self._current_document_section = None
            self._document_section_depth -= 1
        if tag_name == "main" and self._in_document_main:
            self._in_document_main = False
            self._document_section_depth = 0
            self._current_document_section = None

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.title_parts.append(data)


def _global_page_id(item: dict[str, Any]) -> str:
    item_id = str(item.get("id") or "section")
    return GOLDEN_GLOBAL_PAGE_IDS.get(item_id, f"global-{item_id}")


def expected_page_ids(data: dict[str, Any]) -> list[str]:
    return [p.pid for p in reader_pages(cast(RenderData, data))]


def document_composition_errors(data: dict[str, Any], facts: HtmlFacts) -> list[str]:
    failures: list[str] = []
    packages = {package["id"]: package for package in data.get("packages", [])}

    def require(section_id: str, required: set[str]) -> None:
        available = facts.section_classes.get(section_id, set())
        missing = sorted(required - available)
        if missing:
            failures.append(f"{section_id} missing {missing}")

    for index, item in enumerate(data.get("gameplay_flow", [])):
        section_id = flow_page_id(item, index)
        required = {"clean-visible", "story-page", "story-flow"}
        source_terms = (
            item.get("terms", [])
            if item["id"] == "journey-begins"
            else packages.get(item["id"], {}).get("terms", [])
        )
        if source_terms:
            required.add("quarry-definition-list")
        require(section_id, required)
    global_items = data.get("global_development", [])
    for item in global_items:
        required_global = {
            "professional-only",
            "quarry-package-page",
            "phase-package-page",
            "global-development-page",
            "section-context",
        }
        if item.get("flow"):
            required_global.add("quarry-development-flow")
        if item.get("requirements"):
            required_global.add("quarry-dev-table")
        if item.get("notes"):
            required_global.add("quarry-note-grid")
        require(_global_page_id(item), required_global)
    for package in data.get("packages", []):
        package_id = package["id"]
        require(
            f"dev-{package_id}-requirement",
            {
                "clean-visible",
                "quarry-package-page",
                "phase-package-page",
                "role-gameplay-overview",
                "phase-context-grid",
                "quarry-overview-table",
                "quarry-sequence",
            },
        )
        level_required = {
            "professional-only",
            "quarry-package-page",
            "phase-package-page",
            "section-context",
            "quarry-design-flow",
            "quarry-build-table",
        }
        if package["level_design"].get("notes"):
            level_required.add("quarry-note-grid")
        require(f"dev-{package_id}-level", level_required)

        developer_required = {
            "professional-only",
            "quarry-package-page",
            "phase-package-page",
            "section-context",
            "quarry-development-flow",
            "quarry-development-table",
            "quarry-score-summary",
            "acceptance-expectations",
        }
        if package["developer"].get("notes"):
            developer_required.add("quarry-note-grid")
        require(f"dev-{package_id}-developer", developer_required)
    return failures


def _exact_projection_checks(
    project: Path, data: dict[str, Any], html_text: str, relative_html: str
) -> list[HtmlCheck]:
    """Compare the current PRD core and any rendered extension to their canonical projections."""

    typed = cast(RenderData, data)
    voice_path = project / "work" / "voice-production.md"
    extension_present = (
        'data-page-role="production-assets"' in html_text
        or 'name="voice-production-sha256"' in html_text
        or 'id="production-assets-style"' in html_text
        or 'id="production-assets-script"' in html_text
    )
    asset_required = (project / "work" / "asset-requirements.md").is_file() or extension_present
    checks: list[HtmlCheck] = []
    try:
        assets = projected_pages(
            data, voice_path, include_voice='name="voice-production-sha256"' in html_text
        )
        if asset_required and not assets:
            raise ValueError("Production Assets have no canonical source")
        plan = reader_pages(typed, assets)
        rendered = render_reader_pages(plan)
        core = "".join(rendered)
        nav = navigation(plan)
    except (OSError, KeyError, IndexError, TypeError, ValueError) as exc:
        detail = f"canonical HTML projection cannot be reconstructed: {exc}"
        code = "PRD_HTML_ASSET_EXTENSION_DRIFT" if asset_required else "PRD_HTML_CORE_CONTENT_DRIFT"
        return [HtmlCheck("html_core_pages_match_current_projection", False, detail,
                          Issue(code, "flow3.renderer", detail, path=relative_html))]

    for marker, expected, name, code, description, closing in (
        (
            '<main class="document-main">', core,
            "html_core_pages_match_current_projection", "PRD_HTML_CORE_CONTENT_DRIFT",
            "generated page content/order", "</main>",
        ),
        (
            '<nav class="sidebar-nav">', nav,
            "html_navigation_matches_current_projection", "PRD_HTML_NAV_CONTENT_DRIFT",
            "generated navigation content/order", "</nav>",
        ),
    ):
        matches = html_text.count(marker) == 1 and html_text.count(marker + expected + closing) == 1
        detail = (
            f"{description} matches the current canonical render projection"
            if matches else f"{description} differs from the current canonical render projection"
        )
        checks.append(HtmlCheck(name, matches, detail,
                                None if matches else Issue(code, "flow3.renderer", detail, path=relative_html)))

    try:
        layout_ok = html_text.count(reader_style()) == 1
    except OSError:
        layout_ok = False
    detail = "Game Design reader style matches current source" if layout_ok else "Game Design reader style differs"
    checks.append(HtmlCheck("html_reader_style_matches_current_source", layout_ok, detail,
                            None if layout_ok else Issue("PRD_HTML_READER_STYLE_DRIFT", "flow3.renderer", detail, path=relative_html)))

    expected_glossary = f"const glossary = {script_safe_json(glossary(typed))};\n  const tooltip ="
    glossary_matches = GLOSSARY_ASSIGN_RE.findall(html_text)
    glossary_ok = glossary_matches == [expected_glossary]
    detail = "Interactive glossary matches current projection" if glossary_ok else "Interactive glossary differs from current projection"
    checks.append(HtmlCheck(
        "html_glossary_matches_current_projection", glossary_ok, detail,
        None if glossary_ok else Issue("PRD_HTML_GLOSSARY_DRIFT", "flow3.renderer", detail, path=relative_html),
    ))

    if runtime_needed(core) or RUNTIME_MARKER in html_text:
        try:
            runtime_ok = (
                runtime_needed(core)
                and html_text.count(RUNTIME_MARKER) == 1
                and html_text.count(technical_reader_script()) == 1
            )
        except OSError:
            runtime_ok = False
        detail = (
            "Technical reader runtime matches the canonical source"
            if runtime_ok else "Technical reader runtime is missing, unexpected or altered"
        )
        checks.append(HtmlCheck(
            "html_technical_reader_matches_current_source", runtime_ok, detail,
            None if runtime_ok else Issue("PRD_HTML_TECHNICAL_READER_DRIFT", "flow3.renderer", detail, path=relative_html),
        ))

    if asset_required:
        try:
            extension_ok = (
                bool(assets)
                and all(html_text.count(markup) == 1 for p, markup in zip(plan, rendered) if p.domain == "assets")
                and html_text.count(production_assets_style()) == 1
                and html_text.count(production_assets_script()) == 1
                and checks[0].ok and checks[1].ok
            )
            detail = (
                "Production Assets pages, navigation, CSS, and JavaScript match the current sources"
                if extension_ok else "Production Assets pages, navigation, or static resources differ from the current sources"
            )
        except OSError as exc:
            extension_ok = False
            detail = f"Production Assets projection cannot be verified: {exc}"
        checks.append(HtmlCheck("html_production_assets_match_current_projection", extension_ok, detail,
                                None if extension_ok else Issue("PRD_HTML_ASSET_EXTENSION_DRIFT", "flow3.renderer", detail, path=relative_html)))
    return checks


def validate_html_contract(
    project: Path,
    data: dict[str, Any],
    data_path: Path,
    html_path: Path,
    *,
    render_data_sha: str | None = None,
) -> HtmlContractResult:
    relative_html = html_path.relative_to(project).as_posix()
    checks: list[HtmlCheck] = []
    expected = expected_page_ids(data)
    html_text = html_path.read_text(encoding="utf-8")
    facts = HtmlFacts()
    try:
        facts.feed(html_text)
    except Exception as exc:
        checks.append(
            HtmlCheck(
                "html_parse",
                False,
                str(exc),
                Issue("PRD_HTML_PARSE_FAILED", "flow3.renderer", str(exc), path=relative_html),
            )
        )
        return HtmlContractResult(tuple(checks), tuple(expected))

    checks.extend(_exact_projection_checks(project, data, html_text, relative_html))

    actual_render_data_sha = (
        render_data_sha if render_data_sha is not None else hashlib.sha256(data_path.read_bytes()).hexdigest()
    )
    bindings = facts.render_data_sha256
    binding_ok = (
        len(bindings) == 1 and SHA256_RE.fullmatch(bindings[0]) is not None and bindings[0] == actual_render_data_sha
    )
    if not bindings:
        detail = "rendered HTML is missing render-data-sha256 revision binding"
    elif len(bindings) != 1:
        detail = f"rendered HTML must contain exactly one render-data-sha256 binding; found {len(bindings)}"
    elif SHA256_RE.fullmatch(bindings[0]) is None:
        detail = "rendered HTML render-data-sha256 binding is invalid"
    elif bindings[0] != actual_render_data_sha:
        detail = "rendered HTML is stale relative to work/render-data.json"
    else:
        detail = "rendered HTML is bound to the current render-data revision"
    checks.append(
        HtmlCheck(
            "html_matches_current_render_data",
            binding_ok,
            detail,
            None if binding_ok else Issue("PRD_HTML_RENDER_SHA_STALE", "flow3.renderer", detail, path=relative_html),
        )
    )

    asset_path = project / "work" / "asset-requirements.md"
    asset_bindings = facts.asset_requirements_sha256
    if asset_path.is_file():
        actual_asset_sha = hashlib.sha256(asset_path.read_bytes()).hexdigest()
        asset_binding_ok = (
            len(asset_bindings) == 1
            and SHA256_RE.fullmatch(asset_bindings[0]) is not None
            and asset_bindings[0] == actual_asset_sha
        )
        asset_detail = (
            "rendered HTML is bound to current non-Voice Production Asset requirements"
            if asset_binding_ok
            else "rendered HTML asset-requirements binding is missing, invalid, duplicated, or stale"
        )
    else:
        asset_binding_ok = not asset_bindings
        asset_detail = (
            "no non-Voice Production Asset source or stale binding is present"
            if asset_binding_ok
            else "rendered HTML carries an asset binding but work/asset-requirements.md is absent"
        )
    checks.append(
        HtmlCheck(
            "html_matches_current_asset_requirements",
            asset_binding_ok,
            asset_detail,
            None
            if asset_binding_ok
            else Issue("PRD_HTML_ASSET_SHA_STALE", "flow3.renderer", asset_detail, path=relative_html),
        )
    )

    duplicates = sorted(key for key, count in Counter(facts.ids).items() if count > 1)
    checks.append(
        HtmlCheck(
            "html_ids_unique",
            not duplicates,
            f"duplicate ids: {duplicates}" if duplicates else "no duplicate HTML ids",
            None
            if not duplicates
            else Issue("PRD_HTML_ID_DUPLICATE", "flow3.renderer", f"duplicate ids: {duplicates}", path=relative_html),
        )
    )

    actual_pages = facts.document_section_ids
    downstream_pages = [
        section_id for section_id in actual_pages
        if "production-assets-page" in facts.section_classes.get(section_id, set())
    ]
    core_pages = [section_id for section_id in actual_pages if section_id not in downstream_pages]
    try:
        assets = projected_pages(
            data, project / "work" / "voice-production.md",
            include_voice='name="voice-production-sha256"' in html_text,
        )
        full_expected = [p.pid for p in reader_pages(cast(RenderData, data), assets)]
        page_set_ok = actual_pages == full_expected and core_pages == expected
    except (OSError, ValueError, KeyError, TypeError) as exc:
        full_expected = []
        page_set_ok = False
    page_detail = (
        f"PRD core matches expected order/set: {len(expected)} pages; additive Production Assets pages: {len(downstream_pages)}"
        if page_set_ok else f"expected pages {full_expected}; actual {actual_pages}"
    )
    checks.append(
        HtmlCheck(
            "generated_page_set_matches_current_render_data",
            page_set_ok,
            page_detail,
            None
            if page_set_ok
            else Issue("PRD_HTML_PAGE_SET_INVALID", "flow3.renderer", page_detail, path=relative_html),
        )
    )

    composition = document_composition_errors(data, facts)
    composition_ok = not composition
    composition_detail = "required Golden prototype markers are present" if composition_ok else "; ".join(composition)
    checks.append(
        HtmlCheck(
            "document_page_composition",
            composition_ok,
            composition_detail,
            None
            if composition_ok
            else Issue("PRD_HTML_COMPOSITION_INVALID", "flow3.renderer", composition_detail, path=relative_html),
        )
    )

    id_set = set(facts.ids)
    broken = sorted({target for target in facts.fragment_hrefs if target not in id_set})
    navigation_ok = not broken
    navigation_detail = f"broken targets: {broken}" if broken else "all fragment links resolve"
    checks.append(
        HtmlCheck(
            "fragment_navigation_reachable",
            navigation_ok,
            navigation_detail,
            None
            if navigation_ok
            else Issue("PRD_HTML_NAVIGATION_BROKEN", "flow3.renderer", navigation_detail, path=relative_html),
        )
    )

    document = data["document"]
    browser_title = "".join(facts.title_parts).strip()
    title = text_en(document["title"])
    title_ok = bool(title) and title.lower() in html_lib.unescape(browser_title).lower()
    title_detail = f"browser title: {browser_title!r}"
    checks.append(
        HtmlCheck(
            "browser_title_matches_project",
            title_ok,
            title_detail,
            None if title_ok else Issue("PRD_HTML_TITLE_MISMATCH", "flow3.renderer", title_detail, path=relative_html),
        )
    )
    return HtmlContractResult(tuple(checks), tuple(expected))
