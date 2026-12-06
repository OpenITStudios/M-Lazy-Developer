---
id: document.knowledge.router
class: DOCUMENT
domain: knowledge
role: ROUTER
authority: CANONICAL
lifecycle: ACTIVE
---

# Repository Knowledge

Updated: 2026-09-09

This directory is package-specific reference and historical evidence. Root [Skill Routing](../../../docs/system/skill-routing.md) owns product selection and root planning owns system continuity. It does not define a second boot policy or duplicate contracts owned by root/foundation/kits.

## Canonical workflow language

Current project-production references use:

```text
Project Requirements
→ PRD Production
   └─ Production Assets when required
→ PRD Handoff
→ Voice Requirements
→ Voice Production
→ Voice Delivery
```

Use the same boundary names in routing, ownership, continuation, and operator communication.

## Current owners

| Need | Owner |
|---|---|
| Active repository development intent | [planning/development.md](../../../planning/development.md) (not execution status) |
| Work routing | [work-routing.md](./work-routing.md) |
| Repository/code/procedure ownership | [ownership.md](./ownership.md) |
| Source/state authority | [source-authority.md](./source-authority.md) |
| Development lifecycle overview | [work-modes/development.md](./work-modes/development.md) |
| Agent Rules method references (conditional; root owns policy) | [agent-rules.md](./agent-rules.md) |
| Source-witnessed documentation trace | [Merged repository retrieval](../../../docs/README.md#optional-local-retrieval) (root catalog and graph) |
| Python import dependency/impact trace | [Source impact tool](../../tools/source_impact.py) (read-only AST potential impact) |
| Maintenance workflow | [work-modes/maintenance.md](./work-modes/maintenance.md) and [optional note template](./work-modes/maintenance-note-template.md) |
| Skill inventory | [skills/README.md](./skills/README.md) |
| Ambiguous specialist selection | [skills/activation-matrix.md](./skills/activation-matrix.md) |
| Durable decision index | [decisions/README.md](./decisions/README.md) |
| Dated validation history | [reviews/current-validation.md](./reviews/current-validation.md) (not current proof) |
| Historical review evidence | [reviews/history/](./reviews/README.md) |
| Future/non-active work | [planning/development.md](../../../planning/development.md) |
| Boot/routing regression scenarios | [operations/boot-baseline.md](./operations/boot-baseline.md) |

Root `../../../AGENTS.md` owns boot/work modes/naming. GitHub execution remains owned by root `GITHUB_RULES.md`.

## Graph navigation (read-only)

For a known owner, open that exact source at the pinned revision. On a
connector-based host, use native repository file/range reads, tree metadata
or search to resolve an actual navigation gap before considering the local
catalog or import graph. The root retrieval and Python import-impact tools read a wider checkout to derive relationships; they are optional investigation aids, not boot requirements.
Follow the shared [cost-aware tool contract](../../../.agent-standard/core/tool-contracts-and-reliability.md#cost-aware-github-reads-writes-and-receipt-reuse).

Group independent reads by the next decision and use host-provided
in-memory processing when available for path/blob filtering, comparisons
and concise results. Keep exact source excerpts and identities for review;
retrieve missing ranges rather than treating a search result or truncated
response as complete. Do not recreate either graph in a new JavaScript
service, persistent index or alternate validator. If exact dependency or
reachability proof is needed, use its existing owner with a permitted
revision-matched executor. Without that executor, report the limitation;
connector inspection alone is not an AST graph or repository gate result.

The merged repository catalog derives routes from explicit authored links, not semantic similarity. From the merged root use `npm run retrieve:repository -- --trace document.docs.router document.knowledge.agent-rules` or `npm run retrieve:repository -- --id document.knowledge.agent-rules` to inspect the route or incoming/outgoing relationships. The retained `document/tools/repository_knowledge.py` is package-scoped verification and historical/compatibility navigation, not the normal merged retrieval route; its package router ID is `document.docs.game-design-router`. These relationships are not Python dependencies, verified AI routing or executed tests. Each package-reader request builds its catalog and routing once; a history-inclusive summary separately validates the active catalog so historical links cannot satisfy current reachability.

When the static Python import relationships are actually needed, use the independent read-only tool from the Document directory: `python tools/source_impact.py --impact kits/prd-creator/shared/voice.py`, `python tools/source_impact.py --trace tools/prd.py kits/prd-creator/shared/voice.py`, or `python tools/source_impact.py --summary`. From the merged root use `python document/tools/source_impact.py` with the same package-relative arguments. `--trace` also supports `--format mermaid`. It parses AST imports under `tools/`, `tests/` and `kits/prd-creator/` only; a result identifies **potential** import dependents, never dynamic loading, function calls, actual execution or required edits. Inspect its actual file/line witnesses before changing a canonical owner.

## Separation rule

```text
current topic source       → current GitHub commit + canonical owner
durable choice/reason     → decisions/
current proof             → exact source/ref and executed checks on that ref
historical proof          → reviews/current-validation.md + reviews/history/
development intent        → ../../../planning/development.md
future/non-active work    → ../../../planning/development.md
production policy         → ../foundation/
project-specific state    → external/local project package
```

Historical reviews/decisions are evidence and rationale, not automatic current work.
