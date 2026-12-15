---
name: prd-map-design-specification
description: Design and specify Minecraft maps from briefs or approved revisions, including Game/System Design, Building, gameplay Development, visual/audio Assets and Voice, through the canonical PRD delivery gate. Not for toolkit development, actual map implementation/QA or purely mechanical renderer defects.
version: 4.0.0
---

# PRD Map Design Specification

## Activation

Sole project Production Skill for pre-build map design, approved PRD revisions and justified visual/audio or Voice specification. A brief is enough; no existing world, analyzer or code checkout is required. Toolkit changes, actual world implementation/QA and purely mechanical defects belong to their respective owners.

Use one PRD standard (canonical content, strict projection, Golden HTML) across all gameplay scenarios. Map types, role responsibilities and optional sections vary only with approved project meaning.

## Canonical workflow

```text
Project Requirements
→ PRD Production
   └─ Production Assets when required
→ PRD Handoff
→ Voice Requirements when Voice is justified
→ Voice Production
→ Voice Delivery
```

`Project Setup` is repository/session preparation and sits before this production sequence when needed.

Numbered stage aliases are retired from current workflow language. Generated PRD numbers are document ordinals only; **Production Assets** is the capability name.

## Input and context

### Route first

Select the current project, requested result, approved source and actual permissions. Reuse valid context. For bounded work go directly to the relevant reference/contract; only use this full procedure when it adds judgment. [Owners](#owners) selects Production capabilities; the [package owner table](../../../kits/prd-creator/AGENTS.md#open-the-smallest-owner) resolves exact technical/canonical files. No automatic reading of catalogs, matrices, unrelated capabilities or implementation code.

For ChatGPT/GitHub, a heading/anchor identifies the necessary passage, not proof that a tool fetched only that section. If full-file access is unavoidable, use the relevant section and do not reopen the same file for each role. No execution, writes or approval inferred from source access.

## Required PRD output check

This section owns the artifact and delivery gate referenced by the local [project policy](../../../../.agent-standard/project-policy.md). Apply it before drafting and before releasing an in-system PRD. Do not invoke it for design discussion alone: a brief, decision review or critique is not a claim of delivery.

- **Input:** establish the selected project, authoritative sources, inherited specifications, material open decisions, and the real approved requirement revision. An incomplete source is a scoped blocker, not permission to invent a finished PRD.
- **Runtime:** for actual generation or delivery, use the [shared private project layout and permission](../../../../workspace/README.md#document-package) and the [production runtime access contract](../../../workspace/README.md#production-runtime-access). Reuse an accessible revision-matched system snapshot and selected private workspace; a GitHub connector alone does not execute the engine.
- **Production:** author canonical `work/content.md`, derive strict `work/render-data.json`, then use the existing operator CLI with its merged production guard (`--production`) and protected Golden shell to produce `output/v<document.version>/prd.html` as the sole deliverable. Retain internal canonical source and acceptance; do not generate or require auxiliary Markdown, index or output README. Readers and AI use existing HTML sections and role anchors; AI inside the workspace may read the canonical sources directly. Do not author independent Markdown/DOCX/PDF or ad hoc HTML as a replacement, even when those tools are easier to access.
- **Evidence:** in the actual permitted checkout, build the current canonical source only when output is absent or stale. For a preview, `deliver --preview` already performs full PRD validation; do not run an identical standalone `validate` just for reassurance. For final delivery, perform the existing Handoff semantic/Material Conservation review and mechanical check, record truthful exact-byte acceptance and current handoff state, then use `deliver` (which runs the Handoff validator). A prior `handoff` call is not a mandatory extra step. Only a successful `deliver` response may release the canonical HTML path. Distinguish mechanical results from semantic approval and browser appearance; `approved_preview` is never a final handoff.
- **Blocked execution:** if the source, environment, or renderer is unavailable, return the actual blockers and a bounded review; do **not** substitute a generic document or claim that Golden HTML, validation, or approval occurred. Supplementary exports require explicit user intent and never take the place of requested canonical HTML.

This reuses the existing CLI and project lifecycle; it adds no renderer, schema, stage, deliverable type, or parallel acceptance authority.

## Canonical sequence

Follow [the canonical workflow](../../../docs/foundation/01-production-flow.md#default-execution-path) to the requested boundary. Resume from the current valid prerequisite, not a stale status. Discussion is not delivery.

## Procedure

### Efficient production routing

**1. Recover and scope.** Use [Project Requirements](../../../kits/prd-creator/intake/SOURCE-INTAKE.md) for new or unsettled design. For settled work recover only affected authority; for an approved revision follow [targeted revision](../../../kits/prd-creator/document/CONTENT-CONTRACT.md#targeted-revision--explicit-prior-requirement-snapshot). A prior snapshot is needed only for exact historical comparison; actual affected dependencies, not guessed package candidates, determine scope.

### 2. Resolve scope and material decisions

Use [Game/System Design](../../../kits/prd-creator/intake/SOURCE-INTAKE.md#pre-build-game-design-from-a-brief) and [material Proposal decisions](../../../kits/prd-creator/intake/SOURCE-INTAKE.md#decision-quality-for-material-proposals). Recover / Completion / Proposal / Blocked; one root decision, no invented approval or separate concept document. Distinguish [package applicability from state ownership](../../../kits/prd-creator/intake/SOURCE-INTAKE.md#rule-applicability-versus-state-ownership); Global heading is not authority. Use [conditional reasoning](#conditional-behavioral-intelligence) for real obligations. For a material platform/lifecycle or feasibility question use [Shared Minecraft Knowledge](../../../kits/prd-creator/intake/SOURCE-INTAKE.md#shared-minecraft-knowledge-for-design-decisions) inside the same decision pass, not a separate QA workflow. Enter PRD Production only with current `ready_for_prd` bindings.

### 3. Specify the approved design

Use the [approved Game Design organization](../../../kits/prd-creator/document/CONTENT-CONTRACT.md#approved-responsibility-oriented-organization) through [single-pass cross-role derivation](../../../kits/prd-creator/document/CONTENT-CONTRACT.md#single-pass-cross-role-derivation) and only relevant [Owners](#owners). Complete the applicable player journey first, then derive only the local production obligations by area, deliverable and system. Reuse the same approved interaction, scope and outcome; canonical content before strict projection. Retain current machine compatibility until the renderer integration is verified; do not invent fields, merge identities or hand-edit a reader to imitate the target. Apply the [writing and representation guidance](../../../kits/prd-creator/document/CONTENT-CONTRACT.md#writing) while composing, not as a separate polish pass. Keep reasoning temporary. Use the artifact gate for actual build/preview.

### Judgment rules

**4. Review and hand off.** Apply [reader-first clarity](../../../kits/prd-creator/document/CONTENT-CONTRACT.md#reader-first-clarity-and-ambiguity-gate) and [Handoff](../../../kits/prd-creator/document/VALIDATION.md#integrated-semantic-readiness) once to the affected interfaces and observable outcomes. Review [trace](#requirement-traceability) only as needed. Repair first wrong owner; renew exact acceptance only after required review. Preview is not Handoff; `handoff_ready` does not prove runtime.

### 5. Voice when justified

Only after current accepted Handoff, [Audio](references/asset/audio.md#voice) routes Voice Requirements, Voice Production and Voice Delivery. Resume at the requested boundary; do not preload Voice/SFX for ordinary PRD work.

## Owners

The Main Skill owns orchestration, Game & System Design, integration and Handoff. The following SubSkills are conditional references, not discoverable Skills or extra stages.

| Scope | Reference | Apply when |
|---|---|---|
| Map Design | [building](references/building.md) | Space, navigation, placement or physical interaction needs specification |
| Asset Design / Visual | [visual](references/asset/visual.md) | Actual required model/item, UI/text or particle needs a brief |
| Asset Design / Audio | [audio](references/asset/audio.md) | Actual required SFX or justified Voice communication/performance |
| Game Development | [development](references/development.md) | Gameplay runtime behavior, state, event, result or recovery needs specification |

Open only the relevant reference and its missing contract sections. A direct owner is sufficient for a bounded correction. All use the same approved requirement and interaction; reconcile only affected interfaces. Voice remains downstream of current accepted Handoff; asset classification does not change lifecycle.

## Non-negotiable invariants

### Authority decreases downstream

Approved source/decisions → Project Requirements → canonical content/assets/Voice → derived HTML/evidence. Never infer gameplay from Golden or a lower-authority reference.

### Approval is exception-driven

Use [exact source/requirement binding](../../../kits/prd-creator/intake/SOURCE-INTAKE.md#revision-binding); resolve only material choices. Missing legacy bindings never authorize invented approval.

### Projection is strict

Follow [strict projection](../../../kits/prd-creator/document/CONTENT-CONTRACT.md#strict-projection-boundary); no new meaning in rendering or hand edits to HTML.

### Stable Production Assets identity

Use [Owner/Moment/Resource identity](../../../kits/prd-creator/production-assets/CONTRACT.md#stable-identity-hierarchy), not display titles.

### Acceptance stays exact

[PRD Handoff](../../../kits/prd-creator/document/VALIDATION.md#acceptance-record) and [Voice Delivery](../../../kits/prd-creator/voice/VALIDATION.md#acceptance-record) bind current bytes; retained meaning does not authorize stale acceptance.

### Handoff stays minimal

Reuse the [existing Handoff state](../../../kits/prd-creator/AGENTS.md#acceptance-and-handoff), not another approval layer.

### Conditional behavioral intelligence

Use [Behavior](../../../kits/prd-creator/document/reasoning/BEHAVIOR.md#entry-and-authority), including the [experience trigger](../../../kits/prd-creator/document/reasoning/BEHAVIOR.md#source-activated-experience-coherence) for material feedback/progression even without interacting systems or stated experience goal. For real questions apply one temporary [causal pass](../../../kits/prd-creator/document/reasoning/BEHAVIOR.md#bounded-causal-propagation) and [materiality check](../../../kits/prd-creator/document/reasoning/BEHAVIOR.md#reviewer-facing-materiality-gate), with a supported counterexample when applicable. Use only activated [capabilities](../../../kits/prd-creator/document/reasoning/CAPABILITIES.md#activation-contract). Group root decisions; no finding is valid. Hypotheses are not authority; ordinary settled rules need no extra model.

#### Optional bounded design exploration

[Explore](../../../kits/prd-creator/document/reasoning/BEHAVIOR.md#optional-bounded-design-exploration) only for genuine puzzle/interacting-state questions with a matching project/executor; not settled briefs.

#### Maintainability-first change review (conditional)

[Review bounded impact](../../../kits/prd-creator/document/reasoning/BEHAVIOR.md#maintainability-first-change-review-conditional) only for real dependencies and when optional analysis adds evidence. No claim about actual code/runtime from abstract models.

### Trace is evidence routing, not semantic scoring

Explicit incomplete/malformed PRD-TRACE fails validation; unannotated legacy is compatible but unreviewed. See [Requirement traceability](#requirement-traceability).

### Proof stays truthful

Mechanical checks and status are not semantic approval, implementation readiness, visual or audio proof. Use actual evidence for the claimed scope.

## Requirement traceability

Use [focused trace](../../../kits/prd-creator/document/VALIDATION.md#trace-review-read-only) by package/requirement when needed (combine to investigate disputed scope). Compare actual source, canonical claim and roles; unmarked is not automatically missing, mapped is not semantic PASS. `manual_investigation_only` and explicit scope hints are navigation, not applicability/approval or proof of impact.

## First wrong owner

Use [canonical first-wrong-owner routing](../../../docs/foundation/01-production-flow.md#first-wrong-owner) and the [technical ownership map](../../../kits/prd-creator/AGENTS.md#technical-ownership). Repair source, not derived HTML. Correct non-dialogue SFX meaning with Asset requirements, craft with the SFX owner; correct Voice meaning/performance at the applicable Voice owner. Do not activate design work for purely mechanical defects.

## Output and verification

### Operator facade

Use [operator CLI](../../../kits/prd-creator/README.md#operator-cli) as alternatives, never a mandatory sequence. `status` only for unknown state, focused `trace`/`revision` for actual source questions, `browser` only for matching visual proof. Normal preview/final delivery follows the required artifact gate; standalone validation/Handoff are diagnostic when needed.

### Artifact lifecycle

Use [canonical artifact owners](../../../kits/prd-creator/README.md#canonical-owners) and the [workflow input/output boundaries](../../../docs/foundation/01-production-flow.md). No separate documents or state.

## Completion and STOP

Return the requested design decision, canonical specification, Voice/audio result or Handoff review. Do not create duplicate schemas, registries, dashboards, approval layers, speculative modes, compatibility frameworks, or alternate workflow naming systems. Stop when requested scope is complete and evidence supports the claim. If a required source, approval or execution capability is missing, stop only the affected action, report the actual limit and preserve independent authorized work.
