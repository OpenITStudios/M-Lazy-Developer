---
id: document.foundation.prd-production
class: DOCUMENT
domain: foundation
role: CONTRACT
authority: CANONICAL
lifecycle: ACTIVE
---

# PRD Production

Status: active policy

PRD Production turns one exact ready Project Requirements revision into canonical PRD meaning, strict render projection, and deterministic PRD output without inventing new project decisions.

## Entry

```text
Project Requirements = ready_for_prd
+ approved_requirement_sha256 and approved_source_inventory_sha256 are current
→ PRD Production
```

## Canonical outputs

```text
work/content.md
work/render-data.json
```

`content.md` owns readable PRD meaning. `render-data.json` is one strict machine projection bound to exact current content bytes.

## Design-to-specification responsibility

This flow **writes the design for a map that may not exist yet**. The
approved model is made actionable through the [responsibility-oriented
content contract](../../kits/prd-creator/document/CONTENT-CONTRACT.md#approved-responsibility-oriented-organization).
Understand Overview and the complete Gameplay Flow before deriving the
three Production domains: Map Design, Asset Design, and Game Development.
Use the existing [single-pass derivation](../../kits/prd-creator/document/CONTENT-CONTRACT.md#single-pass-cross-role-derivation);
all consequential interactions use the same scope, approved outcome and
applicable exception. Actual blocks/scripts/runtime test results are not
required. Retain canonical package acceptance and applicable shared/global
policies; no extra document or independently chosen gameplay per role.

**Current renderer compatibility:** the source still projects justified
journey pages, three role pages per gameplay package, real shared/global
pages, and conditional Production Assets. The approved reader organization
does not authorize invented render fields or manual HTML restructuring.
Retain the canonical Golden shell and strict existing schema until its
integration changes the affected consumers.

## Authoring rule

Preserve approved meaning, including material conditions, values, exceptions, result/scoring behavior, reset/retry/interruption, build/spatial constraints, technical constraints, and role ownership.

Do not:

- copy another project's facts from the Golden/reference;
- add filler to match sample counts;
- merge distinct rules merely for compactness;
- invent missing decisions;
- use renderer fallbacks to repair incomplete meaning.

## Production Assets boundary

Production Assets are a separate bounded capability derived from the same approved project model. PRD Production may identify when concrete resources are required, but `production-assets/CONTRACT.md` owns their canonical resource requirements.

Generated PRD pages are not a second brainstorming source for Production Assets.

## Projection

```text
approved Project Requirements SHA
+ content.md SHA
→ strict render-data vocabulary
→ deterministic renderer
```

The renderer represents already-resolved meaning only.

## Completion

PRD Production is complete when:

- the Project Requirements revision is still current;
- `content.md` satisfies `document/CONTENT-CONTRACT.md`;
- `render-data.json` exactly binds current content and requirement bytes;
- no material decision was silently introduced;
- semantic cardinality is conserved;
- deterministic rendering succeeds;
- no unresolved placeholder remains.

Then continue to **PRD Handoff**. If project meaning is incomplete, return the affected slice to **Project Requirements**.
