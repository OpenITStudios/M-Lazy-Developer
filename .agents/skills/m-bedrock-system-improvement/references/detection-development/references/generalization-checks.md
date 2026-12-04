# Generalization Checks

Before accepting Detection Development:

- no production-map name in reusable logic;
- no hidden UUID/coordinate/scoreboard/entity special case;
- no expected count copied from one map unless supplied as typed input;
- no regex that encodes one minified/bundled sample without semantic justification;
- reduced fixture demonstrates the failure independently of the seed map;
- false-positive boundary is represented, not only the happy failure case;
- version/edition applicability is explicit when material;
- unknown remains unknown rather than defaulting to defect;
- benchmark expectation is frozen before reading the new output.

If generalization cannot be demonstrated, the change remains an experiment, not production detection capability.

## Discriminating oracle check

Use only when improving a material detector/proof decision or interpreting an apparently successful mutation campaign. A test oracle is the independently justified condition that distinguishes correct from incorrect behavior. A changed output alone is not such a condition.

- Freeze the intended claim, exact owner/consumer, clean synthetic or separately authorized reduced fixture, and expected disposition independently of candidate output. Use the authored contract or approved expectation; never generate truth from the detector being evaluated.
- Select the smallest discriminating contrast: a valid baseline, one meaningful fault (e.g. omitted generation guard, duplicate commit, foreign arena/receipt), and a behavior-preserving contrast when needed to distinguish a false positive. Use existing `engine/packages/reliability-search/` mutation, invariant, minimization and metamorphic owners. Do not mutate an original selected map, frozen expectations, or production source just to create a fault.
- Check the same intended claim at the existing consumer boundary. A detector must reject the faulty variant for the intended reason and leave the valid/irrelevant case unreported. An error, unrelated diagnostic, pre-existing fault, changed JSON or increased finding count is not a successful detection of that claim. Treat equivalent, nonactivated, invalid and unobservable variants separately from a demonstrated missed defect. Do not change existing mutation report enums or score semantics merely to label the distinction.
- For lifecycle or interleaving defects, identify the material transition where the invariant must hold. A final state that recovers does not exclude an earlier forbidden effect; conversely a permitted transient state before a documented commit boundary is not a defect. Author the smallest relevant check at that boundary, not after every arbitrary operation.
- Prefer a small changed-owner contrast over a whole-repository mutation campaign. Author a regression in an existing relevant suite only when it would distinguish the demonstrated gap. Under the current execution hold, record the expectation and review the source only; never claim a killed mutant, improved detector score, or executed test without a matching execution receipt. Keep baseline/candidate measurement under the existing BENCHMARK and evidence-contrast rules.

**Source-review boundary:** `engine/packages/reliability-search/src/mutation/mutation-runner.ts` uses existing invariants at completed model actions by default. The explicit `invariantOrStateDiffDetector` still permits canonical terminal-state divergence as differential search feedback, not independent detection proof. An invalid/unactivated case cannot qualify adversarial promotion. Check the actual detector and consumer before treating any score as detection quality; historical differential results are not comparable to the invariant-only default. This guidance does not automatically schedule a campaign.
