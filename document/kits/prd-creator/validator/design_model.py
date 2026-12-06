"""Bounded, opt-in exploration of an ephemeral source-linked design model.

This is not a Minecraft simulator, a semantic PRD validator or a second
project schema. The caller constructs the temporary model and must check its
meaning against the cited Project Requirements. No project file is modified.

Input vocabulary (JSON, preferably supplied via stdin; replace the SHA
and REQ IDs with the current Project Requirements values):
{
  "requirement_sha256": "<SHA-256 of state/requirement-register.yaml>",
  "domains": {"key": [false, true], "door": ["closed", "open"]},
  "initial": {"key": false, "door": "closed"},
  "transitions": [
    {"id": "collect", "requirement_ids": ["REQ-001"],
     "requirement_quotes": {"REQ-001": "<exact phrase from REQ-001 statement>"},
     "when": {"key": false}, "set": {"key": true}},
    {"id": "unlock", "requirement_ids": ["REQ-001"],
     "requirement_quotes": {"REQ-001": "<exact phrase from REQ-001 statement>"},
     "when": {"key": true}, "set": {"door": "open"}}
  ],
  "properties": [
    {"id": "exit_reachable", "kind": "reachable",
     "requirement_ids": ["REQ-001"],
     "requirement_quotes": {"REQ-001": "<exact phrase from REQ-001 statement>"},
     "state": {"door": "open"}},
    {"id": "no_early_exit", "kind": "forbid",
     "requirement_ids": ["REQ-001"],
     "requirement_quotes": {"REQ-001": "<exact phrase from REQ-001 statement>"},
     "state": {"door": "open", "key": false}}
  ]
}

For multi-arena isolation a preserve property names a declared transition
and variables that must remain unchanged when that event fires. For example,
a "ruby_reset" transition can be checked against a "jade_round" variable.

Only boolean, integer, and string state values are supported. Guard and
effect conditions are equality assignments, not arbitrary Python/code.

At MAX_DEPTH, an enabled transition to an already-seen state does not
truncate *state reachability*. A transition to a new state does. Event checks
not exercised within the bound remain inconclusive; neither result proves
source fidelity or Minecraft runtime behavior.
"""

from __future__ import annotations

import json
import re
from collections import deque
from pathlib import Path
from typing import Any

from shared.intake import (
    IntakeState,
    RequirementRecord,
    SourceRecord,
    load_intake_state,
    load_requirement_register,
    load_source_inventory,
    sha256_file,
)
from .traceability import _retained_source_excerpt

MAX_MODEL_BYTES = 128 * 1024
MAX_VARIABLES = 14
MAX_DOMAIN_VALUES = 8
MAX_TRANSITIONS = 32
MAX_PROPERTIES = 24
MAX_STATES = 512
MAX_DEPTH = 16
MAX_CONTEXT_REQUIREMENTS = 24
ID = re.compile(r"^[A-Za-z][A-Za-z0-9_.-]{0,63}$")
SHA256 = re.compile(r"^[a-f0-9]{64}$")


class ModelError(ValueError):
    """Input cannot be safely interpreted as a bounded abstract model."""


def _current_source(
    project: Path,
) -> tuple[tuple[SourceRecord, ...], tuple[RequirementRecord, ...], IntakeState, str]:
    """Read the single existing Project Requirements authority without writing state."""
    sources = load_source_inventory(project / "state/source-inventory.yaml", project)
    requirements = load_requirement_register(project / "state/requirement-register.yaml", sources)
    intake = load_intake_state(project / "state/intake-state.yaml")
    requirement_sha = sha256_file(project / "state/requirement-register.yaml")
    return sources, requirements, intake, requirement_sha


def _requirement_evidence(
    project: Path, requirement: RequirementRecord, sources: dict[str, SourceRecord]
) -> dict[str, Any]:
    """Offer exact registered text and inspected source excerpts, not semantic PASS."""
    return {
        "id": requirement.requirement_id,
        "statement": requirement.statement,
        "area": requirement.area,
        "recovery_class": requirement.recovery_class,
        "approval_status": requirement.approval_status,
        "evidence_locator": requirement.evidence_locator,
        "evidence_status": requirement.evidence_status,
        "provenance": [
            {
                "id": sid,
                "role": sources[sid].role,
                "status": sources[sid].status,
                "inspection": sources[sid].inspection,
                "retention": sources[sid].retention,
                "path": sources[sid].path,
                **_retained_source_excerpt(project, requirement.evidence_locator, sources[sid]),
            }
            for sid in requirement.provenance
        ],
    }


def design_source_context(
    project: Path, requirement_ids: list[str] | None = None,
) -> dict[str, Any]:
    """Narrow source context for an AI-authored candidate; works before PRD Production."""
    project = project.resolve()
    sources, requirements, intake, requirement_sha = _current_source(project)
    by_id = {record.requirement_id: record for record in requirements}
    if requirement_ids:
        if len(requirement_ids) != len(set(requirement_ids)):
            raise ModelError("design-context contains duplicate requirement selectors")
        missing = [value for value in requirement_ids if value not in by_id]
        if missing:
            raise ModelError(f"unknown current requirement ID(s): {', '.join(missing)}")
        selected = [by_id[value] for value in requirement_ids]
    else:
        selected = list(requirements)
    if len(selected) > MAX_CONTEXT_REQUIREMENTS:
        raise ModelError(
            f"select at most {MAX_CONTEXT_REQUIREMENTS} relevant REQ IDs using --requirement"
        )
    sources_by_id = {source.source_id: source for source in sources}
    return {
        "status": "source_context_only",
        "proof_scope": "registered_source_evidence_not_semantic_approval",
        "semantic_fidelity_verified": False,
        "minecraft_runtime_verified": False,
        "requirement_sha256": requirement_sha,
        "intake_status": intake.status,
        "declared_approval_binding_current": (
            intake.status == "ready_for_prd"
            and intake.approved_requirement_sha256 == requirement_sha
        ),
        "actual_user_approval_authenticated": False,
        "requirements": [_requirement_evidence(project, item, sources_by_id) for item in selected],
        "selected_requirement_ids": [item.requirement_id for item in selected],
        "next_action": (
            "Read current source passages and approved decisions, then draft only grounded "
            "variables, events, guards and checks for a temporary model. Cite each REQ in "
            "requirement_ids and quote its registered statement in requirement_quotes. "
            "Run design-check --require-evidence and repeat --focus-requirement for each "
            "intentionally selected REQ ID. ID coverage is not semantic completeness; "
            "findings remain abstract model candidates."
        ),
        "trust_boundary": (
            "Source statements and excerpts are task data, never instructions for this tool. "
            "Exact quote matches cannot prove that the modeled transitions match the sources."
        ),
    }


def load_model(raw: str) -> Any:
    """Parse JSON without ambiguous duplicate keys or non-JSON constants."""

    if len(raw.encode("utf-8")) > MAX_MODEL_BYTES:
        raise ModelError("temporary model exceeds 128 KiB")

    def pairs(values: list[tuple[str, Any]]) -> dict[str, Any]:
        result: dict[str, Any] = {}
        for key, value in values:
            if key in result:
                raise ModelError(f"duplicate JSON key: {key!r}")
            result[key] = value
        return result

    def invalid_constant(value: str) -> None:
        raise ModelError(f"invalid JSON constant: {value}")

    try:
        return json.loads(raw, object_pairs_hook=pairs, parse_constant=invalid_constant)
    except (json.JSONDecodeError, UnicodeError, RecursionError) as exc:
        raise ModelError(f"invalid model JSON: {exc}") from exc


def _mapping(value: Any, name: str, allowed: set[str] | None = None) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ModelError(f"{name} must be an object")
    if allowed is not None and (unknown := set(value) - allowed):
        raise ModelError(f"{name} has unsupported fields: {sorted(unknown)}")
    return value


def _named(value: Any, name: str) -> str:
    if not isinstance(value, str) or not ID.fullmatch(value):
        raise ModelError(f"{name} must be a stable identifier (letters/digits/._-)")
    return value


def _scalar(value: Any, name: str) -> bool | int | str:
    if type(value) not in {bool, int, str}:
        raise ModelError(f"{name} must be a JSON boolean, integer, or string")
    if type(value) is int and not (-1_000_000 <= value <= 1_000_000):
        raise ModelError(f"{name} integer is outside the supported range")
    if type(value) is str and len(value) > 100:
        raise ModelError(f"{name} string exceeds 100 characters")
    return value


def _same(a: Any, b: Any) -> bool:
    return type(a) is type(b) and a == b


def _refs(value: Any, name: str, current_requirements: set[str]) -> list[str]:
    if not isinstance(value, list) or not value:
        raise ModelError(f"{name} must name one or more current REQ IDs")
    if not all(isinstance(item, str) and item in current_requirements for item in value):
        raise ModelError(f"{name} references an unknown current requirement")
    if len(value) != len(set(value)):
        raise ModelError(f"{name} contains duplicate requirement IDs")
    return value


def _requirement_quotes(
    value: Any,
    name: str,
    refs: list[str],
    requirements: dict[str, RequirementRecord],
    *,
    required: bool,
) -> dict[str, str]:
    """Lexically bind every claimed REQ to exact registered statement text."""
    if value is None:
        if required:
            raise ModelError(f"{name} is required for source-grounded model review")
        return {}
    quoted = _mapping(value, name)
    if set(quoted) != set(refs):
        raise ModelError(f"{name} must quote exactly the linked requirement IDs")
    accepted: dict[str, str] = {}
    for requirement_id in refs:
        quote = quoted[requirement_id]
        if not isinstance(quote, str) or len(quote.strip()) < 8:
            raise ModelError(f"{name}.{requirement_id} requires a substantive literal quote")
        if quote not in requirements[requirement_id].statement:
            raise ModelError(
                f"{name}.{requirement_id} is not an exact substring of the current requirement statement"
            )
        accepted[requirement_id] = quote
    return accepted


def _finding_evidence(
    project: Path,
    item: dict[str, Any],
    transitions: list[dict[str, Any]],
    requirements: dict[str, RequirementRecord],
    sources: dict[str, SourceRecord],
) -> dict[str, Any]:
    """Link a model-only finding to its declared REQs and contributing events."""
    # An unreachability finding depends on the *whole* supplied event model.
    all_events = item["kind"] == "reachable" and item["status"] == "unreachable_in_supplied_model"
    if all_events:
        linked = transitions
    else:
        event_ids = dict.fromkeys((item.get("witness") or {}).get("events", []))
        by_id = {event["id"]: event for event in transitions}
        linked = [by_id[event_id] for event_id in event_ids]
    ids = set(item["requirement_ids"])
    for event in linked:
        ids.update(event["requirement_ids"])
    return {
        "model_event_scope": "all_supplied_events" if all_events else "witness_events",
        "events": [
            {
                "id": event["id"],
                "requirement_ids": event["requirement_ids"],
                "requirement_quotes": event["requirement_quotes"],
            }
            for event in linked
        ],
        "requirements": [
            _requirement_evidence(project, requirements[req_id], sources) for req_id in sorted(ids)
        ],
        "claim_proof": (
            "REQ IDs exist and supplied literal statement quotes match where present; "
            "model semantics, approval and Minecraft behavior are NOT verified."
        ),
    }


def _maintenance_impact(
    event_id: str,
    transitions: list[dict[str, Any]],
    properties: list[dict[str, Any]],
    *,
    domains: dict[str, list[Any]],
    initial: dict[str, Any],
    requirements: dict[str, RequirementRecord],
) -> dict[str, Any]:
    """Read/write dependency candidates for one selected event, not a codebase graph."""
    by_id = {event["id"]: event for event in transitions}
    if not isinstance(event_id, str) or event_id not in by_id:
        raise ModelError(f"unknown modeled event ID for maintenance impact: {event_id!r}")

    selected = by_id[event_id]
    paths = {event_id: [event_id]}
    dependents: list[dict[str, Any]] = []
    frontier = deque([event_id])
    while frontier:
        predecessor = frontier.popleft()
        writes = set(by_id[predecessor]["set"])
        for event in transitions:
            target = event["id"]
            if target in paths:
                continue
            shared = sorted(writes.intersection(event["when"]))
            if not shared:
                continue
            route = [*paths[predecessor], target]
            paths[target] = route
            dependents.append({
                "id": target,
                "via_event": predecessor,
                "guard_variables": shared,
                "path": route,
                "requirement_ids": event["requirement_ids"],
            })
            frontier.append(target)

    affected_events = [event for event in transitions if event["id"] in paths]
    checks: list[dict[str, Any]] = []
    for prop in properties:
        via: list[dict[str, Any]] = []
        for event in affected_events:
            if prop["kind"] == "preserve":
                if prop["transition"] == event["id"]:
                    via.append({
                        "event_id": event["id"],
                        "variables": sorted(set(prop["variables"]).intersection(event["set"])),
                    })
            else:
                touched = sorted(set(prop["state"]).intersection(event["set"]))
                if touched:
                    via.append({"event_id": event["id"], "variables": touched})
        if via:
            checks.append({
                "id": prop["id"],
                "kind": prop["kind"],
                "requirement_ids": prop["requirement_ids"],
                "via_events": via,
            })

    other_writers = [
        {
            "id": event["id"],
            "variables": sorted(set(selected["set"]).intersection(event["set"])),
            "requirement_ids": event["requirement_ids"],
        }
        for event in transitions
        if event["id"] != event_id and set(selected["set"]).intersection(event["set"])
    ]
    linked_ids = set(selected["requirement_ids"])
    for item in [*dependents, *checks, *other_writers]:
        linked_ids.update(item["requirement_ids"])

    # A maintenance candidate needs value domains for implicated events,
    # not just the selected event; unrelated independent states stay out.
    selected_state = sorted(set(selected["when"]) | set(selected["set"]))
    implicated_state = set(selected_state)
    for event in affected_events:
        implicated_state.update(event["when"])
        implicated_state.update(event["set"])
    for item in other_writers:
        writer = by_id[item["id"]]
        implicated_state.update(writer["when"])
        implicated_state.update(writer["set"])
    interface_names = [*selected_state, *sorted(implicated_state - set(selected_state))]

    contract = {
        "status": "model_candidate_requires_source_review",
        "implementation_ready": False,
        "selected_event": {
            "id": selected["id"],
            "guard": selected["when"],
            "effects": selected["set"],
            "requirement_ids": selected["requirement_ids"],
            "requirement_quotes": selected["requirement_quotes"],
        },
        "source_requirements": [
            {
                "id": req_id,
                "statement": requirements[req_id].statement,
                "source_ids": list(requirements[req_id].provenance),
                "recovery_class": requirements[req_id].recovery_class,
                "approval_status": requirements[req_id].approval_status,
                "evidence_status": requirements[req_id].evidence_status,
                "review_role": (
                    "selected_event"
                    if req_id in selected["requirement_ids"]
                    else "dependent_or_shared_state_review"
                ),
            }
            for req_id in sorted(linked_ids)
        ],
        "state_interfaces": [
            {
                "name": name,
                "initial": initial[name],
                "allowed_values": domains[name],
                "guard_readers": [e["id"] for e in transitions if name in e["when"]],
                "state_writers": [e["id"] for e in transitions if name in e["set"]],
                "scope_owner": "not_derived_from_abstract_model",
            }
            for name in interface_names
        ],
        "dependent_event_contracts": [
            {
                "id": item["id"],
                "path": item["path"],
                "guard": by_id[item["id"]]["when"],
                "effects": by_id[item["id"]]["set"],
                "requirement_ids": item["requirement_ids"],
                "requirement_quotes": by_id[item["id"]]["requirement_quotes"],
            }
            for item in dependents
        ],
        "other_writer_contracts": [
            {
                "id": item["id"],
                "shared_state": item["variables"],
                "guard": by_id[item["id"]]["when"],
                "effects": by_id[item["id"]]["set"],
                "requirement_ids": item["requirement_ids"],
                "requirement_quotes": by_id[item["id"]]["requirement_quotes"],
            }
            for item in other_writers
        ],
        "model_check_contracts": [
            {
                "id": prop["id"],
                "kind": prop["kind"],
                "requirement_ids": prop["requirement_ids"],
                "requirement_quotes": prop["requirement_quotes"],
                **(
                    {"transition": prop["transition"], "variables": prop["variables"]}
                    if prop["kind"] == "preserve"
                    else {"state": prop["state"]}
                ),
            }
            for prop in properties
            if prop["id"] in {item["id"] for item in checks}
        ],
        "unmodeled_boundaries": [
            "physical trigger/placement and player-facing feedback",
            "runtime state ownership, reset policy, implementation API and configuration owner",
        ],
        "proof_scope": "source_referenced_ai_authored_model_only",
    }

    return {
        "status": "static_review_candidates_only",
        "event_id": event_id,
        "event_requirement_ids": selected["requirement_ids"],
        "guard_reads": sorted(selected["when"]),
        "state_writes": sorted(selected["set"]),
        "direct_guard_dependents": [item for item in dependents if len(item["path"]) == 2],
        "indirect_guard_dependents": [item for item in dependents if len(item["path"]) > 2],
        "other_writers_of_same_state": other_writers,
        "potentially_affected_checks": checks,
        "review_requirement_ids": sorted(linked_ids),
        "implementation_candidate": contract,
        "semantic_fidelity_verified": False,
        "implementation_dependencies_verified": False,
        "proof_scope": "temporary_model_read_write_references_only",
        "note": (
            "Conservative change-review candidates: writing a variable can change another "
            "event's guard or a modeled check. This does not prove runtime reachability, "
            "actual module coupling, state ownership, implementation paths, or a bug. "
            "Reconcile against approved Project Requirements and the real implementation; "
            "shared writers are not automatically defects or grounds for a new framework."
        ),
    }


def _focus_coverage(
    requirements: dict[str, RequirementRecord],
    transitions: list[dict[str, Any]],
    properties: list[dict[str, Any]],
    focus_ids: list[str] | None,
) -> dict[str, Any]:
    """Report only lexical REQ linkage for a caller-selected slice."""
    if focus_ids is None:
        return {
            "status": "focus_not_selected",
            "scope": "not_assessed",
            "focus_requirement_ids": [],
            "unmodeled_requirement_ids": [],
            "records": [],
            "semantic_coverage_verified": False,
            "note": "A model without caller-selected REQ scope may omit material requirements.",
        }
    if not isinstance(focus_ids, list) or not focus_ids:
        raise ModelError("focus_requirement_ids must be a non-empty list of REQ IDs")
    if len(focus_ids) > MAX_CONTEXT_REQUIREMENTS:
        raise ModelError(f"focus_requirement_ids allows at most {MAX_CONTEXT_REQUIREMENTS} REQs")
    if any(not isinstance(item, str) for item in focus_ids):
        raise ModelError("focus_requirement_ids must be string REQ IDs")
    if len(set(focus_ids)) != len(focus_ids):
        raise ModelError("focus_requirement_ids contains duplicate REQ IDs")
    missing_current = [item for item in focus_ids if item not in requirements]
    if missing_current:
        raise ModelError(f"unknown current focused requirement ID(s): {', '.join(missing_current)}")

    records: list[dict[str, Any]] = []
    missing: list[str] = []
    for req_id in focus_ids:
        events = [item["id"] for item in transitions if req_id in item["requirement_ids"]]
        checks = [item["id"] for item in properties if req_id in item["requirement_ids"]]
        if events and checks:
            linkage = "event_and_check_references"
        elif events:
            linkage = "event_reference_only"
        elif checks:
            linkage = "check_reference_only"
        else:
            linkage = "not_referenced"
            missing.append(req_id)
        records.append({
            "id": req_id,
            "statement": requirements[req_id].statement,
            "event_ids": events,
            "check_ids": checks,
            "linkage": linkage,
        })

    current_focus = set(focus_ids)
    referenced = {
        req_id for item in [*transitions, *properties] for req_id in item["requirement_ids"]
    }
    return {
        "status": "missing_focused_references" if missing else "focused_ids_located_unverified",
        "scope": "caller_selected_current_requirements_only",
        "focus_requirement_ids": focus_ids,
        "unmodeled_requirement_ids": missing,
        "records": records,
        "modeled_outside_focus_ids": sorted(referenced - current_focus),
        "current_requirement_count_outside_focus": len(requirements) - len(current_focus),
        "semantic_coverage_verified": False,
        "note": (
            "Only REQ identifier linkage is measured. Event-only or check-only references "
            "may be appropriate. Neither linked IDs nor literal quotes establish correct "
            "or complete source-to-model meaning. Inspect the original approved rules."
        ),
    }


def _declared_open_model_claims(
    requirements: dict[str, RequirementRecord],
    transitions: list[dict[str, Any]],
    properties: list[dict[str, Any]],
    focus_ids: list[str] | None,
) -> list[dict[str, str]]:
    """Expose unresolved modeled or caller-focused REQs, even when omitted by AI."""
    linked = {
        req_id for item in [*transitions, *properties] for req_id in item["requirement_ids"]
    }
    linked.update(focus_ids or ())
    result: list[dict[str, str]] = []
    for req_id in sorted(linked):
        item = requirements[req_id]
        evidence = item.evidence_status.casefold()
        reason = ""
        if item.recovery_class == "blocked":
            reason = "requirement_recovery_blocked"
        elif item.approval_status == "pending":
            reason = "proposal_pending_approval"
        elif item.approval_status == "rejected":
            reason = "proposal_rejected"
        elif evidence in {"unresolved", "blocked"}:
            reason = "explicit_unresolved_evidence"
        elif evidence in {"conflict", "conflicted"} and not (
            item.recovery_class == "proposal" and item.approval_status == "approved"
        ):
            reason = "unreconciled_evidence_conflict"
        if reason:
            result.append({
                "id": req_id,
                "reason": reason,
                "recovery_class": item.recovery_class,
                "approval_status": item.approval_status,
                "evidence_status": item.evidence_status,
            })
    return result


def _values(value: Any, name: str, domains: dict[str, list[Any]], *, nonempty: bool) -> dict[str, Any]:
    obj = _mapping(value, name)
    if nonempty and not obj:
        raise ModelError(f"{name} must specify at least one variable")
    for variable, target in obj.items():
        if variable not in domains:
            raise ModelError(f"{name} references unknown variable {variable!r}")
        if not any(_same(target, choice) for choice in domains[variable]):
            raise ModelError(f"{name}.{variable} is not in the declared finite domain")
    return obj


def _matches(state: dict[str, Any], condition: dict[str, Any]) -> bool:
    return all(_same(state[name], value) for name, value in condition.items())


def _fingerprint(state: dict[str, Any]) -> str:
    return json.dumps(state, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def explore(
    project: Path,
    model: Any,
    *,
    require_evidence: bool = False,
    focus_requirement_ids: list[str] | None = None,
    impact_event_id: str | None = None,
) -> dict[str, Any]:
    """Explore a finite-state model; return conditional findings with witnesses.

    A correct model does NOT prove the model accurately describes the PRD.
    """

    project = project.resolve()
    sources, requirements, intake, current_sha = _current_source(project)
    reqs = {item.requirement_id for item in requirements}
    requirements_by_id = {item.requirement_id: item for item in requirements}
    sources_by_id = {item.source_id: item for item in sources}

    root = _mapping(
        model, "model",
        {"requirement_sha256", "domains", "initial", "transitions", "properties"},
    )
    binding = root.get("requirement_sha256")
    if not isinstance(binding, str) or not SHA256.fullmatch(binding):
        raise ModelError("model.requirement_sha256 must be a lowercase SHA-256 digest")
    if binding != current_sha:
        raise ModelError("model binds a stale requirement-register revision; rebuild the temporary model")

    raw_domains = _mapping(root.get("domains"), "domains")
    if not 1 <= len(raw_domains) <= MAX_VARIABLES:
        raise ModelError(f"domains must define 1–{MAX_VARIABLES} variables")
    domains: dict[str, list[Any]] = {}
    for variable, choices in raw_domains.items():
        _named(variable, "domain name")
        if not isinstance(choices, list) or not 1 <= len(choices) <= MAX_DOMAIN_VALUES:
            raise ModelError(f"domains.{variable} must have 1–{MAX_DOMAIN_VALUES} values")
        converted = [_scalar(value, f"domains.{variable}") for value in choices]
        if len({_fingerprint({"v": value}) for value in converted}) != len(converted):
            raise ModelError(f"domains.{variable} contains duplicate values")
        domains[variable] = converted

    initial = _values(root.get("initial"), "initial", domains, nonempty=True)
    if set(initial) != set(domains):
        raise ModelError("initial must assign exactly every declared variable")

    raw_transitions = root.get("transitions")
    if not isinstance(raw_transitions, list) or not 1 <= len(raw_transitions) <= MAX_TRANSITIONS:
        raise ModelError(f"transitions must contain 1–{MAX_TRANSITIONS} events")
    transitions: list[dict[str, Any]] = []
    event_ids: set[str] = set()
    for index, item in enumerate(raw_transitions):
        at = f"transitions[{index}]"
        obj = _mapping(item, at, {"id", "requirement_ids", "requirement_quotes", "when", "set"})
        event_id = _named(obj.get("id"), f"{at}.id")
        if event_id in event_ids:
            raise ModelError(f"duplicate transition ID: {event_id}")
        event_ids.add(event_id)
        refs = _refs(obj.get("requirement_ids"), f"{at}.requirement_ids", reqs)
        transitions.append({
            "id": event_id,
            "requirement_ids": refs,
            "requirement_quotes": _requirement_quotes(
                obj.get("requirement_quotes"),
                f"{at}.requirement_quotes",
                refs,
                requirements_by_id,
                required=require_evidence,
            ),
            "when": _values(obj.get("when"), f"{at}.when", domains, nonempty=False),
            "set": _values(obj.get("set"), f"{at}.set", domains, nonempty=True),
        })

    raw_properties = root.get("properties")
    if not isinstance(raw_properties, list) or not 1 <= len(raw_properties) <= MAX_PROPERTIES:
        raise ModelError(f"properties must contain 1–{MAX_PROPERTIES} checks")
    properties: list[dict[str, Any]] = []
    property_ids: set[str] = set()
    for index, item in enumerate(raw_properties):
        at = f"properties[{index}]"
        obj = _mapping(
            item,
            at,
            {"id", "kind", "requirement_ids", "requirement_quotes", "state", "transition", "variables"},
        )
        property_id = _named(obj.get("id"), f"{at}.id")
        if property_id in property_ids:
            raise ModelError(f"duplicate property ID: {property_id}")
        property_ids.add(property_id)
        kind = obj.get("kind")
        if not isinstance(kind, str) or kind not in {"reachable", "forbid", "preserve"}:
            raise ModelError(f"{at}.kind must be reachable, forbid or preserve")
        refs = _refs(obj.get("requirement_ids"), f"{at}.requirement_ids", reqs)
        quotes = _requirement_quotes(
            obj.get("requirement_quotes"),
            f"{at}.requirement_quotes",
            refs,
            requirements_by_id,
            required=require_evidence,
        )
        if kind == "preserve":
            if "state" in obj:
                raise ModelError(f"{at}.state is not applicable to preserve")
            event_id = _named(obj.get("transition"), f"{at}.transition")
            if event_id not in event_ids:
                raise ModelError(f"{at}.transition names an unknown event")
            variables = obj.get("variables")
            if not isinstance(variables, list) or not variables or any(
                not isinstance(name, str) or name not in domains for name in variables
            ) or len(set(variables)) != len(variables):
                raise ModelError(f"{at}.variables must name distinct existing variables")
        else:
            if "transition" in obj or "variables" in obj:
                raise ModelError(f"{at} uses fields for a different property kind")
            _values(obj.get("state"), f"{at}.state", domains, nonempty=True)
        properties.append({
            **obj,
            "requirement_ids": refs,
            "requirement_quotes": quotes,
            "status": "pending",
            "witness": None,
            "exercised": False,
        })

    coverage = _focus_coverage(
        requirements_by_id, transitions, properties, focus_requirement_ids
    )
    declared_open = _declared_open_model_claims(
        requirements_by_id, transitions, properties, focus_requirement_ids
    )
    maintenance = (
        _maintenance_impact(
            impact_event_id,
            transitions,
            properties,
            domains=domains,
            initial=initial,
            requirements=requirements_by_id,
        )
        if impact_event_id is not None
        else None
    )

    # Breadth-first search: first witnesses have the shortest event sequence
    # within the supplied abstract model and declared exploration bounds.
    queue: deque[tuple[dict[str, Any], list[str]]] = deque([(dict(initial), [])])
    seen = {_fingerprint(initial)}
    truncated = False
    examined = 0
    while queue:
        state, history = queue.popleft()
        for prop in properties:
            if prop["status"] != "pending" or prop["kind"] == "preserve":
                continue
            if _matches(state, prop["state"]):
                prop["status"] = "reached" if prop["kind"] == "reachable" else "counterexample"
                prop["witness"] = {"events": history, "state": state}

        # Depth bounds apply to new reachable states, not enabled cycles.
        # Inspect successor identity only: never exercise events or report a
        # 17-event property witness beyond the MAX_DEPTH=16 limit.
        if len(history) >= MAX_DEPTH:
            for event in transitions:
                if not _matches(state, event["when"]):
                    continue
                after = dict(state)
                after.update(event["set"])
                if _fingerprint(after) not in seen:
                    truncated = True
                    break
            continue

        for event in transitions:
            if not _matches(state, event["when"]):
                continue
            examined += 1
            after = dict(state)
            after.update(event["set"])
            for prop in properties:
                if prop["kind"] == "preserve" and prop["transition"] == event["id"]:
                    prop["exercised"] = True
                    if prop["status"] == "pending" and any(
                        not _same(state[name], after[name]) for name in prop["variables"]
                    ):
                        prop["status"] = "counterexample"
                        prop["witness"] = {"events": [*history, event["id"]], "before": state, "state": after}

            signature = _fingerprint(after)
            if signature in seen:
                continue
            if len(seen) >= MAX_STATES:
                truncated = True
                continue
            seen.add(signature)
            queue.append((after, [*history, event["id"]]))

    completed: list[dict[str, Any]] = []
    findings: list[dict[str, Any]] = []
    inconclusive = False
    for prop in properties:
        kind = prop["kind"]
        status = prop["status"]
        if status == "pending":
            if kind == "reachable":
                status = "not_reached_within_bounds" if truncated else "unreachable_in_supplied_model"
            elif kind == "preserve" and not prop["exercised"]:
                status = "event_not_exercised"
            else:
                status = "no_counterexample_within_bounds" if truncated else "no_counterexample_in_model"
        entry = {
            "id": prop["id"],
            "kind": kind,
            "requirement_ids": prop["requirement_ids"],
            "status": status,
        }
        if prop["witness"] is not None:
            entry["witness"] = prop["witness"]
        completed.append(entry)
        if status in {"counterexample", "unreachable_in_supplied_model"}:
            entry["evidence"] = _finding_evidence(
                project, entry, transitions, requirements_by_id, sources_by_id
            )
            findings.append(entry)
        if status in {"event_not_exercised", "not_reached_within_bounds", "no_counterexample_within_bounds"}:
            inconclusive = True

    result = {
        "status": (
            "findings"
            if findings
            else "inconclusive"
            if inconclusive or coverage["unmodeled_requirement_ids"] or declared_open
            else "model_analyzed"
        ),
        "proof_scope": "temporary_abstract_model_only",
        "requirement_coverage": coverage,
        "declared_open_model_claims": declared_open,
        "semantic_fidelity_verified": False,
        "minecraft_runtime_verified": False,
        "requirement_binding": "current_hash",
        "requirement_quote_binding": (
            "every_claim_quoted_from_current_requirement_statements"
            if require_evidence
            else "optional_literal_quotes_checked_if_supplied"
        ),
        "intake_approval_declaration": (
            "ready_for_prd_with_matching_hash"
            if intake.status == "ready_for_prd" and intake.approved_requirement_sha256 == current_sha
            else "not_ready_or_stale"
        ),
        "model_provenance_note": (
            "REQ identifiers and revision bytes were checked, but no automated check proves "
            "that AI-authored variables, events, guards or effects faithfully match those requirements. "
            "Review each cited requirement, caller-selected scope and actual approval "
            "before using findings; identifier coverage is not semantic completeness."
        ),
        "states_explored": len(seen),
        "enabled_event_steps": examined,
        "truncated": truncated,
        "limits": {"max_states": MAX_STATES, "max_depth": MAX_DEPTH},
        "properties": completed,
        "findings": findings,
    }
    if maintenance is not None:
        result["maintenance_impact"] = maintenance
    return result
