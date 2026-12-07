"""Technical Report: read-only projection of the existing selected-map analysis."""
from __future__ import annotations

import hashlib
import json
import os
import re
import tempfile
from pathlib import Path
from typing import Any

from .core import cards, esc, i18n, page, technical_table
from .prd_render_engine import STORAGE_PREFIX_TOKEN, script_safe_json
from .template_adapter import TemplateAdapter

TEMPLATE = Path(__file__).resolve().parents[1] / "template" / "golden-reference.html"
PROOF_BOUNDARY = "SOURCE_ANALYSIS_NOT_GAMEPLAY_OR_AUDIT_PROOF"


def digest(value: Any) -> str:
    if not isinstance(value, str):
        raise ValueError("Expected exact SHA-256")
    value = re.sub(r"^sha256:", "", value, flags=re.I).lower()
    if not re.fullmatch(r"[0-9a-f]{64}", value):
        raise ValueError("Expected exact SHA-256")
    return value


def record(value: Any, name: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise ValueError(f"{name} must be an object")
    return value


def records(value: Any, name: str) -> list[dict[str, Any]]:
    if not isinstance(value, list) or not all(isinstance(item, dict) for item in value):
        raise ValueError(f"{name} must be an array of objects")
    return value


def display(value: Any) -> str:
    if value is None:
        return "UNKNOWN / not supplied"
    if isinstance(value, str):
        return value or "UNKNOWN / empty source text"
    return json.dumps(value, ensure_ascii=False, sort_keys=True, allow_nan=False)


def locator(value: Any) -> str:
    if not isinstance(value, dict):
        return display(value)
    path = value.get("relativePath")
    if not isinstance(path, str) or not path:
        return display(value)
    # Preserve precise source coordinates, including columns in one-line
    # bundles and the valid empty/root JSON pointer. Never fill absent bounds.
    pointer = value.get("jsonPointer")
    if isinstance(pointer, str):
        path += "#" + pointer
    range_ = value.get("range")
    if isinstance(range_, dict):
        positions = [
            f"{key}={display(range_[key])}"
            for key in ("lineStart", "columnStart", "lineEnd", "columnEnd")
            if key in range_ and range_[key] is not None
        ]
        if positions:
            path += " [" + ", ".join(positions) + "]"
    artifact = value.get("artifactId")
    if isinstance(artifact, str) and artifact:
        path += " (artifact: " + artifact + ")"
    return path


def table(title: str, headers: list[str], rows: list[list[Any]]) -> str:
    # Bounded reader view, not a claim of exhaustive documentation. Retain
    # the full analysis snapshot as the independently hash-pinned source.
    limit = 200
    body = technical_table(title, headers, [[display(cell) for cell in row] for row in rows[:limit]])
    if not rows:
        body = f"<p>{i18n(title + ': no records returned; absence is not proven.')}</p>"
    elif len(rows) > limit:
        body += f"<p>{i18n(f'{len(rows) - limit} additional rows are not shown; consult the bound analysis snapshot.')}</p>"
    return body


def optional_records(analysis: dict[str, Any], key: str) -> list[dict[str, Any]] | None:
    if key not in analysis:
        raise ValueError(f"Missing analysis surface: {key}")
    return None if analysis[key] is None else records(analysis[key], key)


def render_report(analysis: dict[str, Any], analysis_sha: str, map_sha: str, source_commit: str) -> str:
    analysis_sha, map_sha = digest(analysis_sha), digest(map_sha)
    if not re.fullmatch(r"[0-9a-f]{40}", source_commit):
        raise ValueError("Expected exact source commit")
    if analysis.get("policy") != "selected-map-source-analysis" or analysis.get("proofBoundary") != PROOF_BOUNDARY:
        raise ValueError("Expected the source-analysis projection, not an audit or approved design")
    identity = record(analysis.get("identity"), "identity")
    if digest(identity.get("artifactFingerprint")) != map_sha:
        raise ValueError("Analysis map fingerprint does not match selected artifact")
    if not isinstance(identity.get("artifactId"), str) or not identity["artifactId"].strip():
        raise ValueError("Missing analysis artifact identity")
    coverage = record(analysis.get("coverage"), "coverage")
    demand = record(analysis.get("demand"), "demand")
    gameplay = record(analysis.get("gameplay"), "gameplay")
    intent = record(analysis.get("intent"), "intent")
    config = record(analysis.get("configuration"), "configuration")
    world = record(analysis.get("world"), "world")
    for model in (gameplay, intent):
        if model.get("artifactId") is not None and model["artifactId"] != identity["artifactId"]:
            raise ValueError("Nested analysis artifact identity mismatch")
    evidence = records(intent.get("evidence"), "intent.evidence")
    nodes = records(intent.get("nodes"), "intent.nodes")
    edges = records(intent.get("edges"), "intent.edges")
    invariants = records(intent.get("invariants"), "intent.invariants")
    unknowns = records(intent.get("unknowns"), "intent.unknowns")
    evidence_index = {}
    for item in evidence:
        key = item.get("id")
        if not isinstance(key, str) or not key or key in evidence_index:
            raise ValueError("Missing or duplicate evidence identity")
        evidence_index[key] = item

    def refs(ids: Any) -> str:
        if not isinstance(ids, list) or not ids:
            return "UNKNOWN / no linked evidence IDs"
        result = []
        for key in ids:
            found = evidence_index.get(key) if isinstance(key, str) else None
            if found is None:
                result.append(f"{display(key)} — not resolved in Intent evidence; consult original analysis/IR")
            else:
                result.append(f"{key} — {display(found.get('scope'))}: {display(found.get('locator'))}")
        return "\n".join(result)

    mechanics = optional_records(analysis, "mechanicReconstructions")
    flows = optional_records(analysis, "sourceFlowCandidates")
    journeys = optional_records(analysis, "gameplayJourneyCandidates")
    guards = optional_records(analysis, "guardedSourceTransitions")
    title = identity.get("levelName") or identity["artifactId"]
    if not isinstance(title, str):
        raise ValueError("Invalid map title")

    overview = (
        '<div class="cover-rule"></div><p class="eyebrow">Technical Report</p>'
        f"<h1>{i18n(title)}</h1>"
        '<p class="subtitle">Existing map — source-analysis documentation</p>'
        '<p class="lead">Source-derived observations and candidate relationships, not an approved design,'
        ' a gameplay test, or a complete map certification. Human semantic review is required before relying'
        ' on material behavior claims.</p>'
        + cards([
            ("Map SHA-256", map_sha),
            ("Analysis SHA-256", analysis_sha),
            ("Engine revision (operator supplied, not authenticated by this renderer)", source_commit),
            ("Artifact identity", display(identity)),
            ("Platform target / metadata, not a live runtime", display(analysis.get("targetCompatibility"))),
            ("Source discovery", display(coverage.get("status"))),
            ("Gameplay journey truncated", display(analysis.get("gameplayJourneyTruncated"))),
        ])
    )
    # Keep release labels separate from pack, engine and API versions.
    # Even consistent labels do not establish raw/released build equivalence.
    overview += "<p>Release identity applies only to the selected artifact. Agreement of release labels does not prove distribution status, raw/released build equivalence, or edition equivalence.</p>"
    release_observations = analysis.get("releaseObservations")
    if release_observations is None:
        overview += "<p>Release observation surface not available; consult the selected artifact.</p>"
    else:
        overview += table("Explicit release observations (not distribution proof)",
            ["Component / basis", "Release label", "Source"],
            [[row.get("component"), row.get("releaseVersion"),
              locator(row["source"]) if row.get("source") is not None else "External label / no artifact source locator"]
             for row in records(release_observations, "releaseObservations")])
    mechanics_body = table("Gameplay subjects", ["Kind", "Subject / ID", "Meaning", "Source description", "Evidence"],
        [[n.get("kind"), f"{display(n.get('label'))} / {display(n.get('id'))}",
          n.get("status"), n.get("description"), refs(n.get("evidenceIds"))] for n in nodes])
    mechanics_body += table("Mechanic reconstruction candidates", ["Mechanic / ID", "Meaning", "Source links (not execution)",
        "Activation candidates", "Source relationships", "Unresolved dimensions", "Evidence"],
        [[f"{display(m.get('name'))} / {display(m.get('featureId'))}", m.get("meaningStatus"),
          {key: m.get(key) for key in ("exactSourceFlowIds", "disconnectedSourceFlowIds", "exactSourceStepIds",
              "authoredBehaviorRelationIds", "sourceGuardedTransitionCandidateIds",
              "sourceGuardedTransitionContexts", "sourceGuardedTransitionContextOmitted")},
          m.get("sourceActivationCandidates"), m.get("relations"),
          m.get("unresolvedDimensions"), refs(m.get("declaredEvidenceIds"))] for m in mechanics or []])
    if mechanics is None:
        mechanics_body += "<p>Mechanic reconstruction surface not available.</p>"
    mechanics_body += table("Source-derived relations", ["From", "Relation", "To", "Meaning", "Evidence"],
        [[e.get("from"), e.get("kind"), e.get("to"), e.get("status"), refs(e.get("evidenceIds"))] for e in edges])

    mechanics_body += table(
        "Source-derived invariants (not approved design or runtime proof)",
        ["ID", "Rule", "Strength / status", "Subjects", "Evidence"],
        [
            [
                item.get("id"), item.get("statement"),
                f"{display(item.get('strength'))} / {display(item.get('status'))}",
                item.get("subjectIds"), refs(item.get("evidenceIds")),
            ]
            for item in invariants
        ],
    )

    flow_body = '<p>Candidate source paths and lexical steps only; not chronological player activity.</p>'
    flow_body += table("Source flow candidates", ["Flow / entry", "Trace status", "Branch points",
        "Unresolved edges", "Omitted handoffs"],
        [[f"{display(f.get('id'))} / {display(f.get('entryRegionId'))}", f.get("sourceTraceStatus"),
          f.get("branchPoints"), f.get("unresolvedExecutionEdgeIds"), f.get("omittedSourceHandoffs")] for f in flows or []])
    flow_body += table("Source steps (per execution region)", ["Flow / step ID", "Region", "Operation / target", "Authored value",
        "Authored timing seconds", "Source"],
        [[f"{display(f.get('id'))} / {display(s.get('id'))}", s.get("executionRegionId"), f"{display(s.get('kind'))}: {display(s.get('operation'))} {display(s.get('targetLabel'))}",
          s.get("authoredWriteValueSyntax"), s.get("authoredTimingSeconds"), locator(s.get("source"))]
         for f in flows or [] for s in records(f.get("sourceSteps"), "sourceSteps")])
    # Source handoffs describe candidate edges, not observed execution.
    flow_body += table(
        "Source handoffs (not runtime execution)",
        ["Flow / edge", "From → to", "Kind / scheduler", "Generation guard", "Target step IDs", "Omitted steps", "Source / proof"],
        [
            [
                f"{display(flow.get('id'))} / {display(handoff.get('edgeId'))}",
                f"{display(handoff.get('fromRegionId'))} → {display(handoff.get('toRegionId'))}",
                f"{display(handoff.get('kind'))} / {display(handoff.get('scheduler'))}",
                handoff.get("generationGuard"), handoff.get("directTargetStepIds"),
                handoff.get("omittedDirectTargetSteps"),
                f"{locator(handoff.get('source'))} — {display(handoff.get('proof'))}",
            ]
            for flow in flows or []
            for handoff in records(flow.get("sourceHandoffs", []), "sourceHandoffs")
        ],
    )
    missing_handoffs = sum(1 for flow in flows or [] if "sourceHandoffs" not in flow)
    if missing_handoffs:
        flow_body += f"<p>{i18n(f'{missing_handoffs} flow(s) did not supply a handoff surface; consult the bound analysis.')}</p>"
    flow_body += table("Journey candidates", ["Subjects", "Meaning", "Boundary / interpretation (not play order)", "Evidence"],
        [[j.get("subjectIds"), j.get("meaningStatus"),
          {key: j.get(key) for key in ("boundary", "relationIds", "exactSourceFlowIds", "interpretation")},
          refs(j.get("evidenceIds"))] for j in journeys or []])
    flow_body += table("Guarded source transition candidates", ["Candidate (source only)"], [[g] for g in guards or []])
    for key, value in (("Source flows", flows), ("Journeys", journeys), ("Guarded transitions", guards)):
        if value is None:
            flow_body += f"<p>{i18n(key + ': surface not available.')}</p>"

    world_body = '<p>Declared values, source layout and native/static observations do not establish runtime capacity or activation.</p>'
    world_body += table("Resolved authored configuration", ["Name", "Value", "Source"],
        [[c.get("name"), c.get("value"), locator(c.get("source"))] for c in records(config.get("resolvedBindings"), "resolvedBindings")])
    world_body += table("Unresolved configuration", ["Name", "Reason", "Source"],
        [[c.get("name"), c.get("reason"), locator(c.get("source"))] for c in records(config.get("failedBindings"), "failedBindings")])
    world_body += table("World / arena evidence", ["Surface", "Selected-source observation"],
        [["Arena summary", gameplay.get("arenas")], ["Arena layout", world.get("arenaLayout")],
         ["Arena capacity", world.get("arenaCapacity")], ["World database scan", record(world.get("database"), "world.database").get("nativeScan", {}).get("status") if isinstance(record(world.get("database"), "world.database").get("nativeScan"), dict) else None]])
    world_body += table(
        "Pack declarations",
        ["Root", "Type", "World attachment", "UUID / version", "Minimum engine", "Script modules", "Manifest"],
        [
            [
                p.get("root"), p.get("type"), p.get("worldAttachment"),
                f"{display(p.get('uuid'))} / {display(p.get('packVersion'))}",
                p.get("minEngineVersion"), p.get("scriptModules"), locator(p.get("manifestSource")),
            ]
            for p in records(world.get("packs"), "world.packs")
        ],
    )
    world_body += table(
        "Structure placements", ["Target", "Position", "Options", "Function", "Line"],
        [
            [s.get("target"), s.get("position"), s.get("options"), s.get("functionId"), s.get("line")]
            for s in records(world.get("structurePlacements"), "structurePlacements")
        ],
    )
    for key, label in (("authoredWaveStages", "Authored wave recipes"), ("authoredGameplayCatalog", "Authored gameplay catalog"),
                       ("authoredContentCollections", "Authored content collections")):
        world_body += table(label, ["Source record"], [[x] for x in records(analysis.get(key), key)])

    gaps_body = table("Discovery coverage", ["Field", "Value"], [[k, v] for k, v in coverage.items()])
    gaps_body += table("Knowledge demand", ["Field", "Value"], [[k, demand.get(k)] for k in ("stable", "requiredDomains", "analyzedDomains", "missingDomains", "passCount")])
    gaps_body += table("Gameplay closure", ["Field", "Value"], [[k, v] for k, v in record(gameplay.get("gameplayClosure"), "gameplayClosure").items()])
    # Older exact analysis snapshots may not carry the structural state
    # assessment. Never infer terminal authority from the summary flag.
    state_closure = analysis.get("stateClosure")
    if state_closure is None:
        gaps_body += "<p>Structural state assessment: source surface not available; entry and outcome grounding are unknown.</p>"
    else:
        state_closure = record(state_closure, "stateClosure")
        gaps_body += table("Structural state assessment (source only)", ["Field", "Value"],
            [[key, state_closure.get(key)] for key in ("sourceRouteCoverageComplete",
                "structuralEntryStateIds", "sourceSinkStateIds", "authoredTerminalOutcomeIds",
                "terminalOutcomeGrounded", "complete", "openSubjectIds", "partialSubjectIds")])
        gaps_body += table("State understanding (not runtime reachability)",
            ["Subject", "Kind", "Entry", "Exit", "Unknown", "Status", "Reasons"],
            [[row.get(key) for key in ("subjectId", "kind", "hasEntry", "hasExit", "unknown", "status", "reasons")]
             for row in records(state_closure.get("records"), "stateClosure.records")])
    gaps_body += table("Unresolved questions", ["ID", "Question", "Affected subjects", "Evidence"],
        [[u.get("id"), u.get("question"), u.get("blockedSubjectIds"), refs(u.get("evidenceIds"))] for u in unknowns])
    gaps_body += table("Evidence register (source labels preserved)", ["ID", "Origin / scope", "Locator", "Summary"],
        [[e.get("id"), f"{display(e.get('origin'))} / {display(e.get('scope'))}", e.get("locator"), e.get("summary")] for e in evidence])
    gaps_body += '<p>Full selected analysis remains the reference for omitted rows, IR, native details and unresolved source relations. No audit or runtime approval is issued.</p>'

    sections = [
        ("summary", "Overview", overview),
        ("mechanics", "Gameplay & Mechanics", mechanics_body),
        ("source-flow", "Source Flow", flow_body),
        ("world", "World & Configuration", world_body),
        ("evidence", "Coverage & Evidence", gaps_body),
    ]
    nav = "".join(
        f'<a class="nav-link" data-target="{key}" href="#{key}"><span class="nav-index">{i:02d}</span>'
        f'<span class="nav-copy">{i18n(label)}</span></a>'
        for i, (key, label, _) in enumerate(sections, 1)
    )
    body = "".join(page(key, f"{i:02d}", label,
        ("" if key == "summary" else f"<h1>{i18n(label)}</h1>") + section_body,
        classes="sheet clean-visible", header="Technical Report", brand=title, footer_title=label)
        for i, (key, label, section_body) in enumerate(sections, 1))
    namespace = "technical-report-" + map_sha[:16]
    source = TEMPLATE.read_text(encoding="utf-8")
    adapter = TemplateAdapter.prepare_reference_shell(source, namespace=namespace, runtime_token=STORAGE_PREFIX_TOKEN)
    adapter.set_document_languages(["en"])
    adapter.set_sidebar_brand(
        f'<a aria-label="{esc(title)} overview" class="sidebar-brand" href="#summary">'
        f'<span class="brand-mark">TR</span><span class="brand-copy"><strong>{i18n(title)}</strong>'
        '<small>Technical Report</small></span></a>'
    )
    adapter.set_navigation(nav)
    adapter.set_document_main(body)
    adapter.set_glossary_assignment(script_safe_json({}))
    adapter.replace_token(STORAGE_PREFIX_TOKEN, namespace + "-", "storage-prefix template token")
    adapter.set_title(title + " — Technical Report")
    adapter.set_description("Selected map source analysis; runtime and completeness not certified.")
    adapter.set_specification_version(namespace)
    adapter.inject_head(f'<meta name="map-sha256" content="{map_sha}"/>'
                        f'<meta name="analysis-sha256" content="{analysis_sha}"/>')
    return adapter.source


def deliver_report(scope: Path, analysis_path: Path, *, expected_analysis_sha: str,
                   expected_map_sha: str, source_commit: str) -> Path:
    """One exact-input projection; no requirement approval or QA publication."""
    data = analysis_path.read_bytes()
    analysis_sha = digest(expected_analysis_sha)
    if hashlib.sha256(data).hexdigest() != analysis_sha:
        raise ValueError("Analysis SHA-256 mismatch")
    analysis = record(json.loads(data), "analysis")
    html = render_report(analysis, analysis_sha, expected_map_sha, source_commit)
    directory = scope / "output"
    target = directory / "technical-report.html"
    if analysis_path.resolve() == target.resolve():
        raise ValueError("Technical Report output cannot overwrite its analysis input")
    if directory.is_symlink() or target.is_symlink() or (target.exists() and not target.is_file()):
        raise ValueError("Technical Report output must be a regular private file")
    directory.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".technical-report-", dir=directory) as temp:
        staged = Path(temp) / target.name
        staged.write_text(html, encoding="utf-8")
        if not target.exists() or target.read_bytes() != staged.read_bytes():
            os.replace(staged, target)
    return target
