#!/usr/bin/env python3
"""Thin mechanical operator CLI for PRD-Creator project workflows."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
KIT_ROOT = ROOT / "kits" / "prd-creator"
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
if str(KIT_ROOT) not in sys.path:
    sys.path.insert(0, str(KIT_ROOT))

PROJECT_PRD_PATHS = {
    "state/source-inventory.yaml",
    "state/requirement-register.yaml",
    "state/intake-state.yaml",
    "work/content.md",
    "work/render-data.json",
    "work/asset-requirements.md",
}
PROJECT_HANDOFF_PATHS = {
    "work/acceptance.md",
    "state/handoff-state.yaml",
}
PROJECT_VOICE_PATHS = {
    "work/voice-requirements.md",
    "work/voice-production.md",
    "work/voice-acceptance.md",
    "state/voice-state.yaml",
}
VISUAL_REPO_PREFIXES = (
    "kits/prd-creator/template/",
    "kits/prd-creator/renderer/static/",
)
VISUAL_REPO_PATHS = {
    "kits/prd-creator/renderer/core.py",
    "kits/prd-creator/renderer/pages.py",
    "kits/prd-creator/renderer/prd_render_engine.py",
    "kits/prd-creator/renderer/template_adapter.py",
    "kits/prd-creator/renderer/render.py",
    "kits/prd-creator/renderer/delivery.py",
    "kits/prd-creator/renderer/production_assets.py",
    "kits/prd-creator/renderer/production_assets_compositor.py",
    "tools/browser_verify.py",
    "tests/test_prd_browser_verify.py",
}
VOICE_REPO_PREFIXES = ("kits/prd-creator/voice/",)
VOICE_REPO_PATHS = {
    "kits/prd-creator/renderer/production_assets.py",
    "kits/prd-creator/renderer/production_assets_compositor.py",
    "kits/prd-creator/validator/voice_validation.py",
    "kits/prd-creator/validator/validate_voice.py",
    "tests/test_voice_contracts.py",
    "tests/test_prd_voice_assets.py",
}
PRD_REPO_PREFIXES = (
    "kits/prd-creator/intake/",
    "kits/prd-creator/document/",
    "kits/prd-creator/production-assets/",
    "kits/prd-creator/renderer/",
    "kits/prd-creator/shared/",
    "kits/prd-creator/validator/",
    "kits/prd-creator/template/",
)
FULL_REGRESSION_PATHS = {
    ".github/workflows/local-promotion-verify.yml",
    ".github/workflows/release-verify.yml",
}


def _first_issue(result: dict[str, Any]) -> dict[str, Any] | None:
    issues = result.get("issues")
    if isinstance(issues, list):
        for issue in issues:
            if isinstance(issue, dict):
                return {
                    key: issue[key]
                    for key in ("code", "owner", "message", "path", "field", "line", "severity")
                    if key in issue and issue[key] not in (None, "")
                }
    errors = result.get("errors")
    if isinstance(errors, list) and errors:
        return {
            "code": "UNSTRUCTURED_VALIDATION_ERROR",
            "owner": "unknown",
            "message": str(errors[0]),
        }
    return None


def _domain(result: dict[str, Any]) -> dict[str, Any]:
    scope: dict[str, Any] = {
        "status": str(result.get("status") or "fail"),
        "first_issue": _first_issue(result),
    }
    source_warnings = result.get("warnings")
    if isinstance(source_warnings, list):
        scope["warnings"] = [warning for warning in source_warnings if isinstance(warning, str)]
    trace = result.get("requirement_trace", result.get("traceability"))
    if isinstance(trace, dict):
        scope["requirement_trace"] = {
            "status": str(trace.get("status") or "unavailable"),
            "mapped_count": trace.get("mapped_count", 0),
            "total_requirements": trace.get("total_requirements", 0),
            "semantic_verified": False,
        }
    return scope


def _not_present() -> dict[str, Any]:
    return {"status": "not_present", "first_issue": None}


def status_payload(project: Path) -> dict[str, Any]:
    project = project.resolve()
    handoff_state = project / "state" / "handoff-state.yaml"
    voice_state = project / "state" / "voice-state.yaml"

    # Validators always execute their own gates. Capture actual upstream
    # results (including failures) within this call; never infer a PASS
    # from missing error codes or reuse proof across invocations.
    observed: dict[str, dict[str, Any]] = {}
    if voice_state.is_file():
        from validator import voice_validation

        voice = _domain(voice_validation.validate(project, _observed_upstream=observed))
    else:
        voice = _not_present()
    if handoff_state.is_file():
        if "handoff" not in observed:
            from validator import validate_handoff as handoff_validator

            observed["handoff"] = handoff_validator.validate(project, _observed_upstream=observed)
        handoff = _domain(observed["handoff"])
    else:
        handoff = _not_present()
    if "prd" not in observed:
        from validator import api as prd_api

        observed["prd"] = prd_api.validate(project)
    prd = _domain(observed["prd"])

    stages = (("prd", prd), ("handoff", handoff), ("voice", voice))
    warnings: list[str] = []
    for _, stage in stages:
        for warning in stage.get("warnings", []):
            if warning not in warnings:
                warnings.append(warning)
    warnings.append(
        "Status is mechanical-only: acceptance declarations and human semantic review are not authenticated here."
    )
    first_issue = next(
        (stage["first_issue"] for _, stage in stages if isinstance(stage.get("first_issue"), dict)),
        None,
    )
    failed = next((name for name, stage in stages if stage["status"] not in {"pass", "not_present"}), None)
    if failed is not None and first_issue is None:
        first_issue = {
            "code": "VALIDATION_FAILURE_WITHOUT_ISSUE",
            "owner": f"{failed}.validation",
            "message": f"{failed.upper()} validator reported a non-pass status without an actionable issue.",
        }
    blocked = failed is not None or first_issue is not None

    if first_issue is not None:
        owner = str(first_issue.get("owner") or "unknown")
        code = str(first_issue.get("code") or "unknown")
        location = str(first_issue.get("path") or "").strip()
        field = str(first_issue.get("field") or "").strip()
        if field:
            location = f"{location}:{field}" if location else field
        target = f" at {location}" if location else ""
        next_action = f"Fix the first wrong owner {owner} ({code}){target}, then rerun status."
    elif handoff["status"] == "not_present":
        next_action = "PRD mechanical validation passes. Handoff state is not present; no handoff readiness is claimed."
    elif voice["status"] == "not_present":
        next_action = "PRD handoff validation passes. Voice state is not present; no Voice readiness is claimed."
    else:
        next_action = "All present mechanical validation stages pass."

    return {
        "project": project.name,
        "mechanical_status": "blocked" if blocked else "clear",
        "proof_scope": "mechanical_only",
        "semantic_review_authenticated": False,
        "warnings": warnings,
        "prd": prd,
        "handoff": handoff,
        "voice": voice,
        "first_issue": first_issue,
        "next_action": next_action,
    }


def _normalize_changed_path(raw: str) -> str:
    value = raw.strip().replace("\\", "/")
    while value.startswith("./"):
        value = value[2:]
    return value.strip("/")


def _git_changed_paths(base: str | None) -> list[str]:
    command = ["git", "diff", "--name-only"]
    if base:
        command.append(base)
    command.append("--")
    result = subprocess.run(command, cwd=ROOT, capture_output=True, text=True, check=False)
    if result.returncode != 0:
        raise ValueError(result.stderr.strip() or "git diff failed")
    return [line.strip() for line in result.stdout.splitlines() if line.strip()]


def impact_payload(changed_paths: list[str], *, project: Path | None = None) -> dict[str, Any]:
    if project is not None:
        project = project.resolve()
        if not project.is_dir():
            raise ValueError(f"impact --project requires an existing directory: {project}")

    normalized_paths: set[str] = set()
    for raw in changed_paths:
        path = _normalize_changed_path(raw)
        if not path:
            continue
        if project is not None:
            candidate = Path(raw.strip().replace("\\", "/"))
            if not candidate.is_absolute():
                candidate = ROOT / candidate
            try:
                path = candidate.resolve().relative_to(project).as_posix()
            except ValueError:
                pass
        normalized_paths.add(path)
    changed = sorted(normalized_paths)
    checks: set[str] = set()
    owners: set[str] = set()
    derived_edits: list[str] = []
    browser_required = False
    full_regression_required = False

    for path in changed:
        if path.startswith("output/"):
            derived_edits.append(path)
            owners.add("derived_output")
            continue

        if path in PROJECT_PRD_PATHS:
            checks.add("prd")
            owners.add("project_prd")
            continue
        if path in PROJECT_HANDOFF_PATHS:
            checks.add("handoff")
            owners.add("project_handoff")
            continue
        if path in PROJECT_VOICE_PATHS:
            checks.add("voice")
            owners.add("project_voice")
            if path in {"work/voice-requirements.md", "work/voice-production.md"}:
                checks.add("prd")
            continue

        is_repo_path = (
            path.startswith("kits/")
            or path.startswith("tests/")
            or path.startswith("tools/")
            or path.startswith(".github/")
            or path.startswith("docs/")
            or path.startswith("planning/")
            or path.startswith(".agents/")
            or path
            in {
                "AGENTS.md",
                "GITHUB_RULES.md",
                "CONTEXT.md",
                "README.md",
                "CONTRIBUTING.md",
                "SECURITY.md",
                "CHANGELOG.md",
                "LICENSE",
                ".gitattributes",
                ".gitignore",
                "pyproject.toml",
                "requirements.lock.txt",
                "requirements-dev.lock.txt",
                "workspace/README.md",
                "workspace/active/README.md",
                "workspace/archive/README.md",
            }
        )
        if is_repo_path:
            checks.add("repository")
            owners.add("repository")

        if path in {"pyproject.toml", "requirements.lock.txt", "requirements-dev.lock.txt"}:
            checks.update({"prd", "voice"})
            owners.add("shared_toolchain")

        if (
            path.startswith(PRD_REPO_PREFIXES)
            or path.startswith("tests/test_prd_")
            or path
            in {
                "tests/prd_fixture.py",
                "tools/prd.py",
            }
        ):
            checks.add("prd")
            owners.add("prd_system")

        if path.startswith(VOICE_REPO_PREFIXES) or path in VOICE_REPO_PATHS:
            checks.add("voice")
            owners.add("voice_system")

        if path.startswith("kits/prd-creator/shared/"):
            checks.add("voice")

        if path.startswith(VISUAL_REPO_PREFIXES) or path in VISUAL_REPO_PATHS:
            browser_required = True
            owners.add("visual_runtime")

        if path in FULL_REGRESSION_PATHS:
            full_regression_required = True

        if not is_repo_path:
            owners.add("unknown")
            checks.add("repository")

    # Existing project state determines which optional downstream gates exist.
    # This is affected-check planning, not a claim that a SHA is already stale.
    changed_set = set(changed)
    project_prd_changed = bool(changed_set & PROJECT_PRD_PATHS)
    project_handoff_changed = bool(changed_set & PROJECT_HANDOFF_PATHS)
    project_voice_changed = bool(changed_set & PROJECT_VOICE_PATHS)
    potential_downstream: list[str] = []
    stale_if_present: list[str] = []
    not_proven: list[str] = []

    if project_prd_changed:
        potential_downstream = ["PRD Production", "PRD Handoff", "Voice Requirements", "Voice Delivery"]
        stale_if_present = [
            "accepted Project Requirements / PRD SHA bindings",
            "PRD Handoff acceptance and versioned delivery",
            "downstream Voice source and production bindings",
        ]
        not_proven = ["semantic acceptance", "browser visual quality"]
    elif project_handoff_changed:
        potential_downstream = ["PRD Handoff", "Voice Requirements", "Voice Delivery"]
        stale_if_present = ["accepted PRD Handoff and downstream Voice binding"]
        not_proven = ["semantic acceptance"]

    if project_voice_changed:
        for scope in ("Voice Requirements", "Voice Production", "Voice Delivery"):
            if scope not in potential_downstream:
                potential_downstream.append(scope)
        if not stale_if_present:
            stale_if_present = ["Voice production and delivery SHA bindings"]
        not_proven.append("audio/actor/pronunciation quality")

    if project is not None and (project_prd_changed or project_handoff_changed):
        handoff_present = any((project / name).is_file() for name in ("work/acceptance.md", "state/handoff-state.yaml"))
        voice_present = any(
            (project / name).is_file()
            for name in (
                "state/voice-state.yaml",
                "work/voice-requirements.md",
                "work/voice-production.md",
                "work/voice-acceptance.md",
            )
        )
        if project_prd_changed and (handoff_present or voice_present):
            checks.add("handoff")
        if voice_present:
            checks.add("voice")

    if browser_required:
        checks.add("browser")
    if full_regression_required:
        checks.add("full_regression")

    order = ["repository", "prd", "handoff", "voice", "browser", "full_regression"]
    recommended_checks = [item for item in order if item in checks]

    if derived_edits:
        next_action = (
            "Do not keep direct derived-output edits. Repair the canonical owner and regenerate, "
            "then run only the checks listed for the canonical change."
        )
    elif not changed:
        next_action = "No changed paths were provided or detected."
    elif recommended_checks:
        next_action = "Run only the recommended checks in order; promotion still requires the full Local gate."
    else:
        next_action = "No production validation domain is affected."

    return {
        "changed": changed,
        "owners": sorted(owners),
        "recommended_checks": recommended_checks,
        "browser_required": browser_required,
        "full_regression_required": full_regression_required,
        "derived_edits": derived_edits,
        "potential_downstream": potential_downstream,
        "stale_if_present": stale_if_present,
        "not_proven": sorted(set(not_proven)),
        "project_scope": str(project) if project is not None else None,
        "next_action": next_action,
    }


def focused_trace_payload(
    report: dict[str, Any],
    *,
    requirement_id: str | None,
    package_id: str | None,
) -> dict[str, Any]:
    """Select relevant evidence without hiding whole-project readiness or failures.

    Accept either the complete assessment or the same assessment with
    detail preparation limited to these selectors; global evidence is preserved.
    """
    if requirement_id is None and package_id is None:
        return report

    requirements = report.get("requirements", [])
    review_cases = report.get("review_cases", [])
    selected_requirements = (
        [item for item in requirements if isinstance(item, dict) and item.get("id") == requirement_id]
        if requirement_id is not None
        else []
    )
    if requirement_id is not None and not selected_requirements and report.get("status") != "unavailable":
        raise ValueError(f"Unknown current requirement ID: {requirement_id}")

    approval = report.get("review_approval_binding", "unavailable")
    projection = report.get("review_projection_binding", "unavailable")
    source_state = report.get("review_source_state", "not_checked")
    review_available = approval == "current" and projection == "current" and source_state == "current"
    if package_id is not None:
        # An explicit package focus is deliberate, including when REQ scope is unknown.
        selected_cases = [
            item for item in review_cases if isinstance(item, dict) and item.get("package_id") == package_id
        ]
    elif requirement_id is not None and review_available:
        # Only current, explicitly declared source applicability can nominate
        # package reviews. An unscoped requirement must not be inferred globally.
        selected_cases = [
            item
            for item in review_cases
            if isinstance(item, dict)
            and isinstance(item.get("source_requirement_ids"), list)
            and requirement_id in item["source_requirement_ids"]
        ]
    else:
        selected_cases = []
    if package_id is not None and review_available and not selected_cases:
        raise ValueError(f"Unknown current package ID: {package_id}")

    if package_id is not None and requirement_id is None and review_available:
        # Supply the existing evidence for explicitly applicable REQs in this
        # package; unknown/unscoped REQs remain visible only in the global
        # source-scope summary until a reviewer resolves their applicability.
        nominated = {
            req_id
            for case in selected_cases
            for req_id in case.get("source_requirement_ids", [])
            if isinstance(req_id, str)
        }
        selected_requirements = [
            item for item in requirements if isinstance(item, dict) and item.get("id") in nominated
        ]

    if review_available:
        # A declared scope nominates package review. Selecting both a REQ and
        # a package also permits manual comparison of an undeclared scope;
        # this must never promote that REQ into source_requirement_ids.
        focused_cases = []
        manual_investigation = requirement_id is not None and package_id is not None
        for case in selected_cases:
            declared_ids = set(case.get("source_requirement_ids", []))
            source_review = [
                {
                    "requirement_id": item["id"],
                    "approved_statement": item.get("statement"),
                    "source_evidence": item.get("source_evidence", []),
                    "canonical_claim_locations": item.get("locations", []),
                    "content_location_status": item.get("mapping", "UNMAPPED"),
                    "scope_review_basis": (
                        "declared_hint" if item["id"] in declared_ids
                        else "manual_investigation_only"
                    ),
                    "semantic_verified": False,
                }
                for item in selected_requirements
                if item.get("id") in declared_ids
                or (manual_investigation and item.get("id") == requirement_id)
            ]
            requested_scope = "not_selected"
            if requirement_id is not None:
                requested_scope = "explicit_hint" if requirement_id in declared_ids else "not_declared"
            focused_cases.append(
                {
                    **case,
                    "source_to_projection_review": source_review,
                    "requested_requirement_scope": requested_scope,
                }
            )
        selected_cases = focused_cases

    shared_context = dict(report.get("shared_review_context", {})) if selected_cases else {}
    owner_ids = {"shared", *(f"package:{case['package_id']}" for case in selected_cases)}
    for field in ("production_assets", "voice_requirements"):
        owner_context = shared_context.get(field)
        if isinstance(owner_context, dict):
            shared_context[field] = {
                **owner_context,
                "owners": [
                    owner for owner in owner_context.get("owners", [])
                    if owner.get("owner_id") in owner_ids
                ],
                "scope": "selected_packages_and_shared_only",
            }

    return {
        "status": report.get("status", "unavailable"),
        "semantic_verified": False,
        "view": {
            "scope": "focused",
            "requirement_id": requirement_id,
            "package_id": package_id,
            "full_evidence_included": False,
            "global_status_preserved": True,
            "package_review_available": review_available,
            "note": "Selected evidence only; status, counts and issues still cover the entire project.",
        },
        "mapped_count": report.get("mapped_count", 0),
        "total_requirements": report.get("total_requirements", 0),
        "unmapped_count": len(report.get("unmapped", [])),
        "unmapped": (
            [item for item in report.get("unmapped", []) if item == requirement_id]
            if requirement_id is not None
            else []
        ),
        "issues": report.get("issues", []),
        "review_approval_binding": approval,
        "review_projection_binding": projection,
        "review_source_state": source_state,
        "review_source_issues": report.get("review_source_issues", []),
        "shared_review_context": shared_context,
        "orphaned_locations": [
            item for item in report.get("orphaned_locations", [])
            if requirement_id is not None and item.get("requirement_id") == requirement_id
        ],
        "source_scope_review": report.get("source_scope_review", {"status": "unavailable"}),
        "requirements": selected_requirements,
        "review_cases": selected_cases,
    }


def _print_json(value: Any) -> None:
    print(json.dumps(value, ensure_ascii=False, indent=2))


def _print_status(payload: dict[str, Any]) -> None:
    print(f"Project: {payload['project']}")
    print(f"Mechanical: {str(payload['mechanical_status']).upper()}")
    print("Proof: mechanical only (semantic, visual, and audio quality are separate).")
    for label in ("prd", "handoff", "voice"):
        stage = payload[label]
        print(f"{label.upper()}: {str(stage['status']).upper()}")
    issue = payload.get("first_issue")
    if isinstance(issue, dict):
        code = issue.get("code", "unknown")
        owner = issue.get("owner", "unknown")
        message = issue.get("message", "")
        print(f"First issue: {code} [{owner}] {message}")
        location = str(issue.get("path") or "").strip()
        field = str(issue.get("field") or "").strip()
        if location or field:
            suffix = f":{field}" if field else ""
            print(f"Location: {location}{suffix}")
    print(f"Next: {payload['next_action']}")


def _print_impact(payload: dict[str, Any]) -> None:
    changed = payload["changed"]
    print(f"Changed: {len(changed)}")
    for path in changed:
        print(f"- {path}")
    checks = payload["recommended_checks"]
    print("Checks: " + (", ".join(checks) if checks else "none"))
    if payload["derived_edits"]:
        print("Derived edits: regenerate from canonical source")
    print(f"Next: {payload['next_action']}")


def _relative_outputs(project: Path, outputs: dict[str, Path]) -> dict[str, str]:
    project = project.resolve()
    rendered: dict[str, str] = {}
    for label, path in outputs.items():
        resolved = path.resolve()
        try:
            rendered[label] = resolved.relative_to(project).as_posix()
        except ValueError:
            rendered[label] = resolved.as_posix()
    return rendered


def _result_exit(result: dict[str, Any]) -> int:
    _print_json(result)
    return 0 if result.get("status") == "pass" else 1


def _current_prd_html(project: Path) -> Path:
    data_path = project / "work" / "render-data.json"
    raw = json.loads(data_path.read_text(encoding="utf-8"))
    if not isinstance(raw, dict):
        raise ValueError("render-data root must be an object")
    document = raw.get("document")
    if not isinstance(document, dict):
        raise ValueError("render-data.document must be an object")
    version = str(document.get("version") or "").strip()
    if not version:
        raise ValueError("render-data.document.version is required")
    return project / "output" / f"v{version}" / "prd.html"

def build_admission_issues(project: Path) -> list[dict[str, Any]]:
    """Reject rendering before the current Project Requirements and canonical files exist."""
    from shared.intake import validate_flow2_state

    issues = [issue.as_dict() for issue in validate_flow2_state(project)]
    for path, code, owner, message in (
        (
            "work/content.md",
            "PRD_CONTENT_MISSING",
            "flow3.content",
            "canonical PRD content is missing",
        ),
        (
            "work/render-data.json",
            "PRD_PROJECTION_MISSING",
            "flow3.projection",
            "canonical PRD projection is missing",
        ),
    ):
        if not (project / path).is_file():
            issues.append({"code": code, "owner": owner, "message": message, "path": path})
    return issues


def delivery_payload(project: Path, *, preview: bool = False) -> dict[str, Any]:
    """Release an HTML path only after existing exact-projection validation passes."""
    project = project.resolve()
    if preview:
        from validator import api as prd_api

        checked = prd_api.validate(project)
    else:
        from validator import validate_handoff as handoff_validator

        checked = handoff_validator.validate(project)
    scope = "preview" if preview else "handoff"
    if checked.get("status") != "pass":
        first_issue = _first_issue(checked) or {
            "code": "VALIDATION_FAILURE_WITHOUT_ISSUE",
            "owner": "prd.validation" if preview else "handoff.validation",
            "message": "Delivery validation did not pass.",
        }
        return {
            "status": "blocked",
            "operation": "deliver",
            "delivery_scope": scope,
            "proof_scope": "none",
            "handoff_verified": False,
            "semantic_review_authenticated": False,
            "browser_visual_verified": False,
            "first_issue": first_issue,
            "next_action": (
                f"Resolve {first_issue['code']} at {first_issue['owner']} before "
                "releasing a canonical HTML path."
            ),
        }

    html = _current_prd_html(project)
    if not html.is_file() or html.is_symlink():
        return {
            "status": "blocked",
            "operation": "deliver",
            "delivery_scope": scope,
            "proof_scope": "none",
            "handoff_verified": False,
            "semantic_review_authenticated": False,
            "browser_visual_verified": False,
            "first_issue": {
                "code": "PRD_HTML_MISSING",
                "owner": "flow3.renderer",
                "message": "Current canonical HTML must be a regular generated file.",
            },
            "next_action": "Regenerate and validate the canonical Golden HTML.",
        }

    return {
        "status": "pass",
        "operation": "deliver",
        "delivery_scope": scope,
        "proof_scope": "prd_mechanical_only" if preview else "handoff_mechanical_only",
        "handoff_verified": not preview,
        "semantic_review_authenticated": False,
        "human_approval_authenticated": False,
        "browser_visual_verified": False,
        "html": _relative_outputs(project, {"prd": html})["prd"],
        "warnings": checked.get("warnings", []),
        "next_action": (
            "Preview only; no PRD Handoff approval is claimed."
            if preview
            else "Handoff is mechanically validated; semantic and visual review remain separate."
        ),
    }


def resolve_production_scope(project: Path, workspace: Path, *, report: bool = False) -> tuple[Path, dict[str, Any]]:
    """Check the explicit shared workspace scope, not user authorization."""
    logical_root = workspace.absolute()
    root = workspace.resolve(strict=True)
    absolute = project.absolute()
    try:
        relative = absolute.relative_to(logical_root)
    except ValueError:
        try:
            relative = absolute.relative_to(root)
        except ValueError as exc:
            raise ValueError("Production requires a selected package in the shared private workspace") from exc
    parts = relative.parts
    scope_parts = parts if report else parts[:-2]
    valid = (
        len(scope_parts) in {1, 3}
        and re.fullmatch(r"[a-z][a-z0-9]*(?:-[a-z0-9]+)*", scope_parts[0])
        and (report or parts[-2:] == ("design", "prd"))
        and (len(scope_parts) == 1 or (scope_parts[1] == "levels" and re.fullmatch(r"level-[1-9][0-9]*", scope_parts[2])))
    )
    if not valid:
        raise ValueError("Production requires the canonical project or level" + (" scope" if report else " design/prd package"))
    if any(root.joinpath(*parts[:i]).is_symlink() for i in range(1, len(parts) + 1)):
        raise ValueError("Production package must not traverse symbolic links")
    package = root.joinpath(*parts)
    if not package.is_dir() or package.resolve(strict=True) != package:
        raise ValueError("Production requires an existing canonical private PRD package")
    identity_path = root / parts[0] / "project.json"
    if identity_path.is_symlink() or not identity_path.is_file():
        raise ValueError("Production requires the existing canonical project.json")
    identity = json.loads(identity_path.read_text(encoding="utf-8"))
    if (
        not isinstance(identity, dict)
        or type(identity.get("schemaVersion")) is not int
        or identity["schemaVersion"] != 1
        or identity.get("projectId") != parts[0]
        or not isinstance(identity.get("projectName"), str)
        or not identity["projectName"].strip()
    ):
        raise ValueError("Production project identity does not match the selected package")
    selected = identity
    if len(scope_parts) == 3:
        levels = identity.get("levels")
        number = int(scope_parts[2].removeprefix("level-"))
        if number > 9_007_199_254_740_991:
            raise ValueError("Production level must be a safely representable recorded level")
        matches = [level for level in levels if isinstance(level, dict) and
                   type(level.get("level")) is int and level["level"] == number] if isinstance(levels, list) else []
        if len(matches) != 1:
            raise ValueError("Production level must match exactly one recorded level")
        selected = matches[0]
    elif report and "levels" in identity:
        raise ValueError("Technical Report requires the exact selected level of a multi-level project")
    return package, selected


def assert_technical_report_binding(selected: dict[str, Any], expected_map_sha: str, *, level_scope: bool) -> None:
    """Check the existing selected artifact and any recorded current-world binding.

    This is a consistency check, not a replacement project schema or proof of
    Drive acquisition, source provenance, or user authorization.
    """
    from renderer.technical_report import digest

    artifact = selected.get("artifact")
    if not isinstance(artifact, dict):
        raise ValueError("Technical Report requires the exact current map binding")
    artifact_id = artifact.get("artifactId")
    if not isinstance(artifact_id, str) or not artifact_id.strip() or artifact_id == "drive:":
        raise ValueError("Technical Report requires a current artifact identity")
    if digest(artifact.get("artifactFingerprint")) != digest(expected_map_sha):
        raise ValueError("Technical Report requires the exact current map binding")
    version = artifact.get("version")
    if version is not None and (not isinstance(version, str) or not version.strip()):
        raise ValueError("Technical Report artifact version is invalid")

    # Single-level projects own Drive under publication; independently
    # versioned levels have their own drive field. No Drive is needed for a
    # locally selected artifact. Do not borrow a sibling or root-level world.
    if level_scope:
        drive = selected.get("drive")
    else:
        publication = selected.get("publication", {})
        if not isinstance(publication, dict):
            raise ValueError("Technical Report project publication binding is invalid")
        drive = publication.get("drive")
    if drive is None:
        return
    if not isinstance(drive, dict):
        raise ValueError("Technical Report Drive binding is invalid")
    world = drive.get("currentWorld")
    if world is None:
        return
    if not isinstance(world, dict):
        raise ValueError("Technical Report current Drive world binding is invalid")
    file_id = world.get("fileId")
    world_version = world.get("version")
    if (
        not isinstance(file_id, str)
        or not file_id.strip()
        or digest(world.get("artifactFingerprint")) != digest(expected_map_sha)
        or (artifact_id.startswith("drive:") and artifact_id != "drive:" + file_id)
        or (world_version is not None and (not isinstance(world_version, str) or not world_version.strip()))
        or (version is not None and world_version is not None and version != world_version)
    ):
        raise ValueError("Technical Report current Drive world contradicts the selected map binding")


def resolve_production_project(project: Path, workspace: Path) -> Path:
    package, _ = resolve_production_scope(project, workspace)
    for child in ("state", "work", "output", "source"):
        if (package / child).is_symlink():
            raise ValueError("Production package child must not be a symbolic link")
    for name in PROJECT_PRD_PATHS | PROJECT_HANDOFF_PATHS | PROJECT_VOICE_PATHS | {"work/review.md"}:
        if (package / name).is_symlink():
            raise ValueError("Canonical production input must not be a symbolic link")
    return package


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--production", action="store_true", help="use the selected merged private project package")
    subparsers = parser.add_subparsers(dest="command", required=True)

    report_parser = subparsers.add_parser("technical-report", help="project a hash-bound selected-map analysis into Golden HTML")
    report_parser.add_argument("project", type=Path, help="selected private project or level scope")
    report_parser.add_argument("--analysis", type=Path, required=True)
    report_parser.add_argument("--expected-analysis-sha256", required=True)
    report_parser.add_argument("--expected-map-sha256", required=True)
    report_parser.add_argument("--source-commit", required=True, help="independently selected engine source revision")
    report_parser.add_argument("--reader-content", type=Path, help="explicit private Map Details authoring input")
    report_parser.add_argument("--expected-reader-sha256", help="exact independently selected reader content digest")

    impact_parser = subparsers.add_parser(
        "impact",
        help="route changed paths to the smallest sufficient validation domains",
    )
    impact_parser.add_argument("changed", nargs="*", help="changed project/repository paths")
    impact_parser.add_argument("--git-base", help="read changed paths from git diff against this ref")
    impact_parser.add_argument(
        "--project",
        type=Path,
        help="optional exact project package for checking present downstream handoff/Voice artifacts",
    )
    impact_parser.add_argument("--json", action="store_true", dest="as_json")

    trace_parser = subparsers.add_parser(
        "trace", help="locate current REQ-ID evidence and prepare cross-role semantic review"
    )
    trace_parser.add_argument("project", type=Path)
    trace_parser.add_argument(
        "--requirement",
        help="show one current REQ-ID's source/prose evidence; global status and issues remain unchanged",
    )
    trace_parser.add_argument(
        "--package",
        help="show one gameplay package's cross-role review; requires current review bindings",
    )

    revision_parser = subparsers.add_parser(
        "revision",
        help="compare an explicit prior requirement register with current project state (read-only)",
    )
    revision_parser.add_argument("project", type=Path)
    revision_parser.add_argument(
        "--before",
        type=Path,
        required=True,
        help="prior saved requirement-register.yaml snapshot, distinct from current register",
    )

    context_parser = subparsers.add_parser(
        "design-context",
        help="read current source/REQ evidence for opt-in AI model authoring, even before PRD Production",
    )
    context_parser.add_argument("project", type=Path)
    context_parser.add_argument(
        "--requirement",
        action="append",
        dest="requirements",
        help="select a current REQ ID (repeat to select multiple)",
    )

    design_parser = subparsers.add_parser(
        "design-check",
        help="explore a source-bound temporary event/state model; never certifies PRD or Minecraft",
    )
    design_parser.add_argument("project", type=Path)
    design_parser.add_argument("--model", required=True, help="temporary JSON model path or - for stdin")
    design_parser.add_argument(
        "--require-evidence",
        action="store_true",
        help="require exact source-linked REQ statement quotes for each event and property",
    )
    design_parser.add_argument(
        "--focus-requirement",
        action="append",
        dest="focus_requirements",
        help="caller-selected REQ to check for unmodeled omissions (repeat for additional REQs)",
    )
    design_parser.add_argument(
        "--impact-event",
        help="show source-bound model change-impact candidates for one explicitly selected event",
    )

    status_parser = subparsers.add_parser("status", help="show compact mechanical project status and first wrong owner")
    status_parser.add_argument("project", type=Path)
    status_parser.add_argument("--json", action="store_true", dest="as_json")

    delivery_parser = subparsers.add_parser(
        "deliver",
        help="release the canonical HTML path only after current validation",
    )
    delivery_parser.add_argument("project", type=Path)
    delivery_parser.add_argument(
        "--preview",
        action="store_true",
        help="allow a validated HTML preview without claiming PRD Handoff",
    )

    browser_parser = subparsers.add_parser(
        "browser",
        help="verify the current validated PRD in real Chrome and emit visual/runtime evidence",
    )
    browser_parser.add_argument("project", type=Path)
    browser_parser.add_argument("--screenshot", type=Path, help="optional PNG evidence path")

    for command, help_text in (
        ("build", "build the canonical versioned PRD HTML"),
        ("validate", "run canonical PRD validation"),
        ("handoff", "run canonical PRD handoff validation"),
        ("voice", "run canonical Voice validation"),
    ):
        command_parser = subparsers.add_parser(command, help=help_text)
        command_parser.add_argument("project", type=Path)

    voice_context_parser = subparsers.add_parser(
        "voice-context",
        help="review the approved meaning and next writing step for one Voice ID",
    )
    voice_context_parser.add_argument("project", type=Path)
    voice_context_parser.add_argument(
        "--voice", required=True, dest="voice_id", help="selected map VO-... ID",
    )
    writing_actions = voice_context_parser.add_mutually_exclusive_group()
    writing_actions.add_argument(
        "--compose", action="store_true",
        help="show a copy-ready AI script-writing brief; does not invoke an AI model",
    )
    writing_actions.add_argument(
        "--review-candidate", type=Path,
        help="review one UTF-8 AI Voice draft before canonical editing",
    )
    voice_context_parser.add_argument("--json", action="store_true", dest="as_json")

    voice_preview_parser = subparsers.add_parser(
        "voice-preview",
        help="prepare an offline Voice request from canonical source; never generates",
    )
    voice_preview_parser.add_argument("project", type=Path)
    voice_preview_parser.add_argument(
        "--voice", action="append", dest="voice_pairs", required=True,
        help="map Voice ID=actual provider voice ID; repeat for same-Moment dialogue",
    )
    voice_preview_parser.add_argument(
        "--model", choices=("eleven_v4", "eleven_v3"),
        help="explicit model if source has none; must match recorded model",
    )
    voice_preview_parser.add_argument("--json", action="store_true", dest="as_json")

    sfx_parser = subparsers.add_parser(
        "sfx-check", help="offline SFX request and budget snapshot check; never generates"
    )
    sfx_parser.add_argument("request", type=Path, help="native ElevenLabs SFX-v2 JSON body, not a project manifest")
    sfx_parser.add_argument(
        "--request-limit", type=int, required=True, help="finite API-attempt cap from execution notes"
    )
    sfx_parser.add_argument(
        "--requests-used", type=int, required=True, help="all dispatched attempts, including unresolved"
    )
    sfx_parser.add_argument("--unresolved-requests", type=int, required=True, help="unresolved subset of requests-used")
    sfx_parser.add_argument("--max-duration-seconds", type=float, required=True, help="per-attempt duration cap")

    args = parser.parse_args()

    try:
        if args.command == "technical-report":
            if not args.production:
                raise ValueError("Technical Report requires --production and a selected private map scope")
            from renderer.technical_report import deliver_report, digest

            scope, selected = resolve_production_scope(
                args.project, ROOT.parent / "workspace" / "projects", report=True
            )
            assert_technical_report_binding(
                selected, args.expected_map_sha256, level_scope=scope.parent.name == "levels"
            )
            result = deliver_report(
                scope, args.analysis,
                expected_analysis_sha=args.expected_analysis_sha256,
                expected_map_sha=args.expected_map_sha256,
                source_commit=args.source_commit,
                reader_path=args.reader_content,
                expected_reader_sha=args.expected_reader_sha256,
            )
            _print_json({
                "status": "source_report_generated",
                **({
                    "presentation": "map-details",
                    "map_sha256": digest(args.expected_map_sha256),
                    "analysis_sha256": digest(args.expected_analysis_sha256),
                    "reader_sha256": digest(args.expected_reader_sha256),
                    "source_commit": args.source_commit,
                    "output_readback_sha256": hashlib.sha256(result.read_bytes()).hexdigest(),
                } if args.reader_content is not None else {}),
                "path": str(result),
                "proof_scope": "hash_bound_reader_composition_only" if args.reader_content is not None else "hash_bound_source_projection_only",
                "semantic_review_required": True,
                "runtime_verified": False,
                "audit_approved": False,
            })
            return 0
        if args.command == "sfx-check":
            from shared.sfx import preflight as sfx_preflight

            return _result_exit(
                sfx_preflight(
                    args.request,
                    request_limit=args.request_limit,
                    requests_used=args.requests_used,
                    unresolved_requests=args.unresolved_requests,
                    max_duration_seconds=args.max_duration_seconds,
                )
            )
        if args.command == "impact":
            if args.production and args.project is not None:
                args.project = resolve_production_project(args.project, ROOT.parent / "workspace" / "projects")
            changed = list(args.changed)
            if args.git_base is not None:
                changed.extend(_git_changed_paths(args.git_base))
            elif not changed:
                changed.extend(_git_changed_paths(None))
            payload = impact_payload(changed, project=args.project)
            if args.as_json:
                _print_json(payload)
            else:
                _print_impact(payload)
            return 0

        project = (
            resolve_production_project(args.project, ROOT.parent / "workspace" / "projects")
            if args.production else args.project.resolve()
        )
        if args.command == "voice-context":
            from validator import voice_validation

            checked = voice_validation.validate(project)
            if checked["status"] != "pass" or checked["voice_status"] == "no_voice_required":
                errors = checked.get("issues") or []
                first = (
                    errors[0].get("message", "Voice Requirements are not ready.")
                    if errors else "The project has no approved Voice IDs."
                )
                result = {
                    "status": "blocked",
                    "message": "Current Voice Requirements are unavailable.",
                    "next_step": "Review Voice validation: " + first,
                    "semantic_review_authenticated": False,
                    "audio_verified": False,
                }
            else:
                from shared.voice_context import build_context as build_voice_context

                result = build_voice_context(
                    project, args.voice_id, checked["voice_status"]
                )
            if result["status"] == "source_ready" and args.compose:
                from shared.voice_context import compose_writer_prompt

                result["composer_prompt"] = compose_writer_prompt(result)
            elif result["status"] == "source_ready" and args.review_candidate:
                from shared.voice_context import review_candidate as review_voice_candidate

                result = review_voice_candidate(result, args.review_candidate)
            if args.as_json:
                _print_json(result)
            elif args.compose and result["status"] == "source_ready":
                print(result["composer_prompt"])
            elif args.review_candidate and result["status"] == "review_required":
                print("VOICE CANDIDATE REVIEW — HUMAN CHECK REQUIRED")
                print("Voice ID: " + result["voice_id"])
                print("Draft: " + result["performance_script"])
                print("Acting reason: " + (result["performance_intent"] or "not recorded"))
                print("Literal matches:")
                for item in result["literal_source_matches"]:
                    print("  - " + item)
                print("Meaning to review:")
                for item in result["must_say_needing_semantic_review"]:
                    print("  - " + item)
                print("Exclusions to review:")
                for item in result["do_not_add_needing_review"]:
                    print("  - " + item)
                for item in result["review_notes"]:
                    print("Review: " + item)
                print("Next: " + result["next_step"])
            else:
                print("VOICE BRIEF — NO AUDIO GENERATED")
                print(result.get("message", "Source-linked Voice context (semantic review not certified)"))
                if result["status"] == "source_ready":
                    print("Voice ID: " + result["voice_id"] + " | Speaker: " + result["speaker"])
                    print("When: " + result["when"])
                    print("Why: " + result["purpose"])
                    print("Must say:")
                    for item in result["must_say"]:
                        print("  - " + item)
                    print("Do not add:")
                    for item in result["do_not_add"]:
                        print("  - " + item)
                    if result["timing_constraint"]:
                        print("Timing: " + result["timing_constraint"] + " (not measured)")
                    current = result["current_production"]
                    print("Acting reason: " + (current["performance_intent"] or "not recorded"))
                    print("Final script: " + (current["final_script"] or "not written"))
                    for note in result["attention"]:
                        print("Review: " + note)
                print("Next: " + result["next_step"])
            return 0 if result["status"] in {"source_ready", "review_required"} else 1
        if args.command == "voice-preview":
            from validator import voice_validation

            validated = voice_validation.validate(project)
            if (
                validated["status"] != "pass"
                or validated["voice_status"] not in {
                    "voice_script_ready", "voice_delivery_ready"
                }
            ):
                problems = validated.get("issues", [])
                first_message = (
                    problems[0].get("message", "Voice script not ready.")
                    if problems else "Finish Voice script review first."
                )
                result = {
                    "status": "blocked",
                    "message": "Voice source is not ready for request preview.",
                    "next_step": (
                        f"Review the Voice source: {first_message} "
                        "Then run the Voice validation command again."
                    ),
                    "paid_requests_made": 0,
                    "audio_verified": False,
                }
            else:
                from shared.voice_request import prepare_preview as prepare_voice_preview

                result = prepare_voice_preview(
                    project, args.voice_pairs, args.model
                )
            if args.as_json:
                _print_json(result)
            else:
                print("VOICE PREVIEW — NO AUDIO GENERATED")
                print(result["message"])
                if result["status"] == "prepared":
                    print(f"Model: {result['model_label']} / {result['kind']}")
                    print("API path: " + result["path"])
                    print("JSON body to copy:")
                    print(json.dumps(result["body"], indent=2, ensure_ascii=False))
                print("Next: " + result["next_step"])
            return 0 if result["status"] == "prepared" else 1
        if args.command == "design-context":
            from validator.design_model import design_source_context

            try:
                context = design_source_context(project, requirement_ids=args.requirements)
            except (OSError, ValueError) as exc:
                _print_json({
                    "status": "source_context_unavailable",
                    "proof_scope": "none",
                    "semantic_fidelity_verified": False,
                    "minecraft_runtime_verified": False,
                    "error": str(exc),
                })
                return 2
            _print_json(context)
            return 0
        if args.command == "design-check":
            from validator.design_model import MAX_MODEL_BYTES, ModelError, load_model
            from validator.design_model import explore as explore_design_model

            try:
                if args.model == "-":
                    raw = sys.stdin.read(MAX_MODEL_BYTES + 1)
                else:
                    model_path = Path(args.model)
                    if model_path.stat().st_size > MAX_MODEL_BYTES:
                        raise ModelError("temporary model exceeds 128 KiB")
                    raw = model_path.read_text(encoding="utf-8")
                outcome = explore_design_model(
                    project, load_model(raw),
                    require_evidence=args.require_evidence,
                    focus_requirement_ids=args.focus_requirements,
                    impact_event_id=args.impact_event,
                )
            except (OSError, ValueError) as exc:
                _print_json({
                    "status": "invalid_model",
                    "proof_scope": "none",
                    "semantic_fidelity_verified": False,
                    "minecraft_runtime_verified": False,
                    "error": str(exc),
                })
                return 2
            _print_json(outcome)
            return 1 if outcome["status"] != "model_analyzed" else 0
        if args.command == "trace":
            from validator.traceability import assess as assess_traceability

            traced = assess_traceability(project, requirement_id=args.requirement, package_id=args.package)
            view = focused_trace_payload(traced, requirement_id=args.requirement, package_id=args.package)
            _print_json(view)
            return 0 if traced["status"] == "mapped_unverified" else 1
        if args.command == "revision":
            from validator.revision import plan_revision

            planned = plan_revision(project, args.before)
            planned["recommended_checks"] = (
                impact_payload(["state/requirement-register.yaml"], project=project)["recommended_checks"]
                if planned["bytes_changed"]
                else []
            )
            _print_json(planned)
            return 0
        if args.command == "status":
            payload = status_payload(project)
            if args.as_json:
                _print_json(payload)
            else:
                _print_status(payload)
            return 1 if payload["mechanical_status"] == "blocked" else 0
        if args.command == "build":
            issues = build_admission_issues(project)
            if issues:
                first_issue = issues[0]
                _print_json(
                    {
                        "status": "blocked",
                        "operation": "build",
                        "proof_scope": "none",
                        "handoff_verified": False,
                        "issues": issues,
                        "first_issue": first_issue,
                        "next_action": (
                            "Resolve Project Requirements and canonical PRD source "
                            "before generating Golden HTML."
                        ),
                    }
                )
                return 1
            from renderer.delivery import build_delivery

            outputs = build_delivery(project)
            _print_json(
                {
                    "status": "pass",
                    "operation": "build",
                    "proof_scope": "generated_artifacts_only",
                    "handoff_verified": False,
                    "outputs": _relative_outputs(project, outputs),
                }
            )
            return 0
        if args.command == "deliver":
            return _result_exit(delivery_payload(project, preview=args.preview))
        if args.command == "validate":
            from validator import api as prd_api

            return _result_exit(prd_api.validate(project))
        if args.command == "browser":
            from validator import api as prd_api

            current_prd = prd_api.validate(project)
            if current_prd.get("status") != "pass":
                return _result_exit(current_prd)
            from tools.browser_verify import BrowserVerifyError
            from tools.browser_verify import verify as verify_browser

            if args.production and args.screenshot is not None:
                raise ValueError("Explicit browser screenshot output needs a separately authorized evidence location")
            screenshot = args.screenshot.resolve() if args.screenshot is not None else None
            try:
                return _result_exit(verify_browser(_current_prd_html(project), screenshot))
            except BrowserVerifyError as exc:
                print(f"PRD OPERATOR FAILED: {exc}", file=sys.stderr)
                return 2
        if args.command == "handoff":
            from validator import validate_handoff as handoff_validator

            return _result_exit(handoff_validator.validate(project))
        if args.command == "voice":
            from validator import voice_validation

            return _result_exit(voice_validation.validate(project))
    except (OSError, ValueError) as exc:
        print(f"PRD OPERATOR FAILED: {exc}", file=sys.stderr)
        return 2

    parser.error(f"unsupported command: {args.command}")
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
