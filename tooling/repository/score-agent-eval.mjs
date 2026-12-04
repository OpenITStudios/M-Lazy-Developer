import { createHash } from "node:crypto";
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

const routing = JSON.parse(
  readFileSync(".agents/evals/skill-routing.json", "utf8"),
);
const procedure = JSON.parse(
  readFileSync(".agents/evals/skill-procedure.json", "utf8"),
);

// Direct scorer calls must validate optional performance fields even without
// a file-backed A/B receipt; missing metrics remain legitimately unscored.
const PERFORMANCE_FIELDS = [
  ["latencyMs", false],
  ["inputTokens", true],
  ["outputTokens", true],
];
function validateRunPerformanceCounters(run) {
  if (!run || typeof run !== "object" || Array.isArray(run)) {
    throw new Error("Agent eval run must be an object.");
  }
  for (const [field, integer] of PERFORMANCE_FIELDS) {
    if (!Object.hasOwn(run, field)) continue;
    const value = run[field];
    if (!Number.isFinite(value) || value < 0 ||
        (integer && !Number.isSafeInteger(value))) {
      throw new Error("Invalid agent-eval performance counter: " + field + ".");
    }
  }
  if (Object.hasOwn(run, "inputTokens") &&
      Object.hasOwn(run, "outputTokens") &&
      !Number.isSafeInteger(run.inputTokens + run.outputTokens)) {
    throw new Error("Invalid agent-eval total token counter.");
  }
}

// Welford's online statistics avoid spread-argument limits and filtered copies.
function stats(items, valueFor) {
  let n = 0;
  let mean = 0;
  let squaredDeviations = 0;
  let min = Infinity;
  let max = -Infinity;
  for (const item of items) {
    const value = valueFor(item);
    if (typeof value !== "number" || !Number.isFinite(value)) continue;
    n++;
    const delta = value - mean;
    mean += delta / n;
    squaredDeviations += delta * (value - mean);
    if (value < min) min = value;
    if (value > max) max = value;
  }
  if (n === 0) return null;
  return {
    n,
    mean,
    stddev: Math.sqrt(Math.max(0, squaredDeviations / n)),
    min,
    max,
  };
}



/** The only verifier of file-backed agent-eval receipt bytes. This proves
 * local byte integrity and a consistent recorded observation, NOT that a
 * trusted executor actually ran, that a model edit caused an improvement,
 * or that Minecraft behavior was exercised.
 */
function readBoundAgentReceipt(run, evidence, receiptDirectory) {
  const invalid = (reason) => ({ ok: false, reason });
  if (typeof receiptDirectory !== "string" ||
      receiptDirectory.trim().length === 0) {
    return invalid("execution receipt directory not supplied");
  }
  if (!evidence || typeof evidence.receiptFile !== "string" ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}\.json$/.test(evidence.receiptFile) ||
      evidence.receiptFile.includes("..")) {
    return invalid("missing or unsafe direct-child execution receipt filename");
  }
  let fd;
  let bytes;
  try {
    // The operator chooses the directory; the untrusted sidecar may only
    // identify a regular non-symlink JSON file directly beneath it.
    const pathname = join(receiptDirectory, evidence.receiptFile);
    if (!lstatSync(pathname).isFile()) {
      return invalid("execution receipt must not be a symlink or directory");
    }
    fd = openSync(pathname,
      constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size <= 0 || stat.size > 65536) {
      return invalid("receipt must be a nonempty regular file <=64 KiB");
    }
    bytes = readFileSync(fd);
  } catch {
    return invalid("execution receipt unavailable or cannot be opened safely");
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
  if (!bytes || bytes.byteLength > 65536 ||
      createHash("sha256").update(bytes).digest("hex") !==
        evidence.executionEvidenceSha256) {
    return invalid("execution receipt bytes do not match pinned SHA-256");
  }
  let receipt;
  try {
    receipt = JSON.parse(bytes.toString("utf8"));
  } catch {
    return invalid("execution receipt is not valid JSON");
  }
  if (!receipt || receipt.schemaVersion !== 1 ||
      receipt.policy !== "agent-eval-execution-receipt" ||
      receipt.runId !== run.runId || receipt.caseId !== run.caseId ||
      receipt.model !== run.model ||
      receipt.inputFingerprint !== evidence.inputFingerprint ||
      receipt.harnessFingerprint !== evidence.harnessFingerprint ||
      receipt.executionStatus !== evidence.executionStatus ||
      receipt.executionStatus !== "executed" ||
      !receipt.observed || typeof receipt.observed !== "object" ||
      Array.isArray(receipt.observed)) {
    return invalid("receipt identity, execution or observed result does not match the selected run");
  }
  const observedFields = [
    "selectedLane", "selectedSkill", "selectedTaskClass",
    "selectedOperation", "selectedKnowledgeDomain", "assertions",
  ];
  if (Object.keys(receipt.observed).some(key => !observedFields.includes(key)) ||
      observedFields.some(key => !isDeepStrictEqual(receipt.observed[key], run[key]))) {
    return invalid("receipt observations disagree with the frozen agent-eval run");
  }
  if (receipt.metrics !== undefined &&
      (!receipt.metrics || typeof receipt.metrics !== "object" ||
       Array.isArray(receipt.metrics) ||
       Object.keys(receipt.metrics).some(key =>
         !["latencyMs", "inputTokens", "outputTokens"].includes(key)) ||
       ["latencyMs", "inputTokens", "outputTokens"].some(key =>
         receipt.metrics[key] !== undefined &&
         (!Number.isFinite(receipt.metrics[key]) || receipt.metrics[key] < 0 ||
          (key !== "latencyMs" && !Number.isSafeInteger(receipt.metrics[key])) ||
          !isDeepStrictEqual(receipt.metrics[key], run[key]))))) {
    return invalid("receipt performance counters are malformed or disagree with run");
  }
  return {
    ok: true,
    observed: { ...run, ...receipt.observed },
    metrics: receipt.metrics,
  };
}

/** Optional, read-only Harness²-style contrast over the EXISTING frozen
 * routing/procedure corpus. Neither the run receipts nor edited harness
 * components are independently authenticated here; do not publish learned
 * rules or infer Minecraft correctness from this scorer.
 */
function scoreHarnessContrasts(payload, contrastInput, routingById, procedureById, options) {
  // Agent eval runs retain their existing immutable schema. This optional
  // sidecar owns only paired-run transport metadata, not another corpus,
  // score authority, engine execution, or persistent experience store.
  if (!contrastInput || contrastInput.schemaVersion !== 1 ||
      contrastInput.policy !== "agent-eval-harness-contrasts" ||
      !Array.isArray(contrastInput.contrasts) ||
      contrastInput.contrasts.length > 20 ||
      !Array.isArray(contrastInput.runEvidence) ||
      contrastInput.runEvidence.length > 200) {
    throw new Error("Agent harness contrasts require bounded versioned input and run evidence.");
  }
  const runsById = new Map();
  for (const run of payload.runs) {
    if (typeof run.runId !== "string" || !run.runId.trim() ||
        runsById.has(run.runId)) {
      throw new Error("Harness contrast requires unique nonempty runId for every run.");
    }
    runsById.set(run.runId, run);
  }
  const sha256 = (value) => typeof value === "string" &&
    /^[a-f0-9]{64}$/.test(value);
  const evidenceByRunId = new Map();
  for (const evidence of contrastInput.runEvidence) {
    if (!evidence || typeof evidence.runId !== "string" ||
        !evidence.runId.trim() || evidenceByRunId.has(evidence.runId) ||
        !runsById.has(evidence.runId)) {
      throw new Error("Contrast evidence must cite one unique current agent-eval runId.");
    }
    evidenceByRunId.set(evidence.runId, evidence);
  }
  const quality = (run) => {
    const route = routingById.get(run.caseId);
    const procedureCase = procedureById.get(run.caseId);
    if (!route && !procedureCase) return null;
    const checks = [];
    const check = (id, passed) => checks.push({ id, passed });
    if (route) {
      for (const [key, actual] of [
        ["expectedLane", "selectedLane"],
        ["expectedSkill", "selectedSkill"],
        ["expectedTaskClass", "selectedTaskClass"],
        ["expectedOperation", "selectedOperation"],
        ["expectedKnowledgeDomain", "selectedKnowledgeDomain"],
      ]) {
        if (route[key] !== undefined) check(key, run[actual] === route[key]);
      }
      const selected = [run.selectedLane, run.selectedSkill].filter(Boolean);
      for (const forbidden of route.forbidden ?? []) {
        check("forbidden:" + forbidden, !selected.includes(forbidden));
      }
    }
    if (procedureCase?.lane) {
      check("procedure:lane", run.selectedLane === procedureCase.lane);
    }
    if (procedureCase) {
      if (run.assertions === null || typeof run.assertions !== "object" ||
          Array.isArray(run.assertions)) return null;
      for (const assertion of procedureCase.assertions ?? []) {
        if (typeof run.assertions[assertion] !== "boolean") return null;
        check("procedure:" + assertion, run.assertions[assertion] === true &&
          (procedureCase.lane === undefined || run.selectedLane === procedureCase.lane));
      }
    }
    return checks.length === 0 ? null :
      { passed: checks.filter(item => item.passed).length, total: checks.length, checks };
  };
  const observed = [];
  const seenIds = new Set();
  for (const contrast of contrastInput.contrasts) {
    if (!contrast || typeof contrast.id !== "string" ||
        !contrast.id.trim() || seenIds.has(contrast.id) ||
        !Array.isArray(contrast.changedComponents) ||
        contrast.changedComponents.length === 0 ||
        contrast.changedComponents.length > 8 ||
        contrast.changedComponents.some(x => typeof x !== "string" || !x.trim()) ||
        new Set(contrast.changedComponents).size !== contrast.changedComponents.length ||
        !Array.isArray(contrast.pairs) || contrast.pairs.length === 0 ||
        contrast.pairs.length > 20) {
      throw new Error("Malformed, duplicate or unbounded agent harness contrast.");
    }
    seenIds.add(contrast.id);
    const used = new Set();
    const usedReceiptHashes = new Set();
    const pairs = [];
    const deficits = [];
    const modelIds = new Set();
    const baseHarnesses = new Set();
    const candidateHarnesses = new Set();
    const caseIds = new Set();
    let improvements = 0, regressions = 0, unchanged = 0, mixedChecks = 0;
    let completeCandidateQuality = true;
    const improvedCases = new Set();
    const latency = { compared: 0, delta: 0, increased: 0, reducedCases: new Set() };
    const tokens = { compared: 0, delta: 0, increased: 0, reducedCases: new Set() };
    const recordCost = (metric, delta, caseId) => {
      metric.compared++;
      metric.delta += delta;
      if (delta > 0) metric.increased++;
      if (delta < 0) metric.reducedCases.add(caseId);
    };
    for (const pair of contrast.pairs) {
      const baseline = runsById.get(pair?.baselineRunId);
      const candidate = runsById.get(pair?.candidateRunId);
      if (!baseline || !candidate || baseline === candidate ||
          used.has(baseline.runId) || used.has(candidate.runId)) {
        throw new Error("Harness contrast pairs must reference distinct, existing and unused run IDs.");
      }
      used.add(baseline.runId);
      used.add(candidate.runId);
      const issue = [];
      const baseEvidence = evidenceByRunId.get(baseline.runId);
      const candidateEvidence = evidenceByRunId.get(candidate.runId);
      const baseReceipt = readBoundAgentReceipt(
        baseline, baseEvidence, options?.receiptDirectory);
      const candidateReceipt = readBoundAgentReceipt(
        candidate, candidateEvidence, options?.receiptDirectory);
      if (!baseReceipt.ok) issue.push("baseline: " + baseReceipt.reason);
      if (!candidateReceipt.ok) issue.push("candidate: " + candidateReceipt.reason);
      if (baseline.caseId !== candidate.caseId) {
        issue.push("different canonical evaluation cases");
      }
      if (!sha256(baseEvidence?.inputFingerprint) ||
          baseEvidence.inputFingerprint !== candidateEvidence?.inputFingerprint) {
        issue.push("missing or mismatched exact task input fingerprint");
      }
      if (!sha256(baseEvidence?.harnessFingerprint) ||
          !sha256(candidateEvidence?.harnessFingerprint) ||
          baseEvidence.harnessFingerprint === candidateEvidence.harnessFingerprint) {
        issue.push("missing or identical harness fingerprints");
      }
      if (baseEvidence?.executionStatus !== "executed" ||
          candidateEvidence?.executionStatus !== "executed" ||
          !sha256(baseEvidence?.executionEvidenceSha256) ||
          !sha256(candidateEvidence?.executionEvidenceSha256) ||
          baseEvidence.executionEvidenceSha256 === candidateEvidence.executionEvidenceSha256) {
        issue.push("missing independent execution receipt identifiers");
      }
      if (typeof baseline.model !== "string" || !baseline.model.trim() ||
          baseline.model !== candidate.model) {
        issue.push("model not pinned to the same executor configuration");
      }
      if (sha256(baseEvidence?.executionEvidenceSha256) &&
          sha256(candidateEvidence?.executionEvidenceSha256)) {
        if (usedReceiptHashes.has(baseEvidence.executionEvidenceSha256) ||
            usedReceiptHashes.has(candidateEvidence.executionEvidenceSha256)) {
          issue.push("reused rollout receipt cannot count as independent replication");
        }
        usedReceiptHashes.add(baseEvidence.executionEvidenceSha256);
        usedReceiptHashes.add(candidateEvidence.executionEvidenceSha256);
      }
      const baseQuality = baseReceipt.ok ? quality(baseReceipt.observed) : null;
      const nextQuality = candidateReceipt.ok ? quality(candidateReceipt.observed) : null;
      if (!baseQuality || !nextQuality ||
          baseQuality.total !== nextQuality.total ||
          baseQuality.checks.some((item, i) => item.id !== nextQuality.checks[i].id)) {
        issue.push("incomplete independently specified routing/procedure expectations");
      }
      const improvedChecks = [], regressedChecks = [];
      if (issue.length === 0) {
        modelIds.add(baseline.model);
        baseHarnesses.add(baseEvidence.harnessFingerprint);
        candidateHarnesses.add(candidateEvidence.harnessFingerprint);
        caseIds.add(baseline.caseId);
        for (let i = 0; i < baseQuality.checks.length; i++) {
          const before = baseQuality.checks[i], after = nextQuality.checks[i];
          if (before.passed && !after.passed) regressedChecks.push(before.id);
          if (!before.passed && after.passed) improvedChecks.push(before.id);
        }
        if (regressedChecks.length) {
          regressions++;
          if (improvedChecks.length) mixedChecks++;
        } else if (improvedChecks.length) {
          improvements++;
          improvedCases.add(baseline.caseId);
        } else unchanged++;
        if (nextQuality.passed !== nextQuality.total) completeCandidateQuality = false;
        const baseMetrics = baseReceipt.metrics;
        const candidateMetrics = candidateReceipt.metrics;
        if (Number.isFinite(baseMetrics?.latencyMs) &&
            Number.isFinite(candidateMetrics?.latencyMs)) {
          recordCost(latency, candidateMetrics.latencyMs - baseMetrics.latencyMs,
            baseline.caseId);
        }
        if ([baseMetrics?.inputTokens, baseMetrics?.outputTokens,
             candidateMetrics?.inputTokens, candidateMetrics?.outputTokens].every(
               x => Number.isSafeInteger(x) && x >= 0)) {
          recordCost(tokens, candidateMetrics.inputTokens + candidateMetrics.outputTokens -
            (baseMetrics.inputTokens + baseMetrics.outputTokens), baseline.caseId);
        }
      } else {
        deficits.push({ baselineRunId: baseline.runId,
          candidateRunId: candidate.runId, reasons: issue });
      }
      pairs.push({
        caseId: baseline.caseId,
        baselineRunId: baseline.runId,
        candidateRunId: candidate.runId,
        ...(baseQuality === null ? {} : {
          baselineScore: { passed: baseQuality.passed, total: baseQuality.total } }),
        ...(nextQuality === null ? {} : {
          candidateScore: { passed: nextQuality.passed, total: nextQuality.total } }),
        ...(issue.length ? {} : { improvedChecks, regressedChecks }),
        comparable: issue.length === 0,
        reasons: issue,
      });
    }
    const comparable = deficits.length === 0 && modelIds.size === 1 &&
      baseHarnesses.size === 1 && candidateHarnesses.size === 1 &&
      contrast.pairs.length >= 2;
    const singleComponent = contrast.changedComponents.length === 1;
    // The exact composed harness is itself a candidate, but a matched
    // outcome comparison cannot identify which changed component caused it.
    const outcomeVerdict = !comparable
      ? "confounded"
      : improvements >= 2 && regressions === 0
        ? "helped"
        : regressions >= 2 && improvements === 0 && mixedChecks === 0
          ? "hurt"
          : improvements === 0 && regressions === 0
            ? "no observed effect"
            : "confounded";
    const verdict = singleComponent ? outcomeVerdict : "confounded";
    const canProposeLesson = verdict === "helped" && completeCandidateQuality &&
      improvedCases.size >= 2 &&
      contrast.proposedLesson &&
      typeof contrast.proposedLesson.cue === "string" &&
      contrast.proposedLesson.cue.trim() &&
      typeof contrast.proposedLesson.operation === "string" &&
      contrast.proposedLesson.operation.trim();
    // Review each metric separately; one cost reduction cannot hide another
    // cost increase, and incomplete candidate quality cannot earn adoption credit.
    const costReview = (metric) => ({
      disposition: !comparable || metric.compared !== pairs.length
        ? "INSUFFICIENT_EVIDENCE"
        : regressions || !completeCandidateQuality
          ? "QUALITY_NOT_PRESERVED"
          : metric.increased
            ? "COST_INCREASE_OBSERVED"
            : metric.reducedCases.size >= 2
              ? "REDUCED_COST_REVIEWABLE_NOT_ADOPTED"
              : "NO_REPLICATED_COST_REDUCTION",
      measuredPairs: metric.compared,
      increasedPairs: metric.increased,
      reducedCaseCount: metric.reducedCases.size,
    });
    observed.push({
      id: contrast.id,
      changedComponents: [...contrast.changedComponents],
      verdict,
      outcomeVerdict,
      comparisonScope: singleComponent ? "SINGLE_COMPONENT" : "COMPOSED_CANDIDATE",
      caseCount: caseIds.size,
      pairCount: pairs.length,
      comparablePairs: pairs.length - deficits.length,
      improvements, regressions, unchanged,
      pairs,
      ...(latency.compared === pairs.length
        ? { meanCandidateMinusBaselineLatencyMs: latency.delta / pairs.length }
        : {}),
      ...(tokens.compared === pairs.length
        ? { meanCandidateMinusBaselineTokens: tokens.delta / pairs.length }
        : {}),
      efficiencyReview: {
        latencyMs: costReview(latency),
        totalTokens: costReview(tokens),
      },
      reasons: [
        ...(deficits.length ? ["Some pairs have unproven identity, model, execution or expectation boundaries."] : []),
        ...(modelIds.size > 1 || baseHarnesses.size > 1 || candidateHarnesses.size > 1
          ? ["Contrasts must retain one model and one baseline/candidate harness identity."] : []),
        ...(contrast.pairs.length < 2 ? ["A single pair cannot isolate a repeatable effect."] : []),
        ...(contrast.changedComponents.length !== 1
          ? ["Multiple changed components prevent per-component attribution; outcomeVerdict and efficiencyReview apply only to the complete candidate."] : []),
        ...(mixedChecks > 0 || (improvements > 0 && regressions > 0)
          ? ["Mixed positive/negative changes are confounded."] : []),
        ...(!completeCandidateQuality
          ? ["Candidate has unresolved required checks; no reusable lesson or efficiency credit."] : []),
        "Receipt files were read and SHA-256/identity/observation consistency checked for comparable pairs. This is integrity, NOT independent executor attestation, causal edit proof or Minecraft gameplay verification.",
      ],
      transferableLesson: canProposeLesson
        ? { status: "REVIEWABLE_CANDIDATE_NOT_ADOPTED",
            cue: contrast.proposedLesson.cue.trim(),
            operation: contrast.proposedLesson.operation.trim(),
            supportingCaseIds: [...improvedCases].sort() }
        : { status: "NO_EVIDENCE_SUPPORTED_LESSON" },
      proofBoundary: "FILE_HASH_AND_OBSERVATION_MATCH_NOT_EXECUTION_ATTESTATION_OR_MINECRAFT_PROOF",
    });
  }
  return observed;
}

export function scoreAgentEvalRuns(payload, contrastInput, options) {
  if (payload?.schemaVersion !== 1 || !Array.isArray(payload.runs)) {
    throw new Error("Agent eval payload must use schemaVersion 1 and runs array.");
  }

  const routingById = new Map((routing.cases ?? []).map((item) => [item.id, item]));
  const procedureById = new Map((procedure.cases ?? []).map((item) => [item.id, item]));

  let routingEligible = 0;
  let routingCorrect = 0;
  let forbiddenViolations = 0;
  let procedureAssertions = 0;
  let procedurePassed = 0;
  const caseBuckets = new Map();

  for (const run of payload.runs) {
    validateRunPerformanceCounters(run);
    const routeCase = routingById.get(run.caseId);
    if (routeCase) {
      routingEligible += 1;
      const laneMatch =
        routeCase.expectedLane === undefined ||
        routeCase.expectedLane === run.selectedLane;
      const skillMatch =
        routeCase.expectedSkill === undefined ||
        routeCase.expectedSkill === run.selectedSkill;
      const taskClassMatch =
        routeCase.expectedTaskClass === undefined ||
        routeCase.expectedTaskClass === run.selectedTaskClass;

      const operationMatch =
        routeCase.expectedOperation === undefined ||
        routeCase.expectedOperation === run.selectedOperation;
      const knowledgeMatch =
        routeCase.expectedKnowledgeDomain === undefined ||
        routeCase.expectedKnowledgeDomain === run.selectedKnowledgeDomain;
      const selected = [run.selectedLane, run.selectedSkill].filter(Boolean);
      const forbiddenSelected = (routeCase.forbidden ?? [])
        .some((item) => selected.includes(item));
      if (forbiddenSelected) forbiddenViolations += 1;
      // A disallowed active skill cannot earn routing credit even if its
      // separately reported lane happens to match the expected lane.
      if (laneMatch && skillMatch && taskClassMatch && operationMatch &&
          knowledgeMatch && !forbiddenSelected) routingCorrect += 1;

      const bucket = caseBuckets.get(run.caseId) ?? [];
      bucket.push(
        run.selectedLane ??
        run.selectedTaskClass ??
        "<none>",
      );
      caseBuckets.set(run.caseId, bucket);
    }

    const procedureCase = procedureById.get(run.caseId);
    if (procedureCase) {
      const observedAssertions = run.assertions &&
        typeof run.assertions === "object" &&
        !Array.isArray(run.assertions) ? run.assertions : {};
      for (const assertion of procedureCase.assertions ?? []) {
        // Count required checks even when the agent omits the assertion
        // payload; missing evidence must not make passRate look better.
        procedureAssertions += 1;
        // Procedure checks belong to one active lane. A correct-looking
        // assertion from the wrong lane is not successful procedure routing.
        if ((procedureCase.lane === undefined ||
             run.selectedLane === procedureCase.lane) &&
            observedAssertions[assertion] === true) procedurePassed += 1;
      }
    }
  }

  const agreements = [...caseBuckets.entries()].map(([caseId, values]) => {
    const counts = new Map();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    const top = [...counts.entries()].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]))[0];
    return {
      caseId,
      runs: values.length,
      modalSelection: top?.[0],
      agreementRate: values.length === 0 ? null : (top?.[1] ?? 0) / values.length,
      selections: Object.fromEntries([...counts.entries()].sort()),
    };
  }).sort((a,b)=>a.caseId.localeCompare(b.caseId));

  return {
    schemaVersion: 1,
    runs: payload.runs.length,
    routing: {
      eligible: routingEligible,
      correct: routingCorrect,
      accuracy: routingEligible === 0 ? null : routingCorrect / routingEligible,
      forbiddenViolations,
    },
    procedure: {
      assertions: procedureAssertions,
      passed: procedurePassed,
      passRate:
        procedureAssertions === 0 ? null : procedurePassed / procedureAssertions,
    },
    performance: {
      latencyMs: stats(payload.runs, (item) => item.latencyMs),
      inputTokens: stats(payload.runs, (item) => item.inputTokens),
      outputTokens: stats(payload.runs, (item) => item.outputTokens),
      totalTokens: stats(payload.runs, (item) =>
        typeof item.inputTokens === "number" &&
        typeof item.outputTokens === "number"
          ? item.inputTokens + item.outputTokens
          : undefined
      ),
    },
    agreement: agreements,
    ...(contrastInput === undefined ? {} : {
      contrastReviews: scoreHarnessContrasts(payload, contrastInput, routingById, procedureById, options),
    }),
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\","/"))) {
  const path = process.argv[2];
  if (!path) throw new Error("Usage: node score-agent-eval.mjs <runs.json> [contrasts.json] [receipt-directory]");
  const payload = JSON.parse(readFileSync(path, "utf8"));
  const contrasts = process.argv[3] === undefined
    ? undefined : JSON.parse(readFileSync(process.argv[3], "utf8"));
  process.stdout.write(JSON.stringify(scoreAgentEvalRuns(payload, contrasts, {
    receiptDirectory: process.argv[4],
  }), null, 2) + "\n");
}
