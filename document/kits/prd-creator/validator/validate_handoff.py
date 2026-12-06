#!/usr/bin/env python3
"""Validate optional Voice work against the current accepted PRD handoff."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
KIT_ROOT = HERE.parent
if __package__ in (None, ""):
    if str(KIT_ROOT) not in sys.path:
        sys.path.insert(0, str(KIT_ROOT))
    from shared.handoff import acceptance_issues, load_handoff_state
    from shared.issues import Issue
    from shared.paths import ProjectPathError, resolve_project_path
    from shared.state import StateError

    from validator import api as prd_api
else:
    from shared.handoff import acceptance_issues, load_handoff_state
    from shared.issues import Issue
    from shared.paths import ProjectPathError, resolve_project_path
    from shared.state import StateError

    from . import api as prd_api

SEMVER_RE = re.compile(r"^(\d+)\.(\d+)\.(\d+)$")


def validate_acceptance(
    path: Path,
    expected_render_sha: str,
    expected_asset_sha: str,
) -> tuple[bool, str]:
    """Compatibility helper for callers/tests that need the historical bool/detail API."""

    findings = acceptance_issues(path, expected_render_sha, expected_asset_sha)
    if findings:
        return False, "; ".join(str(issue) for issue in findings)
    return (
        True,
        "acceptance.md authorizes the exact current render-data and non-Voice asset-requirements revisions",
    )


def expected_refs(version: str) -> dict[str, str]:
    base = f"output/v{version}"
    return {
        "content": "work/content.md",
        "render_data": "work/render-data.json",
        "html": f"{base}/prd.html",
        "acceptance": "work/acceptance.md",
    }


def _result(
    errors: list[str],
    checks: list[dict[str, str]],
    issues: list[Issue | dict[str, object]],
    *,
    warnings: list[str] | None = None,
) -> dict[str, Any]:
    return {
        "status": "pass" if not errors else "fail",
        "proof_scope": "mechanical_only",
        "semantic_review_authenticated": False,
        "warnings": list(warnings or []),
        "errors": errors,
        "checks": checks,
        "issues": [item.as_dict() if isinstance(item, Issue) else item for item in issues],
    }


def validate(
    project: Path, *, _observed_upstream: dict[str, dict[str, Any]] | None = None
) -> dict[str, Any]:
    # Optional output-only receipt for a single operator status call.
    project = project.resolve()
    state_path = project / "state" / "handoff-state.yaml"
    data_path = project / "work" / "render-data.json"
    acceptance_path = project / "work" / "acceptance.md"
    asset_path = project / "work" / "asset-requirements.md"
    errors: list[str] = []
    checks: list[dict[str, str]] = []
    issues: list[Issue | dict[str, object]] = []
    warnings: list[str] = []

    def check(
        name: str,
        ok: bool,
        detail: str,
        *,
        code: str,
        owner: str = "flow4.handoff",
        path: str = "",
        field: str = "",
        record_issue: bool = True,
    ) -> None:
        checks.append({"check": name, "status": "pass" if ok else "fail", "detail": detail})
        if not ok:
            errors.append(f"{name}: {detail}")
            if record_issue:
                issues.append(Issue(code, owner, detail, path=path, field=field))

    check(
        "handoff_state_exists",
        state_path.is_file(),
        str(state_path),
        code="HANDOFF_STATE_MISSING",
        path="state/handoff-state.yaml",
    )
    check(
        "render_data_exists",
        data_path.is_file(),
        str(data_path),
        code="HANDOFF_RENDER_DATA_MISSING",
        path="work/render-data.json",
    )
    if errors:
        return _result(errors, checks, issues)

    try:
        state = load_handoff_state(state_path)
    except (OSError, StateError) as exc:
        detail = str(exc)
        errors.append(f"handoff_state: {detail}")
        issues.append(
            Issue(
                "HANDOFF_STATE_INVALID",
                "flow4.handoff",
                detail,
                path="state/handoff-state.yaml",
            )
        )
        return _result(errors, checks, issues)

    check(
        "handoff_status_ready",
        state.status == "handoff_ready",
        "handoff_ready" if state.status == "handoff_ready" else f"status is {state.status!r}, expected 'handoff_ready'",
        code="HANDOFF_STATUS_NOT_READY",
        path="state/handoff-state.yaml",
        field="status",
    )

    current_prd = prd_api.validate(project)
    if _observed_upstream is not None:
        _observed_upstream["prd"] = current_prd
    warnings.extend(item for item in current_prd.get("warnings", []) if isinstance(item, str))
    current_prd_ok = current_prd.get("status") == "pass"
    current_prd_errors = [str(item) for item in current_prd.get("errors", [])]
    check(
        "current_prd_complete_validation",
        current_prd_ok,
        "canonical PRD validation passes, including Flow 2 approval, projection schema, content purity, and freshness"
        if current_prd_ok
        else "; ".join(current_prd_errors[:5]) or "canonical PRD validation failed",
        code="HANDOFF_UPSTREAM_PRD_INVALID",
        owner="flow4.validation",
    )
    if not current_prd_ok:
        for issue in current_prd.get("issues", []):
            if isinstance(issue, dict):
                issues.append(issue)

    try:
        data_bytes = data_path.read_bytes()
        data = json.loads(data_bytes.decode("utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        detail = str(exc)
        errors.append(f"render_data_json: {detail}")
        issues.append(
            Issue(
                "HANDOFF_RENDER_DATA_INVALID",
                "flow4.handoff",
                detail,
                path="work/render-data.json",
                line=exc.lineno if isinstance(exc, json.JSONDecodeError) else None,
            )
        )
        return _result(errors, checks, issues)

    current_render_sha = hashlib.sha256(data_bytes).hexdigest()
    current_asset_sha = hashlib.sha256(asset_path.read_bytes()).hexdigest() if asset_path.is_file() else "none"
    doc = data.get("document") if isinstance(data, dict) else None
    current_version = str(doc.get("version") or "").strip() if isinstance(doc, dict) else ""
    check(
        "current_prd_version_present",
        bool(current_version),
        f"current document.version is {current_version!r}"
        if current_version
        else "render-data.document.version is required for handoff",
        code="HANDOFF_VERSION_MISSING",
        path="work/render-data.json",
        field="document.version",
    )
    check(
        "current_prd_version_semantic",
        bool(SEMVER_RE.fullmatch(current_version)),
        f"current document.version is {current_version!r}; expected X.Y.Z",
        code="HANDOFF_VERSION_INVALID",
        path="work/render-data.json",
        field="document.version",
    )
    check(
        "handoff_revision_matches_current_prd",
        bool(current_version) and state.accepted_prd_version == current_version,
        f"accepted_prd_version={state.accepted_prd_version!r}, current document.version={current_version!r}",
        code="HANDOFF_VERSION_STALE",
        path="state/handoff-state.yaml",
        field="accepted_prd_version",
    )

    refs = expected_refs(current_version) if SEMVER_RE.fullmatch(current_version) else {}
    refs_ok = bool(refs)
    ref_details: list[str] = []
    if not refs:
        ref_details.append("cannot resolve versioned handoff paths until document.version uses X.Y.Z")
    else:
        for field, ref in refs.items():
            try:
                resolved = resolve_project_path(
                    project,
                    ref,
                    owner=f"canonical handoff artifact {field}",
                    must_exist=True,
                )
                if not resolved.is_file() or (project / ref).is_symlink():
                    raise ProjectPathError(f"canonical handoff artifact {field} must be a regular file: {ref}")
            except ProjectPathError as exc:
                refs_ok = False
                ref_details.append(str(exc))
    check(
        "handoff_artifact_references_current",
        refs_ok,
        "canonical source/acceptance files and the versioned PRD HTML exist"
        if refs_ok
        else "; ".join(ref_details),
        code="HANDOFF_REFERENCES_INVALID",
        path="state/handoff-state.yaml",
    )

    acceptance_findings = acceptance_issues(
        acceptance_path,
        current_render_sha,
        current_asset_sha,
    )
    acceptance_ok = not acceptance_findings
    acceptance_detail = (
        "acceptance.md authorizes the exact current render-data and non-Voice asset-requirements revisions"
        if acceptance_ok
        else "; ".join(str(issue) for issue in acceptance_findings)
    )
    check(
        "acceptance_allows_handoff",
        acceptance_ok,
        acceptance_detail,
        code="HANDOFF_ACCEPTANCE_INVALID",
        owner="flow4.acceptance",
        path="work/acceptance.md",
        record_issue=False,
    )
    issues.extend(acceptance_findings)
    if acceptance_ok:
        warnings.append(
            "Semantic Readiness and Material Conservation are declared review outcomes; "
            "mechanical handoff does not authenticate the reviewer or approval event."
        )

    result = _result(errors, checks, issues, warnings=warnings)
    trace = current_prd.get("traceability")
    if isinstance(trace, dict):
        # Reuse the completed PRD trace: a location is not proof of correct meaning.
        result["requirement_trace"] = {
            "status": str(trace.get("status") or "unavailable"),
            "mapped_count": trace.get("mapped_count", 0),
            "total_requirements": trace.get("total_requirements", 0),
            "semantic_verified": False,
        }
        if trace.get("status") == "mapped_unverified":
            result["warnings"].append(
                "Every material requirement has a PRD location, but source fidelity and cross-role meaning "
                "remain unverified by mechanical handoff."
            )
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path, help="workspace/active/<project> directory")
    args = parser.parse_args()
    result = validate(args.project)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["status"] == "pass" else 1


if __name__ == "__main__":
    raise SystemExit(main())
