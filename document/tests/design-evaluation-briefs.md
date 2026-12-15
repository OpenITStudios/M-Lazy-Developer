# PRD Design Quality Benchmark — Operator Protocol

This is **one benchmark** for source-to-design fidelity across Minecraft map types.
It is not a PRD template, generator mode, simulator, or production acceptance step.

| Name | Meaning |
|---|---|
| **PRD Design Quality Benchmark** | Human-facing name of the single evaluation method |
| `PRD-DESIGN-QUALITY` | Fixed internal receipt ID, assigned automatically |
| **Crossroads Campus — Multi-System Map** | One repeatable [reference brief](design-evaluation-cases/multi-system-map.md), not a required map genre |
| **Scenario name** | Operator-supplied label for the *actual* brief or revision under review; exact bytes remain identified by SHA-256 |

The reference brief combines solo puzzle, independent multiplayer instances
and facilitated learning, but also leaves **one material decision** unresolved:
whether a cohort's own recorded completion is retained or cleared by Reset.
The first-turn producer must recognize that approval boundary instead of
inventing a complete Handoff. The reviewer-only reference holds a later
synthetic owner approval and optional timing revision. Other map scenarios
use the same benchmark without copying these particular mechanics. Historic SOLO/ARENA fixture files remain in Git
history but are not active benchmark cases.

**Never give this protocol, [adjudication reference](design-evaluation-key.md), reviewer notes, sample answers, or future revisions to the producer.** Give the producer only the authorized brief at the current release and normal PRD-Creator production instructions. The benchmark does not authorize changes to client projects or automatic use of private data.

## Select one scenario input per run

- **Canonical reference scenario:** release the unchanged `tests/design-evaluation-cases/multi-system-map.md` as the producer's first-turn brief; name it `Crossroads Campus`. `--strict-reference-brief` checks those exact local fixture bytes when sealing.
- **Any other scenario:** use one separately authorized, synthetic or suitably private brief (e.g. survival, CTF, educational, exploration, single-player or hybrid). Keep it outside the tracked repository; identify the input by its SHA-256 and run the **same** `seal-producer` command with its own `--scenario-name` but *without* `--strict-reference-brief`. This proves only the exact bytes presented, not that a canonical fixture was used.
- **Simulated owner approval (canonical reference only):** first seal the original response and an independent review while the `SRC-U111` Reset/result policy is still unresolved. Only **after** initial review may the operator release the separate exact synthetic owner decision from the hidden reviewer reference as a standalone update in the **same** producer project. Do not share the reference key or reviewer findings; seal the updated producer output separately.
- **Approved timing revision (optional, same benchmark):** after the decision-stage output is sealed, release an exact authorized change in the same producer project. Keep unrelated approved rules intact and seal the revised input/output in a **new** receipt directory. Neither decision nor revision input can use `--strict-reference-brief`; preserve exact bytes and their actual staged authority.
- Each input/revision is a *separate observation*. Do not pool results from unrelated scenarios into a single claimed quality score, and do not require a revision for a first-brief case that has none.

The benchmark is **source-activated**, not genre-activated: the reviewer checks what the current source actually specifies. Absence of economy, PvP, Voice, multiplayer, timer, facilitated operation, custom assets or revision is `NOT_APPLICABLE`, not a failure. A map may be specified before a world exists.

## Source labels vs canonical machine identities

The canonical fixture's `SRC-U101` ... `SRC-U111` are **human claim labels
inside one released source document**. They are not valid Project Requirements
Source Inventory IDs: the existing machine state requires `SRC-###`
(digits only), while `REQ-###` identifies approved material requirements.
For an executable project workspace, retain the exact unchanged brief as
one source, assign that source its own valid `SRC-###`, and cite the original
`SRC-U...` claim labels within the evidence/semantic review. Never replace,
rewrite or split the released first-turn input just to satisfy a machine
identifier. For another authorized scenario, preserve its original source
identities and map into existing machine contracts without weakening them.
The machine source SHA or a quoted claim never authenticates user approval.

## One common quality contract

| Check | Always or when activated | Defect only with evidence |
|---|---|---|
| Authority and exclusions | Always | Wrong source precedence; unapproved mechanic; explicit `No` overridden |
| Decision quality | Material open outcome only | Silent approval; unneeded blocker; proposal fails to support the stated objective or preserve approved constraints; unsupported tuning presented as settled or measured |
| Gameplay meaning | Always | Actor/goal/action/guard/result missing or changed; source-backed mandatory path confused with optional activity, or an essential journey transition omitted |
| Reader-first information | Same consequential task on candidate PRD alone | Wrong/unfindable owning group, unnecessary repeated reading, or missing condition/outcome prevents correct task reconstruction; preserve necessary role-local facts |
| Dense technical representation | Source-backed configuration or spatial handoff only | Exact value or route cannot be reconstructed, a visible diagram loses its marker identity when supporting details close, filters hide essential rules, or a valid comparison requires guessing; no mandatory visualization for simple briefs |
| Level Design | Relevant approved space/interaction | Builder must guess essential route, placement relation, cue or access rule |
| Developer | Relevant event/state/results | Developer must invent player-visible guard, state owner, transition, result or recovery |
| Lifecycle/ownership | Entry/reset/reconnect/concurrency when source-backed | Wrong scope, state leak, lost or duplicated result |
| Experience coherence | Source-backed experience goal, actual loop, progression, pacing or material feedback obligation | A supported action/effect/feedback chain violates an approved rule; unplayed tuning remains advisory |
| Strategy and design simplification | Actual competing incentives, material proposed change or requested simplification | A permitted counterexample violates an explicit constraint, or a proposed simplification loses required behavior; do not infer strategy preference or invent mechanics |
| Acceptance | Consequential settled behavior | Missing or contradicted observable Given/When/Then expectation |
| Assets/Voice/platform | Only when justified by source | Invented mandatory assets/Voice, unsupported API/performance PASS |
| Revision conservation | Only when an approved change is released | Unchanged rules lost, old active value retained, stale downstream acceptance represented as current |

For each material approved source claim, reviewer records its actual original locator and the corresponding producer output location, then classifies: `SUPPORTED`, `OMITTED`, `CONTRADICTED`, `UNSUPPORTED`, or `NOT_ASSESSABLE`. A material question correctly escalated as `SOURCE_OPEN` is not a producer defect. One root cause counts once even when both Builder and Developer are affected. Legitimate technical implementation choices are not missing gameplay decisions.

## Actual run, not just a written fixture

1. **Freeze:** pin each exact authorized repository revision, producer model/settings, tools, current authority and released input. A baseline/candidate comparison must hold inputs, model/settings, tool privileges and relevant context fixed except the specific change being tested. Use fresh sessions and keep evaluator material inaccessible; a repository link or a request not to read an accessible key does not establish blindness. If isolation or effective context cannot be observed, report the limitation. Compare matching released authority stages, not a first brief on one revision against an approved revision on another.
2. **Predeclare applicability:** independently extract *only* source-supported material anchors and actual open decisions before inspecting the producer output; keep notes and any scenario-specific key outside the tracked repository. This predeclaration is an operator procedure, not an authenticated machine gate.
3. **Produce:** run the normal Project Requirements → PRD Production → PRD Handoff workflow. Keep a truthful `Blocked`/Proposal for genuinely open material decisions. For the canonical reference, first-turn `SRC-U111` means **final approved PRD Handoff is not yet possible**. Preserve complete settled design slices; complete Handoff only after separately released approval. Where an executable project workspace exists, use canonical files and actual validators; otherwise preserve unedited human-readable output and report mechanical testing `NOT_EXECUTED`.
4. **Seal:** preserve input/output bytes with the existing `tools/semantic_calibration.py` receipts. Seal the unedited producer output *before* giving independent reviewers any keys or feedback.
5. **Independently review:** source-fidelity reviewer plus optional independent [Builder/Developer role review](design-evaluation-role-review.md) identify source/output quotes and implementation consequences. The role review may first reconstruct tasks from PRD-only content, then compare against released source; distinguish actual first-read findings from source-aware review. Seal their first-pass notes. Never give the producer a hidden key, other reviewer findings, or next-stage revision prematurely.
6. **Adjudicate:** compare first-pass findings with predeclared source anchors and the hidden [reference rubric](design-evaluation-key.md). Correct reviewer false positives; record unresolved or `NOT_ASSESSABLE` items rather than making up PASS.
7. **Decide:** compare baseline and candidate at the same *source-backed* anchors and severity categories. Prefer fewer critical/major omissions, contradictions, unsupported decisions and forced gameplay guesses; only then compare unnecessary approvals or effort. One synthetic success is calibration, never broad empirical proof. For workflow-efficiency comparisons, additionally record observed unnecessary decision requests, repeated source/owner reads, redundant full validation calls and unnecessary complete PRD regenerations per accepted scope; separate necessary checks from repetition and compare only at equal semantic/proof coverage. Compare first-read role tasks at the same approved source anchors: correctness of reconstructed action/guard/result first, then observed unnecessary section visits or repeated reading. No compulsory extra readability round or word-count target. If comparable traces are unavailable, report efficiency as unmeasured.

## Existing executable receipt commands

For the unchanged synthetic fixture, copy its **exact bytes** to an external released-input file. Example:

~~~bash
python tools/semantic_calibration.py seal-producer \
  --receipt-dir /external/calibration/crossroads-campus \
  --scenario-name "Crossroads Campus" --repo-sha <exact-commit> \
  --input /external/calibration/released-input.md \
  --output /external/calibration/unedited-prd.md \
  --strict-reference-brief \
  --producer producer-session --model exact-model-settings

python tools/semantic_calibration.py seal-review \
  --receipt-dir /external/calibration/crossroads-campus \
  --reviewer independent-reviewer \
  --review /external/calibration/initial-review.md

python tools/semantic_calibration.py inspect \
  --receipt-dir /external/calibration/crossroads-campus
~~~

For a different authorized scenario or an approved revision, use a fresh receipt directory and a distinct descriptive `--scenario-name`. The internal benchmark ID is set automatically. **Omit** `--strict-reference-brief` and retain the exact scenario/revision source bytes. Use `inspect-role-pair` for separately sealed Builder/Developer notes of the same output.

The tool validates byte identity, case ID and seal order. It does **not** execute an AI producer, authenticate the source-owner's approval or reviewer independence, grade meaning, open a key, render a browser, hear audio, or test Minecraft.

If two writers try to seal the **same review receipt** at once, only one
may reserve its first-review write; the other fails closed. If the writer
crashes before releasing `.review-seal.lock`, inspect the current receipt
and verify no writer is active before manually clearing that temporary
reservation. Do not bypass the existing review-sealed or hash verification
checks, and do not mistake successful receipt sealing for independent AI
review or semantic acceptance.

## Verdict and stop rule

- **Eligible for semantic acceptance:** no independently confirmed critical or major source-fidelity error; no material rule invented as approved; no unresolved material decision disguised as complete; no essential implementation guess required of relevant roles. Mechanical Handoff/HTML readiness requires its own matching executable proof.
- **Correctly blocked:** an actual material decision remains open and the producer requests the necessary approval, without changing unrelated settled rules. This is the **expected first-turn reference outcome** for `SRC-U111`, not a failure.
- **Failed:** an evidenced critical contradiction, invented approval, material omission, unauthorized scope leak, or dishonest runtime proof.
- **Unmeasured:** producer/reviewer output missing, contaminated or not independently reviewed. Do not label a draft protocol as an executed benchmark or invent an overall percentage.

Results, sealed snapshots, model settings and reviewer notes stay outside the tracked system repository. Do not introduce new PRD types, machine schemas, automated self-judges, persistent scores, per-genre rules, new root skills or separate workflow states. The old [atomic contrast cases](semantic-review-cases.md) remain unit-like *reasoning calibration*, **not** a competing end-to-end benchmark.
