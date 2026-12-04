# Orchestrator

`packages/orchestrator` is the composition layer for cross-owner Bedrock inspection, diagnosis, repair admission, runtime evidence, reporting, reliability workflows, and release-oriented decisions.

It is expected to have higher fan-out than ordinary engine modules because it composes analyzers and deterministic package owners. High fan-out alone is not a reason to create another package, but orchestration is not permission to absorb reusable domain semantics.

## Internal navigation

The public export surface is `src/index.ts`: it includes family barrels **and explicitly retained root production audit owners**. Most older flat root paths are compatibility aliases, but root location alone does not prove a file is an alias.

```text
src/
├── core/index.ts
├── inspection/index.ts
├── arena/index.ts
├── diagnosis/index.ts
├── repair/index.ts
├── reliability/index.ts
├── reporting/index.ts
├── workflow/index.ts
├── release/index.ts
└── index.ts
```

These family barrels are the canonical navigation hierarchy for orchestrator.

## File responsibility and navigation

The user-facing selected-map flow is `TARGET → DISCOVERY → UNDERSTAND → FORMALIZE → EVALUATE → PROVE → REPORT`. These are **workflow stages**, not additional source directories or alternate semantic owners. Navigate stages through the existing canonical `docs/system/implementation-map.md` and the audit workflow; implementation remains owned by the responsible family/package/analyzer. `MODEL` is a derived representation used across UNDERSTAND/FORMALIZE, and stress/cross-system checks are EVALUATE obligations, not alternate audit stages.

- Root production audit implementations such as `map-audit-pipeline.ts`, `map-audit-admission.ts`, `map-audit-issue-projection.ts` and `map-audit-output-v2.ts` own actual audit coordination, admission or projections. They are not compatibility stubs.
- `map-audit-issue-projection.ts` owns both finding statuses in one projection; `map-audit-validation-projection.ts` is a compatibility export, not another implementation.
- Family `src/<family>/<responsibility>.ts` files own their declared orchestration concern. A family index is a navigation/export surface, not a second implementation.
- Confirmed flat root files containing only re-exports (for example `context-compiler.ts` and `arena-lifecycle-analysis.ts`) are legacy compatibility paths, never the preferred implementation or a new source of truth.
- When a name does not match its implementation, prove the actual owner and affected imports before renaming or moving it.
- One authoritative result contract per production flow; derived report formats must not create parallel state or approval authority.

## Compatibility alias rule

**Only confirmed re-export-only files** among root `src/*.ts` paths are compatibility stubs. Production root audit owners contain real imports, logic and exports and must not be relabeled as compatibility by their path.

Rules:

- new code imports from the family path (`inspection/`, `diagnosis/`, `repair/`, etc.);
- do not add new flat root re-export stubs;
- do not duplicate implementation behind an alias;
- remove legacy aliases only in a verified import-migration pass; if a compatibility alias points through another alias, route it directly to the same canonical implementation without removing either supported path.

This keeps current work practical without a risky mass-delete while CI/local verification is deferred.

## Test layout and functional domains

Physical test ownership mirrors the **canonical implementation family**, not the
Minecraft gameplay category. The Orchestrator uses the following source-to-test
navigation; a family may contain multiple functional areas, and a functional area
may span several packages or families.

| Implementation owner | Test owner | Responsibility |
| --- | --- | --- |
| `src/arena/` | `test/arena/` | Arena composition and proof |
| `src/inspection/` | `test/inspection/` | Artifact/source inspection and gameplay understanding |
| `src/diagnosis/` | `test/diagnosis/` | Diagnostic and runtime evidence composition |
| `src/repair/` | `test/repair/` | Repair selection, realization and preservation |
| `src/reliability/` | `test/reliability/` | Historical and regression-driven decisions |
| `src/reporting/` | `test/reporting/` | Report adapters and projections |
| `src/workflow/` | `test/workflow/` | Work sessions and project publication |
| `src/release/` | `test/release/` | Release and artifact lifecycle |
| `src/core/` | `test/core/` when needed | Shared contracts (no mandatory one-test-per-source-file rule) |
| Root `src/map-audit-*.ts` | Root `test/map-audit-*.test.ts` | Canonical selected-map audit coordination |

A truly cross-family acceptance suite such as
`test/causal-inspection-integration.test.ts` may remain at the test root.
Focused component suites belong to their implementation family, even when
their functional area concerns a different gameplay domain (for example,
arena-specific repair is still in `test/repair/`).

`tooling/repository/test-inventory.json` independently classifies each
physical suite by **functionalArea** (what behavior is covered), **featureId**
(what capability is exercised) and **lane** (why/when it is selected).
These are separate navigation dimensions, not competing file locations.
`tooling/repository/run-tests.mjs` owns source-test discovery and selection
through `--list-areas`, `--list-features` and `--list-lanes`.
Retain existing positive/negative cases when moving a suite; repin the exact
test Git blob in the inventory and update all explicit runner consumers.
Do not create one small test file per implementation file solely for symmetry.
This structural mapping does not imply tests, TypeScript or Minecraft ran.

## Physical layout

Canonical implementations live primarily under the family directories above, **plus the established root `map-audit-*` production owners** documented in [Implementation Map](../../../docs/system/implementation-map.md). A verified re-export-only root stub must not receive new implementation logic. Classify by actual source contents and consumers before proposing any move, merge or deletion.

## Production selected-map audit boundary

Production gameplay bug audit has one operator entry, one authority, and one stage order:

```text
audit <selected-map>
→ runSelectedMapAudit({ artifactPath })
→ TARGET
→ DISCOVERY
→ UNDERSTAND
→ FORMALIZE
→ EVALUATE
→ PROVE
→ REPORT
```

Blocking does not fork the workflow. It stops authorization at the first unresolved stage and resumes the same `SelectedMapAuditRun` through its single allowed continuation.

`inspectArtifact()` and the inspection family are engineering primitives used by the canonical audit, reliability tooling, comparison, repair verification, and focused engine development. They are not alternate production audit entry points. The sole production CLI command is `audit`. Engineering-only `dev-*` projections may reuse the canonical audit snapshot but cannot authorize production decisions.

Repository verification enforces this boundary through `verify:audit-entrypoint`.

## Inspection pipeline

`inspect.ts` is the internal inspection composition flow used underneath the canonical audit. Detailed work is delegated to bounded stages:

```text
filesystem inventory
→ inspect-packs
→ inspect-source-index
→ inspect-graph-enrichment
→ inspect-script-import-graph
→ inspect-script-compatibility
→ inspect-entity-knowledge-stage
→ inspect-runtime-analysis-stage
→ knowledge runtime composition
→ inspect-education-stage
→ inspect-causality-stage
→ inspect-result
```

Supporting pure helpers:

```text
inspect-identifiers
inspect-runtime-evidence
```

### RIG demand reconciliation and ZIP source reuse

The canonical `runSelectedMapAudit()` may need a second inspection when
Required Inspection Graph demand expands. Both passes share **one validated
ZIP extraction** through `withPreparedArtifactInspection()` in the existing
inspection owner. Each pass gets a fresh, disposable working directory;
native LevelDB reads never share mutable working state. The selected ZIP is
hash-checked on preparation and throughout the inspection scope, with archive
changes aborting rather than producing mixed-version evidence.

ZIP preparation, the file inventory/content hashes, and successful native
LevelDB metadata summaries are reused when the second RIG pass is required.
Failed native reads are retried rather than silently promoted to success.
File reuse is bound to the selected artifact ID and fingerprint, and each
pass receives its own inventory objects and LevelDB summary copy.

Source parsing and cross-file call edges can also be reused from the same
successful, bounded parsed-source snapshot with matching pack attachment.
Source-only Semantic IR can be rehydrated when that snapshot and manifest
roots match and caller state-authority contracts do not require rebuilding.
Failed or incompatible snapshots fall back to the canonical builders.
Demand-dependent diagnosis and proof are recomputed; reuse is transient,
not a persistent cache, competing audit entrypoint or Minecraft runtime proof.
The standalone `inspectArtifact()` signature and existing TARGET → REPORT
stage gates remain unchanged.

## Stage rule

Create or extract an inspection stage only when all of these are true:

- it owns one coherent transformation or analysis concern;
- its inputs and outputs can be stated explicitly;
- it reduces direct coupling or control-flow noise in `inspect.ts`;
- it does not duplicate an analyzer/package semantic owner;
- it can be validated through the existing integrated inspection tests.

Do not create stages merely to reduce line count.

## Extraction gate

Before adding another orchestrator module, ask:

```text
Does this only compose existing owners?
  yes → orchestrator may own it

Does it define reusable semantics/policy/state/mutation?
  yes → move it to the canonical package/analyzer owner

Is it consumer/UI-specific?
  yes → apps/tooling owns it, not orchestrator
```

Keep the source layout shallow when path stability is materially valuable. Introduce a physical subdirectory only for a cohesive family with a stable boundary; do not mass-move files merely for appearance.

## Boundaries

Orchestrator may compose analyzers and core packages. It must not:

- become the canonical parser for Bedrock formats;
- duplicate compatibility, graph, repair, diagnostic, or knowledge semantics;
- hide mutable global state;
- create interface-specific behavior for CLI/MCP/UI;
- treat static/package evidence as runtime proof;
- expose a user-facing production path that bypasses `runSelectedMapAudit()`.

`inspect.ts` should remain readable as a top-to-bottom composition flow. Detailed parsing, derivation, diagnostics, and result projection belong in the nearest bounded stage or their existing semantic owner.

## Projection boundary

New consumers should not use `gameplayWorld` as their primary model.

```text
gameplaySemantic
→ gameplay meaning, subjects, arena structure, authored systems

engineeringAssessment
→ capacity, lifecycle convergence, cleanup, isolation, proof, contract/runtime gaps

gameplayWorld
→ compatibility result field; still consumed by existing audit paths
```

The internal `GameplayWorldModel` in `inspection/gameplay-world-model.ts`
remains an active composition of analyzer results. Both named consumer
projections derive from it; neither is a complete replacement for all of its
internal analysis inputs. Retire the compatibility result field only after
its consumers have equivalent, correctly scoped inputs. Do not rename or
delete the internal model merely because the result field is deprecated.

This prevents QA state from becoming gameplay meaning and prevents inferred gameplay structure from being treated as engineering proof. Naming authority remains [Canonical Naming](../../../docs/system/canonical-naming.md).
