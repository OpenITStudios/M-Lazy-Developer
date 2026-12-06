---
id: document.knowledge.work-routing
class: DOCUMENT
domain: knowledge
role: WORKFLOW
authority: CANONICAL
lifecycle: ACTIVE
---

# Work Routing

Compact human reference only. Root `AGENTS.md` and the shared SOP own universal authority and boot. The local `.agent-standard/project-policy.md` owns project modes and restrictions; the production contracts own naming.

## Mode map

| User intent | Mode | Primary route |
|---|---|---|
| Inspect, understand, decide, or recover context | INSPECT | current authority + smallest relevant owner |
| Create/revise map design, PRD, Assets or Voice | PROJECT PRODUCTION | [Main Production Skill](../../.agents/skills/prd-map-design-specification/SKILL.md#owners) or direct owner for bounded work |
| Review or improve agent instructions, Skill routing or context efficiency | INSPECT / VALIDATION if read-only; SYSTEM DEVELOPMENT if source change is authorized | `oits-agent-quality-review` + first wrong owner |
| Change PRD-Creator itself (other system work) | SYSTEM DEVELOPMENT | first wrong owner; `prd-toolkit-development` only when its complex domain procedure adds value, subject to shared routing |
| Fix bounded defect/regression/stale behavior | MAINTENANCE | concrete failure or explicit target + first wrong owner |

Validation without repair authorization uses VALIDATION. Reports follow the shared communication contract; do not turn findings into automatic write permission. For feedback that may indicate a reusable system defect, use [Production feedback and reusable learning](work-modes/maintenance.md#production-feedback-and-reusable-learning); ordinary project feedback stays with the affected project owner.

Development targets toolkit source and authorized commits; Production targets private project requirements and deliverables. Neither authorizes changes in the other. The canonical production sequence is:

```text
Project Requirements
→ PRD Production
   └─ Production Assets when required
→ PRD Handoff
→ Voice Requirements
→ Voice Production
→ Voice Delivery
```

Do not translate these boundaries into a second numbered/internal stage vocabulary.

## Owner rule

Route by requested result/first wrong owner, not file type. Shared Skill selection follows `.agent-standard/core/decision-routing-and-ownership.md`; [local activation guidance](skills/activation-matrix.md) is only for remaining ambiguity. Production capability selection belongs to the [Main Skill](../../.agents/skills/prd-map-design-specification/SKILL.md#owners), exact files to [package ownership](../../kits/prd-creator/AGENTS.md#open-the-smallest-owner), shared dependency/test/CI mechanics to repository engineering. If the owner is obvious, use it directly. Consult `ownership.md` or `source-authority.md` only for genuine gaps.

## Continuity

```text
current execution state → exact source + topic-related commit evidence
current/future development intent → ../../planning/development.md
future / non-active work → ../../planning/backlog.md
historical evidence → reviews/history/
durable rationale → decisions/
```

Historical TODOs, reviews, and backlog items do not become active work unless current user intent or current continuation promotes them.