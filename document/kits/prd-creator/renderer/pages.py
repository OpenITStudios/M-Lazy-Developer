from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from shared.render_schema import (
    DeveloperData,
    DevelopmentRequirementGroupData,
    GameplayFlowData,
    GlobalDevelopmentData,
    LevelRequirementGroupData,
    PackageData,
    RenderData,
    SpatialLayoutData,
    TechnicalTableData,
    TermData,
)

from .core import (
    bi,
    cards,
    cell_html,
    completion_html,
    context_block,
    document_identity,
    esc,
    flow_cards,
    i18n,
    join_text,
    note_grid,
    page,
    present,
    production_table,
    score_html,
    sequence,
    terms,
    txt,
)
from .spatial import spatial_html
from .technical import technical_html

# Decorative icons accompany explicit text labels; never replace accessible names.
_READER_ICONS = {
    "overview": '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    "gameplay": '<rect x="3" y="7" width="18" height="10" rx="4"/><path d="M7 12h4M9 10v4M16 11h.01M18 13h.01"/>',
    "production": '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    "map": '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
    "assets": '<path d="m12 3 9 5v8l-9 5-9-5V8l9-5Zm0 10v8M3 8l9 5 9-5"/>',
    "development": '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/>',
    "ui": '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    "audio": '<path d="M3 9h4l5-4v14l-5-4H3V9Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    "particle": '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',
    "item": '<path d="m12 3 8 5-8 13L4 8l8-5ZM4 8h16"/>',
    "copy": '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
}


def reader_icon(name: str) -> str:
    return (
        '<svg class="reader-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" '
        'stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" '
        'aria-hidden="true" focusable="false">' + _READER_ICONS[name] + '</svg>'
    )


GOLDEN_GLOBAL_TITLES = {
    "development-overview": bi("Development Overview", "Development Overview"),
    "game-system": bi("Game System", "Game System"),
    "data-reset": bi("Data and Reset", "Data dan Reset"),
    "gameplay-development": bi("Gameplay Development", "Gameplay Development"),
}

GOLDEN_GLOBAL_PAGE_IDS = {
    "development-overview": "development-overview",
    "game-system": "shared-systems",
    "data-reset": "shared-data-reset",
    "gameplay-development": "phase-development",
}

DOMAIN_LABELS = {
    "overview": bi("Overview", "Gambaran Umum"),
    "gameplay": bi("Gameplay Flow", "Alur Gameplay"),
    "map": bi("Production / Map Design", "Produksi / Desain Map"),
    "assets": bi("Production / Asset Design", "Produksi / Desain Aset"),
    "development": bi("Production / Game Development", "Produksi / Pengembangan Game"),
}
ROLE_DOMAINS = {
    "": "overview", "gameplay-flow": "gameplay", "gameplay-overview": "gameplay",
    "level-design": "map", "production-assets": "assets",
    "developer": "development", "developer-overview": "development",
}


@dataclass
class ReaderPage:
    """Presentation-only page; source identities stay unchanged."""
    pid: str
    code: str
    title: Any
    body: str
    options: dict[str, Any] = field(default_factory=dict)

    @property
    def domain(self) -> str:
        return ROLE_DOMAINS[self.options.get("role", "")]

    @property
    def label(self) -> Any:
        value = self.options.get("context") or self.title
        if self.options.get("role") == "gameplay-overview":
            return join_text(value, bi("Rules & Player Flow", "Aturan & Alur Player"), sep=" — ")
        return value

    def render(self, starts_domain: bool) -> str:
        options = dict(self.options)
        header = ""
        if starts_domain and self.domain != "overview":
            label = DOMAIN_LABELS[self.domain]
            # Production breadcrumb is needed only when entering a new discipline.
            production = '<span class="reader-domain-parent">Production</span>' if self.domain in {"map", "assets", "development"} else ""
            title = txt(label)["en"].removeprefix("Production / ")
            header = (
                '<header class="reader-domain-heading">' + production
                + f'<h2>{reader_icon(self.domain)}{esc(title)}</h2></header>'
            )
        return page(self.pid, self.code, self.title, self.body, **options,
                    reader_domain=self.domain, reader_heading=header)


def reader_page(pid: str, code: str, title: Any, body: str, **options: Any) -> ReaderPage:
    return ReaderPage(pid, code, title, body, options)


def reader_style() -> str:
    css = (Path(__file__).parent / "static" / "game-design-reader.css").read_text(encoding="utf-8")
    return '<style id="game-design-reader-style">' + css + '</style>'


def heading(value: Any) -> str:
    return f'<h3 class="package-section-heading">{i18n(value)}</h3>'


def _technical_tables(tables: list[TechnicalTableData]) -> str:
    return "".join(technical_html(table) for table in tables)


def _spatial_layouts(layouts: list[SpatialLayoutData]) -> str:
    return "".join(heading(layout["title"]) + spatial_html(layout) for layout in layouts)


def overview(data: RenderData) -> ReaderPage:
    document = data["document"]
    overview_data = data["overview"]
    brand = document.get("brand") or document["title"]

    facts = overview_data["facts"]
    facts_html = (
        f'<div class="fact"><b>{i18n(bi("Game Type", "Jenis Game"))}</b><span>{i18n(document["document_type"])}</span></div>'
        + "".join(
            f'<div class="fact"><b>{i18n(item["label"])}</b><span>{i18n(item["value"])}</span></div>'
            for item in facts
        )
    )
    journey_items = overview_data["journey"]
    journey_html = "".join(
        f"<article><small>{index:02d}</small><strong>{i18n(item['title'])}</strong>"
        f"<p>{i18n(item['description'])}</p></article>"
        for index, item in enumerate(journey_items, 1)
    )
    journey_columns = max(1, min(len(journey_items), 6))
    # CSS owns responsive tracks; the inline custom property carries data only.
    journey_style = f' data-journey-count="{len(journey_items)}" style="--journey-columns:{journey_columns}"'

    subtitle = document.get("subtitle")
    subtitle_html = (
        f'<p class="subtitle">{i18n(subtitle)}</p>'
        if subtitle and txt(subtitle)["en"].strip() != "Gameplay & Development Specification" else ""
    )
    body = (
        '<h2 class="overview-heading">01. Overview</h2>'
        + subtitle_html
        + heading(bi("Game Concept", "Konsep Game"))
        + f'<p>{i18n(overview_data["project_context"])}</p>'
        + f'<p>{i18n(overview_data["main_experience"])}</p>'
        + heading(bi("Game Information", "Informasi Game"))
        + f'<div class="facts three">{facts_html}</div>'
        + f'<h3 class="package-section-heading gameplay-journey-heading">{i18n(bi("Gameplay Journey", "Perjalanan Gameplay"))}</h3>'
        + f'<div class="journey"{journey_style}>{journey_html}</div>'
    )
    context = bi(
        f"Game Design · v{document['version']}",
        f"Game Design · v{document['version']}",
    )
    return reader_page(
        "summary",
        "01",
        bi("Overview", "Gambaran Umum"),
        body,
        context=context,
        classes="sheet clean-visible",
        brand=brand,
        footer_title=bi("Overview", "Gambaran Umum"),
        identity=document_identity(document["title"], "Game Design", f"Design Revision: {document['version']}"),
    )


def _story_flow(item: GameplayFlowData) -> str:
    body = ['<div class="story-flow">']
    for index, beat in enumerate(item["beats"], 1):
        body.append(f'<h3><span class="story-stage-index">{index:02d}.</span> {i18n(beat["title"])}</h3>')
        description = beat["description"]
        if isinstance(description, list):
            body.extend(f"<p>{i18n(paragraph)}</p>" for paragraph in description)
        else:
            body.append(f"<p>{i18n(description)}</p>")
    body.append("</div>")
    return "".join(body)


def flow_page_id(item: GameplayFlowData, index: int) -> str:
    # ID, not position, owns the link. A consolidated package flow may be first.
    return "flow-start" if item["id"] == "journey-begins" else f"flow-{item['id']}"


def flow_phase(item: GameplayFlowData, index: int) -> str:
    return "dev-flow" if item["id"] == "journey-begins" else f"dev-{item['id']}"


def flow_pages(data: RenderData) -> list[ReaderPage]:
    pages: list[ReaderPage] = []
    brand = data["document"].get("brand") or data["document"]["title"]
    packages = {package["id"]: package for package in data["packages"]}

    for index, item in enumerate(data["gameplay_flow"]):
        page_id = flow_page_id(item, index)
        body = f"<h2>{i18n(item['title'])}</h2>"
        if item.get("eyebrow"):
            body += f'<p class="eyebrow">{i18n(item["eyebrow"])}</p>'
        body += f'<p class="section-intro">{i18n(item["narrative_context"])}</p>'
        body += _story_flow(item)

        package = packages.get(item["id"])
        visible_terms = package.get("terms", []) if package is not None else item.get("terms", [])
        body += terms(visible_terms, f"{page_id}-terms-used-details", glossary_enabled=True)
        pages.append(
            reader_page(
                page_id,
                f"02{chr(65 + index)}",
                item["title"],
                body,
                context=item["title"],
                header=bi("02 — Gameplay Flow", "02 — Alur Gameplay"),
                footer_title=join_text(
                    bi("Gameplay Flow", "Alur Gameplay"),
                    item["title"],
                    sep=" · ",
                ),
                brand=brand,
                phase=flow_phase(item, index),
                role="gameplay-flow",
                classes="sheet clean-visible story-page glossary-enabled-page",
            )
        )
    return pages


def _golden_global_title(item: GlobalDevelopmentData) -> Any:
    return GOLDEN_GLOBAL_TITLES[item["id"]]


def global_page_id(item: GlobalDevelopmentData) -> str:
    return GOLDEN_GLOBAL_PAGE_IDS[item["id"]]


def _requirement_group(title: Any, columns: int) -> str:
    return (
        f'<tr class="quarry-group-row">'
        f'<th scope="row" colspan="{columns}"><b>{i18n(title)}</b></th></tr>'
    )


def _requirement_label(title: Any, code: Any = None, subtitle: Any = None) -> str:
    """Keep explicit source codes, never invent display ordinals for named items."""
    label = f"<b>{i18n(title)}</b>"
    if present(code):
        label += f'<small class="reader-source-code">{i18n(code)}</small>'
    if present(subtitle):
        label += f"<small>{i18n(subtitle)}</small>"
    return f'<th scope="row" class="reader-requirement-label">{label}</th>'


def _development_requirement_rows(groups: list[DevelopmentRequirementGroupData]) -> list[str]:
    rows: list[str] = []
    for group in groups:
        rows.append(_requirement_group(group["title"], 3))
        for item in group["items"]:
            rows.append(
                f"<tr>{_requirement_label(item['title'], item.get('code'))}"
                f"<td>{cell_html(item['details'])}</td><td>{cell_html(item['result'])}</td></tr>"
            )
    return rows


def _dedupe_terms(items: list[TermData]) -> list[TermData]:
    output: list[TermData] = []
    seen: set[str] = set()
    for item in items:
        key = str(item["key"]).casefold()
        if key in seen:
            continue
        seen.add(key)
        output.append(item)
    return output


def _global_terms(items: list[GlobalDevelopmentData]) -> list[TermData]:
    output: list[TermData] = []
    for item in items:
        output.extend(item.get("terms") or [])
    return _dedupe_terms(output)


def global_pages(data: RenderData) -> list[ReaderPage]:
    pages: list[ReaderPage] = []
    items = data["global_development"]
    brand = data["document"].get("brand") or data["document"]["title"]
    for index, item in enumerate(items):
        page_id = global_page_id(item)
        title = _golden_global_title(item)
        body = (
            f'<h2 class="development-package-title">{i18n(title)}</h2>'
            f'<p class="development-package-subtitle">{i18n(item.get("subtitle") or bi("Project-wide development", "Pengembangan tingkat project"))}</p>'
            + context_block(join_text(title, bi("Overview", "Gambaran Umum")), item["overview"])
        )
        if item["flow"]:
            body += heading(bi("System Flow", "Alur Sistem"))
            body += flow_cards(item["flow"], "quarry-development-flow")
        if item["requirements"]:
            body += heading(bi("Development Requirements", "Kebutuhan Pengembangan"))
            body += production_table(
                [
                    bi("Setup", "Setup"),
                    bi("Development Requirements", "Kebutuhan Pengembangan"),
                    bi("System Result", "Hasil Sistem"),
                ],
                _development_requirement_rows(item["requirements"]),
                "quarry-dev-table",
                caption=bi("Development Requirements", "Kebutuhan Pengembangan"),
            )
        body += _spatial_layouts(item.get("spatial_layouts", []))
        body += _technical_tables(item.get("technical_tables", []))
        if item.get("notes"):
            body += heading(bi("Important Development Notes", "Catatan Pengembangan Penting"))
            body += note_grid(item["notes"])
        body += terms(item.get("terms", []), f"{page_id}-terms-used-details", glossary_enabled=True)
        pages.append(
            reader_page(
                page_id,
                f"03{chr(65 + index)}",
                title,
                body,
                context=title,
                header=bi("03 — Development", "03 — Development"),
                footer_title=join_text(bi("Development", "Development"), title, sep=" · "),
                brand=brand,
                phase="dev-system",
                clean_target="summary",
                role="developer-overview",
                classes="sheet professional-only quarry-package-page phase-package-page global-development-page glossary-enabled-page",
            )
        )
    return pages


def _gameplay_info_rows(package: PackageData) -> list[str]:
    gameplay = package["gameplay"]
    result_model = gameplay["result_model"]
    result_label = (
        bi("Scoring Criteria", "Kriteria Scoring")
        if result_model["mode"] == "scored"
        else bi("Completion Criteria", "Kriteria Penyelesaian")
    )
    pairs = [
        (bi("Game Purpose", "Tujuan Gameplay"), gameplay["purpose"]),
        (bi("Gameplay Time", "Waktu Gameplay"), gameplay["gameplay_time"]),
        (bi("Starting Condition", "Kondisi Awal"), gameplay["start_condition"]),
        (bi("End Condition", "Kondisi Selesai"), gameplay["end_condition"]),
        (bi("Fail Condition", "Kondisi Gagal"), gameplay["blocked_or_fail_condition"]),
        (result_label, result_model["summary"]),
        (bi("Result", "Hasil"), gameplay["result"]),
    ]
    return [
        f'<tr><th scope="row" class="info-row-label"><b>{i18n(label)}</b></th>'
        f'<td>{cell_html(value)}</td></tr>'
        for label, value in pairs
    ]


def _level_requirement_rows(groups: list[LevelRequirementGroupData]) -> list[str]:
    rows: list[str] = []
    for group in groups:
        rows.append(_requirement_group(group["title"], 4))
        for item in group["items"]:
            label = _requirement_label(item["object"], item.get("code"), item.get("subtitle"))
            rows.append(
                f"<tr>{label}<td>{cell_html(item['area_size'])}</td>"
                f"<td>{cell_html(item['build_and_visual'])}</td>"
                f"<td>{cell_html(item['gameplay_function'])}</td></tr>"
            )
            for child in item.get("children", []):
                child_label = _requirement_label(child["object"], child.get("code"))
                rows.append(
                    f'<tr class="quarry-child-row">{child_label}'
                    f"<td>{cell_html(child['area_size'])}</td>"
                    f"<td>{cell_html(child['build_and_visual'])}</td>"
                    f"<td>{cell_html(child['gameplay_function'])}</td></tr>"
                )
    return rows


def _developer_requirement_rows(developer: DeveloperData, package_rules: list[Any]) -> list[str]:
    rows = _development_requirement_rows(developer["requirements"])
    scoring = developer.get("scoring")
    if scoring is not None:
        rows.append(_requirement_group(bi("Scoring Setup", "Setup Scoring"), 3))
        rows.append(
            f"<tr>{_requirement_label(scoring['score_name'])}"
            f"<td>{score_html(scoring)}</td>"
            f"<td>{cell_html(scoring['final_result_relationship'])}</td></tr>"
        )
    else:
        completion = developer.get("completion_data")
        if completion is None:
            raise ValueError("validated completion-only developer is missing completion_data")
        rows.append(_requirement_group(bi("Completion and Data", "Completion dan Data"), 3))
        rows.append(
            f"<tr>{_requirement_label(completion['completion_name'])}"
            f"<td>{completion_html(completion)}</td>"
            f"<td>{cell_html(completion['handoff_result'])}</td></tr>"
        )

    rows.append(_requirement_group(bi("Reset Setup", "Setup Reset"), 3))
    rows.append(
        f"<tr>{_requirement_label(bi('Reset', 'Reset'))}"
        f"<td>{cell_html(developer['reset'])}</td><td>{cell_html(developer['reset_result'])}</td></tr>"
    )
    # Reuse exact authored rule text only. Never infer ownership from similar prose.
    represented = "".join(
        cell_html(item["details"]) + cell_html(item["result"])
        for group in developer["requirements"] for item in group["items"]
    )
    represented += cell_html(developer["reset"]) + cell_html(developer["reset_result"])
    if scoring is not None:
        represented += score_html(scoring) + cell_html(scoring["final_result_relationship"])
    else:
        represented += completion_html(completion) + cell_html(completion["handoff_result"])
    unmatched = [rule for rule in package_rules if i18n(rule) not in represented]
    if unmatched:
        # Existing projects may have unassigned obligations. Preserve them in the
        # system requirement table until explicit authoring reconciliation.
        rows.append(
            f"<tr>{_requirement_label(bi('Additional system requirements', 'Kebutuhan sistem tambahan'))}"
            f"<td>{cell_html(unmatched)}</td><td></td></tr>"
        )
    return rows


def _package_title(title: Any, label: Any) -> str:
    subtitle = (
        f'<p class="development-package-subtitle">{i18n(label)}</p>'
        if txt(title)["en"].strip().casefold() != txt(label)["en"].strip().casefold()
        else ""
    )
    return f'<h2 class="development-package-title">{i18n(title)}</h2>' + subtitle


def package_pages(data: RenderData) -> list[ReaderPage]:
    pages: list[ReaderPage] = []
    packages = data["packages"]
    brand = data["document"].get("brand") or data["document"]["title"]
    for package_index, package in enumerate(packages, 1):
        package_id = package["id"]
        package_label = package["package_label"]
        package_title = package["title"]
        gameplay = package["gameplay"]
        level = package["level_design"]
        developer = package["developer"]

        gameplay_body = (
            _package_title(package_title, package_label)
            + cards(
                [(bi("Objective", "Tujuan"), join_text(gameplay["main_objective"], gameplay["context"]))]
            )
            + heading(bi("Gameplay Information", "Informasi Gameplay"))
            + production_table(
                [bi("Category", "Kategori"), bi("Details", "Detail")],
                _gameplay_info_rows(package),
                "quarry-overview-table",
                caption=bi("Gameplay Information", "Informasi Gameplay"),
            )
            + heading(bi("Player Flow", "Alur Player"))
            + sequence(gameplay["player_flow"])
            + terms(
                package.get("terms", []),
                f"dev-{package_id}-requirement-terms-used-details",
                glossary_enabled=True,
            )
        )
        pages.append(
            reader_page(
                f"dev-{package_id}-requirement",
                f"03{package_index}A",
                package_label,
                gameplay_body,
                context=package_title,
                header=bi("03 — Development", "03 — Development"),
                footer_title=join_text(bi("Gameplay Overview", "Gambaran Gameplay"), package_title, sep=" · "),
                brand=brand,
                phase=f"dev-{package_id}",
                role="gameplay-overview",
                classes="sheet clean-visible quarry-package-page phase-package-page role-gameplay-overview glossary-enabled-page",
            )
        )

        level_body = (
            _package_title(package_title, package_label)
            + context_block(bi("Design Overview", "Gambaran Desain"), level["overview"])
            + heading(bi("Map Design Flow", "Alur Desain Map"))
            + flow_cards(level["flow"], "quarry-design-flow")
            + _spatial_layouts(level.get("spatial_layouts", []))
            + heading(bi("Build Requirements", "Kebutuhan Build"))
            + production_table(
                [
                    bi("Object", "Objek"),
                    bi("Area Size", "Ukuran Area"),
                    bi("Build and Visual Requirements", "Kebutuhan Build dan Visual"),
                    bi("Gameplay Function", "Fungsi Gameplay"),
                ],
                _level_requirement_rows(level["requirements"]),
                "quarry-build-table",
                caption=bi("Build Requirements", "Kebutuhan Build"),
            )
            + _technical_tables(level.get("technical_tables", []))
            + (
                heading(bi("Important Build Notes", "Catatan Build Penting"))
                + note_grid(level["notes"])
                if level.get("notes")
                else ""
            )
            + terms(package.get("terms", []), f"dev-{package_id}-level-terms-used-details", glossary_enabled=True)
        )
        pages.append(
            reader_page(
                f"dev-{package_id}-level",
                f"03{package_index}B",
                package_label,
                level_body,
                context=package_title,
                header=bi("03 — Development", "03 — Development"),
                footer_title=join_text(bi("Level Design", "Level Design"), package_title, sep=" · "),
                brand=brand,
                phase=f"dev-{package_id}",
                role="level-design",
                classes="sheet professional-only quarry-package-page phase-package-page glossary-enabled-page",
            )
        )

        developer_body = (
            _package_title(package_title, package_label)
            + context_block(bi("System Overview", "Gambaran Sistem"), developer["overview"])
            + heading(bi("System Flow", "Alur Sistem"))
            + flow_cards(developer["flow"], "quarry-development-flow")
            + heading(bi("Development Requirements", "Kebutuhan Pengembangan"))
            + f'<div id="dev-{esc(package_id)}-acceptance">'
            + production_table(
                [
                    bi("Setup", "Setup"),
                    bi("Development Requirements", "Kebutuhan Pengembangan"),
                    bi("System Result", "Hasil Sistem"),
                ],
                _developer_requirement_rows(developer, package["acceptance"]),
                "quarry-development-table",
                caption=bi("Development Requirements", "Kebutuhan Pengembangan"),
            )
            + "</div>"
            + _spatial_layouts(developer.get("spatial_layouts", []))
            + _technical_tables(developer.get("technical_tables", []))
            + (
                heading(bi("Important Development Notes", "Catatan Pengembangan Penting"))
                + note_grid(developer["notes"])
                if developer.get("notes")
                else ""
            )
            + terms(
                package.get("terms", []),
                f"dev-{package_id}-developer-terms-used-details",
                glossary_enabled=True,
            )
        )
        pages.append(
            reader_page(
                f"dev-{package_id}-developer",
                f"03{package_index}C",
                package_label,
                developer_body,
                context=package_title,
                header=bi("03 — Development", "03 — Development"),
                footer_title=join_text(bi("Developer", "Developer"), package_title, sep=" · "),
                brand=brand,
                phase=f"dev-{package_id}",
                role="developer",
                classes="sheet professional-only quarry-package-page phase-package-page glossary-enabled-page",
            )
        )
    return pages


def glossary(data: RenderData) -> dict[str, list[dict[str, Any]]]:
    """Project phase-aware glossary entries in English only."""
    introductory_flow = next(
        (item for item in data["gameplay_flow"] if item["id"] == "journey-begins"), None
    )
    phases: dict[str, list[TermData]] = {
        "flow": list(introductory_flow.get("terms") or []) if introductory_flow else [],
        "system": _global_terms(data["global_development"]),
    }
    for package in data["packages"]:
        phases[package["id"]] = list(package.get("terms") or [])

    result: dict[str, list[dict[str, Any]]] = {}
    for phase, terms in phases.items():
        entries: list[dict[str, Any]] = []
        for term in _dedupe_terms(terms):
            label = txt(term["label"])["en"]
            definition = txt(term["definition"])["en"]
            aliases = term.get("aliases") or []
            if isinstance(aliases, dict):
                aliases = aliases.get("en", [])
            entries.append(
                {
                    "key": term["key"],
                    "label": {"en": label},
                    "definition": {"en": definition},
                    "aliases": {"en": list(dict.fromkeys([label, *aliases]))},
                }
            )
        if entries:
            result[phase] = entries
    return result


def reader_pages(data: RenderData, assets: list[ReaderPage] | None = None) -> list[ReaderPage]:
    packages = package_pages(data)
    flows = {p.options["phase"]: p for p in flow_pages(data)}
    journey: list[ReaderPage] = []
    intro = flows.pop("dev-flow", None)
    if intro is not None:
        journey.append(intro)
    # Narrative is optional per package; package order is the complete chronology.
    for rule in (p for p in packages if p.domain == "gameplay"):
        story = flows.pop(rule.options["phase"], None)
        if story is not None:
            journey.append(story)
        journey.append(rule)
    if flows:
        raise ValueError(f"unmatched gameplay narrative phases: {sorted(flows)}")
    return [
        overview(data), *journey,
        *(p for p in packages if p.domain == "map"),
        *(assets or []),
        *(p for p in packages if p.domain == "development"),
        *global_pages(data),
    ]


def render_reader_pages(pages: list[ReaderPage]) -> list[str]:
    return [p.render(index == 0 or pages[index - 1].domain != p.domain)
            for index, p in enumerate(pages)]


def navigation(pages: list[ReaderPage]) -> str:
    """One directly reachable link per page, in document reading order."""
    summary = (
        '<a class="nav-link" data-target="summary" href="#summary">'
        f'<span class="reader-nav-icon">{reader_icon("overview")}</span>'
        f'<span class="nav-copy">{i18n(DOMAIN_LABELS["overview"])}</span></a>'
    )

    def group(icon: str, title: Any, inner: str, *, professional: bool = False) -> str:
        classes = "nav-group professional-nav" if professional else "nav-group"
        return (
            f'<div class="{classes}"><button aria-expanded="false" class="nav-group-toggle" type="button">'
            f'<span class="reader-nav-icon">{reader_icon(icon)}</span><span class="nav-copy">{i18n(title)}</span>'
            '<span aria-hidden="true" class="group-chevron"></span></button>'
            f'<div class="nav-submenu">{inner}</div></div>'
        )

    def links(domain: str) -> str:
        result = []
        for p in pages:
            if p.domain != domain:
                continue
            target = esc(p.pid)
            label = (f'<span class="production-assets-objective-name">{esc(txt(p.label)["en"])}</span>'
                     if domain == "assets" else i18n(p.label))
            result.append(f'<a data-target="{target}" href="#{target}">{label}</a>')
        return "".join(result)

    gameplay = group("gameplay", DOMAIN_LABELS["gameplay"], links("gameplay"))
    sections = []
    for domain, label in (
        ("map", bi("A. Map Design", "A. Desain Map")),
        ("assets", bi("B. Asset Design", "B. Desain Aset")),
        ("development", bi("C. Game Development", "C. Pengembangan Game")),
    ):
        children = links(domain)
        if children:
            sections.append(
                f'<div class="reader-production-label">{reader_icon(domain)}{i18n(label)}</div>' + children
            )
    production = group("production", bi("Production", "Produksi"), "".join(sections), professional=True)
    return summary + gameplay + production
