from __future__ import annotations

from pathlib import Path
from typing import Any

from shared.render_schema import TechnicalTableData

from .core import esc, i18n, technical_table, txt

RUNTIME_MARKER = 'id="technical-reader-script"'
_RUNTIME_TRIGGERS = (
    'data-technical-filter=""',
    'data-technical-disclosure=""',
    'data-spatial-instance=""',
)


def runtime_needed(core: str) -> bool:
    return any(marker in core for marker in _RUNTIME_TRIGGERS)


def technical_reader_script() -> str:
    source = (Path(__file__).resolve().parent / "static" / "technical-reader.js").read_text(encoding="utf-8")
    return f'<script {RUNTIME_MARKER}>\n{source}</script>'


def disclosure(title: Any, content: str) -> str:
    # No-script fallback: complete content is present and initially open.
    # The enhancement closes it only after the script is available.
    return (
        '<details open class="terms-used-collapsible technical-disclosure" data-technical-disclosure="">'
        '<summary class="terms-used-summary">'
        f'<span class="terms-used-title">{i18n(title)}</span>'
        '<span class="terms-used-action" aria-hidden="true">'
        '<span class="terms-used-show-label">Show Details</span>'
        '<span class="terms-used-hide-label">Hide Details</span>'
        '<span class="terms-used-chevron"></span></span></summary>'
        f'<div class="terms-used-panel">{content}</div></details>'
    )


def technical_html(table: TechnicalTableData) -> str:
    body = technical_table(table["title"], table["columns"], table["rows"])
    filters = table.get("filter_columns", [])
    if filters:
        controls: list[str] = []
        for index in filters:
            name = txt(table["columns"][index])["en"]
            values = dict.fromkeys(txt(row[index])["en"] for row in table["rows"])
            options = '<option value="">All</option>' + "".join(
                f'<option value="{esc(value)}">{esc(value)}</option>' for value in values
            )
            controls.append(
                f'<label style="display:inline-block;margin:0 12px 8px 0;max-width:100%">{esc(name)} '
                f'<select data-filter-column="{index}" style="max-width:100%">{options}</select></label>'
            )
        body = (
            '<div data-technical-filter=""><div data-technical-controls="" hidden>'
            + "".join(controls)
            + '</div>' + body
            + '<p data-filter-empty="" hidden role="status">No matching rows.</p></div>'
        )
    if table.get("collapsed"):
        return disclosure(table["title"], body)
    return f'<h3 class="package-section-heading">{i18n(table["title"])}</h3>' + body
