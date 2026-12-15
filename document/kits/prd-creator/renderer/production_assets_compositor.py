from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from shared.assets import ASSET_CATEGORIES, AssetEntry, AssetRequirements, AssetSection, parse_asset_requirements
from shared.lifecycle import load_voice_state
from shared.topology import ordered_owner_ids, production_page_id, require_owner
from shared.voice import (
    VOICE_MODEL_LABELS,
    VoiceProduction,
    VoiceRequirement,
    parse_production,
    parse_requirements,
    selected_voice,
)

from .core import bi, esc, i18n, slug, txt
from .pages import ReaderPage, reader_icon, reader_page
from .production_assets import (
    SCRIPT_MARKER,
    STYLE_MARKER,
    performance_html,
    production_assets_script,
    production_assets_style,
)
from .template_adapter import TemplateAdapter

TYPE_PRIORITY = {"MODEL": 10, "ITEM": 20, "UI / TEXT": 30, "UI / GRAPHIC": 30, "AUDIO": 40, "PARTICLE": 50}


@dataclass(frozen=True)
class SectionPresentation:
    owner_id: str
    title: str
    package_label: Any
    page_id: str


@dataclass(frozen=True)
class ProductionItem:
    item_id: str
    title: str
    type_label: str
    function_text: str
    moment_id: str
    moment: str
    moment_order: int
    sort_order: int
    asset_id: str = ""
    asset_brief: str = ""
    size: str = ""
    content: str = ""
    selected_voice: str = ""
    duration: str = ""
    voice_id: str = ""
    voice_type: str = ""
    necessity: str = ""
    channel: str = ""
    generation_model: str = ""
    when: str = ""
    purpose: str = ""
    performance_intent: str = ""
    must_communicate: tuple[str, ...] = ()
    must_not_add_repeat: tuple[str, ...] = ()
    timing_constraint: str = ""
    is_voice: bool = False


def _presentation(render_data: dict[str, Any], owner_id: str) -> SectionPresentation:
    target = require_owner(render_data, owner_id)
    page_id = production_page_id(render_data, owner_id)
    return SectionPresentation(target.owner_id, target.title, target.label, page_id)


def _asset_entries(section: AssetSection | None) -> list[AssetEntry]:
    if section is None:
        return []
    return [entry for category in ASSET_CATEGORIES for entry in section.categories.get(category, [])]


def _copy_button(target_id: str, label: str) -> str:
    return (
        f'<button class="pa-copy-button" data-pa-copy="{esc(target_id)}" type="button">'
        f'{reader_icon("copy")}<span class="pa-copy-label" aria-live="polite">{esc(label)}</span></button>'
    )


def _moment_registry(
    asset_section: AssetSection | None,
    requirements: dict[str, VoiceRequirement],
    owner_id: str,
) -> dict[str, tuple[str, int]]:
    registry: dict[str, tuple[str, int]] = {}
    if asset_section is not None:
        for moment_id, order in sorted(asset_section.moment_order.items(), key=lambda item: item[1]):
            registry[moment_id] = (asset_section.moment_titles[moment_id], order)

    next_order = max((order for _, order in registry.values()), default=0) + 1
    for requirement in requirements.values():
        if requirement.owner_id != owner_id:
            continue
        existing = registry.get(requirement.moment_id)
        if existing is not None:
            if existing[0] != requirement.moment:
                raise ValueError(
                    f"Moment ID {requirement.moment_id} has conflicting Asset/Voice titles: "
                    f"{existing[0]!r} vs {requirement.moment!r}"
                )
            continue
        registry[requirement.moment_id] = (requirement.moment, next_order)
        next_order += 1
    return registry


def _asset_to_item(entry: AssetEntry, page_id: str, registry: dict[str, tuple[str, int]]) -> ProductionItem:
    moment_title, moment_order = registry[entry.moment_id]
    return ProductionItem(
        item_id=f"{page_id}-build-{slug(entry.asset_id)}",
        title=entry.title,
        type_label=entry.type_label,
        function_text=entry.function_text,
        moment_id=entry.moment_id,
        moment=moment_title,
        moment_order=moment_order,
        sort_order=entry.order,
        asset_id=entry.asset_id,
        asset_brief=entry.asset_brief,
        size=entry.size,
        content=entry.content,
    )


def _voice_to_item(
    entry: Any,
    doc: VoiceProduction,
    page_id: str,
    requirement: VoiceRequirement,
    registry: dict[str, tuple[str, int]],
    order: int,
) -> ProductionItem:
    moment_title, moment_order = registry[requirement.moment_id]
    return ProductionItem(
        item_id=f"{page_id}-build-{slug(entry.voice_id)}",
        title=f"{entry.speaker} — {entry.title}",
        type_label="AUDIO",
        function_text=" ".join(requirement.function.replace("_", " ").split()).capitalize(),
        moment_id=requirement.moment_id,
        moment=moment_title,
        moment_order=moment_order,
        sort_order=order,
        content=entry.performance,
        selected_voice=selected_voice(doc.cast, entry.speaker) or "Voice selection pending",
        duration=entry.duration,
        voice_id=entry.voice_id,
        voice_type=requirement.voice_type,
        necessity=requirement.necessity,
        channel=requirement.channel,
        generation_model=doc.generation_model,
        when=requirement.trigger,
        purpose=requirement.purpose,
        performance_intent=entry.performance_intent,
        must_communicate=requirement.must_communicate,
        must_not_add_repeat=requirement.must_not_add_repeat,
        timing_constraint=requirement.timing_constraint,
        is_voice=True,
    )


def _item_sort_key(item: ProductionItem) -> tuple[int, int, str]:
    return TYPE_PRIORITY[item.type_label], item.sort_order, item.title.casefold()


def _reader_section_title(meta: SectionPresentation) -> str:
    label = txt(meta.package_label)["en"].strip()
    name = meta.title.strip()
    if label.casefold() == name.casefold():
        return name
    if label.casefold().startswith("objective"):
        short_name = re.sub(r"^The\s+", "", name, flags=re.I)
        return f"{label} · {short_name}"
    if label.casefold() == "introduction":
        return f"Introduction · {name}"
    if label.casefold() == "ending":
        return f"Ending · {name}"
    if label.casefold() == "shared":
        return "Shared Assets"
    return f"{label} · {name}" if label else name


def _build_item_html(item: ProductionItem) -> str:
    exact = ""
    if item.content:
        if item.is_voice:
            target = "voice-prompt-" + item.item_id.split("-build-")[-1]
            exact = (
                '<div class="pa-exact pa-audio-prompt"><div class="pa-exact-head">'
                f"<span>3. Final Voice Script</span>{_copy_button(target, 'Copy Prompt')}</div>"
                f'<pre class="voice-script-text" id="{esc(target)}">{esc(item.content)}</pre>'
                f'<div class="voice-script-display">{performance_html(item.content)}</div></div>'
            )
        else:
            target = f"{item.item_id}-copy"
            exact = (
                '<div class="pa-exact"><div class="pa-exact-head">'
                f"<span>Player Text</span>{_copy_button(target, 'Copy Text')}</div>"
                f'<pre class="pa-content" id="{esc(target)}">\n{esc(item.content)}</pre></div>'
            )
    meta = '<div class="pa-build-meta-row"><b>Function</b><span>' + esc(item.function_text) + "</span></div>"
    if item.is_voice:
        model_label = VOICE_MODEL_LABELS.get(item.generation_model, "Not selected")
        meta += (
            '<div class="pa-build-meta-row"><b>Map Voice ID</b><span>'
            + esc(item.voice_id) + "</span></div>"
        )
        for label, value in (("Voice Type", item.voice_type), ("Necessity", item.necessity), ("Channel", item.channel)):
            meta += f'<div class="pa-build-meta-row"><b>{esc(label)}</b><span>{esc(value)}</span></div>'
        meta += (
            '<div class="pa-build-meta-row"><b>Purpose</b><span>'
            + esc(item.purpose) + "</span></div>"
        )
        meta += (
            '<div class="pa-build-meta-row"><b>Voice / target profile</b><span>'
            + esc(item.selected_voice) + "</span></div>"
        )
        meta += (
            '<div class="pa-build-meta-row"><b>Generation model</b><span>'
            + esc(model_label) + "</span></div>"
        )
        meta += (
            '<div class="pa-build-meta-row"><b>Duration (estimated, not measured)</b><span>'
            + esc(item.duration) + "</span></div>"
        )
        if item.timing_constraint:
            meta += (
                '<div class="pa-build-meta-row"><b>Required timing</b><span>'
                + esc(item.timing_constraint) + "</span></div>"
            )
        if item.must_not_add_repeat:
            forbidden = "".join(f"<li>{esc(value)}</li>" for value in item.must_not_add_repeat)
            meta += (
                '<div class="pa-build-meta-row"><b>Do not add / repeat</b>'
                f'<ul class="pa-voice-guardrails">{forbidden}</ul></div>'
            )
        required = "".join(f"<li>{esc(value)}</li>" for value in item.must_communicate)
        intent = item.performance_intent or (
            "No separate acting explanation recorded. Review the final script's "
            "vocal tags and wording; audio performance is not yet verified."
        )
        focus = (
            '<div class="pa-voice-focus">'
            '<div class="pa-voice-context"><b>When it plays</b><span>'
            + esc(item.when) + "</span></div>"
            '<div class="pa-voice-meaning"><b>1. What must be communicated</b>'
            f'<ul class="pa-voice-required">{required}</ul></div>'
            '<div class="pa-voice-meaning"><b>2. Delivery and reason</b>'
            f'<p>{esc(intent)}</p></div>'
            + exact
            + '<details class="pa-voice-details"><summary>Production details and guardrails</summary>'
            f'<div class="pa-build-meta">{meta}</div></details>'
            '</div>'
        )
    else:
        meta = '<div class="pa-build-meta-row pa-function">' + esc(item.function_text) + "</div>"
        if item.asset_brief:
            brief_label = "Requirements"
            summary, *details = item.asset_brief.split("\n")
            brief_html = f"<span>{esc(summary)}</span>" if summary else ""
            if details:
                brief_html += "<ul>" + "".join(f"<li>{esc(detail[2:])}</li>" for detail in details) + "</ul>"
            meta += (
                '<div class="pa-build-meta-row"><b>' + brief_label + "</b>" + brief_html + "</div>"
            )
        if item.size:
            meta += (
                '<div class="pa-build-meta-row"><b>Size</b><span>' + esc(item.size) + "</span></div>"
            )
        focus = f'<div class="pa-build-meta">{meta}</div>{exact}'
    type_class = "pa-type-ui-text" if item.type_label == "UI / GRAPHIC" else "pa-type-" + slug(item.type_label)
    cls = "pa-row pa-row-voice" if item.is_voice else "pa-build-row pa-row"
    icon = {"MODEL": "assets", "ITEM": "item", "UI / TEXT": "ui",
            "UI / GRAPHIC": "ui", "AUDIO": "audio", "PARTICLE": "particle"}[item.type_label]
    asset_identity = f' data-asset-id="{esc(item.asset_id)}"' if not item.is_voice else ""
    return (
        f'<article class="{cls}" id="{esc(item.item_id)}" data-moment-id="{esc(item.moment_id)}"{asset_identity}><div class="pa-build-head">'
        f'<h4>{reader_icon(icon)}{esc(item.title)}</h4><span class="pa-type {type_class}">{esc(item.type_label)}</span></div>'
        f'<p class="reader-asset-moment">{esc(item.moment)}</p>{focus}</article>'
    )


def _deliverables_html(items: list[ProductionItem]) -> str:
    titles: dict[str, str] = {}
    for item in items:
        if item.moment_id in titles and titles[item.moment_id] != item.moment:
            raise ValueError(f"Moment ID {item.moment_id} has conflicting display titles")
        titles[item.moment_id] = item.moment
    sections = []
    for label, audio in (("Visual", False), ("Audio", True)):
        group = [item for item in items if (item.is_voice or item.type_label == "AUDIO") == audio]
        if group:
            children = "".join(
                _build_item_html(item)
                for item in sorted(group, key=lambda item: (item.moment_order, _item_sort_key(item)))
            )
            sections.append(
                f'<div class="pa-moment"><div class="pa-moment-head"><h3>{label}</h3></div>'
                f'<div class="pa-build-list">{children}</div></div>'
            )
    return "".join(sections)


def _voice_owner_map(voice_doc: VoiceProduction) -> dict[str, Any]:
    return {section.owner_id: section for section in voice_doc.sections}


def _requirements_by_owner(requirements: dict[str, VoiceRequirement]) -> dict[str, set[str]]:
    result: dict[str, set[str]] = {}
    for requirement in requirements.values():
        result.setdefault(requirement.owner_id, set()).add(requirement.voice_id)
    return result


def _assert_delivery_voice_cast(work: Path, voice_doc: VoiceProduction | None) -> None:
    if voice_doc is None:
        return
    state_path = work.parent / "state" / "voice-state.yaml"
    if not state_path.is_file():
        return
    state = load_voice_state(state_path)
    if state.status != "voice_delivery_ready":
        return
    speakers = sorted({entry.speaker for section in voice_doc.sections for entry in section.entries})
    missing = [speaker for speaker in speakers if not selected_voice(voice_doc.cast, speaker)]
    if missing:
        raise ValueError(
            "voice_delivery_ready cannot render unresolved Voice Cast selection/profile for: " + ", ".join(missing)
        )


def _asset_pages(
    render_data: dict[str, Any],
    assets: AssetRequirements | None,
    voice_doc: VoiceProduction | None,
    requirements_path: Path,
) -> list[ReaderPage]:
    asset_map = {section.owner_id: section for section in (assets.sections if assets else ())}
    voice_map = _voice_owner_map(voice_doc) if voice_doc else {}
    owners = set(asset_map) | set(voice_map)
    requirements = parse_requirements(requirements_path) if voice_doc else {}
    requirement_owners = _requirements_by_owner(requirements)
    brand = render_data["document"].get("brand") or render_data["document"]["title"]
    pages: list[ReaderPage] = []

    for owner_id in ordered_owner_ids(render_data, owners):
        meta = _presentation(render_data, owner_id)
        asset_section = asset_map.get(owner_id)
        voice_section = voice_map.get(owner_id)
        registry = _moment_registry(asset_section, requirements, owner_id)
        items = [_asset_to_item(entry, meta.page_id, registry) for entry in _asset_entries(asset_section)]
        if voice_section and voice_doc:
            section_ids = {entry.voice_id for entry in voice_section.entries}
            expected_ids = requirement_owners.get(owner_id, set())
            if section_ids != expected_ids:
                missing = sorted(expected_ids - section_ids)
                extra = sorted(section_ids - expected_ids)
                raise ValueError(f"Voice Owner ID parity mismatch for {owner_id}; missing={missing}, extra={extra}")
            for order, entry in enumerate(voice_section.entries, 1):
                requirement = requirements[entry.voice_id]
                if requirement.owner_id != owner_id:
                    raise ValueError(f"Voice requirement Owner ID mismatch for {entry.voice_id}")
                items.append(_voice_to_item(entry, voice_doc, meta.page_id, requirement, registry, order))
        if not items:
            continue
        body = (
            '<header class="pa-shell">'
            f'<h2>{esc(_reader_section_title(meta))}</h2></header><div class="pa-moments">{_deliverables_html(items)}</div>'
        )
        pages.append(
            reader_page(
                meta.page_id,
                f"PA-{len(pages) + 1:02d}",
                bi("Production Assets", "Aset Produksi"),
                body,
                context=meta.title,
                header=bi("Production Assets", "Aset Produksi"),
                footer_title=bi("Production Assets", "Aset Produksi"),
                brand=brand,
                role="production-assets",
                classes="sheet professional-only production-assets-page",
            )
        )
    if not pages:
        raise ValueError("Production Assets contain no renderable accepted sections")
    return pages


def projected_pages(
    render_data: dict[str, Any], voice_production_path: Path, *, include_voice: bool = True
) -> list[ReaderPage]:
    """Project optional pages/navigation from canonical sources without touching generated HTML.

    A later Voice draft must not invalidate an already-rendered PRD/Asset bundle
    until Voice is actually part of that bundle.
    """
    work = voice_production_path.parent
    asset_path = work / "asset-requirements.md"
    requirements_path = work / "voice-requirements.md"
    has_assets = asset_path.is_file()
    has_voice = include_voice and voice_production_path.is_file()
    if not has_assets and not has_voice:
        return []
    if has_voice and not requirements_path.is_file():
        raise ValueError("Voice Production requires current work/voice-requirements.md")
    assets = parse_asset_requirements(asset_path) if has_assets else None
    voice_doc = parse_production(voice_production_path) if has_voice else None
    _assert_delivery_voice_cast(work, voice_doc)
    return _asset_pages(render_data, assets, voice_doc, requirements_path)


def inject_asset_resources(adapter: TemplateAdapter, voice_production_path: Path) -> None:
    work = voice_production_path.parent
    asset_path = work / "asset-requirements.md"
    requirements_path = work / "voice-requirements.md"
    if STYLE_MARKER in adapter.source or SCRIPT_MARKER in adapter.source:
        raise ValueError("Production Assets extension already exists in rendered HTML")
    head_additions = production_assets_style()
    if asset_path.is_file():
        asset_sha = hashlib.sha256(asset_path.read_bytes()).hexdigest()
        head_additions += f'\n<meta content="{asset_sha}" name="asset-requirements-sha256"/>'
    if voice_production_path.is_file():
        requirements_sha = hashlib.sha256(requirements_path.read_bytes()).hexdigest()
        production_sha = hashlib.sha256(voice_production_path.read_bytes()).hexdigest()
        head_additions += f'\n<meta content="{requirements_sha}" name="voice-requirements-sha256"/>'
        head_additions += f'\n<meta content="{production_sha}" name="voice-production-sha256"/>'
    adapter.inject_head(head_additions)
    adapter.inject_body(production_assets_script())
