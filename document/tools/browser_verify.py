#!/usr/bin/env python3
"""Verify a rendered PRD in a real headless Chrome session without extra dependencies."""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

DESKTOP_VIEWPORT = (1920, 1080)


class BrowserVerifyError(RuntimeError):
    """Raised when the real-browser verification contract cannot be proven."""


def _driver_path() -> str:
    candidates: list[str] = []
    configured = os.environ.get("CHROMEWEBDRIVER", "").strip()
    if configured:
        configured_path = Path(configured)
        candidates.append(str(configured_path / "chromedriver") if configured_path.is_dir() else str(configured_path))
    discovered = shutil.which("chromedriver")
    if discovered:
        candidates.append(discovered)
    candidates.extend(
        [
            "/usr/local/share/chromedriver-linux64/chromedriver",
            "/usr/bin/chromedriver",
        ]
    )
    for candidate in candidates:
        if Path(candidate).is_file():
            return candidate
    raise BrowserVerifyError("ChromeDriver is required for browser verification")


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def _request(base: str, method: str, path: str, payload: dict[str, Any] | None = None) -> Any:
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        f"{base}{path}",
        data=data,
        method=method,
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            body = response.read().decode("utf-8")
    except (urllib.error.URLError, TimeoutError) as exc:
        raise BrowserVerifyError(f"WebDriver request failed: {method} {path}: {exc}") from exc
    decoded = json.loads(body) if body else {}
    value = decoded.get("value") if isinstance(decoded, dict) else None
    if isinstance(value, dict) and value.get("error"):
        raise BrowserVerifyError(f"WebDriver error: {value.get('error')}: {value.get('message')}")
    return value


def _wait_driver(base: str, process: subprocess.Popen[str]) -> None:
    deadline = time.monotonic() + 10
    while time.monotonic() < deadline:
        if process.poll() is not None:
            stderr = process.stderr.read() if process.stderr is not None else ""
            raise BrowserVerifyError(f"ChromeDriver exited before startup: {stderr.strip()}")
        try:
            value = _request(base, "GET", "/status")
            if isinstance(value, dict) and value.get("ready") is True:
                return
        except BrowserVerifyError:
            time.sleep(0.1)
    raise BrowserVerifyError("ChromeDriver did not become ready")


def _execute(base: str, session_id: str, script: str, args: list[Any] | None = None) -> Any:
    return _request(
        base,
        "POST",
        f"/session/{session_id}/execute/sync",
        {"script": script, "args": args or []},
    )


def _browser_logs(base: str, session_id: str) -> list[dict[str, Any]]:
    value = _request(base, "POST", f"/session/{session_id}/se/log", {"type": "browser"})
    if not isinstance(value, list):
        raise BrowserVerifyError("ChromeDriver did not return browser console logs")
    return [item for item in value if isinstance(item, dict)]


def _snapshot(base: str, session_id: str) -> bytes:
    value = _request(base, "GET", f"/session/{session_id}/screenshot")
    if not isinstance(value, str):
        raise BrowserVerifyError("ChromeDriver did not return a screenshot")
    try:
        image = base64.b64decode(value, validate=True)
    except ValueError as exc:
        raise BrowserVerifyError("ChromeDriver screenshot was not valid base64") from exc
    if not image.startswith(b"\x89PNG\r\n\x1a\n") or len(image) < 5_000:
        raise BrowserVerifyError("Rendered screenshot is missing or implausibly small")
    return image


DOM_AUDIT = r"""
const ids = [...document.querySelectorAll('[id]')].map(node => node.id).filter(Boolean);
const seen = new Set();
const duplicateIds = [];
for (const id of ids) {
  if (seen.has(id) && !duplicateIds.includes(id)) duplicateIds.push(id);
  seen.add(id);
}
const hashLinks = [...document.querySelectorAll('a[href^="#"]')];
const missingTargets = hashLinks
  .map(link => link.getAttribute('href'))
  .filter(href => href && href.length > 1 && !document.getElementById(href.slice(1)));
const oldReaderControls = document.querySelectorAll('#themeModeSwitch,#viewModeSwitch,#sidebarToggle,.view-mode-panel,.theme-setting-row').length;
const hiddenSheets = [...document.querySelectorAll('.document-main > section.sheet')]
  .filter(section => getComputedStyle(section).display === 'none').length;
const invalidTabGroups = [...document.querySelectorAll('.package-tabs')].map((group, index) => {
  const links = [...group.querySelectorAll('.section-tab-link')];
  const current = links.filter(link => link.getAttribute('aria-current') === 'page');
  const active = links.filter(link => link.classList.contains('is-active'));
  return current.length === 1 && active.length === 1 && current[0] === active[0] ? null : index;
}).filter(value => value !== null);
const unnamedInteractive = [...document.querySelectorAll('a,button,input,select,textarea')].filter(node => {
  if (node.hasAttribute('hidden') || node.getAttribute('aria-hidden') === 'true') return false;
  const name = (node.getAttribute('aria-label') || node.getAttribute('title') || node.textContent || '').trim();
  return !name && !(node instanceof HTMLInputElement && (node.value || node.placeholder));
}).map(node => node.outerHTML.slice(0, 160));
const docWidth = Math.max(document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0);
const viewportWidth = window.innerWidth;
const viewportHeight = window.innerHeight;
const i18nNodes = [...document.querySelectorAll('.i18n-text')];
const emptyI18n = i18nNodes.filter(node => !(node.textContent || '').trim()).length;
const mainSheet = document.querySelector('.document-main .sheet');
const printFooter = mainSheet?.querySelector('.page-foot');
const screenFooterVisible = printFooter ? getComputedStyle(printFooter).display !== 'none' : false;
const readerSheets = [...document.querySelectorAll('.document-main > section[data-reader-domain]')];
const invalidReaderFooters = readerSheets.filter((section, index) => {
  const footer = section.querySelector('.page-foot');
  const number = footer?.querySelector('.footer-code')?.textContent.trim();
  const expected = `Page ${String(index + 1).padStart(2, '0')} / ${String(readerSheets.length).padStart(2, '0')}`;
  return !footer || getComputedStyle(footer).display === 'none' || number !== expected;
}).map(section => section.id);
const screenSheetMinHeightPx = mainSheet ? Number.parseFloat(getComputedStyle(mainSheet).minHeight) : 0;
const namedRequirementTables = [...document.querySelectorAll(
  '.document-main [data-reader-domain] :is(.quarry-build-table,.quarry-dev-table,.quarry-development-table)'
)];
let invalidGroupRowHeaders = 0;
let invalidNamedRequirementTables = 0;
for (const table of namedRequirementTables) {
  const expected = table.classList.contains('quarry-build-table') ? 4 : 3;
  const headers = [...table.querySelectorAll(':scope > thead > tr > th')];
  const rows = [...table.querySelectorAll(':scope > tbody > tr')];
  const named = rows.filter(row => !row.classList.contains('quarry-group-row'));
  if (headers.length !== expected || headers.some(th => th.textContent.trim() === 'No.')
      || !named.length || named.some(row => row.cells.length !== expected
          || !row.cells[0]?.matches('th.reader-requirement-label[scope="row"]'))) {
    invalidNamedRequirementTables++;
  }
  invalidGroupRowHeaders += rows.filter(row => row.classList.contains('quarry-group-row')
    && (row.cells.length !== 1 || !row.cells[0].matches('th[scope="row"]')
        || row.cells[0].colSpan !== expected)).length;
}
const repeatedGlossaryButtons = [...document.querySelectorAll('section.sheet')].flatMap(section => {
  const seen = new Set();
  return [...section.querySelectorAll('.glossary-term[data-glossary-key]')]
    .filter(button => {
      const key = button.dataset.glossaryKey;
      if (seen.has(key)) return true;
      seen.add(key);
      return false;
    }).map(button => section.id + ':' + button.dataset.glossaryKey);
});
const languageControlCount = document.querySelectorAll('#languageSwitch,[data-language-option],.sidebar-settings').length;
const alternateTextAttributes = document.querySelectorAll('.document-main [data-id],.sidebar-nav [data-id],.sidebar-brand [data-id],.mobile-sidebar-button [data-id]').length;
const requirementTable = document.querySelector('.document-main .production-table');
const tableHeader = requirementTable?.querySelector('thead th');
const semanticTables = [...document.querySelectorAll('.document-main .production-table, .document-main .score-table')];
const uncaptionedTables = semanticTables.filter(table => {
  const columns = [...table.querySelectorAll(':scope > thead > tr > th')];
  const rows = [...table.querySelectorAll(':scope > tbody > tr > th[scope="row"]')];
  return !table.querySelector(':scope > caption')
    || (columns.length === 0 && rows.length === 0)
    || columns.some(th => th.getAttribute('scope') !== 'col');
}).length;
const gameplayInfoTables = [...document.querySelectorAll(
  '.document-main .quarry-overview-table, .document-main .phase-overview-table'
)];
const gameplayInfoRows = gameplayInfoTables.flatMap(table =>
  [...table.querySelectorAll(':scope > tbody > tr')]
);
const emptyGameplayInfoTables = gameplayInfoTables.filter(table =>
  !table.querySelector(':scope > tbody > tr')
).length;
const invalidInfoRowHeaders = gameplayInfoRows.filter(row =>
  row.querySelectorAll(':scope > th.info-row-label[scope="row"]').length !== 1
).length;
const currentSidebarLinks = [...document.querySelectorAll('.sidebar-nav a[aria-current="location"]')];
const invalidSidebarCurrent = currentSidebarLinks.length !== 1
  || !currentSidebarLinks[0].dataset.target
  || !document.getElementById(currentSidebarLinks[0].dataset.target);
const readingFontSizePx = mainSheet ? Number.parseFloat(getComputedStyle(mainSheet).fontSize) : 0;
const tableFontSizePx = requirementTable ? Number.parseFloat(getComputedStyle(requirementTable).fontSize) : 0;
const tableHeaderFontSizePx = tableHeader ? Number.parseFloat(getComputedStyle(tableHeader).fontSize) : 0;
const overviewHeadingTag = document.querySelector('#summary .overview-heading')?.tagName || '';
const journeyHeadingTag = document.querySelector('#summary .gameplay-journey-heading')?.tagName || '';
const summaryDirectionHeadingTag = document.querySelector('#summary .summary-note-heading')?.tagName || '';
const summaryDirectionPresent = Boolean(
  document.querySelector('#summary .summary-note, #summary .summary-note-heading')
);
const journey = document.querySelector('.journey');
const journeyColumns = journey
  ? getComputedStyle(journey).gridTemplateColumns.split(/\s+/).filter(Boolean).length
  : 0;
return {
  readyState: document.readyState,
  title: document.title,
  language: document.documentElement.lang,
  sheetCount: document.querySelectorAll('.sheet').length,
  duplicateIds,
  missingTargets,
  invalidTabGroups,
  oldReaderControls,
  hiddenSheets,
  unnamedInteractive,
  viewportWidth,
  viewportHeight,
  horizontalOverflowPx: Math.max(0, docWidth - viewportWidth),
  i18nNodeCount: i18nNodes.length,
  emptyI18n,
  screenFooterVisible,
  invalidReaderFooters,
  screenSheetMinHeightPx,
  invalidGroupRowHeaders,
  namedRequirementTableCount: namedRequirementTables.length,
  invalidNamedRequirementTables,
  repeatedGlossaryButtons,
  languageControlCount,
  alternateTextAttributes,
  journeyColumns,
  uncaptionedTables,
  invalidInfoRowHeaders,
  gameplayInfoTableCount: gameplayInfoTables.length,
  gameplayInfoRowCount: gameplayInfoRows.length,
  emptyGameplayInfoTables,
  currentSidebarLocationCount: currentSidebarLinks.length,
  invalidSidebarCurrent,
  readingFontSizePx,
  tableFontSizePx,
  tableHeaderFontSizePx,
  overviewHeadingTag,
  journeyHeadingTag,
  summaryDirectionHeadingTag,
  summaryDirectionPresent,
};
"""

INTERACTION_AUDIT = r"""
const links = [...document.querySelectorAll('a[href^="#"]')].filter(link => {
  const href = link.getAttribute('href');
  return href && href.length > 1 && document.getElementById(href.slice(1));
});
const failures = [];
for (const link of links) {
  const href = link.getAttribute('href');
  link.click();
  if (window.location.hash !== href) failures.push(href);
}
const cleanHiddenTargets = [...document.querySelectorAll('.sidebar-nav a[data-target]')]
  .filter(link => link.getClientRects().length > 0)
  .filter(link => {
    const target = document.getElementById(link.dataset.target);
    return target && target.getClientRects().length === 0;
  })
  .map(link => link.dataset.target);
return {testedHashLinks: links.length, availableHashLinks: links.length, hashFailures: failures, cleanHiddenTargets};
"""



TECHNICAL_READER_AUDIT = r"""
const root = document.querySelector('.document-main');
const details = [...root.querySelectorAll('details[data-technical-disclosure]')];
const groups = [...root.querySelectorAll('[data-technical-filter]')];
const instances = [...root.querySelectorAll('[data-spatial-instance]')];
const failures = [];
const change = node => node.dispatchEvent(new Event('change', {bubbles:true}));
const shown = node => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
if (details.some(node => node.open)) failures.push('technical details not initially closed');
for (const node of details) {
  if (shown(node.querySelector('.terms-used-panel'))) failures.push('closed technical panel is visible');
  node.querySelector('summary').click();
  if (!node.open || !shown(node.querySelector('.terms-used-panel'))) {
    failures.push('technical disclosure does not expose its panel');
  }
}
if ([...root.querySelectorAll('[data-technical-controls]')].some(node => !shown(node))) {
  failures.push('technical reader control is not visible when opened');
}
const referenceValues = [...root.querySelectorAll('[data-coordinate-values]')].map(node => node.textContent);
const allRows = [...root.querySelectorAll('[data-technical-filter] tbody > tr')];
for (const group of groups) {
  const selectors = [...group.querySelectorAll('select[data-filter-column]')];
  const rows = [...group.querySelectorAll('tbody > tr')];
  if (rows.some(row => row.hidden)) failures.push('initial filter hides data');
  for (const selector of selectors) {
    for (const option of [...selector.options].slice(1)) {
      selector.value = option.value;
      change(selector);
      for (const row of rows) {
        const expected = selectors.every(node => !node.value ||
          row.cells[Number(node.dataset.filterColumn)].querySelector('[data-en]').dataset.en === node.value);
        if (row.hidden === expected || shown(row) !== expected) failures.push('column filter mismatch');
      }
      const empty = group.querySelector('[data-filter-empty]');
      const hasRows = rows.some(row => !row.hidden);
      if (empty.hidden !== hasRows || shown(empty) === hasRows) failures.push('empty filter status mismatch');
    }
    // Keep the current selection to exercise intersections with later columns.
  }
}
for (const group of instances) {
  const select = group.querySelector('select[data-instance-select]');
  for (const option of [...select.options].slice(1)) {
    select.value = option.value;
    change(select);
    for (const cell of group.querySelectorAll('[data-coordinate-values]')) {
      if (cell.textContent !== JSON.parse(cell.dataset.coordinateValues)[Number(option.value)]) {
        failures.push('instance selection mismatch');
      }
    }
  }
}
const selects = [...root.querySelectorAll('select[data-filter-column],select[data-instance-select]')];
const selects = [...root.querySelectorAll('select[data-filter-column],select[data-instance-select]')];
for (const node of selects) { node.selectedIndex = 0; change(node); }
if (allRows.some(row => row.hidden || !shown(row))
    || [...root.querySelectorAll('[data-coordinate-values]')].some((node, i) =>
      node.textContent !== referenceValues[i] || !shown(node))) {
  failures.push('reader reset did not restore the complete reference view');
}
for (const node of details) node.open = false;
return {failures, filter_tables:groups.length, instance_tables:instances.length, disclosures:details.length};
"""


REQUIREMENTS_AUDIT = r"""
const details = [...document.querySelectorAll('.document-main details[data-technical-disclosure]')];
const originalOpened = details.map(node => node.open);
for (const node of details) node.open = true;
const tables = [...document.querySelectorAll(
  '.document-main .quarry-build-table, .document-main .quarry-development-table, '
  + '.document-main .quarry-dev-table, .document-main .technical-data-table'
)];
const buildTables = tables.filter(table => table.classList.contains('quarry-build-table'));
const failures = [];
let visible = true;
let anyOverflow = false;
let scrollable = true;
for (const table of tables) {
  const wrap = table.closest('.production-table-wrap');
  const owner = table.closest('section')?.id || 'unknown-section';
  const tableVisible = table.getClientRects().length > 0
    && getComputedStyle(table).visibility !== 'hidden';
  if (!tableVisible) {
    visible = false;
    failures.push(owner + ': table hidden');
  }
  if (!wrap) {
    scrollable = false;
    failures.push(owner + ': scroll wrapper missing');
    continue;
  }
  const overflow = wrap.scrollWidth > wrap.clientWidth + 2;
  anyOverflow ||= overflow;
  if (overflow) {
    const previous = wrap.scrollLeft;
    wrap.scrollLeft = wrap.scrollWidth;
    const canScroll = wrap.scrollLeft > 0;
    wrap.scrollLeft = previous;
    if (!canScroll) {
      scrollable = false;
      failures.push(owner + ': wide table cannot scroll');
    }
  }
}
const plots = [...document.querySelectorAll('.document-main svg.spatial-layout-plot')];
for (const key of document.querySelectorAll('.document-main .spatial-marker-key')) {
  if (!key.getClientRects().length || key.closest('details') || !key.querySelector('li')) {
    failures.push('translated spatial marker key is missing or hidden');
    visible = false;
  }
}
for (const plot of plots) {
  const owner = plot.closest('section')?.id || 'unknown-section';
  const bounds = plot.getBoundingClientRect();
  if (!bounds.width || !bounds.height || !plot.getAttribute('aria-label')
      || getComputedStyle(plot).visibility === 'hidden') {
    failures.push(owner + ': spatial layout missing visible geometry or accessible name');
    visible = false;
  }
}
// Measure the whole page before restoring disclosure state. A scrollable
// table wrapper alone does not prove the expanded document fits the viewport.
const expandedOverflow = Math.max(0, Math.max(
  document.documentElement.scrollWidth, document.body ? document.body.scrollWidth : 0
) - window.innerWidth);
if (expandedOverflow > 0) failures.push('expanded requirements cause page-level horizontal overflow');
details.forEach((node, index) => { node.open = originalOpened[index]; });
// One representative Build screenshot per desktop viewport; all tables above
// receive the structural and scroll checks, not just the first package.
const table = [...buildTables].sort((a, b) => b.rows.length - a.rows.length)[0];
const wrap = table?.closest('.production-table-wrap');
if (table && wrap) table.scrollIntoView({block:'start', behavior:'instant'});
return {
  present:buildTables.length > 0,
  visible:tables.length > 0 && visible,
  horizontal_overflow:anyOverflow,
  expanded_horizontal_overflow_px:expandedOverflow,
  horizontal_scroll_ok:tables.length > 0 && scrollable,
  tables_checked:tables.length,
  build_tables_checked:buildTables.length,
  spatial_plots_checked:plots.length,
  failures,
  screenshot_section:table?.closest('section')?.id || '',
  table_width:table?.scrollWidth || 0,
  wrap_width:wrap?.clientWidth || 0
};
"""



def _dom_errors(dom: dict[str, Any], label: str) -> list[str]:
    errors: list[str] = []
    if dom.get("readyState") != "complete":
        errors.append(f"{label}: document did not finish loading")
    if not str(dom.get("title") or "").strip():
        errors.append(f"{label}: document title is empty")
    if int(dom.get("sheetCount") or 0) < 1:
        errors.append(f"{label}: no rendered .sheet pages found")
    if dom.get("duplicateIds"):
        errors.append(f"{label}: duplicate DOM ids: {dom['duplicateIds']}")
    if dom.get("missingTargets"):
        errors.append(f"{label}: missing hash navigation targets: {dom['missingTargets']}")
    if dom.get("invalidTabGroups"):
        errors.append(
            f"{label}: package tab groups lack exactly one matching active/current tab: {dom['invalidTabGroups']}"
        )
    if int(dom.get("oldReaderControls") or 0):
        errors.append(f"{label}: obsolete view/theme controls remain")
    if int(dom.get("hiddenSheets") or 0):
        errors.append(f"{label}: complete document has hidden technical sheets")
    if dom.get("unnamedInteractive"):
        errors.append(f"{label}: interactive controls without accessible names: {dom['unnamedInteractive'][:5]}")
    if int(dom.get("horizontalOverflowPx") or 0) > 2:
        errors.append(f"{label}: document has horizontal viewport overflow: {dom['horizontalOverflowPx']}px")
    if int(dom.get("emptyI18n") or 0) > 0:
        errors.append(f"{label}: empty localized text nodes: {dom['emptyI18n']}")
    if dom.get("repeatedGlossaryButtons"):
        errors.append(f"{label}: repeated interactive glossary terms: {dom['repeatedGlossaryButtons'][:5]}")
    if int(dom.get("namedRequirementTableCount") or 0) < 2 or int(dom.get("invalidNamedRequirementTables") or 0):
        errors.append(f"{label}: named requirement table headers or row coverage are invalid")
    if int(dom.get("invalidGroupRowHeaders") or 0):
        errors.append(f"{label}: grouped requirement rows have no semantic row heading")
    if (dom.get("viewportWidth"), dom.get("viewportHeight")) != DESKTOP_VIEWPORT:
        errors.append(f"{label}: actual viewport is not 1920x1080")
    if not dom.get("screenFooterVisible") or dom.get("invalidReaderFooters"):
        errors.append(f"{label}: logical reader footers missing or out of order")
    if float(dom.get("screenSheetMinHeightPx") or 0) > 1:
        errors.append(f"{label}: desktop sheet still enforces a fixed page minimum height")
    if dom.get("language") != "en":
        errors.append(f"{label}: English-only document uses an unexpected language")
    if int(dom.get("languageControlCount") or 0):
        errors.append(f"{label}: language controls remain in the English-only reader")
    if int(dom.get("alternateTextAttributes") or 0):
        errors.append(f"{label}: Indonesian text metadata remains in rendered pages")
    if int(dom.get("uncaptionedTables") or 0) > 0:
        errors.append(f"{label}: generated tables lack captions or accessible headers")
    if (
        int(dom.get("gameplayInfoTableCount") or 0) < 1
        or int(dom.get("gameplayInfoRowCount") or 0) < 1
        or int(dom.get("emptyGameplayInfoTables") or 0) > 0
    ):
        errors.append(f"{label}: Gameplay Information row-header coverage is missing")
    if int(dom.get("invalidInfoRowHeaders") or 0) > 0:
        errors.append(f"{label}: Gameplay Information table labels are not row headers")
    if dom.get("invalidSidebarCurrent") or int(dom.get("currentSidebarLocationCount") or 0) != 1:
        errors.append(f"{label}: sidebar does not mark exactly one valid current location")
    direction_present = dom.get("summaryDirectionPresent")
    direction_tag = dom.get("summaryDirectionHeadingTag")
    if (dom.get("overviewHeadingTag") != "H2" or dom.get("journeyHeadingTag") != "H3"
            or direction_present is not False or direction_tag):
        errors.append(f"{label}: Overview heading hierarchy or retired direction block is invalid")
    if float(dom.get("readingFontSizePx") or 0) < 16:
        errors.append(f"{label}: document body text is below the 16px reading floor")
    if float(dom.get("tableFontSizePx") or 0) < 14:
        errors.append(f"{label}: requirement table text is below the 14px reading floor")
    if float(dom.get("tableHeaderFontSizePx") or 0) < 12:
        errors.append(f"{label}: requirement table header text is below the 12px floor")
    if int(dom.get("journeyColumns") or 0) > 6:
        errors.append(f"{label}: Gameplay Journey exceeds six desktop columns")
    return errors


def verify(html_path: Path, screenshot_path: Path | None = None) -> dict[str, Any]:
    html_path = html_path.resolve()
    if not html_path.is_file():
        raise BrowserVerifyError(f"Rendered PRD not found: {html_path}")

    port = _free_port()
    base = f"http://127.0.0.1:{port}"
    process = subprocess.Popen(
        [_driver_path(), f"--port={port}"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        text=True,
    )
    session_id = ""
    try:
        _wait_driver(base, process)
        session = _request(
            base,
            "POST",
            "/session",
            {
                "capabilities": {
                    "alwaysMatch": {
                        "browserName": "chrome",
                        "goog:chromeOptions": {
                            "args": [
                                "--headless=new",
                                "--no-sandbox",
                                "--disable-gpu",
                                "--allow-file-access-from-files",
                            ]
                        },
                        "goog:loggingPrefs": {"browser": "ALL"},
                    }
                }
            },
        )
        if not isinstance(session, dict) or not isinstance(session.get("sessionId"), str):
            raise BrowserVerifyError("ChromeDriver did not create a valid session")
        session_id = session["sessionId"]
        width, height = DESKTOP_VIEWPORT
        _request(
            base, "POST", f"/session/{session_id}/goog/cdp/execute",
            {"cmd": "Emulation.setDeviceMetricsOverride", "params": {
                "width": width, "height": height, "deviceScaleFactor": 1, "mobile": False,
            }},
        )
        _request(base, "POST", f"/session/{session_id}/url", {"url": html_path.as_uri()})

        deadline = time.monotonic() + 10
        ready = False
        while time.monotonic() < deadline:
            ready = _execute(base, session_id, "return document.readyState === 'complete';") is True
            if ready:
                break
            time.sleep(0.05)
        if not ready:
            raise BrowserVerifyError("Rendered PRD did not reach document.readyState=complete")

        errors: list[str] = []
        dom = _execute(base, session_id, DOM_AUDIT)
        if not isinstance(dom, dict):
            raise BrowserVerifyError("Browser DOM audit did not return a structured result")
        label = f"desktop {width}x{height}"
        errors.extend(_dom_errors(dom, label))
        screenshot = _snapshot(base, session_id)
        viewport_entry = {
            "requested_width": width,
            "requested_height": height,
            "actual_width": dom.get("viewportWidth"),
            "actual_height": dom.get("viewportHeight"),
            "horizontal_overflow_px": dom.get("horizontalOverflowPx"),
            "screenshot_sha256": hashlib.sha256(screenshot).hexdigest(),
            "screenshot_bytes": len(screenshot),
        }
        requirements = _execute(base, session_id, REQUIREMENTS_AUDIT)
        if not isinstance(requirements, dict):
            raise BrowserVerifyError("Requirements audit returned no structured result")
        viewport_entry["requirements"] = requirements
        if not requirements.get("present") or not requirements.get("visible"):
            errors.append(f"{label}: required Build/Development table is missing or hidden")
        if not requirements.get("horizontal_scroll_ok"):
            errors.append(f"{label}: wide Build/Development table cannot scroll horizontally")
        if requirements.get("failures"):
            errors.extend(f"{label}: {issue}" for issue in requirements["failures"])
        requirement_screenshot = None
        if requirements.get("present") and requirements.get("visible"):
            requirement_screenshot = _snapshot(base, session_id)
            viewport_entry["requirements_screenshot_sha256"] = hashlib.sha256(requirement_screenshot).hexdigest()
            viewport_entry["requirements_screenshot_bytes"] = len(requirement_screenshot)
        _execute(base, session_id, "window.scrollTo(0, 0); return true;")

        interaction = _execute(base, session_id, INTERACTION_AUDIT)
        if not isinstance(interaction, dict):
            raise BrowserVerifyError("Browser interaction audit did not return a structured result")
        if interaction.get("hashFailures"):
            errors.append(f"hash navigation interaction failed: {interaction['hashFailures']}")
        if interaction.get("cleanHiddenTargets"):
            errors.append(f"Overview navigation links target hidden pages: {interaction['cleanHiddenTargets']}")

        technical = _execute(base, session_id, TECHNICAL_READER_AUDIT)
        if not isinstance(technical, dict):
            raise BrowserVerifyError("Technical reader audit returned no structured result")
        if technical.get("failures"):
            errors.extend(f"technical reader: {issue}" for issue in technical["failures"])
        interaction["technical_reader"] = technical

        severe_logs = [
            item for item in _browser_logs(base, session_id) if str(item.get("level", "")).upper() == "SEVERE"
        ]
        if severe_logs:
            errors.append(
                "browser console contains SEVERE entries: "
                + "; ".join(str(item.get("message") or "")[:240] for item in severe_logs[:5])
            )

        if screenshot_path is not None:
            screenshot_path.parent.mkdir(parents=True, exist_ok=True)
            screenshot_path.write_bytes(screenshot)
            if requirement_screenshot is not None:
                destination = screenshot_path.with_name(
                    f"{screenshot_path.stem}-requirements-{width}{screenshot_path.suffix}"
                )
                destination.write_bytes(requirement_screenshot)

        return {
            "status": "pass" if not errors else "fail",
            "errors": errors,
            "html": html_path.as_posix(),
            "dom": dom,
            "viewports": [viewport_entry],
            "interaction": interaction,
            "severe_console_count": len(severe_logs),
            "screenshot_sha256": hashlib.sha256(screenshot).hexdigest(),
            "screenshot_bytes": len(screenshot),
        }
    finally:
        if session_id:
            try:
                _request(base, "DELETE", f"/session/{session_id}")
            except BrowserVerifyError:
                pass
        process.terminate()
        try:
            process.wait(timeout=3)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait(timeout=3)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path, help="rendered prd.html to verify")
    parser.add_argument("--screenshot", type=Path, help="optional PNG evidence path")
    args = parser.parse_args()
    try:
        result = verify(args.html, args.screenshot)
    except (BrowserVerifyError, OSError, ValueError, json.JSONDecodeError) as exc:
        print(json.dumps({"status": "fail", "errors": [str(exc)]}, indent=2), file=sys.stderr)
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["status"] == "pass" else 1


if __name__ == "__main__":
    raise SystemExit(main())
