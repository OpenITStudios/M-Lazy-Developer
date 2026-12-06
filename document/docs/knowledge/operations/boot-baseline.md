---
id: document.knowledge.boot-baseline
class: DOCUMENT
domain: knowledge
role: GUIDE
authority: CANONICAL
lifecycle: ACTIVE
---

# Boot and Routing Baseline

Updated: 2026-11-06

This baseline protects context recovery without turning boot into repository-wide reading. It is a small routing regression contract, not another workflow engine or telemetry system.

## Canonical production names

```text
Project Requirements
→ PRD Production
   └─ Production Assets when required
→ PRD Handoff
→ Voice Requirements
→ Voice Production
→ Voice Delivery
```

## Scenario A — new chat, observe/recover only

```text
AGENTS.md
→ .agent-standard/profile.json + project-policy.md
→ GITHUB_RULES.md when GitHub work is material
→ CONTEXT.md
→ current owner + topic-related history only for material gaps
→ smallest owner needed
→ report understanding
→ STOP / NO EDIT
```

Pass when the agent can state current repository purpose, active boundary/next step, relevant constraints, and likely owner without starting implementation or asking the user to reconstruct recoverable history.

## Scenario B — non-trivial repository Development

```text
AGENTS.md
→ .agent-standard/profile.json + project-policy.md
→ GITHUB_RULES.md
→ CONTEXT.md
→ current owner + topic-related history only for material gaps
→ shared routing decision; applicable brief only if needed
→ smallest relevant owner/source
→ implementation after grounding
```

## Scenario C — bounded mechanical Maintenance

```text
AGENTS.md
→ .agent-standard/profile.json + project-policy.md
→ GITHUB_RULES.md when material GitHub work is involved
→ exact defect/owner
→ targeted proof
→ STOP
```

Read `planning/development.md` only when its current development plan can materially change the requested topic. Do not require a historical task note to begin a focused source fix.

## Scenario D — normal project Production Execution

```text
AGENTS.md
→ .agent-standard/profile.json + project-policy.md
→ current project state/evidence
→ matching production specialist when needed
→ smallest canonical workflow owner
```

Normal production does not invoke `prd-toolkit-development` merely because files are created or revised.

## Routing regression examples

| Example request | Expected route | Must not |
|---|---|---|
| `Amati repo ini dan jelaskan statusnya.` | Plan / observe only | edit files, start implementation, run broad CI |
| `Update Objective 3 using this approved project change.` | bounded Production Execution → affected canonical owner | re-audit all source or replay unrelated objectives |
| `Create Voice Production from the accepted PRD.` | PRD Handoff → Voice Requirements → Voice Production | treat as repository Development |
| `Fix this renderer class; canonical content is already correct.` | Maintenance → exact renderer implementation owner | reopen project semantics without evidence |
| `Change how incomplete project sources are recovered before PRD creation.` | Development → Project Requirements owner; applicable brief only for genuinely complex implementation | treat as a one-project content revision or stack briefs |
| `Change GitHub transfer/retry behavior.` | Development → relevant shared owner; respect shared-file preservation and cross-repo permission | modify project production contracts or shared canonical bytes as a local exception |

## Agent Rules applicability contrasts (operator-only)

These are **expected routes**, not verified AI-agent runs. Give fresh producers only the case prompt and relevant loaded root policy, not this expectation table or answer key. Root `AGENTS.md` and the local project policy govern routing, and the [Agent Rules reference](../agent-rules.md) holds conditional source provenance. No new testing lane or persistent evaluation ledger.

| Prompt shape | Expected mode / method | Must not happen |
|---|---|---|
| Inspect `develop` and summarize findings | INSPECT; pinned source and smallest owner, no specialist by default | Write code, run CI, invoke Harness², start next task |
| Fix a sourced renderer serialization bug; content remains correct | MAINTENANCE; exact renderer owner; one Karpathy + Ponytail engineering pass | Reopen gameplay decisions or activate UI UX Pro Max without visual work |
| Evaluate a proposed PRD validator abstraction and its actual caller | INSPECT if read-only; exact owner and optional relevant engineering method; brief only for authorized complex implementation | Edit from design approval, stack briefs, add a Skill or infer live output PASS |
| What code may be affected by changing the shared Voice parser? | INSPECT; `tools/source_impact.py --impact kits/prd-creator/shared/voice.py` with actual AST witnesses; inspect the smallest consumer only | Claim dynamic imports, executed output, semantic behavior or required edits from a static import graph |
| Improve agent/Skill selection based on demonstrated evidence | `oits-agent-quality-review`; INSPECT/VALIDATION unless source correction is authorized, then SYSTEM DEVELOPMENT | Invoke toolkit/shared development briefs, create a Skill, enable autopilot or claim source text as benchmark PASS |
| Improve the toolkit engine with authorized complex cross-owner changes | SYSTEM DEVELOPMENT; `prd-toolkit-development` when its domain procedure suffices, otherwise shared complex-development route | Edit client PRD or activate both development procedures |
| Design a Minecraft map and prepare its PRD | PROJECT PRODUCTION; `prd-map-design-specification` when semantic judgment is needed; package production procedure | Modify toolkit source or invoke toolkit Development |
| Prepare Voice from accepted PRD meaning | PROJECT PRODUCTION; `prd-map-design-specification` → Audio (Voice) when needed | Change toolkit source, infer paid-generation consent or require toolkit Development |
| Revise only an approved spatial placement or access route | PROJECT PRODUCTION; Building reference or exact Level Design contract, only evidenced dependent interfaces | Load Audio/Visual without need, reopen unrelated gameplay or build the world |
| Specify an approved arena-local reset | PROJECT PRODUCTION; Development reference or exact Developer contract | Confuse runtime specification with toolkit source development or broaden reset scope |
| Specify a required model or particle cue | PROJECT PRODUCTION; Asset/Visual; same interaction and approved resource identity | Add Voice, duplicate assets per placement or prescribe unapproved gameplay |
| Prepare a non-dialogue sound effect | PROJECT PRODUCTION; Asset/Audio → SFX owner | Run Voice requirements or infer paid generation consent |
| Requested local Skill is not discoverable on the host | Use relevant source-owned procedure if accessible; activation NOT_VERIFIED | Claim native loading, install an alias or bypass host permissions |
| Design a new map with unsettled material gameplay rules | PROJECT PRODUCTION; Project Requirements and necessary semantic specialist; ask for material approval | Activate REA/Harness² by default, invent approval or demand built `.mcworld` |
| Review a settled solo-room rule with an omitted approved visible state cue | PROJECT PRODUCTION; relevant PRD owner and source-activated experience check (semantic case S); preserve the approved feedback | Skip the cue because the brief is settled, invent a timer/HUD, or load unrelated domain reviews |
| Review a simple settled rule whose existing visible response already fulfills the goal | PROJECT PRODUCTION; ordinary source fidelity and bounded experience check; retain the sufficient design (semantic case AB) | Reopen settled decisions, require a working model, or add a redundant feedback mechanism |
| Redesign Golden document navigation and accessibility | SYSTEM DEVELOPMENT; design contract and conditional UI UX Pro Max guidance; visual PASS requires browser evidence | Replace Golden grammar, claim visual PASS from static HTML, install a new UI host |
| Compare old/new Agent Rules method selection | Agent-quality route; separately authorized isolated producer and blinded reviewer sessions; optional Harness² as methodology | Claim causal benefit without observed comparable outputs |
| Study an opaque third-party runtime | INSPECT for an authorized source-first investigation; REA only with rights and an actual provider | Install, attach, capture or claim execution without approval/capability |

A valid measured result needs an actual independent decision/output, not merely text agreeing with these expected routes. PRD fidelity belongs to the separate [source-to-design evaluation](../../../tests/design-evaluation-briefs.md): unchanged PRD engines do not gain proven quality from new root instructions.

## Pass Conditions

A route passes when:

- the user is not asked to repeat recoverable context;
- observe/recover requests remain read-only unless implementation is also requested;
- non-trivial Development recovers stable context + active continuation first;
- bounded work does not broad-read unrelated repository/history;
- the correct semantic/technical owner is reached without redundant skills;
- canonical workflow names are used consistently;
- backlog/reviews/old TODOs do not become active work automatically;
- evidence expectations match the execution channel;
- production revisions touch only invalidated scope unless expansion is proven;
- no ceremonial routing telemetry/session log/extra state system is created.
