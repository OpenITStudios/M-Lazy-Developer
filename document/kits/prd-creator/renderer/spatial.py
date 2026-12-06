from __future__ import annotations

import json
import math
from decimal import Decimal, localcontext

from shared.render_schema import SpatialLayoutData

from .core import context_block, esc, i18n, production_table, technical_table, txt
from .technical import disclosure


def _plot(layout: SpatialLayoutData) -> tuple[str, dict[str, int]]:
    # Preserve a single X/Z scale. Y remains exact in the coordinate table.
    xs = [point["xyz"][0] for point in layout["points"]]
    zs = [point["xyz"][2] for point in layout["points"]]
    width, height, margin = 760, 400, 35
    min_x, min_z = min(xs), min(zs)
    span_x, span_z = max(xs) - min_x, max(zs) - min_z
    scale = min((width - 2 * margin) / max(span_x, 1), (height - 2 * margin) / max(span_z, 1))
    left = (width - span_x * scale) / 2
    top = (height - span_z * scale) / 2
    positions = {
        point["id"]: (left + (point["xyz"][0] - min_x) * scale, top + (point["xyz"][2] - min_z) * scale)
        for point in layout["points"]
    }
    # Close projected points share a numbered label, never displaced geometry.
    anchors: list[tuple[float, float]] = []
    markers: dict[str, int] = {}
    for pid, (x, z) in positions.items():
        group = next(
            (i for i, (ax, az) in enumerate(anchors, 1) if math.hypot(x - ax, z - az) < 32),
            None,
        )
        if group is None:
            anchors.append((x, z))
            group = len(anchors)
        markers[pid] = group

    segments: list[str] = []
    drawn: set[tuple[tuple[float, float], tuple[float, float]]] = set()
    for route in layout["routes"]:
        for a, b in zip(route["points"], route["points"][1:]):
            start, end = positions[a], positions[b]
            if start == end or (start, end) in drawn:
                continue
            drawn.add((start, end))
            x1, z1 = start
            x2, z2 = end
            segments.append(
                f'<line x1="{x1:.2f}" y1="{z1:.2f}" x2="{x2:.2f}" y2="{z2:.2f}" '
                'stroke="currentColor" stroke-width="2" opacity=".8"/>'
            )
            length = math.hypot(x2 - x1, z2 - z1)
            if length < 24:
                continue
            dx, dz = (x2 - x1) / length, (z2 - z1) / length
            tx, tz = x1 + (x2 - x1) * .65, z1 + (z2 - z1) * .65
            bx, bz = tx - dx * 8, tz - dz * 8
            segments.append(
                f'<polygon points="{tx:.2f},{tz:.2f} {bx-dz*4:.2f},{bz+dx*4:.2f} '
                f'{bx+dz*4:.2f},{bz-dx*4:.2f}" fill="currentColor"/>'
            )
    dots = "".join(
        f'<circle cx="{x:.2f}" cy="{z:.2f}" r="3.5" fill="currentColor"/>'
        for x, z in dict.fromkeys(positions.values())
    )
    labels = "".join(
        f'<text x="{x:.2f}" y="{z-10:.2f}" text-anchor="middle" font-size="13" '
        f'font-weight="700" fill="currentColor">{i}</text>'
        for i, (x, z) in enumerate(anchors, 1)
    )
    name = esc(txt(layout["title"])["en"])
    svg = (
        f'<svg class="spatial-layout-plot" role="img" aria-label="{name} — X/Z waypoint plot" '
        f'viewBox="0 0 {width} {height}" style="display:block;width:100%;height:auto" '
        'xmlns="http://www.w3.org/2000/svg">'
        + "".join(segments) + dots + labels + "</svg>"
    )
    return svg, markers


def _translated_value(value: int | float, offset: int | float) -> str:
    # Enough precision for all accepted integer and finite float strings,
    # including the smallest subnormal and largest allowed magnitude.
    with localcontext() as context:
        context.prec = 400
        return str(Decimal(str(value)) + Decimal(str(offset)))


def _point_table(layout: SpatialLayoutData, markers: dict[str, int]) -> str:
    columns = ["Marker", "Point ID", "Location", "X (blocks)", "Y (blocks)", "Z (blocks)"]
    translations = layout.get("translations", [])
    if not translations:
        return technical_table(
            "Exact waypoint coordinates", columns,
            [
                [str(markers[point["id"]]), point["id"], point["label"], *(str(value) for value in point["xyz"])]
                for point in layout["points"]
            ],
        )

    rows: list[str] = []
    for point in layout["points"]:
        cells = [f"<td>{i18n(value)}</td>" for value in (str(markers[point["id"]]), point["id"], point["label"])]
        for axis, value in enumerate(point["xyz"]):
            values = [str(value), *(_translated_value(value, item["offset"][axis]) for item in translations)]
            encoded = esc(json.dumps(values, separators=(",", ":")))
            cells.append(
                f'<td><span class="i18n-text" data-coordinate-values="{encoded}" '
                f'data-en="{esc(values[0])}">{esc(values[0])}</span></td>'
            )
        rows.append("<tr>" + "".join(cells) + "</tr>")

    options = '<option value="0">Reference coordinates</option>' + "".join(
        f'<option value="{index}">{esc(txt(item["instance"])["en"])}</option>'
        for index, item in enumerate(translations, 1)
    )
    table = production_table(columns, rows, "technical-data-table", caption="Exact waypoint coordinates")
    return disclosure(
        "Exact waypoint coordinates",
        '<div data-spatial-instance=""><div data-technical-controls="" hidden>'
        '<label>Instance <select data-instance-select="" style="max-width:100%">'
        + options + '</select></label></div>' + table + '</div>',
    )


def _marker_key(layout: SpatialLayoutData, markers: dict[str, int]) -> str:
    # The exact XYZ table is closed on enhanced translated layouts. Keep the
    # identity of every plotted marker visible without duplicating coordinates.
    groups: dict[int, list[str]] = {}
    for point in layout["points"]:
        label = esc(txt(point["label"])["en"])
        groups.setdefault(markers[point["id"]], []).append(f'{label} ({esc(point["id"])})')
    entries = "".join(
        f"<li><strong>{number}</strong> — {'; '.join(labels)}</li>"
        for number, labels in groups.items()
    )
    return '<div class="spatial-marker-key"><p><strong>Marker key</strong></p><ul class="clean-list">' + entries + "</ul></div>"


def spatial_html(layout: SpatialLayoutData) -> str:
    svg, markers = _plot(layout)
    points = _point_table(layout, markers)
    route_note = (
        " Lines and arrowheads show supplied routes; short or overlapping segments may be indistinguishable."
        if layout["routes"] else ""
    )
    output = (
        context_block("Coordinate space", layout["coordinate_space"])
        + '<p>Top-down waypoint schematic: X+ right, Z+ down. Dots are projected points; nearby points '
        'may share a numbered marker.' + route_note + ' No terrain, obstacles or clearance are inferred.</p>'
        + svg
        + (_marker_key(layout, markers) if layout.get("translations") else "")
        + points
    )
    if layout["routes"]:
        output += technical_table(
            "Ordered routes",
            ["Route", "Ordered point IDs"],
            [[route["label"], " → ".join(route["points"])] for route in layout["routes"]],
        )
    if layout.get("translations"):
        output += (
            '<p>For the listed instances only, add the XYZ offset to each reference point. '
            'The translation does not rotate or mirror the layout.</p>'
            + technical_table(
                "Instance translations",
                ["Instance", "Offset X", "Offset Y", "Offset Z"],
                [[item["instance"], *(str(value) for value in item["offset"])] for item in layout["translations"]],
            )
        )
    return output
