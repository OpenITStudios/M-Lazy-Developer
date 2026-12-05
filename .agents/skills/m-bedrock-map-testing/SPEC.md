# TEST MAP Specification

## Intent

Understand and test gameplay contradictions from one selected immutable map version through **LOAD → UNDERSTAND → TEST → REPORT**, preserving the existing seven internal checkpoints and single `runSelectedMapAudit()` programmatic owner. Direct ChatGPT source review is not an executed engine audit.

## Source isolation

```text
one explicitly selected immutable raw ZIP or .mcworld
→ sole current implementation evidence universe
```

Honor exact user selection; when authorized to choose, prefer the complete same-version raw source archive, with .mcworld as fallback. Unselected raw/development source, older versions, previous QA, Technical Docs, changelogs, other maps and unbound external documents are archive/reference only. Direct ChatGPT review may use an approved design explicitly bound to the selected map and scope according to the [Authority Model](../../../docs/system/authority-model.md#approved-design-binding-for-chatgpt-source-review). The programmatic contract remains selected-artifact-only.

## Required entry state

```text
target artifact pinned
+ map version pinned
+ gameplay surfaces inventoried from that artifact
+ Gameplay Contract derived from that artifact
+ optional bound approved design for direct ChatGPT comparison
+ readiness = READY | scoped-safe PARTIAL
```

`BLOCKED` prevents defect classification for the affected scope. A global canonical BLOCKED status or unavailable engine does not invalidate independent source evidence for another, adequately supported scope; retain the machine status and report that source scope separately. Never treat missing engine execution as READY for canonical admission.

## Evidence model

```text
selected artifact authored gameplay signals
+ optional explicitly bound approved design (direct ChatGPT only)
→ Expected Behavior

selected artifact source contradictions OR observed runtime evidence
→ Actual Behavior at the actual source/runtime proof tier

Expected ≠ Actual
→ candidate
```

## Acceptance

- one artifact/version only;
- classified relevant-source inventory balances indexed files (including explicitly identified semantic gaps) + parse failures + unsupported relevant files, with every physical path retained and one disposition per relevant file; balance is not semantic completeness;
- every discovered gameplay surface has one coverage disposition;
- no discovered gameplay surface is silently skipped;
- every candidate has one disposition;
- only defects receive severity;
- counter-evidence and player impact are settled;
- proof ceiling is explicit;
- no engine or original selected-map mutation occurs; separately approved working-copy repair is a conditional operation outside the audit stages.

## Limit

Missing intent stays unknown. Never fill it from another version or stale documentation. Preserve external design provenance separately; do not admit it to canonical engine evidence or overwrite canonical status.
## ZIP method and Probe boundary

- `skills/bedrock/source-lock.json` owns independently pinned native methods/modules; `experiments/developer-practice-signals.json` owns reviewed developer patterns and separately locked Skills Probe results. The existing `engine/packages/orchestrator/src/workflow/resource-context.ts` selects only relevant, version-applicable patterns after exact selected-map locator and typed Semantic IR evidence (at most two hints).
- Developer practice may suggest questions for UNDERSTAND/TEST but cannot supply this map's Expected Behavior, an automatic bug rule or runtime proof. Workflow-only publisher skills and un-routed technical methods remain references; do not install upstream agents, modules or scripts.
- Preserve original Probe `status`, `nodeStatus`, `engineStatus`, PASS/FAIL/BLOCKED/PARTIAL/pending and original target/version; upstream PASS does not certify selected-map gameplay. Unsupported source becomes `capability-gap`, never an automatic switch to IMPROVE SYSTEM.
- Optional working-copy repair requires a separate explicit user approval and immutable original/working fingerprints, **Must Change** and **Must Preserve**, not just a finding.
