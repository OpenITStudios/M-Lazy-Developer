"""Read-only impact of an explicit prior requirement register on current PRD content.

A REQ marker identifies a location, never a semantic match or safe rewrite scope.
No baseline is inferred from chat history, generated HTML or Git commit recency.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from typing import Any

from shared.intake import (
    PACKAGE_SCOPE_RE as PACKAGE_OWNER_RE,
    REQUIREMENT_FIELDS,
    REQUIREMENT_ID_RE,
    declared_scope as _declared_scope,
    validate_flow2_state,
)
from shared.state import StateError, list_of_mappings, load_mapping, require_scalar

from .traceability import approval_binding, assess, projection_binding

# Impact is review-priority metadata, not a new game mechanic by itself.
MEANING_FIELDS = {"statement", "area", "resolution", "recovery_class", "affects"}


def _projected_package_ids(project: Path) -> tuple[str, ...] | None:
    """Read only package identities for navigation, not proof of current approved topology."""
    try:
        projection = json.loads((project / "work" / "render-data.json").read_text(encoding="utf-8"))
    except (OSError, UnicodeError, ValueError):
        return None
    if not isinstance(projection, dict) or not isinstance(projection.get("packages"), list):
        return None
    result: list[str] = []
    for package in projection["packages"]:
        if not isinstance(package, dict):
            return None
        identifier = package.get("id")
        if not isinstance(identifier, str) or not identifier or identifier in result:
            return None
        result.append(identifier)
    return tuple(result)


def _dependency_review(
    previous: dict[str, Any] | None,
    current: dict[str, Any] | None,
    locations: list[dict[str, object]],
    package_ids: tuple[str, ...] | None,
    *,
    meaning_changed: bool,
) -> dict[str, Any]:
    """Select conservative review destinations, never an authenticated dependency set."""
    if not meaning_changed:
        return {
            "basis": "source_metadata_only",
            "candidate_package_ids": [],
            "unknown_package_refs": [],
            "semantic_verified": False,
        }

    prior_refs, prior_shared = _declared_scope(previous)
    current_refs, current_shared = _declared_scope(current)
    declared = prior_refs | current_refs
    shared = prior_shared or current_shared
    # A mapped location outside declared scope may hold stale prose. Include
    # it for review without treating it as an authoritative applicability hint.
    mapped_refs = {
        match.group(1)
        for location in locations
        for label in [location.get("heading"), *(location.get("heading_path") or [])]
        for match in PACKAGE_OWNER_RE.finditer(str(label or ""))
    }
    explicit = sorted(declared | mapped_refs)
    hint_source = (
        "requirement_area_or_affects" if declared or shared
        else "mapped_heading_navigation_only" if mapped_refs else "none"
    )

    if package_ids is None:
        basis = "projected_package_topology_unavailable"
        candidates: list[str] = []
        unknown = explicit
    else:
        present = set(package_ids)
        unknown = [identifier for identifier in explicit if identifier not in present]
        if shared:
            # Revisions from global to local (or the reverse) must consider
            # both historical and current consumers; never narrow prematurely.
            basis = "shared_global_review_candidates"
            candidates = list(package_ids)
        elif explicit:
            basis = "explicit_owner_candidates"
            candidates = [identifier for identifier in package_ids if identifier in explicit]
        else:
            basis = "no_explicit_package_dependency"
            candidates = []

    return {
        "basis": basis,
        "candidate_package_ids": candidates,
        "unknown_package_refs": unknown,
        "shared_or_global_scope_hint": shared,
        "scope_hint_source": hint_source,
        "prior_declared_package_ids": sorted(prior_refs),
        "current_declared_package_ids": sorted(current_refs),
        "prior_declared_shared": prior_shared,
        "current_declared_shared": current_shared,
        "mapped_package_refs": sorted(mapped_refs),
        "mapped_outside_declared_scope": sorted(mapped_refs - declared) if declared and not shared else [],
        "scope_transition_possible": prior_refs != current_refs or prior_shared != current_shared,
        "candidate_source": "current_render_data_navigation_only",
        "semantic_verified": False,
    }

def _register(path: Path) -> dict[str, dict[str, Any]]:
    """Read snapshot identities without reinterpreting historical source authority."""
    root = load_mapping(path, owner="requirement-register.yaml")
    unknown = sorted(set(root) - {"requirements"})
    if unknown:
        raise StateError("requirement-register.yaml contains unsupported field(s): " + ", ".join(unknown))
    rows = list_of_mappings(root, "requirements", owner="requirement-register.yaml")
    if not rows:
        raise StateError("requirement-register.yaml.requirements must not be empty")
    result: dict[str, dict[str, Any]] = {}
    for index, entry in enumerate(rows):
        owner = f"requirement-register.yaml.requirements[{index}]"
        extra = sorted(set(entry) - REQUIREMENT_FIELDS)
        if extra:
            raise StateError(f"{owner} contains unsupported field(s): {', '.join(extra)}")
        identifier = require_scalar(entry, "id", owner=owner)
        require_scalar(entry, "area", owner=owner)
        require_scalar(entry, "statement", owner=owner)
        provenance = entry.get("provenance")
        if not isinstance(provenance, list) or not provenance or not all(isinstance(x, str) for x in provenance):
            raise StateError(f"{owner}.provenance must contain source IDs")
        if REQUIREMENT_ID_RE.fullmatch(identifier) is None:
            raise StateError(f"{owner}.id must be a REQ-### identity")
        if identifier in result:
            raise StateError(f"duplicate requirement id: {identifier}")
        result[identifier] = entry
    return result


def _report_value(value: Any) -> Any:
    """Keep JSON values intact; identify unusual YAML scalars without crashing the report."""
    try:
        json.dumps(value, allow_nan=False)
    except (TypeError, ValueError, OverflowError):
        return {"non_json_yaml_repr": repr(value)}
    return value


def plan_revision(project: Path, before: Path) -> dict[str, Any]:
    """Compare two explicit snapshots and report only grounded impacted locations."""
    project = project.resolve()
    if not project.is_dir():
        raise ValueError(f"revision requires an existing project directory: {project}")
    previous_path = before.resolve()
    current_path = (project / "state" / "requirement-register.yaml").resolve()
    if previous_path == current_path:
        raise ValueError("--before must reference a distinct prior snapshot, not the current register")
    previous = _register(previous_path)
    current = _register(current_path)
    prior_sha = hashlib.sha256(previous_path.read_bytes()).hexdigest()
    current_sha = hashlib.sha256(current_path.read_bytes()).hexdigest()
    byte_change = prior_sha != current_sha
    trace = assess(project, include_review=False)
    readiness = validate_flow2_state(project)
    package_ids = _projected_package_ids(project)
    known = {item["id"]: item for item in trace["requirements"]}
    orphaned = trace["issues"]
    changes: list[dict[str, Any]] = []
    unchanged = []
    marker = object()

    for identifier in sorted(set(previous) | set(current)):
        old = previous.get(identifier)
        new = current.get(identifier)
        if old is not None and new is not None and old == new:
            unchanged.append(identifier)
            continue
        kind = "added" if old is None else "removed" if new is None else "modified"
        changed_fields = (
            sorted(key for key in set(old) | set(new) if old.get(key, marker) != new.get(key, marker))
            if old is not None and new is not None
            else []
        )
        delta_fields = changed_fields if kind == "modified" else sorted(set(old or new or {}) - {"id"})
        field_changes = {
            key: {
                "before_present": old is not None and key in old,
                "before": _report_value(old.get(key)) if old is not None else None,
                "after_present": new is not None and key in new,
                "after": _report_value(new.get(key)) if new is not None else None,
            }
            for key in delta_fields
        }
        meaning_changed = kind != "modified" or bool(set(changed_fields) & MEANING_FIELDS)
        if kind == "added":
            review_focus = (
                "Locate the new approved rule in its actual package/shared owner and add only "
                "missing role-specific consequences; examine grounded downstream dependencies."
            )
        elif kind == "removed":
            review_focus = (
                "Inspect orphaned traces and dependent behavior before removing any PRD prose; "
                "a removed REQ identity does not prove every linked rule should disappear."
            )
        elif meaning_changed:
            review_focus = (
                "Compare the changed material rule with its current PRD locations and only "
                "evidence-backed Gameplay/Level Design/Developer, acceptance and asset/Voice dependencies."
            )
        else:
            review_focus = (
                "Reconcile changed provenance, approval, evidence or impact metadata first; "
                "preserve gameplay prose unless the authoritative meaning actually changes."
            )
        locations = list(known.get(identifier, {}).get("locations", []))
        orphan_lines = [
            issue["line"]
            for issue in orphaned
            if issue.get("code") == "PRD_TRACE_UNKNOWN_REQUIREMENT"
            and issue.get("message") == "Unknown current requirement " + identifier
            and isinstance(issue.get("line"), int)
        ]
        orphan_locations = [
            location for location in trace.get("orphaned_locations", [])
            if location.get("requirement_id") == identifier
        ] if kind == "removed" else []
        changes.append(
            {
                "id": identifier,
                "kind": kind,
                "changed_fields": changed_fields,
                "field_changes": field_changes,
                "change_scope": "potential_meaning" if meaning_changed else "evidence_or_approval",
                "review_focus": review_focus,
                "cross_package_review": _dependency_review(
                    old, new, locations + orphan_locations, package_ids, meaning_changed=meaning_changed
                ),
                "locations": locations,
                "orphaned_marker_lines": orphan_lines,
                "orphaned_locations": orphan_locations,
                "mapping": (
                    "REMOVED_REVIEW_REQUIRED" if kind == "removed"
                    else "LOCATED_NOT_SEMANTICALLY_VERIFIED" if locations
                    else "LOCATION_UNKNOWN"
                ),
            }
        )

    located = bool(changes) and trace["status"] == "mapped_unverified" and all(
        change["kind"] == "modified" and bool(change["locations"]) for change in changes
    )
    if not byte_change:
        status = "no_change"
    elif not changes:
        status = "byte_only_change"
    elif located:
        status = "targeted_review_required"
    else:
        status = "scope_unknown"
    source_metadata_only = bool(changes) and all(
        change["change_scope"] == "evidence_or_approval" for change in changes
    )
    if status == "no_change":
        projection_action = "no_requirement_driven_projection_change"
    elif status == "byte_only_change":
        projection_action = "rebind_approved_requirement_sha_only_after_current_approval"
    elif source_metadata_only:
        projection_action = "reconcile_current_source_authority_before_projection_change"
    else:
        projection_action = "update_only_approved_affected_semantic_fields_then_rebind"

    return {
        "status": status,
        "semantic_verified": False,
        "project": project.name,
        "baseline_sha256": prior_sha,
        "baseline_authority": "NOT_VERIFIED_EXPLICIT_SNAPSHOT",
        "current_sha256": current_sha,
        "bytes_changed": byte_change,
        "changed_requirements": changes,
        "unchanged_requirement_ids": unchanged,
        "trace_status": trace["status"],
        "trace_issues": trace["issues"],
        "scope": "KNOWN_LOCATIONS_ONLY" if located else "NOT_PROVEN",
        "approval_binding": approval_binding(project, current_sha),
        "current_source_state": "blocked" if readiness else "current",
        "current_source_issues": [issue.as_dict() for issue in readiness],
        "render_data_binding": projection_binding(project, current_sha),
        "projection_action": projection_action,
        "not_proven": [
            "semantic conservation and cross-role consistency",
            "that unmarked downstream dependencies are unaffected",
            "source changes outside the supplied requirement snapshots",
            "that the supplied prior snapshot was previously approved",
        ],
        "next_action": (
            "No requirement-register change: do not infer that other sources, content or acceptance are current; inspect their bindings and actual changes separately."
            if status == "no_change"
            else "Only requirement-register bytes changed: preserve canonical prose and semantic projection "
            "fields; after current Project Requirements approval, rebind its exact SHA, rebuild delivery "
            "once, and renew invalidated handoff acceptance."
            if status == "byte_only_change"
            else "Reconcile source/approval/evidence/impact changes first. If approved meaning is unchanged, "
            "preserve canonical prose and semantic projection fields, rebind approved bytes, rebuild once, "
            "then reaccept; otherwise review only affected meaning before reprojecting."
            if source_metadata_only
            else "Review changed rules at known locations and inspect cross_package_review candidates as "
            "navigation only. Confirm actual dependent event/state owners before changing another package. "
            "Preserve unrelated meaning, rebind approved/content SHA values, rebuild once and renew acceptance."
        ),
    }
