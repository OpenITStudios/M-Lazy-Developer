# Reliability Search

High-end bug-discovery search layer for M-Bedrock-Dev.

This package owns search strategy, not Minecraft semantics.

## Internal hierarchy

```text
src/
├── core/          shared search-layer types
├── search/        bounded exploration, schedules, state/session domains, search budgets
├── invariant/     mining, diversity, challenge, falsification, promotion and revalidation
├── mutation/      mutation operators, campaigns and effectiveness measurement
├── minimization/  graph/source/timing/counterexample reduction
├── coverage/      semantic/runtime coverage and known-limit projection
├── corpus/        retained semantic/runtime corpus and cross-map behavioral patterns
├── history/       search/campaign history analysis and persistence
├── blindspot/     blindspot aggregation and follow-up task derivation
├── robustness/    metamorphic and parser-robustness campaigns
└── index.ts       sole cross-owner public entrypoint
```

Tests mirror the same hierarchy under `test/`.

These folders are internal navigation groups, not separate semantic owners.

## Core engines

- semantic coverage-guided corpus search;
- bounded state exploration;
- concurrency schedule exploration;
- explicit happens-before constraints;
- hidden engine dependency surfaces;
- deterministic failure minimization;
- invariant mining and adversarial falsification.

## Concurrency rule

Declared read/write disjointness is not enough to prove independence.

The search engine may also use:

- explicit happens-before edges;
- causal/generation/event ordering;
- hidden engine surfaces such as event ordering, callback ordering, chunk residency, and network input ordering.

A cyclic happens-before graph is invalid. The bounded explorer reduces a branch only when an enabled operation commutes with every remaining operation, including blocked ones. Pairwise disjointness alone cannot eliminate alternatives separated by a third dependent event. Mixed schedules may retain redundant representatives; budget exhaustion remains explicit, and coverage is not gameplay proof.

## Invariant promotion rule

Passive support is never sufficient for invariant promotion.

```text
mined support
→ diversity checks
→ historical contradiction challenge
→ relevant adversarial mutation campaign
→ falsification receipt
→ promotion draft
```

A supported candidate with no relevant adversarial mutation attempt receives an `insufficient` falsification receipt.

A surviving relevant mutation or historical contradiction fails the receipt.

Only a `passed` receipt may authorize an invariant promotion draft.

## Principles

- deterministic/replayable search before random stress;
- keep only inputs that add semantic coverage;
- explicit search budgets;
- canonical state/trace identities;
- never treat coverage as proof of safety;
- never treat absence of counterexamples as invariant proof;
- minimize every reproducible failure before promoting it to the regression corpus.

## Bounded session exploration

State invariants are evaluated once per visited state that is dequeued. The optional action-specific oracle evaluates every already-applied edge, even if the result is a no-op, has been visited, or cannot be enqueued under the state budget. It reuses the Reliability session action contracts rather than scanning the destination state repeatedly. A failing edge retains its actual action trace; its destination need not have been admitted to the visited set. The existing depth/state expansion limits remain unchanged; early stop on an edge failure marks the search truncated. These are synthetic-model checks, not selected-map gameplay evidence.

## Session mutation oracle

The default session mutation campaign uses Reliability's shared state and action-specific model invariants at completed action boundaries, including skipped start, scoped reset and cross-arena cutscene ownership. A transient violation remains visible even if later recovery restores the final state. A case with a baseline invariant violation or no semantic activation cannot earn a kill; if no valid activated case exists, the result is `invalid`, excluded from scores and adversarial promotion attempts. A changed state with no witnessed invariant violation remains `survived` and exposes a possible oracle gap, not a proven map bug.

`invariantOrStateDiffDetector` remains available only as an explicit differential search oracle; canonical state divergence is search feedback. Older differential scores are not directly comparable to default invariant-only scores. Neither score proves production detector accuracy or Minecraft gameplay. Existing historical campaign records are not rewritten.

## Metamorphic testing

Metamorphic campaigns compare a baseline with caller-declared semantic-preserving variants.
Useful relations may include identifier rename when identity is non-semantic, formatting/minification changes, translated arena coordinates with equivalent relative topology, or independent declaration ordering.
The reliability layer never invents the equivalence relation; the semantic owner supplies it.

## Parser robustness

Deterministic malformed/edge-shape text cases exercise parser safety separately from gameplay mutation testing.
Robustness results measure parser behavior only. Harness errors are Detection Development evidence, not map defects.

## Cross-map behavioral pattern library

Reviewed map evidence may be aggregated into reusable behavioral patterns, implementation variants, and failure signatures.

Promotion is cross-map and conservative: a pattern remains a candidate until it has support from multiple distinct maps and no reviewed rejection.
Map IDs are provenance only; production detection logic must rediscover the pattern from artifact evidence rather than match map names.
