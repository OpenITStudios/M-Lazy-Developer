# Detection Benchmark Science

## A/B requirement

For material Detection Development, compare:
- baseline capability / prior skill revision;
- candidate capability / new skill revision.

Use the same frozen cases and evidence availability.

## Blind comparison

When qualitative judging is required, label outputs only A/B. The evaluator must not know which is newer.

Judge in this order:
1. semantic correctness;
2. false-positive safety;
3. missed defects;
4. proof/evidence integrity;
5. unnecessary escalation/cost;
6. clarity of unresolved residue.

## Repeated runs

Agent-driven evaluations are stochastic. One run is evidence, not a benchmark.

For material routing/procedure changes prefer multiple runs and report:
- mean;
- standard deviation;
- min/max;
- number of runs.

Do not hide variance by reporting only the best run.

## Acceptance

An improvement should normally avoid material regression in:
- precision;
- recall;
- proof strength;
- evidence-tier cost;
- ChatGPT operator investigation cost, as defined by [Detector Quality Metrics](../../../../../references/detector-quality-metrics.md).

Compare frozen claim IDs individually as well as aggregate counts. Losing a previously correct supported, rejected or UNKNOWN claim is a regression even if other claims improve; it blocks candidate and cost promotion. Tradeoffs require explicit justification. Keep direct ChatGPT source-review observations separate from executable canonical benchmark receipts; neither substitutes for the other. Do not treat hardware-resource measurements as ordinary operator acceptance or infer token/time savings from source changes.
