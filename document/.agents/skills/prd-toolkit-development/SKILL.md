---
name: prd-toolkit-development
description: Develop the PRD-Creator software toolkit for authorized complex architecture, contract, engine and tooling changes. Bound scope, implement and verify the smallest complete change. Not for Minecraft map design, project PRD/Voice production, agent-quality review, read-only audit or bounded known-owner fixes.
---

# PRD Toolkit Development

## Activation

Follow `.agent-standard/core/decision-routing-and-ownership.md`. For non-trivial PRD-system development, use this Skill alone if its domain procedure suffices and the shared brief's negative trigger applies; otherwise consult only relevant clauses under `oits-development-brief`, without a second activation or brief. Agent-quality work uses `oits-agent-quality-review`; bounded fixes, read-only audits and normal production do not use this brief.

## Input and context

Target the toolkit repository, not a client project workspace. Production feedback is evidence, not permission to modify the toolkit.

Apply the shared SOP (`AGENTS.md`, `.agent-standard/core/execution-sop.md`), profile, project policy and `GITHUB_RULES.md`. Recover the current target and constraints using [Development Workflow](../../../docs/knowledge/work-modes/development.md#development-operating-standard). Preserve `develop → Local → main`; no implicit promotion.

## Development contract

Before writing, establish only:

```text
Goal / actual requirement
First wrong owner
In scope / out of scope
Acceptance criteria: 2–5
Cheapest sufficient proof
Unresolved material decision, only if one remains
```

A user-proposed implementation is evidence about the requirement, not automatically the required architecture.

## Procedure

1. **Recover actual state** — follow Development boot, inspect current behavior, resolve stale continuation vs implementation, and do not ask users to repeat recoverable state.
2. **Diagnose** — compare expected behavior with the strongest available evidence; separate semantic, implementation, test, workflow and output failures. Identify the first wrong owner and affected consumers; distinguish observed defects from hypotheses. `No change required` is valid when acceptance is already met.
3. **Bound** — establish the development contract above; preserve unaffected behavior and ask only for unrecoverable material decisions.
4. **Select the smallest implementation path** — reuse or remove before adding complexity. Consult domain procedure only when it contributes necessary judgment:
   - Project Requirements / PRD Production / Production Assets / PRD Handoff semantic-system change → consult `prd-map-design-specification` only for the relevant semantic question;
   - Voice Requirements / Voice Production / Voice Delivery semantic-system change → consult the Main Production Skill's [Audio reference](../prd-map-design-specification/references/asset/audio.md) only for the relevant Voice semantic question;
   - pure technical mechanics with correct semantics → package `AGENTS.md` + exact implementation owner.
5. **Implement** — after authorization, make one reversible coherent integration, not speculative tests/frameworks; follow only invalidated dependencies.
6. **Verify and close** — review Standards (authority, ownership, preservation, evidence) and Spec (requested outcome, acceptance, affected consumers) in one pass, not two review stages. Check the GitHub receipt under `GITHUB_RULES.md`; update `planning/development.md` only for changed intent. Report missing proof; on the ChatGPT/GitHub source surface do not substitute CI or localtest.

## Output and verification

Report the scoped result, actual evidence, unresolved material limits and next action. A design brief is not mutation permission.

### User-facing form

```text
Tujuan:
Hasil yang dituju:
Tidak diubah:
Cara memastikan benar:
```

Use this form only when a material decision needs discussion. Otherwise report the completed result and proof directly; internal planning is not another deliverable.

## Completion and STOP

Stop when the requested scope is complete and evidence supports the claim. If a material decision or permission is missing, stop the affected action and preserve independent authorized work.