---
id: document.knowledge.maintenance
class: DOCUMENT
domain: knowledge
role: WORKFLOW
authority: CANONICAL
lifecycle: ACTIVE
---

# Maintenance Workflow

Updated: 2026-08-30

Use Maintenance for bugs, regressions, review/cleanup, stale documentation, broken routing, and behavior-preserving refactors.

```text
User reports bug/review/cleanup
→ boot repository memory
→ identify first wrong semantic or technical owner
→ observe/reproduce or inspect concrete drift
→ cause/scope grounded?
   ├─ no → UNKNOWN / LOCAL PROOF REQUIRED / Perlu pemeriksaan
   └─ yes
      → smallest safe correction
      → targeted regression/proof
      → scope/diff review
      → update only the canonical owner whose state changed
```

## Categories

- **Bug** — observe/reproduce, diagnose cause, correct the smallest owner, add only useful regression proof.
- **Artifact defect** — determine whether cause is canonical content, projection/script, renderer/compositor, validator, template, or evidence before editing.
- **Small refactor** — preserve behavior; prefer deletion/simplification over new abstraction.
- **Cross-owner refactor** — pause and define a durable change contract only when multiple semantic owners must change together.
- **Documentation cleanup** — edit the current owner, remove stale/duplicate routing, verify affected links.
- **Historical review cleanup** — preserve review bodies as capture-time evidence; update the current meaning/routing in [`reviews/README.md`](../reviews/README.md) only when needed.

## Owner Routing

```text
project source / requirement / PRD meaning wrong
→ nearest semantic owner; prd-map-design-specification when judgment is needed

Voice requirement / Voice production meaning wrong
→ nearest Voice owner; Main Production Skill's Audio reference when judgment is needed

meaning correct; projection / renderer / validator / compositor / CLI defect
→ kits/prd-creator/AGENTS.md + exact technical owner

agent instructions / Skill routing / context efficiency defect
→ read-only review, or authorized IMPROVE SYSTEM + first wrong owner

other repository ownership / review / decision-memory defect
→ root AGENTS + relevant docs/knowledge owner
```

Use the shared routing decision; a bounded known-owner correction needs no extra Skill. A maintenance finding does not authorize repair, and Maintenance does not automatically invoke a development brief.

## Root-Cause Rule

Before editing establish:

1. what is actually wrong;
2. where the first incorrect owner/state appears;
3. why the proposed fix addresses that cause;
4. what evidence can prove the defect no longer exists.

Do not patch a derived artifact when its canonical owner is wrong.

Examples:

```text
wrong project fact in output/v<document.version>/prd.html
→ inspect canonical content/projection first
→ do not hand-edit generated prd.html

Voice wording is wrong but the 04 AUDIO presentation matches it exactly
→ inspect voice-requirements.md / voice-production.md
→ do not change the compositor to hide a semantic defect

acceptance record says PASS but canonical content is wrong
→ fix/reopen the canonical owner
→ do not edit evidence to hide the defect
```

## Production feedback and reusable learning

When user corrections, role reviews or QA observations expose a material
problem, compare the original authorized requirement, the relevant
delivered representation, and the actual reported or observed outcome.
Identify its revision, scope and evidence limit. Route the first wrong
owner before proposing a system improvement:

| Feedback means | Appropriate action |
|---|---|
| Authorized change of project intent | Update only the affected project requirement and dependent outputs through existing approval/revision gates. |
| Correct requirement, wrong PRD or Voice representation | Correct the affected canonical content; inspect why the existing guidance was not followed. |
| Correct specification, wrong implementation or observed play behavior | Preserve approved meaning; route the implementation defect or a proposed tuning decision to its actual owner. A report is not independent reproduction. |
| Reusable omission or ambiguity in agent guidance | Consider a bounded system correction only after identifying the missing or misleading instruction and the actual consequence. |

For separately authorized system improvement, use the shared
[quality improvement loop](../../../../.agent-standard/core/evaluation-and-improvement.md#quality-improvement-loop).
A repeated symptom is not sufficient to establish a common cause; a single
well-evidenced generalizable omission can be sufficient. If adequate
guidance already exists, inspect routing, available context or execution
before adding more instructions. Generalize the smallest transferable
decision rule, its activation and its exception; never generalize an
individual project's values, mechanic preferences or temporary workarounds.

Keep actual project evidence in the authorized private workspace. Reuse
the existing relevant calibration case or add a sanitized synthetic
positive/negative contrast only for a genuine coverage gap. Change the
canonical instruction owner, not a duplicate lesson register. A source
review or the same agent's corrected answer is not proof that future
sessions learn; compare independent baseline/candidate behavior only
when permitted. If evidence is insufficient, keep the finding bounded
and stop. Ordinary project correction does not authorize repository edits.

## Validation Economy

Run only proof invalidated by the change.

- docs/routing → exact path/link/owner check;
- canonical content → affected requirement/semantic acceptance;
- renderer/compositor → targeted structural render check; browser claims need browser evidence;
- Voice production → exact requirement/production parity + semantic check;
- project HTML presentation → regenerate from canonical sources + targeted validation/browser proof when visual behavior changed;
- audio behavior → actual audio evidence.

Do not rerun full unrelated production flows for a local maintenance fix.

## Scope Rules

- diagnose before patching;
- do not turn cleanup into feature work;
- do not add fallback/compatibility layers unless the cause proves they are needed;
- do not create new skills/modules because the current owner is inconvenient;
- stop repeating the same failed direction after two attempts without new evidence;
- `No change required` is valid when inspection disproves the reported defect.

## Maintenance Checklist

- [ ] affected owner identified;
- [ ] concrete drift/defect observed or evidence limitation stated;
- [ ] root cause grounded before edit;
- [ ] change stayed inside scope;
- [ ] derived artifacts regenerated instead of patched where applicable;
- [ ] smallest informative validation performed;
- [ ] no material claim exceeds actual proof;
- [ ] review/decision/planning owner updated only if its actual content changed.

## Retirement Rule

A note/tool/path can be retired when its useful behavior has moved to the canonical owner or is no longer part of the current product contract. Preserve historical evidence when it explains why a decision exists; do not preserve live duplicate architecture solely for archaeology.

## Related

- [Work Routing](../work-routing.md)
- [Repository Ownership](../ownership.md)
- [Review Register](../reviews/README.md)
- [Root commit continuity and recovery](../../../../.agent-standard/core/commit-continuity-and-recovery.md)
