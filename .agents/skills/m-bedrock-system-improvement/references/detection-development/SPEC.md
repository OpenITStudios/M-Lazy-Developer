# Detector Improvement Specification — supporting IMPROVE SYSTEM reference

## Intent
Improve reusable detector correctness, semantic coverage or proof strength from a source-identified `capability-gap` or regression. This is a supporting reference, not an active third skill.

## In scope
- adapters/parsers/analyzers;
- Platform Knowledge / Rules;
- design grounding / Behavior Contracts;
- diagnostic inference;
- proof/runtime-harness capability;
- reduced fixtures and frozen expectations.

## Out of scope
- production-map repair;
- unrelated product features;
- seed-specific hardcoding.

## Acceptance
- first missing owner is identified;
- generalized acceptance is stated before implementation;
- source-positive and negative/ambiguous acceptance is defined; executable fixtures are deferred until the authorized integration boundary when tests are postponed;
- false-positive boundary is represented where material;
- optional frozen BENCHMARK is separately scoped inside IMPROVE SYSTEM, not another work lane.

## Discovery-specific acceptance

When improving gameplay Discovery, require a grounded positive case and a distinct negative or ambiguous case for the affected semantic claim. Follow the existing evidence path from selected-artifact source through the affected analyzer, semantic/intent/world model, scenario or challenger, and closure/admission consumer as applicable. A fix is not accepted merely because a parser emits more findings.

A material `UNKNOWN` must retain its exact unresolved question and the relevant available evidence/search route attempted, or name the inaccessible source/capability that stopped investigation. Do not claim search exhaustion when it was not performed. Conversely, do not leave a claim UNKNOWN when bounded available evidence already proves it.

Treat source indexing, gameplay semantics, relationships, and proof as distinct concerns. Never use Discovery `COMPLETE`, lexical resemblance, matching paths, or contract `sourceRefs` alone as proof of full gameplay understanding or runtime isolation. Preserve unsupported/conflicted evidence without fabricating authority.

## Quality objective
Optimize detector quality, not raw finding count. Use [Detector Quality Metrics](../../../../references/detector-quality-metrics.md) for precision, recall, proof strength and ChatGPT-first investigation cost. Code-level runtime cost is relevant only within the specific authorized execution boundary defined there.
