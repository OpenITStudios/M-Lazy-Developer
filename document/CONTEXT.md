# Document / Game Design Context

This is the retained PRD package's product context, not a separate repository or branch model. Root [CONTEXT.md](../CONTEXT.md), [project policy](../.agent-standard/project-policy.md) and [Skill Routing](../docs/system/skill-routing.md) own merged identity and operating authority. Development uses the selected authorized Merge branch; no automatic promotion or held validation.

Game Design creates Minecraft map designs from briefs before implementation. Existing-map documentation belongs to Document / Report, and map testing uses the shared analysis engine. Game Design preserves approved design as independent intent, never inferred from current source. Production Assets and Voice remain conditional.

## Canonical workflow

Use one naming system everywhere:

```text
Project Setup
→ Project Requirements
→ PRD Production
   └─ Production Assets when required
→ PRD Handoff
→ Voice Requirements when Voice is justified
→ Voice Production
→ Voice Delivery
```

These are the only current workflow names. Numeric prefixes in foundation filenames and generated PRD navigation are ordering only, never alternate names for workflow boundaries or capabilities.

## Authority shape

```text
current user instruction
+ approved decisions
+ authoritative project source
→ Project Requirements
→ PRD Production
   └─ Production Assets when required
→ PRD Handoff
→ optional Voice Requirements
→ Voice Production
→ Voice Delivery / derived evidence
```

Authority decreases downstream. AI design alternatives require project approval when they materially change gameplay; reference maps do not authorize borrowed rules. Generated artifacts never repair or outrank canonical source. If downstream work exposes missing upstream meaning, reopen only the affected owner.

## Branch authority

See the root [project policy](../.agent-standard/project-policy.md). The donor branch and promotion history are historical, not a second active policy.

## Product package

`kits/prd-creator/` owns the production workflow:

```text
intake/             Project Requirements
document/           PRD Production + PRD Handoff contracts
production-assets/  Production Assets
voice/              Voice Requirements + Voice Production + Voice Delivery
shared/             strict machine schemas and shared primitives
renderer/           deterministic PRD + Production Assets rendering/delivery
validator/          PRD, handoff, and Voice mechanical gates
template/           one approved canonical Golden source
```

`shared/` centralizes machine behavior only; it does not become semantic authority.

## Project-data boundary

The repository owns system source, not live client/project production data. Use the [shared private workspace](../workspace/README.md#document-package). Do not commit credentials, private client material, live requirement state, or generated client output without an explicit visibility decision.

## Golden boundary

The approved Golden artifact is binding for PRD-core representation until explicitly changed. It supplies structure/quality evidence only and never another project's gameplay facts, counts, timings, lore, scoring, speakers, or implementation decisions.

## Canonical output lifecycle

```text
state/source-inventory.yaml
state/requirement-register.yaml
state/intake-state.yaml
        ↓
work/content.md
work/render-data.json
work/asset-requirements.md       # when Production Assets are required
        ↓
work/acceptance.md
state/handoff-state.yaml
        ↓
optional Voice work/state
        ↓
output/v<document.version>/prd.html
```

Generated output is replaceable projection; canonical state/work remains upstream.

## Source navigation

The [package owner table](kits/prd-creator/AGENTS.md) and [production foundation](docs/foundation/README.md) own exact Game Design source contracts. Root governance and planning own repository work; Document does not recreate them.

For repository changes, use IMPROVE SYSTEM and [root planning](../planning/development.md) when relevant. For normal Production Execution, use the matching production skill and smallest project owner instead of broad-reading repository context.
