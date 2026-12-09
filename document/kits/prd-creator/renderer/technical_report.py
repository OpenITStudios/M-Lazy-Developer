"""Technical Report: read-only projection of the existing selected-map analysis."""
from __future__ import annotations

import hashlib
import json
import re
import tempfile
from pathlib import Path
from typing import Any

from .core import cards, esc, i18n, page, technical_table
from .delivery import publish_staged_html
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


def report_identity(analysis: dict[str, Any], map_sha: str, source_commit: str) -> dict[str, Any]:
    map_sha = digest(map_sha)
    if not re.fullmatch(r"[0-9a-f]{40}", source_commit):
        raise ValueError("Expected exact source commit")
    if analysis.get("policy") != "selected-map-source-analysis" or analysis.get("proofBoundary") != PROOF_BOUNDARY:
        raise ValueError("Expected the source-analysis projection, not an audit or approved design")
    identity = record(analysis.get("identity"), "identity")
    if digest(identity.get("artifactFingerprint")) != map_sha:
        raise ValueError("Analysis map fingerprint does not match selected artifact")
    if not isinstance(identity.get("artifactId"), str) or not identity["artifactId"].strip():
        raise ValueError("Missing analysis artifact identity")
    for key in ("gameplay", "intent"):
        model = record(analysis.get(key), key)
        if model.get("artifactId") is not None and model["artifactId"] != identity["artifactId"]:
            raise ValueError("Nested analysis artifact identity mismatch")
    return identity


def render_report(analysis: dict[str, Any], analysis_sha: str, map_sha: str, source_commit: str) -> str:
    analysis_sha, map_sha = digest(analysis_sha), digest(map_sha)
    identity = report_identity(analysis, map_sha, source_commit)
    coverage = record(analysis.get("coverage"), "coverage")
    demand = record(analysis.get("demand"), "demand")
    gameplay = record(analysis.get("gameplay"), "gameplay")
    intent = record(analysis.get("intent"), "intent")
    config = record(analysis.get("configuration"), "configuration")
    world = record(analysis.get("world"), "world")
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
        '<div class="cover-rule"></div><p class="eyebrow">Map Guide</p>'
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
        classes="sheet clean-visible", header="Map Guide", brand=title, footer_title=label)
        for i, (key, label, section_body) in enumerate(sections, 1))
    namespace = "technical-report-" + map_sha[:16]
    source = TEMPLATE.read_text(encoding="utf-8")
    adapter = TemplateAdapter.prepare_reference_shell(source, namespace=namespace, runtime_token=STORAGE_PREFIX_TOKEN)
    adapter.set_document_languages(["en"])
    adapter.apply_reader_palette()
    # A release label is usable only when the bound analysis declares consistent identity.
    # Do not substitute an artifact ID, filename, pack version or engine revision.
    release = identity.get("releaseVersion")
    version = (release.strip() if identity.get("releaseIdentityStatus") == "consistent"
               and isinstance(release, str) and release.strip() else "Unconfirmed")
    adapter.set_sidebar_brand(
        f'<a aria-label="{esc(title)} overview" class="sidebar-brand" href="#summary">'
        f'<span class="brand-mark">MD</span><span class="brand-copy"><strong>{i18n(title)}</strong>'
        f'<small>{i18n("Map Guide · Map Version: " + version)}</small></span></a>'
    )
    adapter.set_navigation(nav)
    adapter.set_document_main(body)
    adapter.set_glossary_assignment(script_safe_json({}))
    adapter.replace_token(STORAGE_PREFIX_TOKEN, namespace + "-", "storage-prefix template token")
    adapter.set_title(title + " — Map Guide")
    adapter.set_description("Selected map source analysis; runtime and completeness not certified.")
    adapter.set_specification_version(namespace)
    adapter.inject_head(f'<meta name="map-sha256" content="{map_sha}"/>'
                        f'<meta name="analysis-sha256" content="{analysis_sha}"/>')
    return adapter.source



# Explicit reader presentation, not a second analysis or semantic model.
# The semantic author selects and reviews facts against the bound analysis
# and original artifact; the renderer only composes escaped text and tables.
MAP_DETAILS_STYLE = """
:root{--body-size:15px;--body-line-height:1.6}
html{scroll-padding-top:24px}body{background:var(--canvas);overflow-wrap:break-word}
a{text-decoration:none}
.sidebar{background:var(--sidebar-bg);overflow:auto;padding:26px 14px 25px}
.sidebar .category-icon{width:16px;height:16px;margin:0;stroke-width:1.7;flex:none;color:var(--blue)}.sidebar .chevron{width:12px;height:12px;stroke-width:1.7}
.nav-group a{display:block;padding:6px 7px;margin-left:28px;min-height:30px;font-size:13px;line-height:1.45;overflow-wrap:anywhere}
.nav-group a[aria-current="location"]{font-weight:700}
main{margin-left:var(--sidebar);padding:var(--space-24) var(--space-24) 48px;min-width:0}
h1,h2,h3,h4{color:var(--navy);line-height:1.3}h2{font-size:22px;margin:0 0 16px;border-bottom:2px solid var(--navy);padding-bottom:9px}h3{font-size:18px;margin:0}h4{font-size:16px;margin:0}p{margin:0 0 12px;max-width:80ch}
.topic{border-bottom:1px solid var(--line);padding:12px 0;min-width:0}.topic-body{padding:12px 0 4px}
.topic summary{list-style:none;color:var(--navy);display:flex;align-items:center;gap:8px;font-weight:700}
summary::-webkit-details-marker{display:none}.chevron{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8}
.category-icon{width:22px;height:22px;vertical-align:-3px;margin-right:8px;fill:none;stroke:currentColor;stroke-width:1.6}
.production-table-wrap{max-width:100%;overflow-x:auto;margin:12px 0}
caption{text-align:left;font-weight:700;color:var(--navy);padding:4px 0 8px}th,td{border-bottom:1px solid var(--line)}tbody tr:nth-child(even){background:var(--sidebar-bg)}
.meta{color:var(--muted)}
@media(max-width:900px){main{padding:var(--space-16)}.mast,.chapter{padding:24px}}
@media(max-width:680px){.sidebar{position:static;padding:16px}main{margin:0;padding:var(--space-12) var(--space-8) 24px}.mast,.chapter{padding:16px}.nav-group a{display:block}}
@media screen{
  .topic summary{font-size:16px}
  tbody tr:nth-child(even){background:var(--soft)}
  .chapter h2>.category-icon{stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
  .topic summary>.chevron{width:12px;height:12px;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
}
@media print{body{background:white}main{margin:0;padding:0}.mast,.chapter{max-width:none;border:0;box-shadow:none;margin:0;padding:12px}}
"""
MAP_DETAILS_SCRIPT = """
(()=>{const links=[...document.querySelectorAll('nav a')],targets=[...document.querySelectorAll('.chapter,.topic')];
const sidebar=document.querySelector('.sidebar');
const toggle=document.querySelector(".reader-nav-toggle"),mobile=window.matchMedia("(max-width:680px)");
let compact=false,mobileOpen=false;
function syncNav(){
  const narrow=mobile.matches,expanded=narrow?mobileOpen:!compact;
  document.documentElement.classList.toggle("reader-compact",!narrow&&compact);
  sidebar.classList.toggle("is-open",narrow&&mobileOpen);
  sidebar.inert=narrow&&!mobileOpen;
  const label=narrow?(expanded?"Hide contents":"Contents"):(expanded?"Collapse contents":"Expand contents");
  toggle.setAttribute("aria-expanded",String(expanded));toggle.setAttribute("aria-label",label);toggle.title=label;toggle.querySelector("span").textContent=label;
}
function closeMobile(){if(!mobile.matches||!mobileOpen)return false;mobileOpen=false;syncNav();return true;}
toggle.addEventListener("click",()=>{
  if(mobile.matches){
    mobileOpen=!mobileOpen;syncNav();
    if(mobileOpen)sidebar.querySelector("a[href],summary")?.focus();
  }else{compact=!compact;syncNav();}
});
mobile.addEventListener("change",()=>{
  const focusWasInside=sidebar.contains(document.activeElement);
  mobileOpen=false;syncNav();
  if(mobile.matches&&focusWasInside)toggle.focus();
});
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&closeMobile())toggle.focus();});
sidebar.querySelectorAll(".nav-group>summary").forEach(summary=>summary.addEventListener("click",event=>{
  if(mobile.matches||!compact)return;event.preventDefault();compact=false;summary.parentElement.open=true;syncNav();
}));
document.documentElement.classList.add("reader-enhanced");syncNav();
const byId=new Map(links.map(a=>[a.hash.slice(1),a]));let current='',queued=false,selectedPosition=null;
function applyNavigation(id){if(id===current)return;current=id;links.forEach(a=>a.removeAttribute('aria-current'));const a=byId.get(id);if(a){a.setAttribute('aria-current','location');const group=a.closest('.nav-group');if(group)group.open=true}}
function update(){queued=false;if(selectedPosition!==null&&Math.abs(window.scrollY-selectedPosition)<1)return;selectedPosition=null;let active=targets[0];const line=mobile.matches?80:Math.min(105,window.innerHeight*.2);for(const t of targets){if(t.getBoundingClientRect().top<=line)active=t;else break}const last=targets[targets.length-1];if(last&&window.scrollY>0&&window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2&&last.getBoundingClientRect().top<window.innerHeight)active=last;if(active)applyNavigation(active.id)}
function queue(){if(!queued){queued=true;requestAnimationFrame(update)}}
function selectHash(hash,focus){const target=document.getElementById(hash.slice(1));if(!target||!byId.has(target.id))return;const closed=closeMobile();const d=target.querySelector(':scope > details');if(d)d.open=true;applyNavigation(target.id);target.scrollIntoView({block:'start',behavior:'auto'});selectedPosition=window.scrollY;if(focus||closed){const heading=d?.querySelector('summary')||target.querySelector('h2');if(heading){if(heading.tagName!=='SUMMARY')heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true})}}queue()}
links.forEach(a=>a.addEventListener('click',event=>{if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();if(location.hash!==a.hash)history.pushState(null,'',a.hash);selectHash(a.hash,event.detail===0)}));
window.addEventListener('hashchange',()=>selectHash(location.hash||'#chapter-overview',false));
window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',()=>{selectedPosition=null;queue()});document.addEventListener('toggle',queue,true);
if(location.hash)selectHash(location.hash,false);
const details=[...document.querySelectorAll('main details')];let printState=null;
window.addEventListener('beforeprint',()=>{if(printState!==null)return;printState=details.map(d=>d.open);details.forEach(d=>d.open=true)});
window.addEventListener('afterprint',()=>{if(printState!==null){details.forEach((d,i)=>d.open=printState[i]);printState=null}});
function sizeTables(){document.querySelectorAll('.production-table-wrap').forEach(w=>{if(w.clientWidth>0&&w.scrollWidth>w.clientWidth+1){w.setAttribute('tabindex','0');w.setAttribute('role','region');w.setAttribute('aria-label',w.querySelector('caption')?.textContent||'Technical table')}else{w.removeAttribute('tabindex');w.removeAttribute('role');w.removeAttribute('aria-label')}})}
window.addEventListener('resize',sizeTables);document.addEventListener('toggle',sizeTables,true);sizeTables();queue()})();
"""
CHEVRON = '<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>'
MAP_DETAILS_SECTIONS = (
    ("overview", "Overview", '<path d="M4 3h16v18H4zM8 8h8M8 12h8M8 16h5"/>'),
    ("gameplay", "Gameplay", '<path d="M3 7h18v10H3zM7 10v4M5 12h4M16 11h1M19 13h1"/>'),
    ("admin", "Admin", '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM9 12l2 2 4-4"/>'),
    ("mapDesign", "Map Design", '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>'),
)


def reader_text(value: Any, label: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{label} requires nonempty plain text")
    return value.strip()


def render_map_details(analysis: dict[str, Any], content: dict[str, Any],
                       analysis_sha: str, map_sha: str, source_commit: str) -> str:
    """Explicit reader-authored composition, not automatic semantic certification."""
    analysis_sha = digest(analysis_sha)
    identity = report_identity(analysis, map_sha, source_commit)
    if (set(content) - {"analysisSha256", "sections", "mapName"} or
            digest(content.get("analysisSha256")) != analysis_sha):
        raise ValueError("Map Details content must bind the exact analysis SHA-256")
    sections = record(content.get("sections"), "Map Details sections")
    if set(sections) - {key for key, _, _ in MAP_DETAILS_SECTIONS}:
        raise ValueError("Unknown Map Details section")
    groups = [(key, label, icon, records(sections[key], key))
              for key, label, icon in MAP_DETAILS_SECTIONS if key in sections]
    groups = [(key, label, icon, topics) for key, label, icon, topics in groups if topics]
    if not {"overview", "gameplay"}.issubset({key for key, _, _, _ in groups}):
        raise ValueError("Map Details requires Overview and Gameplay content")
    # Never expose an internal artifact ID as a reader-facing name.
    title = reader_text(content.get("mapName", identity.get("levelName")), "map name")
    version = (reader_text(identity["releaseVersion"], "map version")
               if identity.get("releaseIdentityStatus") == "consistent" and identity.get("releaseVersion")
               else "Unconfirmed")
    target = record(analysis.get("targetCompatibility"), "targetCompatibility")
    edition = target.get("edition")
    metadata = f'<p><strong>Map Version:</strong> {esc(version)}</p>'
    edition_label = (f'Target edition: {esc(edition)}'
                     if isinstance(edition, str) and edition != "unknown" and edition.strip() else "")
    if edition_label:
        metadata += f'<p class="meta">{edition_label}</p>'
    sidebar_version = (f'<div class="version"><span class="version-tag">Map Version: {esc(version)}</span>'
                       + (f'<span>{edition_label}</span>' if edition_label else "") + '</div>')
    nav: list[str] = []
    chapters: list[str] = []
    for index, (key, label, icon, topics) in enumerate(groups, 1):
        chapter_id = "chapter-" + key
        links = [f'<a href="#{chapter_id}">Section overview</a>']
        bodies: list[str] = []
        for number, topic in enumerate(topics, 1):
            if set(topic) - {"title", "paragraphs", "sourceRefs", "tables"}:
                raise ValueError("Unknown Map Details topic field")
            name = reader_text(topic.get("title"), "topic title")
            paragraphs = topic.get("paragraphs", [])
            refs = topic.get("sourceRefs")
            if not isinstance(refs, list) or not refs:
                raise ValueError("Map Details topic requires private source references")
            for ref in refs:
                reader_text(ref, "source reference")
            if not isinstance(paragraphs, list):
                raise ValueError("Map Details paragraphs must be an array")
            body = "".join(f"<p>{esc(reader_text(text, 'paragraph'))}</p>" for text in paragraphs)
            for lookup in records(topic.get("tables", []), "topic tables"):
                if set(lookup) != {"title", "columns", "rows"}:
                    raise ValueError("Map Details table requires title, columns and rows")
                caption = reader_text(lookup["title"], "table title")
                cols, rows = lookup["columns"], lookup["rows"]
                if not isinstance(cols, list) or not cols or not isinstance(rows, list) or not rows:
                    raise ValueError("Map Details table requires nonempty columns and rows")
                columns = [reader_text(cell, "column") for cell in cols]
                if any(not isinstance(row, list) or len(row) != len(columns) for row in rows):
                    raise ValueError("Map Details table row width mismatch")
                cells = [[reader_text(cell, "cell") for cell in row] for row in rows]
                # Reader input does not classify tables as optional. Keep every table
                # visible within its owning topic, with one native table caption.
                body += technical_table(caption, columns, cells)
            if not body:
                raise ValueError("Empty Map Details topic")
            topic_id = f"{chapter_id}-{number}"
            links.append(f'<a href="#{topic_id}">{esc(name)}</a>')
            bodies.append(f'<section class="topic" id="{topic_id}"><details open><summary>{CHEVRON}'
                          f'<h3>{esc(name)}</h3></summary><div class="topic-body">{body}</div></details></section>')
        nav.append(f'<details class="nav-group" open><summary title="{esc(label)}">{CHEVRON}'
                   f'<svg class="category-icon" viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>'
                   f'<span class="nav-label">{index:02d}. {esc(label)}</span></summary>'
                   + "".join(links) + "</details>")
        chapters.append(f'<section class="chapter" id="{chapter_id}"><h2>'
                        f'<svg class="category-icon" viewBox="0 0 24 24" aria-hidden="true">{icon}</svg>'
                        f'{index:02d}. {esc(label)}</h2>' + "".join(bodies)
                        + f'<footer>{esc(title)} · {esc(version)} · {index:02d} / {len(groups):02d} — {esc(label)}</footer></section>')
    static = Path(__file__).resolve().parent / "static"
    shared_style = (static / "reader-base.css").read_text(encoding="utf-8")
    palette = (static / "reader-palette.css").read_text(encoding="utf-8")
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<title>{esc(title)} — Map Guide</title><style>{shared_style}{palette}{MAP_DETAILS_STYLE}</style></head><body>'
            '<button class="reader-nav-toggle" type="button" aria-expanded="true" aria-controls="map-details-sidebar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M13 9h4M13 13h4"/></svg><span>Collapse contents</span></button>'
            f'<aside class="sidebar" id="map-details-sidebar"><p class="sidebar-label">Map Guide</p>'
            f'<div class="sidebar-title">{esc(title)}</div>{sidebar_version}'
            f'<nav aria-label="Map Guide">{"".join(nav)}</nav></aside><main>'
            f'<header class="mast"><p class="sidebar-label">Map Guide</p><h1>{esc(title)}</h1>{metadata}</header>'
            + "".join(chapters) + f'</main><script>{MAP_DETAILS_SCRIPT}</script></body></html>')


def deliver_report(scope: Path, analysis_path: Path, *, expected_analysis_sha: str,
                   expected_map_sha: str, source_commit: str, reader_path: Path | None = None,
                   expected_reader_sha: str | None = None) -> Path:
    """One exact-input projection; no requirement approval or QA publication."""
    data = analysis_path.read_bytes()
    analysis_sha = digest(expected_analysis_sha)
    if hashlib.sha256(data).hexdigest() != analysis_sha:
        raise ValueError("Analysis SHA-256 mismatch")
    analysis = record(json.loads(data), "analysis")
    directory = scope / "output"
    target = directory / "technical-report.html"
    if analysis_path.resolve() == target.resolve() or (reader_path is not None and reader_path.resolve() == target.resolve()):
        raise ValueError("Technical Report output cannot overwrite its input")
    if (reader_path is None) != (expected_reader_sha is None):
        raise ValueError("Map Details requires both reader content and its exact SHA-256")
    if reader_path is None:
        html = render_report(analysis, analysis_sha, expected_map_sha, source_commit)
    else:
        reader_data = reader_path.read_bytes()
        if hashlib.sha256(reader_data).hexdigest() != digest(expected_reader_sha):
            raise ValueError("Map Details reader content SHA-256 mismatch")
        html = render_map_details(analysis, record(json.loads(reader_data), "reader content"),
                                  analysis_sha, expected_map_sha, source_commit)
    if directory.is_symlink() or target.is_symlink() or (target.exists() and not target.is_file()):
        raise ValueError("Technical Report output must be a regular private file")
    directory.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".technical-report-", dir=directory) as temp:
        staged = Path(temp) / target.name
        staged.write_text(html, encoding="utf-8")
        publish_staged_html(staged, target)
    return target
