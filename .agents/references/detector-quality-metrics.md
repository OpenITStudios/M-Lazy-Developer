# Detector Quality Metrics

Detection Development and Detection Benchmark evaluate quality, not raw finding count.

Minimum confusion-matrix metrics:

- TP — expected defect correctly detected;
- TN — expected non-defect correctly left unreported;
- FP — non-defect incorrectly reported;
- FN — expected defect missed;
- Unknown — unresolved cases tracked separately instead of being forced into pass/fail;
- Precision = TP / (TP + FP);
- Recall = TP / (TP + FN);
- Specificity = TN / (TN + FP);
- False-positive rate = FP / (FP + TN).

## ChatGPT operator efficiency

Apply the [local project policy](../../.agent-standard/project-policy.md) and shared [evaluation contract](../../.agent-standard/core/evaluation-and-improvement.md). Quality and proof are mandatory; efficiency is the cost of reaching the same supported decision, not the number of findings or a hardware score.

Record when material and observable:

- proof-strength delta and minimum evidence tier before/after;
- source-backed deciding-check position, unnecessary retrieval/tool calls, repeated source/Knowledge reads, investigation loops and human corrections;
- relevant context size, omitted-but-accounted source obligations, and actual token/time/cost delta only with comparable observed measurements;
- new ambiguity introduced and severity/disposition drift.

For direct ChatGPT source review, evaluate the operator path separately from canonical engine execution. Source bytes, tool-call counts and eliminated code-level scans are secondary proxies, not measured token savings or behavioral accuracy. Record unavailable measurements as UNMEASURED. CPU/RAM or other runtime resource measurements apply only to a specific, authorized, relevant executable-tool constraint; they are not normal ChatGPT workflow acceptance criteria. Do not infer user-device usage or platform telemetry, schedule a PC/native benchmark, weaken evidence, or reopen a hold to obtain these metrics.

Quality rules:

- higher recall does not justify a material precision or specificity collapse;
- unresolved/runtime-only cases do not count as defects unless their proof ceiling is met;
- acceptance cases must be scored from frozen expectations;
- known-good cases are first-class evidence, not optional examples;
- aggregate metrics must not hide a severe domain-specific regression.

A detector change is evaluated against the previous baseline and frozen corpus. Do not invent a universal pass threshold before enough real-map evidence exists.


## Conservation metrics

For full-map audits, also record:

- material candidates discovered;
- candidates with explicit final disposition;
- silently lost candidates;
- PROVEN findings projected;
- NEED_VALIDATION findings projected;
- explicit rejected/superseded/excluded candidates.

`silent finding loss` is a quality failure independent of precision/recall. Approval or report filtering must not reduce the disposition denominator.

Track delivery-state coverage for applicable gameplay dependencies:

```text
declared / materialized / active / owned / simulated / completed-or-released
```

A detector does not receive coverage credit for a later delivery state merely because an earlier configuration state was observed.
