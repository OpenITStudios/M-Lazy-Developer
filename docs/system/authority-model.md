---
id: document.system.authority-model
class: DOCUMENT
domain: system
role: CONTRACT
authority: CANONICAL
lifecycle: ACTIVE
---

# Semantic Authority Model

## Current gameplay authority

One exact Selected Map Version remains the only source of current
implementation evidence. Expected Behavior and Actual Behavior are distinct
authority domains; implementation alone cannot prove intended design.

```text
selected map + explicitly bound approved design (when supplied)
→ Expected Behavior

selected map source + artifact state + applicable observations
→ Actual Behavior at the observed proof tier

Expected ≠ Actual
→ scoped diagnosis and counterproof
```

### Approved design binding for ChatGPT source review

Within the existing TEST MAP Pre-Audit confirmation and UNDERSTAND stage,
ChatGPT may compare a separately supplied approved PRD/Game Design against
the exact selected map. This is a narrow expected-behavior authority, not
another map, an actual-behavior source, a new workflow, or repair permission.

- Pin the selected map SHA-256. Read the exact design content and identify
  its document ID, immutable revision/digest (SHA-256 for bytes when
  available), and exact rule/section locator. If immutable identity cannot
  be established, retain the design as a reference only.
- Establish explicit approval and applicability to that map revision/digest
  in the existing Pre-Audit confirmation. A document's self-declared
  approved status, a filename, matching title, historical approval or
  similar mechanic is insufficient. Record the approved rule scope (game,
  mode, phase, mechanic, actor and conditions as applicable); no approval
  is inherited by other maps or revisions.
- Compare only the approved, unambiguous rule in its exact scope with
  independent current-map implementation evidence. Check exceptions,
  guards, alternative writers, missing implementation and player impact.
  A confirmed source-level contradiction may support a Design Mismatch
  in the direct ChatGPT report; it is not runtime evidence. A missing
  feature requires sufficient applicable source inventory and negative
  evidence; a missing name alone does not prove absence.
- If no bound approved rule applies, use current-map authored design
  evidence with its existing proof limitations. Unresolved approval,
  conflicting applicable approved rules, unclear scope or insufficient
  evidence remains an open question, never a confirmed issue or PASS.
  A changed map digest or design revision requires fresh binding.
- Preserve both rule and implementation locators in the same finding and
  the report's map/design identity. No extra report schema or persisted
  authority registry is required.

#### Shared-workspace PRD handoff

When the user explicitly selects the current Document package for the same project/level, use its existing [workspace location](../../workspace/README.md#document-package) rather than requesting a duplicate PRD. Read only the authorized exact package after confirming the selected map identity, project/level and read permission; do not search previous project records or other maps for expected behavior.

- The design's version is independent of the map version. Establish the current material source/requirement revision and approval; for a delivered Handoff claim check the existing exact source/requirement/render-data and acceptance bindings, not merely the existence of an HTML file. A stale Handoff or preview does not approve its changed content. Separately and explicitly approved individual rules may be compared without requiring a full PRD Handoff; unresolved or excluded rules remain outside approved comparison.
- Use the existing `state/requirement-register.yaml`, `state/source-inventory.yaml`, `state/intake-state.yaml`, `work/content.md` and relevant Handoff evidence as needed, with original REQ/source locator, exact revision/digest and scope. Read the complete material statement including conditions, exceptions, owner and units; a trace marker, `affects` hint or abbreviated preview is navigation, not a semantic match. Do not require a new stored GameDesignSpec or duplicate requirements file.
- During the existing Pre-Audit confirmation bind only the actual approved rules and their applicability to the exact selected map SHA-256. A shared project ID, same level name, accepted PRD delivery or map revision number alone cannot bind them. Use the direct ChatGPT comparison when no matching executable runtime is available. Retain every material unanswered rule as an open question; no approved PRD remains a valid map-only QA route.
- Where the optional existing programmatic intake is useful, create only an authorized private/scratch projection of explicitly selected `intentRules` in the existing GameDesignSpec shape. Preserve the original document identity/digest and exact rule locators in the operator evidence, use stable rule IDs for the selected source rules, retain scope/conditions/exceptions/negation and quantitative meaning, and review conversion fidelity with the user in the same Pre-Audit confirmation. Do not invent selected-map `subjectIds` from PRD package IDs or similar names; only uniquely evidenced actual source subjects may be bound. Unrepresentable or uncertain rules remain direct-review obligations, not silently dropped or converted to weaker assertions. Do not persist this projection as a second design truth, change QA admission or automatically invoke the CLI.

**Programmatic boundary:** `runSelectedMapAudit()` accepts optional
`approvedDesign` through the existing Game Design Spec package. ChatGPT
may pass a scratch approval JSON with `designJson` (the exact UTF-8
serialized GameDesignSpec) and `approval` containing `confirmed: true`,
`mapFingerprint`, `designFingerprint` (both lowercase SHA-256) and
explicit `ruleIds`, only after actual chat confirmation of those bytes
and rule scopes. This operator attestation is not external authentication.
The CLI accepts `--approved-design <approval.json> --expected-sha256 <map>`.
The engine validates this identity before inspection, rechecks inspected map
identity, binds the audit revision, and exposes the selected intent rules and
JSON pointers in report/handoff as `approvedDesign.coverage: NOT_EVALUATED`.
The existing Audit Obligation owner produces one pending comparison per
bound rule. Only a complete set of uniquely owned current-source subject
IDs with implementation locators routes to EVALUATE; absent, duplicate,
foreign or partially bound subjects stay in UNDERSTAND. The existing model
task/InvestigationBatch planner uses the selected scenario membership and
risk navigation. Scope, conditions and exceptions remain rule data, not
proof of applicability. Every rule remains visible even when source
projection is blocked. Design locators are never selected-map evidence IDs.
Rule coverage remains NOT_EVALUATED in this engine; routing does not establish
or publish a canonical finding.
The original source document identity and approved conversion (if any)
must still be checked in chat; the JSON hash alone cannot prove PRD fidelity.
Mechanics prose, invariants and behaviorConstraints are not automatically
evaluated by this intake. The optional HTML and benchmark-receipt CLI modes
reject this input until their comparison consumers are ready; JSON, brief
and handoff emit an incomplete-design notice/exit 2 without rewriting engine
status. `GameplayContract.evidenceScope = "selected-artifact-only"` and
canonical findings remain unchanged. The external approved-design comparison
is still a clearly labelled direct ChatGPT source-review result within TEST MAP. Never relabel a design
document as selected-artifact evidence, inject it into runtime target
configuration or model responses, manufacture a canonical issue/receipt,
or change canonical admission. If the engine runs, preserve its output
unchanged and distinguish any direct source-review findings in the same
operator report.

## Not current authority

These are archive/reference only:

- older map versions;
- Development/Source;
- old Bug Reports / QA;
- Technical Docs;
- changelogs;
- other maps;
- unbound, unapproved or stale external design/reference documents.

They remain reference/history only unless a design is newly supplied and explicitly bound under the rule above.

## Hard rules

- never mix evidence from different map versions in one current audit;
- do not use stale documents to fill missing gameplay intent;
- missing intent stays unknown;
- runtime observation does not redefine expected behavior;
- external Minecraft knowledge may explain engine capability, but not map-specific gameplay intent;
- canonical terminology is defined in `canonical-naming.md`.

## Platform knowledge authority

Machine-readable Minecraft platform/runtime facts are owned by the engine knowledge layer.

```text
engine/packages/knowledge
→ knowledge contracts, validation, effective-profile selection

engine/knowledge/
→ descriptive platform facts + provenance
```

Platform knowledge does not own Game Design, project engineering policy, current runtime observations, or validation/release state.

Durable platform facts require provenance and bounded applicability such as edition, Minecraft version, format version, experiment state, or Script API module/version.

Analyzers consume knowledge rather than duplicating platform semantics. UNKNOWN is preferable to inventing unsupported behavior.
## Resource authority model

Knowledge architecture never creates a second semantic authority.

```text
canonical repository owner
→ Resource Catalog entry
→ Graph relationships
→ Retrieval candidates
→ Context
```

The direction is one-way. Catalog, Graph, Retrieval, and Context are derived/navigation layers over existing owners.

Authority classes are defined in [Canonical Naming](./canonical-naming.md):

```text
CANONICAL
REFERENCE
HISTORICAL
DERIVED
```

Rules:

- `CANONICAL` may define current meaning/state only for its exact concern.
- `REFERENCE` may support reasoning but cannot replace a canonical owner.
- `HISTORICAL` may increase search pressure but cannot prove a current condition.
- `DERIVED` must be rebuildable and never manually become authority.

### Catalog boundary

The Resource Catalog registers identity and location. It does not copy full source content or redefine ownership.

A catalog entry contains:

```text
resource ID
class
domain
role when applicable
authority
path / owner reference
lifecycle state
```

If catalog metadata disagrees with the canonical owner/source, the Catalog is stale and must be rebuilt or fixed. The Catalog never wins the conflict.

### Graph boundary

Graph edges describe relationships between registered resources. They do not create ownership or proof.

A Graph edge cannot make REFERENCE evidence CANONICAL, make HISTORICAL evidence current, make DERIVED data source truth, authorize mutation, or authorize audit-stage closure.

### Retrieval boundary

Retrieval selects and ranks already registered resources. Ranking score is never authority or proof.

Retrieval must preserve each candidate's resource ID, class, authority, owner/path, applicability when present, and graph relation path when graph-assisted.

### Context boundary

Context is a bounded package assembled for one reasoning/execution need.

Context may contain mixed authority classes, but those classes must remain visible. Context compression may remove redundant wording, not provenance, authority, or proof limits.

## Update authority

When new information affects an existing concept:

```text
existing resource?
├─ yes → update canonical owner
└─ no  → classify/register one new resource
```

Do not solve updates by adding aliases, copies, `-new` resources, or alternate owners.

When a resource moves physically, update its path while retaining its semantic ID.

When a resource is no longer active, retire or remove it from current routing. Do not preserve current-tree duplicates merely for backward naming compatibility unless an explicit external compatibility contract requires them.

### Update gate

Updating data means updating the existing owner whenever identity is unchanged.

```text
new information
→ resolve stable resource ID
→ existing resource?
   ├─ yes → update owner in place
   └─ no  → classify/register new resource
→ refresh relationships/bindings
→ validate consumer reachability
```

Do not create `-new`, `-latest`, copy, alias, or replacement owners for ordinary updates.

### Move gate

A physical move changes `path`, not semantic identity.

For documents, preserve frontmatter `id`. Update Router links and any explicit Graph/binding source that addresses the old path.

### Retire gate

`RETIRED` means excluded from active access:

```text
mark/decide retirement
→ remove Router links
→ remove active Graph/binding relationships
→ remove active consumers
→ retain only if a compatibility/history reason requires the current-tree artifact
→ otherwise remove from current tree and rely on Git history
```

No active Graph edge may reference a RETIRED resource.

## Current-state access boundary

Planning and Workspace remain directly routed current-state owners.

```text
current/future work intent
→ planning/

current project execution state / working artifacts
→ workspace/
```

They are not default Resource Catalog search candidates and must not be mixed into general knowledge Retrieval for reassurance.

When a task explicitly asks for current work, continuation, report state, or project execution data, Router selects the matching Planning/Workspace owner directly. Context may then include that selected state with its ownership intact.

Reliability History is registered in Catalog for searchability but Retrieval excludes HISTORICAL resources by default. Historical resources enter Context only through explicit historical search/opt-in or an explicit historical seed.