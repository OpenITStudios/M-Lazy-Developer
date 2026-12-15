"""Read-only requirement location evidence and semantic review prompts.

PRD-TRACE markers prove location, never semantic correctness.
"""

from __future__ import annotations

import hashlib
import json
import re
from itertools import islice
from pathlib import Path
from typing import Any

from shared.assets import ASSET_CATEGORIES, parse_asset_requirements
from shared.intake import (
    SourceRecord,
    load_intake_state,
    load_requirement_register,
    load_source_inventory,
    sha256_file,
    validate_flow2_state,
)
from shared.issues import Issue, SourceParseError
from shared.paths import resolve_project_path
from shared.state import StateError
from shared.topology import require_owner
from shared.voice import parse_requirements

MARKER = re.compile(r"^\s*<!-- PRD-TRACE: (REQ-\d{3,}) -->\s*$")
HINT = re.compile(r"<!--\s*PRD-TRACE\b", re.IGNORECASE)
HEADING = re.compile(r"^(#{1,6})\s+(.+?)\s*$")
CONTENT = "work/content.md"
HTML_CODE_START = re.compile(r"^<(pre|code|script|style)\b", re.IGNORECASE)
SOURCE_LINES = re.compile(r"^(.+?)#L([1-9][0-9]*)(?:-L([1-9][0-9]*))?$")
FENCE_OPEN = re.compile(r"^(`{3,}|~{3,})")
LIST_ITEM = re.compile(r"^(?:[-*+]|[0-9]+[.)])\s+")
CLAIM_PREVIEW_MAX_LINES = 12
CLAIM_PREVIEW_MAX_CHARS = 1600


def _is_indented_code(line: str) -> bool:
    """CommonMark indented code is not live PRD evidence."""
    spaces = len(line) - len(line.lstrip(" "))
    return spaces >= 4 or line[spaces:].startswith("\t")


def _issue(code: str, message: str, line: int | None = None, field: str = "") -> dict[str, object]:
    return Issue(code, "prd.traceability", message, path=CONTENT, line=line, field=field).as_dict()


def _next_claim(lines: list[str], index: int) -> tuple[int, str] | None:
    for offset in range(index + 1, min(index + 5, len(lines))):
        text = lines[offset].strip()
        if not text:
            continue
        if (
            _is_indented_code(lines[offset])
            or text.startswith(("#", "<!--", "\x60\x60\x60", "~~~"))
            or text in {"---", "***", "___"}
            or HTML_CODE_START.match(text)
        ):
            return None
        return offset + 1, text[:240]
    return None


def _claim_span(lines: list[str], first_line: int) -> tuple[int, str, bool]:
    """Bounded paragraph context for human review; never a semantic proof."""
    parts: list[str] = []
    size = 0
    truncated = False
    start = first_line - 1
    for index in range(start, min(len(lines), start + CLAIM_PREVIEW_MAX_LINES)):
        raw = lines[index]
        piece = raw.strip()
        if index > start and (
            not piece
            or _is_indented_code(raw)
            or piece.startswith(("#", "<!--", "```", "~~~"))
            or piece in {"---", "***", "___"}
            or HTML_CODE_START.match(piece)
            or LIST_ITEM.match(piece)
        ):
            break
        available = CLAIM_PREVIEW_MAX_CHARS - size - (1 if parts else 0)
        if len(piece) > available:
            if available > 0:
                parts.append(piece[:available])
            truncated = True
            break
        parts.append(piece)
        size += len(piece) + (1 if len(parts) > 1 else 0)
    if len(parts) == CLAIM_PREVIEW_MAX_LINES and start + len(parts) < len(lines):
        next_raw = lines[start + len(parts)]
        next_piece = next_raw.strip()
        if next_piece and not (
            _is_indented_code(next_raw)
            or next_piece.startswith(("#", "<!--", "```", "~~~"))
            or next_piece in {"---", "***", "___"}
            or HTML_CODE_START.match(next_piece)
            or LIST_ITEM.match(next_piece)
        ):
            truncated = True
    return first_line + len(parts) - 1, "\n".join(parts), truncated


def _retained_source_excerpt(project: Path, locator: str, source: SourceRecord) -> dict[str, object]:
    """Read only an exact, bounded locator from a current retained text source."""
    if source.retention != "repository" or source.status != "current" or source.inspection == "blocked":
        return {}
    match = SOURCE_LINES.fullmatch(locator)
    if match is None or match.group(1) != source.path:
        return {}
    # Large user-authored line numbers must not reach int/islice unbounded.
    if len(match.group(2)) > 7 or (match.group(3) and len(match.group(3)) > 7):
        return {}
    first = int(match.group(2))
    last = int(match.group(3) or match.group(2))
    if last < first or last - first >= 8:
        return {}
    try:
        path = resolve_project_path(project, source.path, must_exist=True)
        with path.open(encoding="utf-8") as stream:
            excerpt = list(islice(stream, first - 1, last))
    except (OSError, UnicodeError, ValueError):
        return {}
    if len(excerpt) != last - first + 1 or sum(map(len, excerpt)) > 2400:
        return {}
    text = "".join(excerpt).rstrip("\r\n")
    if not text.strip():
        return {}
    return {"source_excerpt_lines": [first, last], "source_excerpt": text}


def approval_binding(project: Path, current_sha: str) -> dict[str, Any]:
    """Report existing intake approval freshness without claiming semantic approval."""
    try:
        state = load_intake_state(project / "state" / "intake-state.yaml")
        source_sha = sha256_file(project / "state" / "source-inventory.yaml")
    except (OSError, StateError) as exc:
        return {"status": "unavailable", "reason": str(exc)}
    return {
        "status": "current" if (state.approved_requirement_sha256 == current_sha and state.approved_source_inventory_sha256 == source_sha) else "stale",
        "source_inventory_binding": "current" if state.approved_source_inventory_sha256 == source_sha else "stale",
        "intake_status": state.status,
    }


def projection_binding(project: Path, current_sha: str) -> str:
    """Check only current render-data requirement/content SHA bindings."""
    path = project / "work" / "render-data.json"
    if not path.is_file():
        return "not_present"
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, ValueError):
        return "unreadable"
    if not isinstance(value, dict):
        return "unreadable"
    try:
        actual_content_sha = hashlib.sha256((project / "work" / "content.md").read_bytes()).hexdigest()
    except OSError:
        return "unavailable"
    bindings_current = (
        value.get("approved_requirement_sha256") == current_sha
        and value.get("canonical_content_sha256") == actual_content_sha
    )
    return "current" if bindings_current else "stale"


def _asset_review(project: Path, data: dict[str, Any]) -> dict[str, Any]:
    """Expose existing resource briefs, never infer that required resources are complete."""
    path = project / "work" / "asset-requirements.md"
    result: dict[str, Any] = {
        "status": "not_present",
        "owners": [],
        "issues": [],
        "semantic_verified": False,
    }
    if not path.exists():
        return result
    try:
        parsed = parse_asset_requirements(path)
        for section in parsed.sections:
            require_owner(data, section.owner_id)
    except SourceParseError as exc:
        result.update(status="invalid", issues=[exc.as_issue().as_dict()])
        return result
    except (OSError, UnicodeError, ValueError) as exc:
        result.update(status="invalid", issues=[Issue(
            "PRD_ASSET_REVIEW_UNAVAILABLE", "production_assets.source", str(exc),
            path="work/asset-requirements.md",
        ).as_dict()])
        return result
    result["status"] = "available"
    result["owners"] = [
        {
            "owner_id": section.owner_id,
            "resources": [
                {
                    "asset_id": item.asset_id,
                    "moment_id": item.moment_id,
                    "moment": item.moment,
                    "title": item.title,
                    "type": item.type_label,
                    "function": item.function_text,
                    "brief": item.asset_brief,
                    "size": item.size,
                    "content": item.content,
                }
                for category in ASSET_CATEGORIES
                for item in section.categories.get(category, [])
            ],
        }
        for section in parsed.sections
    ]
    return result


def _voice_requirement_review(project: Path, data: dict[str, Any]) -> dict[str, Any]:
    """Read optional authored-intent candidates; never establish Voice readiness."""
    path = project / "work" / "voice-requirements.md"
    result: dict[str, Any] = {
        "status": "not_present",
        "owners": [],
        "issues": [],
        "semantic_verified": False,
        "voice_readiness_verified": False,
        "voice_source_binding": "not_checked",
    }
    if not path.exists():
        return result
    try:
        requirements = parse_requirements(path)
        owners: dict[str, list[dict[str, Any]]] = {}
        for item in requirements.values():
            if item.owner_id not in owners:
                require_owner(data, item.owner_id)
                owners[item.owner_id] = []
            owners[item.owner_id].append({
                "voice_id": item.voice_id,
                "moment_id": item.moment_id,
                "moment": item.moment,
                "title": item.title,
                "type": item.voice_type,
                "function": item.function,
                "necessity": item.necessity,
                "speaker": item.speaker,
                "channel": item.channel,
                "trigger": item.trigger,
                "purpose": item.purpose,
                "timing_constraint": item.timing_constraint,
                "must_communicate": list(item.must_communicate),
                "must_not_add_repeat": list(item.must_not_add_repeat),
                "source_refs": list(item.source_refs),
            })
    except SourceParseError as exc:
        result.update(status="invalid", issues=[exc.as_issue().as_dict()])
        return result
    except (OSError, UnicodeError, ValueError) as exc:
        result.update(status="invalid", issues=[Issue(
            "PRD_VOICE_REQUIREMENT_REVIEW_UNAVAILABLE", "flow5.voice_requirement", str(exc),
            path="work/voice-requirements.md",
        ).as_dict()])
        return result
    result["status"] = "available"
    result["owners"] = [
        {"owner_id": owner_id, "requirements": entries}
        for owner_id, entries in owners.items()
    ]
    return result


def _review_cases(
    project: Path, *, package_filter: set[str] | None = None
) -> tuple[list[dict[str, Any]], dict[str, Any], list[Any]]:
    """Expose comparable gameplay/design/developer fields and optional asset intent; never infer agreement."""
    path = project / "work" / "render-data.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeError, ValueError):
        return [], {}, []
    if not isinstance(data, dict):
        return [], {}, []
    packages = data.get("packages")
    if not isinstance(packages, list):
        return [], {}, []
    # IDs are navigation evidence only. Do not correlate flows by title or index.
    flow_by_id: dict[str, list[dict[str, Any]]] = {}
    flows = data.get("gameplay_flow")
    if isinstance(flows, list):
        for item in flows:
            if isinstance(item, dict) and isinstance(item.get("id"), str):
                flow_by_id.setdefault(item["id"], []).append(item)
    result = []
    all_case_ids: list[Any] = []
    for package in packages:
        if not isinstance(package, dict):
            continue
        gameplay = package.get("gameplay")
        level = package.get("level_design")
        developer = package.get("developer")
        if not all(isinstance(section, dict) for section in (gameplay, level, developer)):
            continue
        mode_data = gameplay.get("result_model")
        mode = mode_data.get("mode") if isinstance(mode_data, dict) else None
        result_key = "scoring" if mode == "scored" else "completion_data"
        package_id = package.get("id")
        all_case_ids.append(package_id)
        if package_filter is not None and (not isinstance(package_id, str) or package_id not in package_filter):
            continue
        matches = flow_by_id.get(package_id, []) if isinstance(package_id, str) else []
        flow = matches[0] if len(matches) == 1 else None
        beats = flow.get("beats") if flow is not None else None
        final_beat = beats[-1] if isinstance(beats, list) and beats else None
        link_status = "matched_by_id" if flow is not None else "ambiguous_id" if matches else "not_linked"
        result.append(
            {
                "package_id": package.get("id"),
                "package_title": package.get("title"),
                "package_label": package.get("package_label"),
                "gameplay_flow_link": link_status,
                "semantic_status": "NOT_VERIFIED",
                "result_mode": mode,
                "compare": {
                    "gameplay.context": gameplay.get("context"),
                    "gameplay.main_objective": gameplay.get("main_objective"),
                    "gameplay.purpose": gameplay.get("purpose"),
                    "gameplay.result_model": mode_data,
                    "gameplay.start_condition": gameplay.get("start_condition"),
                    "gameplay.gameplay_time": gameplay.get("gameplay_time"),
                    "gameplay.end_condition": gameplay.get("end_condition"),
                    "gameplay.blocked_or_fail_condition": gameplay.get("blocked_or_fail_condition"),
                    "gameplay.result": gameplay.get("result"),
                    "gameplay.player_flow": gameplay.get("player_flow"),
                    "gameplay_flow.title": flow.get("title") if flow is not None else None,
                    "gameplay_flow.eyebrow": flow.get("eyebrow") if flow is not None else None,
                    "gameplay_flow.narrative_context": flow.get("narrative_context") if flow is not None else None,
                    "gameplay_flow.beats": beats,
                    "gameplay_flow.final_beat": final_beat,
                    "gameplay_flow.next_destination": flow.get("next_destination") if flow is not None else None,
                    "level_design.overview": level.get("overview"),
                    "level_design.flow": level.get("flow"),
                    "level_design.requirements": level.get("requirements"),
                    "level_design.technical_tables": level.get("technical_tables", []),
                    "level_design.spatial_layouts": level.get("spatial_layouts", []),
                    "level_design.notes": level.get("notes"),
                    "developer.overview": developer.get("overview"),
                    "developer.flow": developer.get("flow"),
                    "developer.notes": developer.get("notes"),
                    "developer.requirements": developer.get("requirements"),
                    "developer.technical_tables": developer.get("technical_tables", []),
                    "developer.spatial_layouts": developer.get("spatial_layouts", []),
                    "developer.reset": developer.get("reset"),
                    "developer.reset_result": developer.get("reset_result"),
                    "developer.result": developer.get(result_key),
                    "package.acceptance": package.get("acceptance"),
                    "package.terms": package.get("terms"),
                },
                "questions": [
                    "Compare actual local system results and named build/asset obligations to each "
                    "package acceptance expectation. Identify the owning group by approved meaning and "
                    "scope, not wording similarity. Separate package-wide outcomes from local interfaces; "
                    "do not invent a 1:1 link or repeat a full acceptance list in each role.",
                    "Review the resource briefs for this exact package Owner ID and explicitly applicable "
                    "shared resources, including optional Voice requirements. Keep resource and Moment "
                    "IDs, triggers, required communication and guards; shared ownership alone does not "
                    "prove local applicability or readiness.",
                    "Compare matching parameter identity, unit, scope/profile, condition and exception across "
                    "the relevant summaries, requirements, technical tables, result model and notes. Different numbers for "
                    "different scopes are not automatically contradictory; use actual source authority.",
                    "Where source-backed, follow entry from the shared introductory journey into "
                    "the applicable package: do the actual choices, entry/readiness, Gameplay start guard, "
                    "Level Design route/cues and Developer state ownership agree? "
                    "Do not treat alternative activities as consecutive stages or infer a route from title similarity.",
                    "For the same result owner, do approved end/fail/expiry guards, "
                    "any material overlap precedence, result cardinality and the "
                    "scored/completion-only branch agree? Do Developer duplicate_prevention, "
                    "final_result_relationship and package acceptance preserve the approved "
                    "result without inventing a priority or storage strategy?",
                    "For activated disconnect, explicit leave, retry or reset behavior, "
                    "which assignment, attempt, inventory and stored-result state is "
                    "retained or cleared by which owner? Is the next start guard and "
                    "independent arena/session state preserved as approved?",
                    "When the approved journey continues after a result, do player feedback, "
                    "the explicitly linked Gameplay Flow destination, Level Design route, "
                    "Developer cleanup/return and the next start guard agree? Do not infer "
                    "a lobby, teleport, recovery policy or missing link from a title.",
                ],
            }
        )
    if package_filter is not None and not result:
        return result, {}, all_case_ids
    overview = data.get("overview")
    return result, {
        "scope": "project_context_only_not_dependency_proof",
        "overview_project_context": overview.get("project_context") if isinstance(overview, dict) else None,
        "overview_main_experience": overview.get("main_experience") if isinstance(overview, dict) else None,
        "overview_document_scope": overview.get("document_scope") if isinstance(overview, dict) else None,
        "overview_intended_use": overview.get("intended_use") if isinstance(overview, dict) else None,
        "overview_facts": overview.get("facts") if isinstance(overview, dict) else None,
        "overview_main_systems": overview.get("main_systems") if isinstance(overview, dict) else None,
        "overview_journey": overview.get("journey") if isinstance(overview, dict) else None,
        # Keep raw matching introductory sources once; no invented intro or
        # resolution of duplicate IDs. The schema owner decides structural validity.
        "introductory_gameplay_flow": flow_by_id.get("journey-begins", []),
        "global_development": data.get("global_development"),
        "production_assets": _asset_review(project, data),
        "voice_requirements": _voice_requirement_review(project, data),
        "semantic_verified": False,
    }, all_case_ids


def assess(
    project: Path, *, include_review: bool = True,
    requirement_id: str | None = None, package_id: str | None = None,
) -> dict[str, Any]:
    """Scan all markers; optional focus prepares only evidence used by the operator view."""
    project = project.resolve()
    report: dict[str, Any] = {
        "status": "unavailable",
        "semantic_verified": False,
        "requirements": [],
        "unmapped": [],
        "issues": [],
        "review_cases": [],
        "shared_review_context": {},
        "orphaned_locations": [],
        "review_source_state": "not_checked",
        "review_source_issues": [],
        "review_approval_binding": "unavailable",
        "review_projection_binding": "unavailable",
        "source_scope_review": {"status": "unavailable", "semantic_verified": False},
    }
    try:
        sources = load_source_inventory(project / "state/source-inventory.yaml", project)
        requirements = load_requirement_register(project / "state/requirement-register.yaml", sources)
        lines = (project / CONTENT).read_text(encoding="utf-8").splitlines()
    except (OSError, StateError, UnicodeError) as exc:
        report["issues"] = [_issue("PRD_TRACE_SOURCE_UNAVAILABLE", str(exc))]
        return report

    current_sha = sha256_file(project / "state/requirement-register.yaml")
    approval = approval_binding(project, current_sha)
    projection = projection_binding(project, current_sha)
    report["review_approval_binding"] = approval["status"]
    report["review_projection_binding"] = projection
    focused = requirement_id is not None or package_id is not None
    package_filter: set[str] | None = None
    if package_id is not None:
        package_filter = {package_id}
    elif requirement_id is not None:
        selected = next((req for req in requirements if req.requirement_id == requirement_id), None)
        if selected is None or not selected.scope_shared:
            package_filter = set(selected.scope_packages) if selected is not None else set()

    all_case_ids: list[Any] = []
    if include_review and approval["status"] == "current" and projection == "current":
        readiness = validate_flow2_state(project)
        report["review_source_state"] = "blocked" if readiness else "current"
        report["review_source_issues"] = [issue.as_dict() for issue in readiness]
        if not readiness:
            report["review_cases"], report["shared_review_context"], all_case_ids = _review_cases(
                project, package_filter=package_filter
            )

    detail_ids = None
    if requirement_id is not None:
        detail_ids = {requirement_id}
    elif package_id is not None:
        detail_ids = {
            req.requirement_id for req in requirements
            if report["review_cases"] and (req.scope_shared or package_id in req.scope_packages)
        }

    by_source = {source.source_id: source for source in sources}
    mapped: dict[str, list[dict[str, object]]] = {req.requirement_id: [] for req in requirements}
    located_ids: set[str] = set()
    issues: list[dict[str, object]] = []
    heading = ""
    headings: list[tuple[int, str]] = []
    marker_count = 0
    fence: str | None = None
    html_code: str | None = None
    for i, line in enumerate(lines):
        stripped = line.lstrip()
        if fence is not None:
            if not _is_indented_code(line) and re.fullmatch(rf"{re.escape(fence[0])}{{{len(fence)},}}[ \t]*", stripped):
                fence = None
            continue
        if _is_indented_code(line):
            continue
        if html_code is not None:
            if re.search(rf"</{html_code}\s*>", stripped, re.IGNORECASE):
                html_code = None
            continue
        html_start = HTML_CODE_START.match(stripped)
        if html_start is not None:
            tag = html_start.group(1).lower()
            if re.search(rf"</{tag}\s*>", stripped, re.IGNORECASE) is None:
                html_code = tag
            continue
        opening = FENCE_OPEN.match(stripped)
        if opening is not None:
            candidate = opening.group(1)
            if candidate[0] != "`" or "`" not in stripped[opening.end() :]:
                fence = candidate
                continue
        title = HEADING.fullmatch(line.strip())
        if title:
            depth = len(title.group(1))
            heading = title.group(2)
            headings = [(level, label) for level, label in headings if level < depth]
            headings.append((depth, heading))
        if not HINT.search(line):
            continue
        marker_count += 1
        match = MARKER.fullmatch(line)
        if not match:
            issues.append(_issue("PRD_TRACE_FORMAT_INVALID", "Use standalone PRD-TRACE marker", i + 1))
            continue
        req_id = match.group(1)
        unknown = req_id not in mapped
        if unknown:
            issues.append(_issue("PRD_TRACE_UNKNOWN_REQUIREMENT", "Unknown current requirement " + req_id, i + 1))
        claim = _next_claim(lines, i)
        if claim is None:
            if not unknown:
                issues.append(_issue("PRD_TRACE_DETACHED", req_id + " must precede PRD prose", i + 1))
            continue
        if not unknown:
            located_ids.add(req_id)
        if focused and detail_ids is not None and req_id not in detail_ids:
            continue
        # A package-only view does not expose orphan details, but still reports every issue.
        if unknown and focused and requirement_id is None:
            continue
        line_number, excerpt = claim
        end_line, claim_text, truncated = _claim_span(lines, line_number)
        location = {
            "marker_line": i + 1,
            "claim_line": line_number,
            "claim_end_line": end_line,
            "heading": heading,
            "heading_path": [label for _, label in headings],
            "excerpt": excerpt,
            "claim_text": claim_text,
            "claim_truncated": truncated,
        }
        if unknown:
            report["orphaned_locations"].append({"requirement_id": req_id, **location})
        else:
            mapped[req_id].append(location)

    missing = []
    for requirement in requirements:
        matches = mapped[requirement.requirement_id]
        if requirement.requirement_id not in located_ids:
            missing.append(requirement.requirement_id)
        if detail_ids is not None and requirement.requirement_id not in detail_ids:
            continue
        report["requirements"].append(
            {
                "id": requirement.requirement_id,
                "statement": requirement.statement,
                "area": requirement.area,
                "evidence_locator": requirement.evidence_locator,
                "evidence_status": requirement.evidence_status,
                "source_evidence": [
                    {
                        "id": sid,
                        "role": by_source[sid].role,
                        "status": by_source[sid].status,
                        "inspection": by_source[sid].inspection,
                        "retention": by_source[sid].retention,
                        "path": by_source[sid].path,
                        **(_retained_source_excerpt(project, requirement.evidence_locator, by_source[sid]) if include_review else {}),
                    }
                    for sid in requirement.provenance
                ],
                "mapping": "LOCATED_NOT_SEMANTICALLY_VERIFIED" if matches else "UNMAPPED",
                "locations": matches,
            }
        )
    if marker_count:
        issues.extend(_issue("PRD_TRACE_UNMAPPED", req_id + " has no PRD location", field=req_id) for req_id in missing)
    # The registered applicability hints can nominate a source review, never certify
    # that every source/role obligation was preserved in the PRD.
    if report["review_source_state"] == "current":
        cases = report["review_cases"]
        package_ids = {identifier for identifier in all_case_ids if isinstance(identifier, str)}
        hinted_packages = {package for req in requirements for package in req.scope_packages}
        report["source_scope_review"] = {
            "status": "explicit_hints_only" if all_case_ids else "projected_packages_unavailable",
            "shared_requirement_ids": [req.requirement_id for req in requirements if req.scope_shared],
            "unscoped_requirement_ids": [
                req.requirement_id for req in requirements if not req.scope_shared and not req.scope_packages
            ],
            "unknown_package_refs": sorted(hinted_packages - package_ids),
            "semantic_verified": False,
        }
        for case in cases:
            package_id = case.get("package_id")
            case["source_requirement_ids"] = [
                req.requirement_id
                for req in requirements
                if req.scope_shared or (isinstance(package_id, str) and package_id in req.scope_packages)
            ]
            case["source_candidates_semantic_verified"] = False
    report["unmapped"] = missing
    report["mapped_count"] = len(requirements) - len(missing)
    report["total_requirements"] = len(requirements)
    report["issues"] = issues
    if not marker_count:
        report["status"] = "unreviewed"
    elif any(item["code"] != "PRD_TRACE_UNMAPPED" for item in issues):
        report["status"] = "invalid"
    elif missing:
        report["status"] = "incomplete"
    else:
        report["status"] = "mapped_unverified"
    return report
