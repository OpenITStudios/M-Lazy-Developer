---
id: document.knowledge.work-routing
class: DOCUMENT
domain: knowledge
role: WORKFLOW
authority: CANONICAL
lifecycle: ACTIVE
---

# Work Routing — package reference

Use the [merged Skill Routing](../../../docs/system/skill-routing.md#merged-product-selection) as the only product selector. This page preserves package-specific distinctions; it is not another operator mode.

- Document / Game Design: use the existing [design procedure](../../.agents/skills/prd-map-design-specification/SKILL.md#owners) or exact owner for the requested stage.
- Document / Report: use the shared [workspace report routes](../../../workspace/README.md#technical-report); never turn source observations into approved requirements.
- Read-only inspection or validation does not authorize writes. Authorized system changes use IMPROVE SYSTEM, with the donor toolkit procedure only as a conditional reference.

Development targets system source; production targets authorized private project data. Neither grants authority over the other. Preserve the existing production stage contracts and Voice prerequisite.

## Owner rule

Route by requested result/first wrong owner, not file type. Shared Skill selection follows `.agent-standard/core/decision-routing-and-ownership.md`; [local activation guidance](skills/activation-matrix.md) is package-specific context only. Production capability selection belongs to the [Main Skill](../../.agents/skills/prd-map-design-specification/SKILL.md#owners), exact files to [package ownership](../../kits/prd-creator/AGENTS.md#open-the-smallest-owner), shared dependency/test/CI mechanics to repository engineering. If the owner is obvious, use it directly. Consult `ownership.md` or `source-authority.md` only for genuine gaps.

## Continuity

```text
current execution state → exact source + topic-related commit evidence
current/future development intent → ../../../planning/development.md
historical evidence → reviews/history/
durable rationale → decisions/
```

Historical TODOs, reviews, and backlog items do not become active work unless current user intent or current continuation promotes them.