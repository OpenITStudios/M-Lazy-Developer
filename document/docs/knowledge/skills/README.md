---
id: document.knowledge.skills.router
class: DOCUMENT
domain: knowledge
role: ROUTER
authority: CANONICAL
lifecycle: ACTIVE
---

# Skill Catalog

Use this note for the current root skill inventory and ownership boundary. Historical consolidation rationale stays in decisions/reviews.

## System Development — improve the toolkit

| Skill | Target and result |
|---|---|
| `prd-toolkit-development` | Authorized complex toolkit source change on `develop`; scope, implementation, verification and commit. Not a second shared brief. |

## PRD Production — use the toolkit

[prd-map-design-specification](../../../.agents/skills/prd-map-design-specification/SKILL.md) is the sole Production Skill: Game & System Design, orchestration, role specification, integration and delivery. Production does not authorize toolkit changes; Development does not authorize client-project changes.

## Shared governance Skills

| Skill | Function |
|---|---|
| `oits-developing` | substantive technical work when a sufficient domain owner is absent |
| `oits-design` | substantive design work when a sufficient domain owner is absent |

Shared primary selection follows `.agent-standard/core/decision-routing-and-ownership.md`. The local `prd-toolkit-development` supplies PRD-specific procedure, not a second brief; consult its activation boundary. Consult the [Skill Activation Matrix](activation-matrix.md) only for a remaining PRD-specific ambiguity. No listed file proves host activation.

## Relationship to the production package

Production uses one [Main Skill](../../../.agents/skills/prd-map-design-specification/SKILL.md) or a direct owner for bounded work. Its [Owners](../../../.agents/skills/prd-map-design-specification/SKILL.md#owners) table is the sole SubSkill selection procedure; this catalog is inventory/navigation, not a required second routing pass.

### Project / PRD domain

Development, Building and Asset (Visual/Audio) are conditional references, not discoverable Skills. Exact file ownership stays in the [package owner table](../../../kits/prd-creator/AGENTS.md#open-the-smallest-owner). Voice retains its downstream Handoff prerequisite and separate craft/delivery contracts.

## Naming rule

Local Skill IDs use `prd-` plus the specific responsibility; shared IDs retain `oits-`. Keep canonical production stage names and machine/artifact identities unchanged.

## Repository engineering is not a production skill

Dependency, test, CI, and repository-invariant mechanics remain direct repository engineering ownership.

## Skill freeze rule

Do not add/rename/split a root skill merely because a new file format, renderer/validator, Production Asset type, project-specific content, or one-off technical bug appears. Change the root skill set only when repeated work proves a genuinely distinct reusable semantic owner.