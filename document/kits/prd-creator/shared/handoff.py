from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from .acceptance import required_value_issues, sha_binding_issues
from .issues import Issue
from .state import StateError, load_mapping, require_scalar

HANDOFF_FIELDS = {"status", "accepted_prd_version"}


@dataclass(frozen=True)
class HandoffState:
    status: str
    accepted_prd_version: str


def load_handoff_state(path: Path) -> HandoffState:
    state = load_mapping(path, owner="handoff-state.yaml")
    unknown = sorted(set(state) - HANDOFF_FIELDS)
    if unknown:
        raise StateError("handoff-state.yaml contains unsupported field(s): " + ", ".join(unknown))
    status = require_scalar(state, "status", owner="handoff-state.yaml")
    version = require_scalar(state, "accepted_prd_version", owner="handoff-state.yaml")
    return HandoffState(status=status, accepted_prd_version=version)


ACCEPTANCE_REQUIRED = {
    "Status": {"handoff_ready"},
    "Mechanical": {"PASS"},
    "Semantic Readiness": {"PASS"},
    "Material Conservation": {"PASS"},
    "Visual sanity": {"PASS", "NOT PROVEN"},
    "Critical": {"0"},
    "Major": {"0"},
}
ACCEPTED_RENDER_LABEL = "Accepted Render Data SHA256"
ACCEPTED_ASSET_LABEL = "Accepted Asset Requirements SHA256"


def acceptance_issues(
    path: Path,
    expected_render_sha: str,
    expected_asset_sha: str,
) -> list[Issue]:
    if not path.is_file():
        return [
            Issue(
                "PRD_ACCEPTANCE_MISSING",
                "flow4.acceptance",
                "missing acceptance artifact",
                path="work/acceptance.md",
            )
        ]

    text = path.read_text(encoding="utf-8")
    issues = required_value_issues(
        text,
        ACCEPTANCE_REQUIRED,
        owner="flow4.acceptance",
        path="work/acceptance.md",
        code_prefix="PRD_ACCEPTANCE",
    )
    issues.extend(
        sha_binding_issues(
            text,
            ACCEPTED_RENDER_LABEL,
            expected_render_sha,
            owner="flow4.acceptance",
            path="work/acceptance.md",
            code="PRD_ACCEPTANCE_RENDER_SHA",
        )
    )
    issues.extend(
        sha_binding_issues(
            text,
            ACCEPTED_ASSET_LABEL,
            expected_asset_sha,
            owner="flow4.acceptance",
            path="work/acceptance.md",
            code="PRD_ACCEPTANCE_ASSET_SHA",
            allow_none=True,
        )
    )
    return issues
