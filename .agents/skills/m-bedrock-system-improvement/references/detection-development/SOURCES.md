# Sources

Methodology sources:
- detection gap taxonomy: references/detection-gap-classification.md
- generalization checks: references/generalization-checks.md
- detector metrics: .agents/references/detector-quality-metrics.md
- evidence tiers: .agents/references/evidence-cost-ladder.md
- skill routing: docs/system/skill-routing.md

## Discriminating oracle method references

- Barr, Harman, McMinn, Shahbaz & Yoo (2015), [The Oracle Problem in Software Testing: A Survey](https://discovery.ucl.ac.uk/id/eprint/1471263/), IEEE TSE, DOI `10.1109/TSE.2014.2372785`: independently justified expected behavior and oracle limitations.
- Petrovic, Fraser, Ivankovic & Just (2021), [Practical Mutation Testing at Scale: A view from Google](https://research.google/pubs/practical-mutation-testing-at-scale-a-view-from-google/): targeted changed-code mutants and relevance filtering, not exhaustive mutation by default.
- Stryker Mutator, [Mutant states and metrics](https://stryker-mutator.io/docs/mutation-testing-elements/mutant-states-and-metrics/), reviewed 2026-12-04: actual mutation outcomes versus pending/invalid execution. This repository retains its own report contract.
- Hypothesis, [Stateful tests — invariants](https://hypothesis.readthedocs.io/en/latest/stateful.html), reviewed 2026-12-04: action sequences and invariant checks at relevant states.

Adapted reasoning only: no imported code, dependency, installed external Skill, execution permission, or Minecraft runtime claim.

External or Minecraft facts used during development require their own source provenance under Platform Knowledge/Rules.
