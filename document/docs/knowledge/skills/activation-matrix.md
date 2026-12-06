---
id: document.knowledge.skills.activation-matrix
class: DOCUMENT
domain: knowledge
role: GUIDE
authority: CANONICAL
lifecycle: ACTIVE
---

# Skill Activation Matrix

Use only when root `AGENTS.md` plus the nearest obvious owner still leave a PRD-specific boundary ambiguous. The shared `.agent-standard/core/decision-routing-and-ownership.md` owns primary Skill selection; this page narrows domain routing without creating another decision map.

## Activation

| Actual problem | Applicable procedure, if needed |
|---|---|
| Authorized complex toolkit architecture, implementation or contract change | `prd-toolkit-development` subject to the shared primary-owner rule; no second brief |
| Project Requirements, PRD Production/Assets/Handoff or Voice meaning | [Main Production Skill](../../../.agents/skills/prd-map-design-specification/SKILL.md#owners), or exact owner for bounded work |
| Semantics correct; renderer/template/validator/compositor/CLI mechanics wrong | No → `kits/prd-creator/AGENTS.md` |
| Shared dependency/test/CI mechanics wrong | No → repository engineering |

Do not select a semantic specialist merely because HTML, Python, ElevenLabs, renderer, validator, or another implementation technology appears in the task.

For agent-quality or complex implementation requests, use the shared decision-routing policy; select `oits-developing` only when no sufficient local domain procedure exists. Preserve the local `prd-toolkit-development` activation boundary. Do not activate duplicate owners or repeat planning. Bounded known-owner fixes use the owner directly; normal production never needs a development brief just because files are involved.

## Ambiguity test

1. What exact contract is wrong?
2. Is the defect about meaning or executable mechanics?
3. Which canonical workflow owner would still own it if file format/language changed?
4. Does a root specialist add judgment beyond root policy + nearest owner?

If the owner is obvious, route directly.

## Canonical boundary language

Use only:

```text
Project Requirements
PRD Production
Production Assets
PRD Handoff
Voice Requirements
Voice Production
Voice Delivery
```

Do not introduce a second numbered/internal stage vocabulary.

## Project-owned root skills

See [Skill Catalog](README.md) for the Development / Production inventory and boundaries. Do not add or split a Skill without an evidenced semantic ownership gap. An ID migration requires separate authorization and consumer reconciliation.