import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const readinessGate = fileURLToPath(new URL("./check-case-ready.mjs", import.meta.url));

const scorer = fileURLToPath(new URL("./score-benchmark.mjs", import.meta.url));
const blindCompare = fileURLToPath(new URL("./blind-compare.mjs", import.meta.url));
const freezer = fileURLToPath(new URL("./freeze-observed-map-audit.mjs", import.meta.url));
const expectationValidator = fileURLToPath(
  new URL("./validate-expectation.mjs", import.meta.url),
);
const SHA = "a".repeat(64);

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "m-bedrock-scored-claims-"));
  const paths = {
    expectation: join(root, "expectation.json"),
    frozen: join(root, "frozen.json"),
    result: join(root, "result.json"),
  };
  const expectation = {
    schemaVersion: 1, id: "claim-oracle", lane: "calibration",
    artifact: { label: "Source-scoped generic map", sha256: SHA },
    target: { edition: "bedrock", minecraftVersion: "1.26.0" },
    expected: { claims: [
      { id: "positive", subject: "Authored state relationship",
        expectedClass: "supported", sourceRefs: ["scripts/main.js:12"],
        proofCeiling: "STATIC VERIFIED" },
      { id: "negative", subject: "Disallowed gameplay identity inference",
        expectedClass: "rejected", sourceRefs: ["scripts/main.js:21"],
        proofCeiling: "STATIC VERIFIED" },
      { id: "unresolved", subject: "Concurrency outcome needs runtime",
        expectedClass: "unknown", sourceRefs: ["scripts/main.js:30"],
        proofCeiling: "LIVE GAME VERIFIED" },
    ] },
    provenance: { frozenBeforeRun: true, source: "independent source review",
      approvedAt: "2026-10-01T10:00:00Z" },
  };
  const frozen = {
    schemaVersion: 1, kind: "selected-map-audit-observed-output",
    artifact: { label: "Source-scoped generic map", sha256: SHA },
    execution: {
      frozenAt: "2026-10-02T10:00:00Z",
      gitCommit: "0".repeat(40),
      gitCommitRole: "FREEZE_ENVIRONMENT_ONLY_NOT_AUDIT_EXECUTION_PROOF",
      artifactBinding: "EXACT_SELECTED_ARTIFACT_SHA256_MATCH",
    },
    observed: {
      schemaVersion: 2, artifactId: "selected:map",
      artifactFingerprint: SHA,
      auditRevision: "a".repeat(64),
      auditTarget: {
        edition: "bedrock", minecraftVersion: "1.26.0",
        source: "selected-audit-runtime-target-not-live-observation",
      },
      evidenceScope: { mode: "selected-map-version-only",
        selectedArtifact: "Source-scoped map", archiveSourcesUsed: false },
      gameplayFlowBasis: "AUDIT_CHECKLIST_NOT_OBSERVED_GAMEPLAY",
      control: { status: "BLOCKED" },
      gameplayStructure: {
        features: [{ id: "feature:one",
          sourceEvidenceIds: ["src:verified-state"] }],
        sourceFlowCandidates: [{
          sourceSteps: [
            { id: "src:verified-state", kind: "state",
              executionRegionId: "function:join",
              source: { artifactId: "selected:map",
                relativePath: "scripts/main.js",
                range: { lineStart: 12, lineEnd: 12,
                  columnStart: 1, columnEnd: 24 } } },
            { id: "src:negative-control", kind: "state",
              executionRegionId: "function:join",
              source: { artifactId: "selected:map",
                relativePath: "scripts/main.js",
                range: { lineStart: 21, lineEnd: 21,
                  columnStart: 1, columnEnd: 24 } } },
            { id: "src:unrelated", kind: "state",
              executionRegionId: "function:other",
              source: { artifactId: "selected:map",
                relativePath: "scripts/other.js",
                range: { lineStart: 88, lineEnd: 88,
                  columnStart: 1, columnEnd: 25 } } },
          ],
        }],
      },
      bugs: [], designMismatches: [],
    },
  };
  const result = {
    schemaVersion: 1, expectationId: "claim-oracle",
    resultClass: "pass", evaluationScope: "full-map-claim-review",
    metrics: { tp: 1, tn: 1, fp: 0, fn: 0, unknown: 1 },
    fullMapReview: {
      frozenObservationFile: paths.frozen,
      frozenExpectationFile: paths.expectation,
      reviewedBy: "Independent reviewer fixture",
      reviewedAt: "2026-10-03T10:00:00Z",
      decisions: [
        { claimId: "positive", observedClass: "supported",
          reason: "Exact authored state link is present in source evidence.",
          observedEvidenceIds: ["src:verified-state"] },
        { claimId: "negative", observedClass: "rejected",
          reason: "Selected source contradicts the claimed false scope relation.",
          observedEvidenceIds: ["src:negative-control"] },
        { claimId: "unresolved", observedClass: "unknown",
          reason: "Configured source does not establish real client concurrency.",
          observedEvidenceIds: [] },
      ],
    },
  };
  const save = () => {
    writeFileSync(paths.expectation, JSON.stringify(expectation));
    writeFileSync(paths.frozen, JSON.stringify(frozen));
    writeFileSync(paths.result, JSON.stringify(result));
  };
  const run = () => {
    save();
    return spawnSync(process.execPath, [scorer, paths.result],
      { encoding: "utf8" });
  };
  return { expectation, frozen, result, paths, save, run,
    cleanup: () => rmSync(root, { recursive: true, force: true }) };
}


/** Baseline and candidate are distinct frozen source observations of the
 * SAME independently frozen claim set. This tests evaluation/selection only,
 * not live Minecraft, actual agent rollout or evaluator independence.
 */
function outcomePair(caseId, artifactSha) {
  const baseline = fixture();
  const candidate = fixture();
  for (const f of [baseline, candidate]) {
    f.expectation.id = caseId;
    f.expectation.artifact.sha256 = artifactSha;
    f.frozen.artifact.sha256 = artifactSha;
    f.frozen.observed.artifactFingerprint = artifactSha;
    f.result.expectationId = caseId;
  }
  baseline.frozen.observed.gameplayStructure.sourceFlowCandidates[0]
    .sourceSteps = baseline.frozen.observed.gameplayStructure
      .sourceFlowCandidates[0].sourceSteps.filter(
        site => site.id !== "src:verified-state");
  baseline.result.fullMapReview.decisions[0].observedClass = "unknown";
  baseline.result.fullMapReview.decisions[0].observedEvidenceIds = [];
  baseline.result.fullMapReview.decisions[0].reason =
    "The baseline did not expose the expected selected-source operation.";
  baseline.result.metrics.tp = 0;
  baseline.result.metrics.fn = 1;
  baseline.result.metrics.unknown = 2;
  baseline.result.resultClass = "false-negative";
  return { baseline, candidate };
}
function withComparisonManifest(pairs, evaluate, mutateBeforeSave, efficiencyReview) {
  const root = mkdtempSync(join(tmpdir(), "m-bedrock-paired-source-review-"));
  try {
    // Test-only synthetic receipts do not attest a real audit execution.
    // The real freeze path verifies CLI receipt bytes and their output SHA.
    for (const p of pairs) {
      for (const [f, sourceCommit] of [
        [p.baseline, "1".repeat(40)],
        [p.candidate, "2".repeat(40)],
      ]) {
        f.frozen.execution.gitCommit = sourceCommit;
        const rawAudit = JSON.stringify(f.frozen.observed, null, 2) + "\n";
        f.frozen.execution.canonicalAuditReceipt = {
          policy: "selected-map-canonical-audit-execution-receipt",
          sourceCommit,
          selectedArtifactSha256: f.frozen.artifact.sha256,
          artifactId: f.frozen.observed.artifactId,
          auditRevision: "a".repeat(64),
          outputSha256: createHash("sha256").update(rawAudit).digest("hex"),
          auditStatus: f.frozen.observed.control.status,
          exitCode: f.frozen.observed.control.status === "BLOCKED" ? 2 : 0,
          receiptSha256: createHash("sha256")
            .update("TEST-ONLY:" + sourceCommit).digest("hex"),
          proofBoundary:
            "BOUND_CLI_RECEIPT_BYTES_NOT_INDEPENDENT_AUDIT_EXECUTOR_ATTESTATION",
        };
      }
    }
    mutateBeforeSave?.(pairs);
    const payload = {
      schemaVersion: 1,
      policy: "selected-map-frozen-outcome-comparison",
      baselineSourceCommit: "1".repeat(40),
      candidateSourceCommit: "2".repeat(40),
      ...(efficiencyReview === undefined ? {} : { efficiencyReview }),
      pairs: pairs.map((p) => {
        p.baseline.save(); p.candidate.save();
        return {
          id: p.baseline.expectation.id,
          baselineResultFile: p.baseline.paths.result,
          candidateResultFile: p.candidate.paths.result,
        };
      }),
    };
    const path = join(root, "comparison.json");
    writeFileSync(path, JSON.stringify(payload));
    return evaluate(path);
  } finally {
    rmSync(root, { recursive: true, force: true });
    for (const p of pairs) { p.baseline.cleanup(); p.candidate.cleanup(); }
  }
}
function runComparison(pairs, mutateBeforeSave, efficiencyReview) {
  return withComparisonManifest(pairs, path =>
    spawnSync(process.execPath, [scorer, "--compare", path],
      { encoding: "utf8" }), mutateBeforeSave, efficiencyReview);
}


function syntheticAuditCost(auditMs, taskBytes, findingMs, revision = "a".repeat(64)) {
  return {
    policy: "selected-map-same-invocation-cost-v1",
    scope: "INITIAL_CANONICAL_AUDIT_NOT_MINECRAFT_RUNTIME",
    initialAuditRevision: revision,
    auditCallElapsedMs: auditMs,
    inspectionReadyElapsedMs: auditMs * 0.35,
    scopedFindingProjectionElapsedMs: auditMs * 0.7,
    reportReadyElapsedMs: auditMs * 0.95,
    auditControlElapsedMs: auditMs * 0.1,
    modelTaskGenerationElapsedMs: auditMs * 0.1,
    reportProjectionElapsedMs: auditMs * 0.05,
    modelTaskCount: 2,
    generatedModelTaskPacketBytes: taskBytes,
    firstScopedFindingAvailableElapsedMs: findingMs,
    firstNextDecisionAvailableElapsedMs: auditMs * 0.8,
  };
}

// Equal source semantics and equal frozen reviews allow a cost-only contrast;
// this must not be counted as improved defect detection.
function matchProofAndRecordCost(pairs, speedup = true) {
  for (const [index, pair] of pairs.entries()) {
    pair.baseline.frozen.observed =
      JSON.parse(JSON.stringify(pair.candidate.frozen.observed));
    // The synthetic CLI receipt must reflect the mutated exact report bytes.
    pair.baseline.frozen.execution.canonicalAuditReceipt.outputSha256 =
      createHash("sha256").update(
        JSON.stringify(pair.baseline.frozen.observed, null, 2) + "\n",
      ).digest("hex");
    pair.baseline.result.fullMapReview.decisions =
      JSON.parse(JSON.stringify(pair.candidate.result.fullMapReview.decisions));
    pair.baseline.result.metrics = {...pair.candidate.result.metrics};
    pair.baseline.result.resultClass = pair.candidate.result.resultClass;
    const baseMs = index === 0 ? 120 : 200;
    const nextMs = speedup ? (index === 0 ? 80 : 140) : baseMs;
    pair.baseline.frozen.execution.canonicalAuditReceipt.costObservation =
      syntheticAuditCost(baseMs, 600, baseMs * 0.7);
    pair.candidate.frozen.execution.canonicalAuditReceipt.costObservation =
      syntheticAuditCost(nextMs, 550, nextMs * 0.7);
  }
}

test("bound audit cost compares identical quality without declaring a defect-detection gain", () => {
  const a = outcomePair("cost-case-a", "8".repeat(64));
  const b = outcomePair("cost-case-b", "9".repeat(64));
  const done = runComparison([a, b], pairs => matchProofAndRecordCost(pairs),
    {maximumMeanAuditCallRatio: 0.8});
  assert.equal(done.status, 0, done.stderr);
  const scored = JSON.parse(done.stdout);
  assert.equal(scored.improved, 0);
  assert.equal(scored.recommendation, "KEEP_BASELINE");
  assert.equal(scored.costReview.disposition, "REDUCED_COST_REVIEWABLE_NOT_ADOPTED");
  assert.equal(scored.costReview.measuredPairCount, 2);
  assert.equal(scored.costReview.meanBaselineAuditCallMs, 160);
  assert.equal(scored.costReview.meanCandidateAuditCallMs, 110);
  assert.equal(scored.costReview.sampleP95BaselineAuditCallMs, 200);
  assert.equal(scored.costReview.sampleP95CandidateAuditCallMs, 140);
  assert.equal(scored.costReview.pairedFirstScopedFindingCount, 2);
  assert.equal(scored.comparisons[0].sourceObservationChanged, false);
  assert.equal(scored.comparisons[0].decision, "NO_DEMONSTRATED_IMPROVEMENT");
  assert.ok(scored.costReview.unavailable.includes(
    "CHATGPT_TOOL_CALL_COUNT_NOT_IN_CANONICAL_CLI"));
});

test("missing cost and malformed cost timeline never earn efficiency review", () => {
  const target = {maximumMeanAuditCallRatio: 0.8};
  const pairs = () => [
    outcomePair("cost-negative-a", "d".repeat(64)),
    outcomePair("cost-negative-b", "e".repeat(64)),
  ];
  const missing = runComparison(pairs(), pairList => {
    matchProofAndRecordCost(pairList);
    delete pairList[1].baseline.frozen.execution.canonicalAuditReceipt.costObservation;
  }, target);
  assert.equal(missing.status, 0, missing.stderr);
  assert.equal(JSON.parse(missing.stdout).costReview.disposition,
    "INSUFFICIENT_COST_OR_QUALITY_EVIDENCE");

  const forged = runComparison(pairs(), pairList => {
    matchProofAndRecordCost(pairList);
    pairList[0].candidate.frozen.execution.canonicalAuditReceipt
      .costObservation.firstScopedFindingAvailableElapsedMs = 9999;
  }, target);
  assert.notEqual(forged.status, 0);
  assert.match(forged.stderr, /Invalid bound canonical audit cost observation/);

  const regraded = runComparison(pairs(), pairList => {
    matchProofAndRecordCost(pairList);
    pairList[0].baseline.result.fullMapReview.decisions[0].observedClass = "unknown";
    pairList[0].baseline.result.fullMapReview.decisions[0].observedEvidenceIds = [];
    pairList[0].baseline.result.metrics.tp = 0;
    pairList[0].baseline.result.metrics.fn = 1;
    pairList[0].baseline.result.metrics.unknown = 2;
    pairList[0].baseline.result.resultClass = "false-negative";
  }, target);
  assert.notEqual(regraded.status, 0);
  assert.match(regraded.stderr, /distinct material audit observations/);

  const invalidTarget = runComparison(pairs(), pairList =>
    matchProofAndRecordCost(pairList), {maximumMeanAuditCallRatio: 0});
  assert.notEqual(invalidTarget.status, 0);
  assert.match(invalidTarget.stderr, /predeclared mean audit-call ratio/);
});

test("flat cost is not promoted to a harness efficiency gain", () => {
  const pairs = [
    outcomePair("cost-flat-a", "2".repeat(64)),
    outcomePair("cost-flat-b", "3".repeat(64)),
  ];
  const done = runComparison(pairs, list => matchProofAndRecordCost(list, false),
    {maximumMeanAuditCallRatio: 0.8});
  assert.equal(done.status, 0, done.stderr);
  assert.equal(JSON.parse(done.stdout).costReview.disposition,
    "NO_REPLICATED_COST_REDUCTION");
});

test("frozen positive and negative controls permit only source-claim review recommendation", () => {
  const a = outcomePair("source-case-a", "b".repeat(64));
  const b = outcomePair("source-case-b", "c".repeat(64));
  const done = runComparison([a, b]);
  assert.equal(done.status, 0, done.stderr);
  const result = JSON.parse(done.stdout);
  assert.equal(result.pairCount, 2);
  assert.equal(result.baselineSourceCommit, "1".repeat(40));
  assert.equal(result.candidateSourceCommit, "2".repeat(40));
  assert.equal(result.improved, 2);
  assert.equal(result.regressed, 0);
  assert.equal(result.recommendation,
    "CANDIDATE_ELIGIBLE_FOR_INDEPENDENT_REVIEW");
  assert.equal(result.comparisons[0].positiveClaims, 1);
  assert.equal(result.comparisons[0].negativeClaims, 1);
  assert.equal(result.comparisons[0].baseline.counts.fn, 1);
  assert.equal(result.comparisons[0].candidate.counts.tp, 1);
  assert.equal(result.proofBoundary,
    "SOURCE_CLAIM_OUTCOME_COMPARISON_NOT_EXECUTOR_CAUSALITY_OR_MINECRAFT_GAMEPLAY");
});

test("a previously correct claim cannot be traded for larger aggregate gains or lower cost", () => {
  const a = outcomePair("claim-regression-a", "b".repeat(64));
  const b = outcomePair("claim-regression-b", "c".repeat(64));
  for (const f of [a.baseline, a.candidate]) {
    for (const [id, line] of [["preserved", 40], ["newly-found", 50]]) {
      f.expectation.expected.claims.push({
        id, subject: "Independent authored source operation " + id,
        expectedClass: "supported", sourceRefs: ["scripts/main.js:" + line],
        proofCeiling: "STATIC VERIFIED",
      });
      f.frozen.observed.gameplayStructure.sourceFlowCandidates[0].sourceSteps.push({
        id: "src:" + id, kind: "state", executionRegionId: "function:join",
        source: { artifactId: "selected:map", relativePath: "scripts/main.js",
          range: {lineStart: line, lineEnd: line, columnStart: 1, columnEnd: 24} },
      });
      const supported = f === a.baseline ? id === "preserved" : id === "newly-found";
      f.result.fullMapReview.decisions.push({
        claimId: id, observedClass: supported ? "supported" : "unknown",
        reason: "Independent source claim reviewed against its exact locator.",
        observedEvidenceIds: supported ? ["src:" + id] : [],
      });
    }
    f.result.metrics.tp += 1;
    f.result.metrics.fn += 1;
    f.result.metrics.unknown += 1;
    f.result.resultClass = "false-negative";
  }
  const done = runComparison([a, b], pairs => {
    for (const p of pairs) {
      p.baseline.frozen.execution.canonicalAuditReceipt.costObservation =
        syntheticAuditCost(120, 600, 84);
      p.candidate.frozen.execution.canonicalAuditReceipt.costObservation =
        syntheticAuditCost(80, 500, 56);
    }
  }, {maximumMeanAuditCallRatio: 0.8});
  assert.equal(done.status, 0, done.stderr);
  const result = JSON.parse(done.stdout);
  assert.equal(result.comparisons[0].baseline.counts.tp, 1);
  assert.equal(result.comparisons[0].candidate.counts.tp, 2);
  assert.deepEqual(result.comparisons[0].regressedClaimIds, ["preserved"]);
  assert.equal(result.comparisons[0].decision, "REGRESSION");
  assert.equal(result.recommendation, "KEEP_BASELINE");
  assert.equal(result.costReview.disposition, "QUALITY_REGRESSION_DO_NOT_OPTIMIZE");
});

test("even one new false-positive forces baseline retention", () => {
  const a = outcomePair("source-case-c", "d".repeat(64));
  const b = outcomePair("source-case-d", "e".repeat(64));
  a.candidate.result.fullMapReview.decisions[1].observedClass = "supported";
  a.candidate.result.fullMapReview.decisions[1].reason =
    "Candidate incorrectly promoted a false scoped relationship.";
  a.candidate.result.fullMapReview.decisions[1].observedEvidenceIds =
    ["src:negative-control"];
  a.candidate.result.metrics.tn = 0;
  a.candidate.result.metrics.fp = 1;
  a.candidate.result.resultClass = "false-positive";
  const done = runComparison([a, b]);
  assert.equal(done.status, 0, done.stderr);
  const result = JSON.parse(done.stdout);
  assert.equal(result.recommendation, "KEEP_BASELINE");
  assert.equal(result.regressed, 1);
  assert.equal(result.comparisons[0].decision, "REGRESSION");
});

test("same observation cannot be regraded to claim harness improvement", () => {
  const a = outcomePair("source-case-e", "f".repeat(64));
  const b = outcomePair("source-case-f", "1".repeat(64));
  a.baseline.frozen.observed =
    JSON.parse(JSON.stringify(a.candidate.frozen.observed));
  const done = runComparison([a, b]);
  assert.notEqual(done.status, 0);
  assert.match(done.stderr, /distinct frozen source observations/);
});

test("revision-only audit changes cannot count as independent source improvement", () => {
  const a = outcomePair("revision-only-a", "e".repeat(64));
  const b = outcomePair("revision-only-b", "f".repeat(64));
  const done = runComparison([a, b], pairs => {
    for (const p of pairs) {
      // Keep source evidence and all gameplay decisions byte-identical,
      // vary ONLY the canonical audit revision between the two reports.
      p.baseline.frozen.observed =
        JSON.parse(JSON.stringify(p.candidate.frozen.observed));
      p.baseline.frozen.observed.auditRevision = "d".repeat(64);
      const receipt = p.baseline.frozen.execution.canonicalAuditReceipt;
      receipt.auditRevision = "d".repeat(64);
      receipt.outputSha256 = createHash("sha256")
        .update(JSON.stringify(p.baseline.frozen.observed, null, 2) + "\n")
        .digest("hex");
    }
  });
  assert.notEqual(done.status, 0);
  assert.match(done.stderr, /distinct material audit observations/);
});

test("QA-navigation-only deltas cannot qualify reviewer regrading as a Harness2 gain", () => {
  const a = outcomePair("navigation-only-a", "7".repeat(64));
  const b = outcomePair("navigation-only-b", "8".repeat(64));
  const done = runComparison([a, b], pairs => {
    for (const p of pairs) {
      // Both source proof surfaces and every finding are identical. Only
      // non-authoritative presentation metadata is changed, while a reviewer
      // still tries to regrade the same source as a newly detected positive.
      p.baseline.frozen.observed =
        JSON.parse(JSON.stringify(p.candidate.frozen.observed));
      p.baseline.frozen.observed.qaCoverage = {
        authority: "READ_ONLY_QA_NAVIGATION_NOT_PROOF",
        profile: "UNRESOLVED_SOURCE_CANDIDATES",
        displayOnly: "baseline navigation text",
      };
      p.baseline.frozen.execution.canonicalAuditReceipt.outputSha256 =
        createHash("sha256")
          .update(JSON.stringify(p.baseline.frozen.observed, null, 2) + "\n")
          .digest("hex");
    }
  });
  assert.notEqual(done.status, 0);
  assert.match(done.stderr, /distinct material audit observations/);
});

test("changed frozen expectation cannot masquerade as paired improvement", () => {
  const a = outcomePair("source-case-g", "2".repeat(64));
  const b = outcomePair("source-case-h", "3".repeat(64));
  a.candidate.expectation.expected.claims[0].subject =
    "Altered independent claim while preserving its source refs";
  const done = runComparison([a, b]);
  assert.notEqual(done.status, 0);
  assert.match(done.stderr, /byte-identical frozen expectations/);
});

test("one case and reused artifacts cannot prove independent replication", () => {
  const a = outcomePair("source-case-i", "4".repeat(64));
  const b = outcomePair("source-case-j", "4".repeat(64));
  const done = runComparison([a, b]);
  assert.notEqual(done.status, 0);
  assert.match(done.stderr, /cannot reuse an artifact SHA-256/);
  const lone = outcomePair("source-case-k", "5".repeat(64));
  const single = runComparison([lone]);
  assert.notEqual(single.status, 0);
  assert.match(single.stderr, /2.20 complete independent pairs/);
});


test("comparison rejects mixed source commits and role swapping across artifacts", () => {
  const source = (f, commit) => {
    f.frozen.execution.gitCommit = commit;
    f.frozen.execution.canonicalAuditReceipt.sourceCommit = commit;
  };
  for (const [label, mutate] of [
    ["changed-baseline", p => source(p.baseline, "3".repeat(40))],
    ["changed-candidate", p => source(p.candidate, "4".repeat(40))],
    ["swapped-roles", p => {
      source(p.baseline, "2".repeat(40));
      source(p.candidate, "1".repeat(40));
    }],
  ]) {
    const a = outcomePair("stable-case-a", "a".repeat(64));
    const b = outcomePair("stable-case-b", "b".repeat(64));
    const done = runComparison([a, b], pairs => mutate(pairs[1]));
    assert.notEqual(done.status, 0, label);
    assert.match(done.stderr, /Cross-case source-variant mismatch/, label);
  }
});

test("comparison requires explicit distinct SHA pins in its manifest", () => {
  for (const [label, corrupt, error] of [
    ["missing-baseline", p => { delete p.baselineSourceCommit; },
      /distinct, manifest-pinned/],
    ["same-sources", p => { p.candidateSourceCommit = p.baselineSourceCommit; },
      /distinct, manifest-pinned/],
    ["invalid-source", p => { p.candidateSourceCommit = "not-a-git-sha"; },
      /distinct, manifest-pinned/],
    ["wrong-declared-candidate", p => { p.candidateSourceCommit = "3".repeat(40); },
      /Cross-case source-variant mismatch/],
  ]) {
    const a = outcomePair("pinned-case-a", "c".repeat(64));
    const b = outcomePair("pinned-case-b", "d".repeat(64));
    withComparisonManifest([a, b], manifest => {
      const payload = JSON.parse(readFileSync(manifest, "utf8"));
      corrupt(payload);
      writeFileSync(manifest, JSON.stringify(payload));
      const done = spawnSync(process.execPath, [scorer, "--compare", manifest],
        { encoding: "utf8" });
      assert.notEqual(done.status, 0, label);
      assert.match(done.stderr, error, label);
    });
  }
});

test("blinded source comparison exposes only anonymized canonical score views", () => {
  const a = outcomePair("blind-case-1", "7".repeat(64));
  const b = outcomePair("blind-case-2", "8".repeat(64));
  withComparisonManifest([a, b], manifest => {
    const privateKey = "private-isolated-review-key-2026-11-05";
    const blind = spawnSync(process.execPath,
      [blindCompare, "--blind", manifest, privateKey], { encoding: "utf8" });
    assert.equal(blind.status, 0, blind.stderr);
    const view = JSON.parse(blind.stdout);
    assert.equal(view.policy, "selected-map-blinded-source-outcome-view");
    assert.equal(view.caseCount, 2);
    assert.match(view.sessionId, /^[a-f0-9]{64}$/);
    assert.ok(!blind.stdout.includes('"baseline"'));
    assert.ok(!blind.stdout.includes('"candidate"'));
    assert.ok(!blind.stdout.includes(manifest));
    assert.ok(!blind.stdout.includes("blind-case-1"));
    assert.ok(!blind.stdout.includes("1".repeat(40)));
    assert.ok(!blind.stdout.includes("2".repeat(40)));
    const candidateSide = view.A.tp > view.B.tp ? "A" : "B";
    assert.equal(Math.max(view.A.tp, view.B.tp), 2);
    assert.equal(Math.min(view.A.tp, view.B.tp), 0);
    const unblind = (side, session=view.sessionId) => spawnSync(process.execPath,
      [blindCompare, "--reveal", manifest, privateKey, side, session],
      { encoding: "utf8" });
    const chosen = unblind(candidateSide);
    assert.equal(chosen.status, 0, chosen.stderr);
    const selection = JSON.parse(chosen.stdout);
    assert.equal(selection.revealedRole, "candidate");
    assert.equal(selection.recommendation,
      "CANDIDATE_ELIGIBLE_FOR_INDEPENDENT_REVIEW");
    assert.notEqual(selection.recommendation, "ADOPTED");
    const baseline = unblind("KEEP_BASELINE");
    assert.equal(baseline.status, 0, baseline.stderr);
    assert.equal(JSON.parse(baseline.stdout).recommendation, "KEEP_BASELINE");
    const stale = unblind(candidateSide, "f".repeat(64));
    assert.notEqual(stale.status, 0);
    assert.match(stale.stderr, /Blind session changed/);
  });
});

test("blind selection cannot override benchmark regression or insufficient evidence", () => {
  const a = outcomePair("blind-fp-1", "9".repeat(64));
  const b = outcomePair("blind-fp-2", "a".repeat(64));
  a.candidate.result.fullMapReview.decisions[1].observedClass = "supported";
  a.candidate.result.fullMapReview.decisions[1].reason =
    "Candidate incorrectly treated a negative source control as supported.";
  a.candidate.result.fullMapReview.decisions[1].observedEvidenceIds =
    ["src:negative-control"];
  a.candidate.result.metrics.tn = 0;
  a.candidate.result.metrics.fp = 1;
  a.candidate.result.resultClass = "false-positive";
  withComparisonManifest([a,b], manifest => {
    const key = "blind-retain-baseline-on-false-positive";
    const blind = spawnSync(process.execPath,
      [blindCompare, "--blind", manifest, key], { encoding:"utf8" });
    assert.equal(blind.status, 0, blind.stderr);
    const view = JSON.parse(blind.stdout);
    const higherTp = view.A.tp > view.B.tp ? "A" : "B";
    const reveal = spawnSync(process.execPath,
      [blindCompare, "--reveal", manifest, key, higherTp, view.sessionId],
      { encoding:"utf8" });
    assert.equal(reveal.status, 0, reveal.stderr);
    const chosen = JSON.parse(reveal.stdout);
    assert.equal(chosen.revealedRole, "candidate");
    assert.equal(chosen.regressions, 1);
    assert.equal(chosen.recommendation, "KEEP_BASELINE");
  });
});

test("legacy blind-compare cannot accept fabricated standalone aggregate metrics", () => {
  const root = mkdtempSync(join(tmpdir(), "m-bedrock-blind-invalid-"));
  try {
    const a = join(root,"a.json"), b = join(root,"b.json");
    writeFileSync(a, JSON.stringify({ metrics: {tp:100, fp:0, fn:0} }));
    writeFileSync(b, JSON.stringify({ metrics: {tp:0, fp:100, fn:100} }));
    const old = spawnSync(process.execPath,
      [blindCompare, a, b], {encoding:"utf8"});
    assert.notEqual(old.status,0);
    assert.match(old.stderr,/Do not pass unverified aggregate score files/);
    const bad = spawnSync(process.execPath,
      [blindCompare, "--blind", a, "a-valid-operator-key-has-long-length"],
      {encoding:"utf8"});
    assert.notEqual(bad.status,0);
  } finally { rmSync(root,{recursive:true,force:true}); }
});


test("matched source outcomes reject missing or same-source canonical CLI receipts", () => {
  const a = outcomePair("receipt-a", "6".repeat(64));
  const b = outcomePair("receipt-b", "7".repeat(64));
  const missing = runComparison([a, b], () => {
    delete a.baseline.frozen.execution.canonicalAuditReceipt;
  });
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /canonical audit invocation receipts/);
  const c = outcomePair("receipt-c", "8".repeat(64));
  const d = outcomePair("receipt-d", "9".repeat(64));
  const same = runComparison([c, d], () => {
    c.candidate.frozen.execution.gitCommit = "1".repeat(40);
    c.candidate.frozen.execution.canonicalAuditReceipt.sourceCommit =
      "1".repeat(40);
  });
  assert.notEqual(same.status, 0);
  assert.match(same.stderr, /distinct, internally bound/);
});

test("paired scorer rejects mismatched report and receipt audit revisions", () => {
  const a = outcomePair("revision-receipt-a", "6".repeat(64));
  const b = outcomePair("revision-receipt-b", "7".repeat(64));
  const done = runComparison([a, b], pairs => {
    pairs[1].candidate.frozen.execution.canonicalAuditReceipt.auditRevision =
      "f".repeat(64);
  });
  assert.notEqual(done.status, 0);
  assert.match(done.stderr, /canonical audit invocation receipts/);
});

test("freeze accepts output-bound CLI receipt without requiring a Git checkout", () => {
  const root = mkdtempSync(join(tmpdir(), "m-bedrock-receipt-freeze-"));
  try {
    const artifact = join(root, "source.mcworld");
    const report = join(root, "audit.json");
    const receiptPath = join(root, "execution-receipt.json");
    const frozenPath = join(root, "frozen.json");
    const bytes = Buffer.from("test-only-synthetic-artifact");
    writeFileSync(artifact, bytes);
    const artifactSha = createHash("sha256").update(bytes).digest("hex");
    const audit = {
      schemaVersion: 2, artifactId: "selected:synthetic-map",
      artifactFingerprint: artifactSha,
      auditRevision: "c".repeat(64),
      evidenceScope: { mode: "selected-map-version-only",
        archiveSourcesUsed: false },
      gameplayFlowBasis: "AUDIT_CHECKLIST_NOT_OBSERVED_GAMEPLAY",
      control: { status: "BLOCKED" },
      bugs: [], designMismatches: [],
    };
    const auditBytes = Buffer.from(JSON.stringify(audit) + "\n");
    writeFileSync(report, auditBytes);
    const receipt = {
      schemaVersion: 1,
      policy: "selected-map-canonical-audit-execution-receipt",
      canonicalEntrypoint: "apps/cli/src/audit.ts:runSelectedMapAudit",
      canonicalOutput: "map-audit-output-v2-json",
      sourceCommit: "b".repeat(40),
      selectedArtifactSha256: artifactSha,
      artifactId: audit.artifactId,
      auditRevision: "c".repeat(64),
      outputSha256: createHash("sha256").update(auditBytes).digest("hex"),
      canonicalReportFile: "audit.json",
      captureMode: "EXCLUSIVE_SAME_INVOCATION_SCRATCH_JSON",
      auditStatus: "BLOCKED", exitCode: 2,
      costObservation: syntheticAuditCost(120, 600, 84, audit.auditRevision),
      proofBoundary:
        "EXACT_PORTABLE_SOURCE_AND_MAP_BOUND_CLI_INVOCATION_NOT_INDEPENDENT_EXECUTOR_ATTESTATION",
    };
    writeFileSync(receiptPath, JSON.stringify(receipt) + "\n");
    const run = () => spawnSync(process.execPath,
      [freezer, artifact, report, frozenPath, receiptPath],
      { encoding: "utf8" });
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    const frozen = JSON.parse(readFileSync(frozenPath, "utf8"));
    assert.equal(frozen.execution.gitCommit, receipt.sourceCommit);
    assert.equal(frozen.execution.canonicalAuditReceipt.outputSha256,
      receipt.outputSha256);
    assert.match(frozen.execution.canonicalAuditReceipt.receiptSha256,
      /^[a-f0-9]{64}$/);
    assert.equal(frozen.execution.canonicalAuditReceipt.canonicalReportFile,
      receipt.canonicalReportFile);
    assert.deepEqual(frozen.execution.canonicalAuditReceipt.costObservation,
      receipt.costObservation);
    receipt.costObservation.auditCallElapsedMs = -1;
    writeFileSync(receiptPath, JSON.stringify(receipt) + "\n");
    const invalidCost = spawnSync(process.execPath, [
      freezer, artifact, report, join(root, "bad-cost.json"), receiptPath,
    ], { encoding: "utf8" });
    assert.notEqual(invalidCost.status, 0);
    assert.match(invalidCost.stderr, /Invalid same-invocation CLI cost counters/);
    receipt.costObservation.auditCallElapsedMs = 120;
    writeFileSync(receiptPath, JSON.stringify(receipt) + "\n");
    const originalFreeze = readFileSync(frozenPath);
    const repeated = run();
    assert.notEqual(repeated.status, 0);
    assert.match(repeated.stderr, /EEXIST/);
    assert.deepEqual(readFileSync(frozenPath), originalFreeze);
    const alternateReport = join(root, "reassembled-audit.json");
    writeFileSync(alternateReport, auditBytes);
    const swapped = spawnSync(process.execPath,
      [freezer, artifact, alternateReport, join(root, "alternate-frozen.json"), receiptPath],
      { encoding: "utf8" });
    assert.notEqual(swapped.status, 0);
    assert.match(swapped.stderr, /Captured canonical report must match/);
    const overwriteAudit = spawnSync(process.execPath,
      [freezer, artifact, report, report, receiptPath], { encoding: "utf8" });
    assert.notEqual(overwriteAudit.status, 0);
    assert.match(overwriteAudit.stderr, /Frozen output cannot overwrite/);
    assert.deepEqual(readFileSync(report), auditBytes);
    receipt.auditRevision = "d".repeat(64);
    writeFileSync(receiptPath, JSON.stringify(receipt));
    const wrongRevision = run();
    assert.notEqual(wrongRevision.status, 0);
    assert.match(wrongRevision.stderr, /Canonical CLI receipt fails/);
    receipt.auditRevision = audit.auditRevision;
    receipt.outputSha256 = "0".repeat(64);
    writeFileSync(receiptPath, JSON.stringify(receipt));
    const invalid = run();
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /Canonical CLI receipt fails/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("source-grounded full-map review scores all frozen positive/negative/unknown claims", () => {
  const f = fixture();
  try {
    const done = f.run();
    assert.equal(done.status, 0, done.stderr);
    const scored = JSON.parse(done.stdout);
    assert.equal(scored.metrics.tp, 1);
    assert.equal(scored.metrics.tn, 1);
    assert.equal(scored.metrics.fp, 0);
    assert.equal(scored.metrics.fn, 0);
    assert.equal(scored.metrics.unknown, 1);
    assert.equal(scored.fullMapProof.correctUnknown, 1);
    assert.equal(scored.fullMapProof.sourceGrounding,
      "CLAIM_LOCATOR_AND_SOURCE_STEP_MATCH_REVIEWER_SEMANTICS_NOT_AUTOMATED");
    assert.equal(scored.fullMapProof.scope,
      "FULL_MAP_SOURCE_REVIEW_NOT_RUNTIME_PROOF");
    assert.equal(scored.fullMapProof.auditCommit,
      "NOT_INDEPENDENTLY_ATTESTED_BY_FREEZE_GIT_COMMIT");
  } finally { f.cleanup(); }
});

test("multi-claim expectation validator accepts canonical independent source claims", () => {
  const f = fixture();
  try {
    f.save();
    const checked = spawnSync(process.execPath,
      [expectationValidator, f.paths.expectation],
      { encoding: "utf8" });
    assert.equal(checked.status, 0, checked.stderr);
    assert.match(checked.stdout, /expectation-valid/);
  } finally { f.cleanup(); }
});

test("full-map review refuses raw scores, wrong SHA, target, claim count and forged evidence", () => {
  const scenarios = [
    ["missing review", f => { delete f.result.fullMapReview; }],
    ["other archive SHA", f => { f.frozen.artifact.sha256 = "b".repeat(64); }],
    ["unverified freezer role", f => { delete f.frozen.execution.gitCommitRole; }],
    ["missing canonical report control", f => { delete f.frozen.observed.control; }],
    ["different configured Minecraft version", f => {
      f.frozen.observed.auditTarget.minecraftVersion = "1.25.0";
    }],
    ["incorrect historical chronology", f => {
      f.expectation.provenance.approvedAt = "2026-10-05T10:00:00Z";
    }],
    ["unreviewed frozen claim", f => { f.result.fullMapReview.decisions.pop(); }],
    ["unresolved evidence ID", f => {
      f.result.fullMapReview.decisions[0].observedEvidenceIds = ["src:invented"];
    }],
    ["unrelated existing source evidence", f => {
      f.result.fullMapReview.decisions[0].observedEvidenceIds = ["src:unrelated"];
    }],
    ["negative decision without source counter-evidence", f => {
      f.result.fullMapReview.decisions[1].observedEvidenceIds = [];
    }],
    ["negative decision borrowing the positive claim source", f => {
      f.result.fullMapReview.decisions[1].observedEvidenceIds = ["src:verified-state"];
    }],
    ["current-artifact mismatch in source step", f => {
      f.frozen.observed.gameplayStructure.sourceFlowCandidates[0]
        .sourceSteps[0].source.artifactId = "historical:map";
    }],
    ["duplicate evidence ID with conflicting source sites", f => {
      f.frozen.observed.gameplayStructure.sourceFlowCandidates[0]
        .sourceSteps[2].id = "src:verified-state";
    }],
    ["fabricated aggregate counts", f => { f.result.metrics.tp = 2; }],
    ["mismatched pass classification", f => {
      f.result.fullMapReview.decisions[1].observedClass = "supported";
      f.result.fullMapReview.decisions[1].observedEvidenceIds =
        ["src:verified-state"];
    }],
  ];
  for (const [label, sabotage] of scenarios) {
    const f = fixture();
    try {
      sabotage(f);
      const done = f.run();
      assert.notEqual(done.status, 0, label);
    } finally { f.cleanup(); }
  }
});

test("repeat of the SAME source step across entry flows does not become an ambiguity", () => {
  const f = fixture();
  try {
    const original = f.frozen.observed.gameplayStructure.sourceFlowCandidates[0]
      .sourceSteps[0];
    f.frozen.observed.gameplayStructure.sourceFlowCandidates.push({
      sourceSteps: [{ ...original, source: { ...original.source } }],
    });
    const done = f.run();
    assert.equal(done.status, 0, done.stderr);
    assert.equal(JSON.parse(done.stdout).metrics.tp, 1);
  } finally { f.cleanup(); }
});

test("minified same-line source operations require an unambiguous column-level oracle", () => {
  const f = fixture();
  try {
    const steps = f.frozen.observed.gameplayStructure
      .sourceFlowCandidates[0].sourceSteps;
    steps.push({
      id: "src:other-same-line", kind: "state",
      executionRegionId: "function:other",
      source: {
        artifactId: "selected:map",
        relativePath: "scripts/main.js",
        range: { lineStart: 12, lineEnd: 12,
          columnStart: 80, columnEnd: 100 },
      },
    });
    // The frozen claim only references line 12, which now contains two
    // distinct candidate operations. Choosing either ID must not count TP.
    assert.notEqual(f.run().status, 0);
    f.result.fullMapReview.decisions[0].observedEvidenceIds =
      ["src:other-same-line"];
    assert.notEqual(f.run().status, 0);

    // A narrow, independently approved column locator can distinguish them.
    f.expectation.expected.claims[0].sourceRefs = ["scripts/main.js:12:5"];
    assert.notEqual(f.run().status, 0); // Still citing unrelated operation.
    f.result.fullMapReview.decisions[0].observedEvidenceIds =
      ["src:verified-state"];
    const narrow = f.run();
    assert.equal(narrow.status, 0, narrow.stderr);
    assert.equal(JSON.parse(narrow.stdout).metrics.tp, 1);

    // Explicit line+column ranges use the same inclusive source-site check.
    f.expectation.expected.claims[0].sourceRefs =
      ["scripts/main.js:12:1-12:20"];
    assert.equal(f.run().status, 0);

    // This tests source-location admission only, NOT whether the reviewed
    // gameplay claim actually follows from the cited operation.
    f.expectation.expected.claims[0].sourceRefs = ["scripts/main.js:12:85"];
    assert.notEqual(f.run().status, 0);
  } finally {
    f.cleanup();
  }
});

test("negative counter-evidence is also ambiguous if different steps share a line", () => {
  const f = fixture();
  try {
    f.frozen.observed.gameplayStructure
      .sourceFlowCandidates[0].sourceSteps.push({
        id: "src:other-negative-same-line", kind: "state",
        executionRegionId: "function:other",
        source: {
          artifactId: "selected:map",
          relativePath: "scripts/main.js",
          range: { lineStart: 21, lineEnd: 21,
            columnStart: 60, columnEnd: 90 },
        },
      });
    assert.notEqual(f.run().status, 0);
    f.expectation.expected.claims[1].sourceRefs = ["scripts/main.js:21:5"];
    const narrow = f.run();
    assert.equal(narrow.status, 0, narrow.stderr);
    assert.equal(JSON.parse(narrow.stdout).metrics.tn, 1);
  } finally {
    f.cleanup();
  }
});

test("blind acceptance cannot be inferred from source receipt or reviewer presence", () => {
  const f = fixture();
  try {
    f.expectation.lane = "acceptance";
    const denied = f.run();
    assert.notEqual(denied.status, 0);
    f.result.fullMapReview.blindDeclared = true;
    f.result.fullMapReview.outputFrozenBeforeReveal = true;
    const selfDeclared = f.run();
    assert.equal(selfDeclared.status, 0, selfDeclared.stderr);
    const proof = JSON.parse(selfDeclared.stdout).fullMapProof;
    assert.equal(proof.blindIndependence,
      "REVIEWER_DECLARED_NOT_INDEPENDENTLY_ATTESTED");
  } finally { f.cleanup(); }
});

test("legacy reduced-fixture metric normalization is unchanged", () => {
  const root = mkdtempSync(join(tmpdir(), "m-bedrock-old-benchmark-"));
  try {
    const file = join(root, "legacy.json");
    writeFileSync(file, JSON.stringify({
      schemaVersion: 1, expectationId: "legacy-source",
      resultClass: "pass",
      metrics: { tp: 2, tn: 1, fp: 0, fn: 0, unknown: 0 },
    }));
    const done = spawnSync(process.execPath, [scorer, file],
      { encoding: "utf8" });
    assert.equal(done.status, 0, done.stderr);
    const scored = JSON.parse(done.stdout);
    assert.equal(scored.metrics.precision, 1);
    assert.equal(scored.metrics.recall, 1);
    assert.equal(scored.fullMapProof, undefined);
    assert.equal(scored.benchmarkEvidenceBoundary,
      "AGGREGATE_INPUT_ONLY_NOT_CURRENT_FULL_MAP_EVIDENCE");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("reduced-fixture readiness accepts real bytes and rejects self-consistent forged metadata", () => {
  // Existing acceptance corpus remains evaluable without touching its oracle.
  const valid = spawnSync(process.execPath, [
    readinessGate,
    "engine/reliability/corpus/acceptance.json",
    "acc_terminal_priority_table",
  ], { encoding: "utf8" });
  assert.equal(valid.status, 0, valid.stderr);

  const dir = mkdtempSync(join(tmpdir(), "m-bedrock-fixture-identity-"));
  try {
    const fingerprint = "f".repeat(64);
    const expectationPath = join(dir, "fixture-hash-gate.json");
    const manifestPath = join(dir, "corpus.json");
    writeFileSync(expectationPath, JSON.stringify({
      schemaVersion: 1, id: "fixture-hash-gate", lane: "acceptance",
      artifact: { label: "Integrity-negative fixture", sha256: fingerprint },
      target: { edition: "bedrock", minecraftVersion: "1.26.0" },
      expected: { disposition: "designed-behavior" },
      provenance: { frozenBeforeRun: true, source: "independent fixture review" },
    }));
    writeFileSync(manifestPath, JSON.stringify({
      schemaVersion: 1, lane: "acceptance",
      policy: { blindEvaluationRequired: true, mayInformDetectorDevelopment: false },
      cases: [{
        id: "fixture-hash-gate", status: "ready",
        sourceRef: "engine/fixtures/acceptance/result-transaction/terminal-priority-table.ts",
        readiness: {
          minimizedFixture: "present", artifactFingerprint: fingerprint,
          frozenExpectation: expectationPath,
        },
      }],
    }));
    const rejected = spawnSync(process.execPath, [
      readinessGate, manifestPath, "fixture-hash-gate",
    ], { encoding: "utf8" });
    assert.notEqual(rejected.status, 0);
    assert.match(rejected.stderr, /reduced fixture SHA-256 mismatch/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("unrepresented JSON and locale claims are unscorable, not invented FNs", () => {
  const f = fixture();
  try {
    f.expectation.expected.claims.push({
      id: "manifest-only", subject: "Pack manifest declares the script entry",
      expectedClass: "supported", sourceRefs: ["behavior_packs/demo/manifest.json:12"],
      proofCeiling: "STATIC VERIFIED",
    });
    f.result.fullMapReview.decisions.push({
      claimId: "manifest-only", observedClass: "unknown",
      reason: "Canonical SourceFlow has no manifest source site to adjudicate.",
      observedEvidenceIds: [],
    });
    f.result.resultClass = "evidence-insufficient";
    const done = f.run();
    assert.equal(done.status, 0, done.stderr);
    const parsed = JSON.parse(done.stdout);
    assert.deepEqual(parsed.fullMapProof.unscorableClaimIds, ["manifest-only"]);
    assert.equal(parsed.fullMapProof.scoredClaims, 3);
    assert.equal(parsed.fullMapProof.reviewedClaims, 4);
    assert.equal(parsed.metrics.fn, 0);
    assert.equal(parsed.metrics.recall, 1);
    assert.equal(parsed.fullMapProof.correctUnknown, 1);
    // A reviewer cannot declare a positive or TN without real owned SourceFlow evidence.
    f.result.fullMapReview.decisions.at(-1).observedClass = "supported";
    f.result.fullMapReview.decisions.at(-1).observedEvidenceIds = ["src:verified-state"];
    assert.notEqual(f.run().status, 0);
  } finally { f.cleanup(); }
});

test("missing executable source-step is still a false negative, not unscorable", () => {
  const f = fixture();
  try {
    f.expectation.expected.claims.push({
      id: "missing-script", subject: "A script source operation missed by detector",
      expectedClass: "supported", sourceRefs: ["scripts/main.js:999"],
      proofCeiling: "STATIC VERIFIED",
    });
    f.result.fullMapReview.decisions.push({
      claimId: "missing-script", observedClass: "unknown",
      reason: "The source operation is not present in the selected report.",
      observedEvidenceIds: [],
    });
    f.result.metrics.fn = 1;
    f.result.metrics.unknown = 2;
    f.result.resultClass = "false-negative";
    const done = f.run();
    assert.equal(done.status, 0, done.stderr);
    const parsed = JSON.parse(done.stdout);
    assert.deepEqual(parsed.fullMapProof.unscorableClaimIds, []);
    assert.equal(parsed.metrics.fn, 1);
    assert.equal(parsed.fullMapProof.scoredClaims, 4);
  } finally { f.cleanup(); }
});
