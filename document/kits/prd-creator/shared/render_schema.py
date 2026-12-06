from __future__ import annotations

import json
import math
import re
from typing import Any, Literal, NotRequired, TypedDict, cast

from .issues import Issue
from .localization import document_languages


class ProjectionError(ValueError):
    """Raised when render-data does not match the canonical projection schema."""


class TitleDescriptionData(TypedDict):
    title: Any
    description: Any


class SimpleFlowData(TypedDict):
    title: Any
    description: Any
    step: NotRequired[Any]


class PlayerFlowData(TypedDict):
    title: Any
    action: Any
    result: Any
    step: NotRequired[Any]


class TermData(TypedDict):
    key: str
    label: Any
    definition: Any
    aliases: NotRequired[list[str] | dict[str, list[str]]]
    roles: NotRequired[list[str]]


class OverviewFactData(TypedDict):
    key: str
    label: Any
    value: Any


class GameplayFlowData(TypedDict):
    id: str
    title: Any
    narrative_context: Any
    beats: list[TitleDescriptionData]
    next_destination: Any
    eyebrow: NotRequired[Any]
    terms: NotRequired[list[TermData]]


class DevelopmentRequirementData(TypedDict):
    title: Any
    details: Any
    result: Any
    code: NotRequired[Any]


class DevelopmentRequirementGroupData(TypedDict):
    title: Any
    items: list[DevelopmentRequirementData]


class LevelRequirementChildData(TypedDict):
    object: Any
    area_size: Any
    build_and_visual: Any
    gameplay_function: Any
    code: NotRequired[Any]


class LevelRequirementData(TypedDict):
    object: Any
    area_size: Any
    build_and_visual: Any
    gameplay_function: Any
    code: NotRequired[Any]
    subtitle: NotRequired[Any]
    children: NotRequired[list[LevelRequirementChildData]]


class LevelRequirementGroupData(TypedDict):
    title: Any
    items: list[LevelRequirementData]


class ResultModelData(TypedDict):
    mode: Literal["scored", "completion_only"]
    summary: Any


class ScoringComponentData(TypedDict):
    name: Any
    weight: Any
    rule: Any


class ScoringData(TypedDict):
    produces_score: Literal[True]
    score_name: Any
    timer_start: NotRequired[Any]
    timer_stop: NotRequired[Any]
    no_score_condition: Any
    duplicate_prevention: Any
    final_result_relationship: Any
    player_facing_display: Any
    telemetry_export: NotRequired[Any]
    scale: NotRequired[Any]
    components: NotRequired[list[ScoringComponentData]]
    formula: NotRequired[Any]
    summary: NotRequired[Any]


class CompletionData(TypedDict):
    produces_score: Literal[False]
    completion_name: Any
    valid_completion_condition: Any
    recorded_data: Any
    interrupted_completion_behavior: Any
    duplicate_prevention: Any
    handoff_result: Any
    final_result_relationship: Any
    player_facing_display: Any
    telemetry_export: NotRequired[Any]
    summary: NotRequired[Any]


class GameplayData(TypedDict):
    context: Any
    main_objective: Any
    result: Any
    purpose: Any
    gameplay_time: Any
    start_condition: Any
    end_condition: Any
    blocked_or_fail_condition: Any
    result_model: ResultModelData
    player_flow: list[PlayerFlowData]


class TechnicalTableData(TypedDict):
    title: Any
    columns: list[Any]
    rows: list[list[Any]]
    filter_columns: NotRequired[list[int]]
    collapsed: NotRequired[bool]


class SpatialPointData(TypedDict):
    id: str
    label: Any
    xyz: list[int | float]


class SpatialRouteData(TypedDict):
    label: Any
    points: list[str]


class SpatialTranslationData(TypedDict):
    instance: Any
    offset: list[int | float]


class SpatialLayoutData(TypedDict):
    title: Any
    coordinate_space: Any
    points: list[SpatialPointData]
    routes: list[SpatialRouteData]
    translations: NotRequired[list[SpatialTranslationData]]


class LevelDesignData(TypedDict):
    overview: Any
    flow: list[SimpleFlowData]
    requirements: list[LevelRequirementGroupData]
    technical_tables: NotRequired[list[TechnicalTableData]]
    spatial_layouts: NotRequired[list[SpatialLayoutData]]
    notes: NotRequired[list[TitleDescriptionData]]


class DeveloperData(TypedDict):
    overview: Any
    flow: list[SimpleFlowData]
    requirements: list[DevelopmentRequirementGroupData]
    technical_tables: NotRequired[list[TechnicalTableData]]
    spatial_layouts: NotRequired[list[SpatialLayoutData]]
    reset: Any
    reset_result: Any
    scoring: NotRequired[ScoringData | None]
    completion_data: NotRequired[CompletionData | None]
    notes: NotRequired[list[TitleDescriptionData]]


class PackageData(TypedDict):
    id: str
    package_label: Any
    title: Any
    acceptance: list[Any]
    gameplay: GameplayData
    level_design: LevelDesignData
    developer: DeveloperData
    terms: NotRequired[list[TermData]]


class GlobalDevelopmentData(TypedDict):
    id: str
    title: Any
    overview: Any
    flow: list[SimpleFlowData]
    requirements: list[DevelopmentRequirementGroupData]
    technical_tables: NotRequired[list[TechnicalTableData]]
    spatial_layouts: NotRequired[list[SpatialLayoutData]]
    subtitle: NotRequired[Any]
    notes: NotRequired[list[TitleDescriptionData]]
    terms: NotRequired[list[TermData]]


class DocumentData(TypedDict):
    title: Any
    document_type: Any
    version: str
    subtitle: NotRequired[Any]
    description: NotRequired[Any]
    brand: NotRequired[Any]
    brand_mark: NotRequired[Any]
    languages: NotRequired[list[str]]


class OverviewData(TypedDict):
    project_context: Any
    main_experience: Any
    document_scope: Any
    intended_use: Any
    facts: list[OverviewFactData]
    journey: list[SimpleFlowData]
    main_systems: list[TitleDescriptionData]


class RenderData(TypedDict):
    approved_requirement_sha256: str
    canonical_content_sha256: str
    document: DocumentData
    overview: OverviewData
    gameplay_flow: list[GameplayFlowData]
    global_development: list[GlobalDevelopmentData]
    packages: list[PackageData]


TOP_LEVEL_FIELDS = {
    "approved_requirement_sha256",
    "canonical_content_sha256",
    "document",
    "overview",
    "gameplay_flow",
    "global_development",
    "packages",
}
DOCUMENT_FIELDS = {
    "title",
    "subtitle",
    "description",
    "document_type",
    "version",
    "brand",
    "brand_mark",
    "languages",
}
OVERVIEW_FIELDS = {
    "project_context",
    "main_experience",
    "document_scope",
    "intended_use",
    "facts",
    "journey",
    "main_systems",
}
FLOW_FIELDS = {"id", "title", "eyebrow", "narrative_context", "beats", "next_destination", "terms"}
GLOBAL_FIELDS = {
    "id", "title", "subtitle", "overview", "flow", "requirements", "notes", "terms", "technical_tables", "spatial_layouts",
}
PACKAGE_FIELDS = {"id", "package_label", "title", "acceptance", "gameplay", "level_design", "developer", "terms"}
GAMEPLAY_FIELDS = {
    "context",
    "main_objective",
    "result",
    "purpose",
    "gameplay_time",
    "start_condition",
    "end_condition",
    "blocked_or_fail_condition",
    "result_model",
    "player_flow",
}
RESULT_MODEL_FIELDS = {"mode", "summary"}
LEVEL_FIELDS = {"overview", "flow", "requirements", "notes", "technical_tables", "spatial_layouts"}
DEVELOPER_FIELDS = {
    "overview", "flow", "requirements", "scoring", "completion_data", "reset", "reset_result", "notes",
    "technical_tables", "spatial_layouts",
}
SCORING_FIELDS = {
    "produces_score",
    "score_name",
    "scale",
    "components",
    "formula",
    "summary",
    "timer_start",
    "timer_stop",
    "no_score_condition",
    "duplicate_prevention",
    "final_result_relationship",
    "player_facing_display",
    "telemetry_export",
}
COMPLETION_FIELDS = {
    "produces_score",
    "completion_name",
    "summary",
    "valid_completion_condition",
    "recorded_data",
    "interrupted_completion_behavior",
    "duplicate_prevention",
    "handoff_result",
    "final_result_relationship",
    "player_facing_display",
    "telemetry_export",
}
TERM_FIELDS = {"key", "label", "definition", "aliases", "roles"}


OPEN_RE = re.compile(
    r"\b(?:TBD|TODO|FIXME|INSERT\s+(?:TEXT|VALUE)|USE\s+APPROVED\s+AMOUNT)\b|\[OPEN\]",
    re.I,
)

MANDATORY_GLOBAL_SECTIONS = (
    ("development-overview", "Development Overview"),
    ("game-system", "Game System"),
    ("data-reset", "Data and Reset"),
    ("gameplay-development", "Gameplay Development"),
)
REQUIRED_OVERVIEW_FACT_KEYS = ("session-model", "target-playtime", "game-structure")
ID_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


def _validate_design_invariants(data: dict[str, Any]) -> None:
    facts = data["overview"]["facts"]
    fact_keys = tuple(str(item["key"]) for item in facts)
    if fact_keys != REQUIRED_OVERVIEW_FACT_KEYS:
        raise ProjectionError(
            "overview.facts must contain Session Model, Target Playtime, and Game Structure in canonical order; "
            f"got {fact_keys}"
        )

    packages = data["packages"]
    package_ids = [str(package["id"]) for package in packages]
    for package_id in package_ids:
        if ID_RE.fullmatch(package_id) is None or package_id == "journey-begins":
            raise ProjectionError(f"invalid/reserved package stable id: {package_id!r}")

    allowed_flow_ids = ["journey-begins", *package_ids]
    actual_flow_ids = [str(item["id"]) for item in data["gameplay_flow"]]
    expected_flow_ids = [value for value in allowed_flow_ids if value in actual_flow_ids]
    if actual_flow_ids != expected_flow_ids:
        raise ProjectionError(
            "gameplay_flow must use a nonempty ordered subset of journey-begins and current package IDs; "
            f"expected order {allowed_flow_ids}, got {actual_flow_ids}"
        )

    global_titles = dict(MANDATORY_GLOBAL_SECTIONS)
    allowed_global_ids = list(global_titles)
    actual_global_ids = [str(item["id"]) for item in data["global_development"]]
    expected_global_ids = [value for value in allowed_global_ids if value in actual_global_ids]
    if actual_global_ids != expected_global_ids:
        raise ProjectionError(
            "global_development must use only source-justified Golden categories in canonical order; "
            f"allowed order {allowed_global_ids}, got {actual_global_ids}"
        )
    for item in data["global_development"]:
        section_id = str(item["id"])
        if (item["title"]["en"] if isinstance(item["title"], dict) else item["title"]).strip() != global_titles[section_id]:
            raise ProjectionError(f'{section_id}.title must be "{global_titles[section_id]}"')



def validate_projection_schema(data: dict[str, Any]) -> None:
    """Validate the one supported render-data field shape.

    Projection data is already a resolved representation of canonical PRD meaning.
    Unknown keys, historical aliases, and renderer-side semantic synthesis are rejected
    here so downstream rendering stays deterministic and intentionally boring.
    """

    if not isinstance(data, dict):
        raise ProjectionError("render-data root must be an object")
    _allow_only(data, TOP_LEVEL_FIELDS, "render_data")
    _required_sha(data, "approved_requirement_sha256", "render_data")
    _required_sha(data, "canonical_content_sha256", "render_data")

    document = _mapping(data, "document", "render_data")
    _allow_only(document, DOCUMENT_FIELDS, "document")
    try:
        document_languages(data)
    except ValueError as exc:
        raise ProjectionError(str(exc)) from exc
    _required_text(document, "title", "document")
    _required_text(document, "document_type", "document")
    _required(document, "version", "document")

    overview = _mapping(data, "overview", "render_data")
    _allow_only(overview, OVERVIEW_FIELDS, "overview")
    for field in ("project_context", "main_experience", "document_scope", "intended_use"):
        _required_text(overview, field, "overview")
    facts = _list(overview, "facts", "overview", nonempty=True)
    for index, fact in enumerate(facts):
        current = _as_mapping(fact, f"overview.facts[{index}]")
        _allow_only(current, {"key", "label", "value"}, f"overview.facts[{index}]")
        _required(current, "key", f"overview.facts[{index}]")
        for field in ("label", "value"):
            _required_text(current, field, f"overview.facts[{index}]")
    _validate_simple_flow(_list(overview, "journey", "overview", nonempty=True), "overview.journey")
    _validate_title_description_items(
        _list(overview, "main_systems", "overview"),
        "overview.main_systems",
    )

    gameplay_flow = _list(data, "gameplay_flow", "render_data", nonempty=True)
    for index, flow in enumerate(gameplay_flow):
        current = _as_mapping(flow, f"gameplay_flow[{index}]")
        _allow_only(current, FLOW_FIELDS, f"gameplay_flow[{index}]")
        _required(current, "id", f"gameplay_flow[{index}]")
        for field in ("title", "narrative_context", "next_destination"):
            _required_text(current, field, f"gameplay_flow[{index}]")
        beats = _list(current, "beats", f"gameplay_flow[{index}]", nonempty=True)
        _validate_title_description_items(beats, f"gameplay_flow[{index}].beats")
        _validate_terms(current.get("terms", []), f"gameplay_flow[{index}].terms")

    global_development = _list(data, "global_development", "render_data")
    for index, section in enumerate(global_development):
        current = _as_mapping(section, f"global_development[{index}]")
        _allow_only(current, GLOBAL_FIELDS, f"global_development[{index}]")
        _required(current, "id", f"global_development[{index}]")
        for field in ("title", "overview"):
            _required_text(current, field, f"global_development[{index}]")
        _validate_simple_flow(
            _list(current, "flow", f"global_development[{index}]"),
            f"global_development[{index}].flow",
        )
        _validate_requirement_groups(
            _list(current, "requirements", f"global_development[{index}]"),
            f"global_development[{index}].requirements",
            kind="development",
        )
        _validate_notes(current.get("notes", []), f"global_development[{index}].notes")
        _validate_technical_tables(current.get("technical_tables", []), f"global_development[{index}].technical_tables")
        _validate_spatial_layouts(current.get("spatial_layouts", []), f"global_development[{index}].spatial_layouts")
        if not (
            current["flow"] or current["requirements"] or current.get("notes")
            or current.get("technical_tables") or current.get("spatial_layouts")
        ):
            raise ProjectionError(
                f"global_development[{index}] has no source-backed coordination, requirement or note"
            )
        _validate_terms(current.get("terms", []), f"global_development[{index}].terms")

    packages = _list(data, "packages", "render_data", nonempty=True)
    seen_ids: set[str] = set()
    for package_index, package in enumerate(packages):
        current = _as_mapping(package, f"packages[{package_index}]")
        context = f"packages[{package_index}]"
        _allow_only(current, PACKAGE_FIELDS, context)
        _required(current, "id", context)
        for field in ("title", "package_label"):
            _required_text(current, field, context)
        package_id = str(current["id"])
        if package_id in {"global-shared", "journey-journey-begins"}:
            raise ProjectionError(f"{context}.id collides with a reserved Production Assets page: {package_id}")
        if package_id in {"flow", "system"}:
            raise ProjectionError(f"{context}.id uses a reserved glossary phase: {package_id}")
        if package_id in seen_ids:
            raise ProjectionError(f"duplicate package id: {package_id}")
        seen_ids.add(package_id)
        for index, claim in enumerate(_list(current, "acceptance", context, nonempty=True)):
            _text_value(claim, f"{context}.acceptance[{index}]")

        gameplay = _mapping(current, "gameplay", context)
        _allow_only(gameplay, GAMEPLAY_FIELDS, f"{context}.gameplay")
        for field in (
            "context",
            "main_objective",
            "result",
            "purpose",
            "gameplay_time",
            "start_condition",
            "end_condition",
            "blocked_or_fail_condition",
        ):
            if field in {"purpose", "gameplay_time", "start_condition", "end_condition", "blocked_or_fail_condition"}:
                _required_cell(gameplay, field, f"{context}.gameplay")
            else:
                _required_text(gameplay, field, f"{context}.gameplay")
        result_model = _mapping(gameplay, "result_model", f"{context}.gameplay")
        _allow_only(result_model, RESULT_MODEL_FIELDS, f"{context}.gameplay.result_model")
        mode = str(_required(result_model, "mode", f"{context}.gameplay.result_model")).strip()
        if mode not in {"scored", "completion_only"}:
            raise ProjectionError(f"{context}.gameplay.result_model.mode must be 'scored' or 'completion_only'")
        _required_cell(result_model, "summary", f"{context}.gameplay.result_model")
        _validate_player_flow(
            _list(gameplay, "player_flow", f"{context}.gameplay", nonempty=True),
            f"{context}.gameplay.player_flow",
        )

        level = _mapping(current, "level_design", context)
        _allow_only(level, LEVEL_FIELDS, f"{context}.level_design")
        _required_text(level, "overview", f"{context}.level_design")
        _validate_simple_flow(
            _list(level, "flow", f"{context}.level_design", nonempty=True),
            f"{context}.level_design.flow",
        )
        _validate_requirement_groups(
            _list(level, "requirements", f"{context}.level_design", nonempty=True),
            f"{context}.level_design.requirements",
            kind="level",
        )
        _validate_notes(level.get("notes", []), f"{context}.level_design.notes")
        _validate_technical_tables(level.get("technical_tables", []), f"{context}.level_design.technical_tables")
        _validate_spatial_layouts(level.get("spatial_layouts", []), f"{context}.level_design.spatial_layouts")

        developer = _mapping(current, "developer", context)
        _allow_only(developer, DEVELOPER_FIELDS, f"{context}.developer")
        _required_text(developer, "overview", f"{context}.developer")
        _validate_simple_flow(
            _list(developer, "flow", f"{context}.developer", nonempty=True),
            f"{context}.developer.flow",
        )
        _validate_requirement_groups(
            _list(developer, "requirements", f"{context}.developer", nonempty=True),
            f"{context}.developer.requirements",
            kind="development",
        )
        _required_cell(developer, "reset", f"{context}.developer")
        _required_cell(developer, "reset_result", f"{context}.developer")
        _validate_notes(developer.get("notes", []), f"{context}.developer.notes")
        _validate_technical_tables(developer.get("technical_tables", []), f"{context}.developer.technical_tables")
        _validate_spatial_layouts(developer.get("spatial_layouts", []), f"{context}.developer.spatial_layouts")
        _validate_result_contract(developer, mode, f"{context}.developer")
        _validate_terms(current.get("terms", []), f"{context}.terms")

    # Package journey pages share the package glossary. Reject silently lost
    # flow-local terms, while allowing legacy exact mirrors.
    package_terms = {
        str(package["id"]): package.get("terms") or [] for package in packages
    }
    for index, flow in enumerate(gameplay_flow):
        flow_id = str(flow["id"])
        if flow_id not in package_terms:
            continue
        for term_index, term in enumerate(flow.get("terms") or []):
            if term not in package_terms[flow_id]:
                raise ProjectionError(
                    f"gameplay_flow[{index}].terms[{term_index}] is not an exact mirror of "
                    f"packages.{flow_id}.terms; place the definition in the owning package"
                )

    # All Global Development pages use the same interactive glossary phase.
    # Equivalent copies are allowed; inconsistent reader-facing definitions
    # must not silently become the first definition encountered.
    global_terms: dict[str, tuple[Any, Any, Any]] = {}
    for index, section in enumerate(global_development):
        for term_index, term in enumerate(section.get("terms") or []):
            key = str(term["key"]).casefold()
            definition = (term["label"], term["definition"], term.get("aliases", []))
            if key in global_terms and global_terms[key] != definition:
                raise ProjectionError(
                    f"global_development[{index}].terms[{term_index}] conflicts with "
                    f"the shared glossary definition for {key!r}"
                )
            global_terms[key] = definition

    for package_id, terms in package_terms.items():
        _validate_phase_aliases(terms, f"package:{package_id}")
    for flow in gameplay_flow:
        if flow["id"] == "journey-begins":
            _validate_phase_aliases(flow.get("terms") or [], "introductory flow")
    _validate_phase_aliases(
        [term for section in global_development for term in section.get("terms") or []], "shared glossary"
    )
    _validate_design_invariants(data)
    if OPEN_RE.search(json.dumps(data, ensure_ascii=False)):
        raise ProjectionError("Render data contains unresolved placeholder text")


WEIGHT_RE = re.compile(r"^\s*(\d+(?:\.\d+)?)\s*%?\s*$")


def scoring_weight(value: Any) -> float | None:
    if isinstance(value, bool):
        return None
    try:
        if isinstance(value, (int, float)):
            weight = float(value)
        elif isinstance(value, str):
            match = WEIGHT_RE.fullmatch(value)
            if match is None:
                return None
            weight = float(match.group(1))
        else:
            return None
    except (OverflowError, ValueError):
        return None
    return weight if math.isfinite(weight) and 0 <= weight <= 100 else None


def scoring_weight_issues(data: dict[str, Any]) -> list[Issue]:
    issues: list[Issue] = []
    for package in data.get("packages", []):
        package_id = package["id"]
        developer = package["developer"]
        scoring = developer.get("scoring")
        if not isinstance(scoring, dict):
            continue
        components = scoring.get("components", [])
        if not isinstance(components, list) or not components:
            continue
        parsed: list[float] = []
        for index, component in enumerate(components):
            weight = scoring_weight(component.get("weight") if isinstance(component, dict) else None)
            if weight is None:
                issues.append(
                    Issue(
                        "PRD_SCORING_WEIGHT_INVALID",
                        "flow3.projection",
                        "scoring component weight must be a finite percentage between 0 and 100",
                        path="work/render-data.json",
                        field=f"packages.{package_id}.developer.scoring.components[{index}].weight",
                    )
                )
            else:
                parsed.append(weight)
        if len(parsed) == len(components) and abs(sum(parsed) - 100.0) > 1e-9:
            issues.append(
                Issue(
                    "PRD_SCORING_WEIGHT_TOTAL_INVALID",
                    "flow3.projection",
                    f"scoring weights total {sum(parsed):g}, expected 100",
                    path="work/render-data.json",
                    field=f"packages.{package_id}.developer.scoring.components",
                )
            )
    return issues


def validated_render_data(data: dict[str, Any]) -> RenderData:
    """Return the canonical static projection type only after runtime schema validation."""

    validate_projection_schema(data)
    issues = scoring_weight_issues(data)
    if issues:
        raise ProjectionError('; '.join(str(issue) for issue in issues))
    return cast(RenderData, data)


def _validate_result_contract(developer: dict[str, Any], mode: str, context: str) -> None:
    scoring = developer.get("scoring")
    completion = developer.get("completion_data")
    if mode == "scored":
        if not isinstance(scoring, dict) or completion not in (None, {}):
            raise ProjectionError(f"{context} must define scoring only when result_model.mode=scored")
        _allow_only(scoring, SCORING_FIELDS, f"{context}.scoring")
        if scoring.get("produces_score") is not True:
            raise ProjectionError(f"{context}.scoring.produces_score must be true")
        for field in (
            "score_name",
            "no_score_condition",
            "duplicate_prevention",
            "final_result_relationship",
            "player_facing_display",
        ):
            _required_text(scoring, field, f"{context}.scoring")
        if ("timer_start" in scoring) != ("timer_stop" in scoring):
            raise ProjectionError(
                f"{context}.scoring.timer_start and timer_stop must be supplied together"
            )
        for field in ("timer_start", "timer_stop", "telemetry_export"):
            if field in scoring:
                _required_text(scoring, field, f"{context}.scoring")
        components = scoring.get("components")
        if components not in (None, []):
            if not isinstance(components, list):
                raise ProjectionError(f"{context}.scoring.components must be an array")
            for index, item in enumerate(components):
                component = _as_mapping(item, f"{context}.scoring.components[{index}]")
                _allow_only(component, {"name", "weight", "rule"}, f"{context}.scoring.components[{index}]")
                _required_text(component, "name", f"{context}.scoring.components[{index}]")
                _required(component, "weight", f"{context}.scoring.components[{index}]")
                _required_text(component, "rule", f"{context}.scoring.components[{index}]")
        elif not scoring.get("formula") and not scoring.get("summary"):
            raise ProjectionError(f"{context}.scoring requires components or explicit formula/summary")
        return

    if not isinstance(completion, dict) or scoring not in (None, {}):
        raise ProjectionError(f"{context} must define completion_data only when result_model.mode=completion_only")
    _allow_only(completion, COMPLETION_FIELDS, f"{context}.completion_data")
    if completion.get("produces_score") is not False:
        raise ProjectionError(f"{context}.completion_data.produces_score must be false")
    for field in (
        "completion_name",
        "valid_completion_condition",
        "recorded_data",
        "interrupted_completion_behavior",
        "duplicate_prevention",
        "handoff_result",
        "final_result_relationship",
        "player_facing_display",
    ):
        _required_text(completion, field, f"{context}.completion_data")
    if "telemetry_export" in completion:
        _required_text(completion, "telemetry_export", f"{context}.completion_data")


def _validate_simple_flow(items: list[Any], context: str) -> None:
    for index, item in enumerate(items):
        current = _as_mapping(item, f"{context}[{index}]")
        _allow_only(current, {"step", "title", "description"}, f"{context}[{index}]")
        for field in ("title", "description"):
            _required_text(current, field, f"{context}[{index}]")


def _validate_player_flow(items: list[Any], context: str) -> None:
    for index, item in enumerate(items):
        current = _as_mapping(item, f"{context}[{index}]")
        _allow_only(current, {"step", "title", "action", "result"}, f"{context}[{index}]")
        for field in ("title", "action", "result"):
            _required_text(current, field, f"{context}[{index}]")


def _validate_title_description_items(items: list[Any], context: str) -> None:
    for index, item in enumerate(items):
        current = _as_mapping(item, f"{context}[{index}]")
        _allow_only(current, {"title", "description"}, f"{context}[{index}]")
        for field in ("title", "description"):
            _required_text(current, field, f"{context}[{index}]")


def _validate_notes(value: Any, context: str) -> None:
    if value in (None, []):
        return
    if not isinstance(value, list):
        raise ProjectionError(f"{context} must be an array")
    _validate_title_description_items(value, context)


def _normalized_label(text: Any, location: str) -> str:
    checked = _text_value(text, location)
    return " ".join((checked["en"] if isinstance(checked, dict) else checked).split()).casefold()


def _validate_technical_tables(value: Any, context: str) -> None:
    if not isinstance(value, list):
        raise ProjectionError(f"{context} must be an array")

    titles: set[str] = set()
    for index, item in enumerate(value):
        location = f"{context}[{index}]"
        table = _as_mapping(item, location)
        _allow_only(table, {"title", "columns", "rows", "filter_columns", "collapsed"}, location)
        title = _normalized_label(table.get("title"), f"{location}.title")
        if title in titles:
            raise ProjectionError(f"{location}.title duplicates a table title")
        titles.add(title)
        columns = _list(table, "columns", location, nonempty=True)
        if len(columns) < 2:
            raise ProjectionError(f"{location}.columns must contain at least two columns")
        labels = [_normalized_label(column, f"{location}.columns[{i}]") for i, column in enumerate(columns)]
        if len(set(labels)) != len(labels):
            raise ProjectionError(f"{location}.columns contains duplicate labels")
        if "collapsed" in table and not isinstance(table["collapsed"], bool):
            raise ProjectionError(f"{location}.collapsed must be a boolean")
        if "filter_columns" in table:
            filters = _list(table, "filter_columns", location)
            if any(isinstance(i, bool) or not isinstance(i, int) or not 0 <= i < len(columns) for i in filters):
                raise ProjectionError(f"{location}.filter_columns must contain valid zero-based column indices")
            if len(set(filters)) != len(filters):
                raise ProjectionError(f"{location}.filter_columns contains duplicate indices")
        for row_index, row in enumerate(_list(table, "rows", location, nonempty=True)):
            row_location = f"{location}.rows[{row_index}]"
            if not isinstance(row, list) or len(row) != len(columns):
                raise ProjectionError(f"{row_location} must contain exactly {len(columns)} cells")
            for cell_index, cell in enumerate(row):
                _text_value(cell, f"{row_location}[{cell_index}]")


def _validate_xyz(value: Any, context: str) -> None:
    # Bound projection arithmetic, not Minecraft's world or placement validity.
    if not isinstance(value, list) or len(value) != 3:
        raise ProjectionError(f"{context} must be an XYZ triple")
    for number in value:
        if (
            isinstance(number, bool) or not isinstance(number, (int, float))
            or abs(number) > 2**53 - 1 or not math.isfinite(number)
        ):
            raise ProjectionError(f"{context} must contain finite numeric coordinates within the safe integer range")


def _validate_spatial_layouts(value: Any, context: str) -> None:
    if not isinstance(value, list):
        raise ProjectionError(f"{context} must be an array")
    titles: set[str] = set()
    for index, item in enumerate(value):
        location = f"{context}[{index}]"
        layout = _as_mapping(item, location)
        _allow_only(layout, {"title", "coordinate_space", "points", "routes", "translations"}, location)
        title = _normalized_label(layout.get("title"), f"{location}.title")
        if title in titles:
            raise ProjectionError(f"{location}.title duplicates a spatial layout title")
        titles.add(title)
        _required_text(layout, "coordinate_space", location)
        point_ids: set[str] = set()
        for i, point_value in enumerate(_list(layout, "points", location, nonempty=True)):
            point_location = f"{location}.points[{i}]"
            point = _as_mapping(point_value, point_location)
            _allow_only(point, {"id", "label", "xyz"}, point_location)
            pid = point.get("id")
            if not isinstance(pid, str) or ID_RE.fullmatch(pid) is None or pid in point_ids:
                raise ProjectionError(f"{point_location}.id must be a unique stable point ID")
            point_ids.add(pid)
            _required_text(point, "label", point_location)
            _validate_xyz(point.get("xyz"), f"{point_location}.xyz")
        route_labels: set[str] = set()
        for i, route_value in enumerate(_list(layout, "routes", location)):
            route_location = f"{location}.routes[{i}]"
            route = _as_mapping(route_value, route_location)
            _allow_only(route, {"label", "points"}, route_location)
            name = _normalized_label(route.get("label"), f"{route_location}.label")
            if name in route_labels:
                raise ProjectionError(f"{route_location}.label duplicates a route label")
            route_labels.add(name)
            refs = _list(route, "points", route_location, nonempty=True)
            if len(refs) < 2 or any(not isinstance(pid, str) or pid not in point_ids for pid in refs):
                raise ProjectionError(f"{route_location}.points requires at least two existing point IDs")
            if any(a == b for a, b in zip(refs, refs[1:])):
                raise ProjectionError(f"{route_location}.points contains consecutive duplicate IDs")
        if "translations" in layout:
            instance_labels: set[str] = set()
            for i, translation_value in enumerate(_list(layout, "translations", location)):
                translation_location = f"{location}.translations[{i}]"
                translation = _as_mapping(translation_value, translation_location)
                _allow_only(translation, {"instance", "offset"}, translation_location)
                name = _normalized_label(translation.get("instance"), f"{translation_location}.instance")
                if name in instance_labels:
                    raise ProjectionError(f"{translation_location}.instance duplicates an instance label")
                instance_labels.add(name)
                _validate_xyz(translation.get("offset"), f"{translation_location}.offset")


def _validate_requirement_groups(value: list[Any], context: str, *, kind: str) -> None:
    for group_index, group in enumerate(value):
        current_group = _as_mapping(group, f"{context}[{group_index}]")
        _allow_only(current_group, {"title", "items"}, f"{context}[{group_index}]")
        _required_text(current_group, "title", f"{context}[{group_index}]")
        items = _list(current_group, "items", f"{context}[{group_index}]", nonempty=True)
        for item_index, item in enumerate(items):
            current = _as_mapping(item, f"{context}[{group_index}].items[{item_index}]")
            item_context = f"{context}[{group_index}].items[{item_index}]"
            if kind == "level":
                _allow_only(
                    current,
                    {"code", "object", "subtitle", "area_size", "build_and_visual", "gameplay_function", "children"},
                    item_context,
                )
                _required_text(current, "object", item_context)
                for field in ("area_size", "build_and_visual", "gameplay_function"):
                    _required_cell(current, field, item_context)
                children = current.get("children", [])
                if children:
                    if not isinstance(children, list):
                        raise ProjectionError(f"{item_context}.children must be an array")
                    for child_index, child in enumerate(children):
                        child_map = _as_mapping(child, f"{item_context}.children[{child_index}]")
                        child_context = f"{item_context}.children[{child_index}]"
                        _allow_only(
                            child_map,
                            {"code", "object", "area_size", "build_and_visual", "gameplay_function"},
                            child_context,
                        )
                        _required_text(child_map, "object", child_context)
                        for field in ("area_size", "build_and_visual", "gameplay_function"):
                            _required_cell(child_map, field, child_context)
            else:
                _allow_only(current, {"code", "title", "details", "result"}, item_context)
                _required_text(current, "title", item_context)
                for field in ("details", "result"):
                    _required_cell(current, field, item_context)


def _validate_terms(value: Any, context: str) -> None:
    if value in (None, []):
        return
    if not isinstance(value, list):
        raise ProjectionError(f"{context} must be an array")
    seen: set[str] = set()
    for index, item in enumerate(value):
        location = f"{context}[{index}]"
        current = _as_mapping(item, location)
        _allow_only(current, TERM_FIELDS, location)
        key = _required(current, "key", location)
        if not isinstance(key, str) or not key.strip():
            raise ProjectionError(f"{location}.key must be non-empty text")
        normalized = key.casefold()
        if normalized in seen:
            raise ProjectionError(f"{location}.key duplicates glossary key {key!r}")
        seen.add(normalized)
        for field in ("label", "definition"):
            _required_text(current, field, location)
        aliases = current.get("aliases")
        if aliases is not None:
            _validate_term_aliases(aliases, location)
        roles = current.get("roles")
        if roles is not None:
            if not isinstance(roles, list) or not all(isinstance(role, str) for role in roles):
                raise ProjectionError(f"{location}.roles must be an array of strings")
            if len(roles) != len(set(roles)):
                raise ProjectionError(f"{location}.roles must not contain duplicates")
            invalid = sorted(set(roles) - {"gameplay", "level_design", "developer"})
            if invalid:
                raise ProjectionError(f"{location}.roles contains unsupported role: {invalid[0]}")


def _validate_phase_aliases(terms: list[Any], context: str) -> None:
    """Prevent one interactive glossary alias from silently selecting another term."""
    owners: dict[str, str] = {}
    for term in terms:
        key = term["key"].casefold()
        label = term["label"]
        english = label["en"] if isinstance(label, dict) else label
        aliases = term.get("aliases") or []
        if isinstance(aliases, dict):
            aliases = aliases.get("en", [])
        for alias in [english, *aliases]:
            normalized = alias.strip().lower()
            if not normalized:
                raise ProjectionError(f"{context} contains a blank glossary alias")
            if normalized in owners and owners[normalized] != key:
                raise ProjectionError(f"{context} has an ambiguous glossary alias {alias!r}")
            owners[normalized] = key


def _validate_term_aliases(aliases: Any, context: str) -> None:
    if isinstance(aliases, list):
        if not all(isinstance(alias, str) for alias in aliases):
            raise ProjectionError(f"{context}.aliases must be an array of strings")
        return
    if isinstance(aliases, dict):
        if not set(aliases).issubset({"en", "id"}) or not aliases:
            raise ProjectionError(f"{context}.aliases object may define only en and/or id")
        for language, values in aliases.items():
            if not isinstance(values, list) or not all(isinstance(alias, str) for alias in values):
                raise ProjectionError(f"{context}.aliases.{language} must be an array of strings")
        return
    raise ProjectionError(f"{context}.aliases must be an array of strings or an en/id object")


def _allow_only(container: dict[str, Any], allowed: set[str], context: str) -> None:
    unknown = sorted(set(container) - allowed)
    if unknown:
        raise ProjectionError(f"{context} contains unsupported projection field(s): {', '.join(unknown)}")


def _as_mapping(value: Any, context: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ProjectionError(f"{context} must be an object")
    return value


def _mapping(container: dict[str, Any], key: str, context: str) -> dict[str, Any]:
    value = container.get(key)
    if not isinstance(value, dict):
        raise ProjectionError(f"{context}.{key} must be an object")
    return value


def _list(container: dict[str, Any], key: str, context: str, *, nonempty: bool = False) -> list[Any]:
    value = container.get(key)
    if not isinstance(value, list):
        raise ProjectionError(f"{context}.{key} must be an array")
    if nonempty and not value:
        raise ProjectionError(f"{context}.{key} must not be empty")
    return value


def _text_value(value: Any, context: str) -> Any:
    """Reject malformed project prose before the renderer stringifies it."""
    if isinstance(value, str) and value.strip():
        return value
    if (
        isinstance(value, dict)
        and "en" in value
        and set(value).issubset({"en", "id"})
        and all(isinstance(text, str) and text.strip() for text in value.values())
    ):
        return value
    raise ProjectionError(f"{context} must be non-empty text or an en/id text object")


def _required_text(container: dict[str, Any], key: str, context: str) -> Any:
    return _text_value(_required(container, key, context), f"{context}.{key}")


def _required_cell(container: dict[str, Any], key: str, context: str) -> Any:
    """Preserve supported bullet-list cells while rejecting nontext list items."""
    location = f"{context}.{key}"
    value = _required(container, key, context)
    if isinstance(value, list):
        for index, item in enumerate(value):
            _text_value(item, f"{location}[{index}]")
        return value
    return _text_value(value, location)


def _required(container: dict[str, Any], key: str, context: str) -> Any:
    if key not in container or container[key] in (None, "", [], {}):
        raise ProjectionError(f"{context}.{key} is required")
    return container[key]


def _required_sha(container: dict[str, Any], key: str, context: str) -> str:
    value = str(_required(container, key, context)).strip().casefold()
    if len(value) != 64 or any(char not in "0123456789abcdef" for char in value):
        raise ProjectionError(f"{context}.{key} must be a lowercase SHA-256 digest")
    return value
