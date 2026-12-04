import type {
  MultiplayerSessionModel,
  SessionAction,
  SessionInvariantViolation,
} from "../../../reliability/src/index.js";
import {
  applySessionAction,
  checkSessionInvariants,
  checkSessionTransitionInvariants,
  createSessionModel,
} from "../../../reliability/src/index.js";
import type { StateMutation } from "./state-mutations.js";
import { canonicalSessionState } from "../search/state-identity.js";
import type {
  MutationScoreReport,
  MutationTestResult,
} from "./mutation-types.js";

export interface SessionMutationCase {
  arenaIds: readonly string[];
  actions: readonly SessionAction[];
}

export interface SessionMutationDetectorResult {
  killed: boolean;
  evidence?: string;
}

export type SessionMutationDetector = (
  baseline: MultiplayerSessionModel,
  mutated: MultiplayerSessionModel,
  violations: readonly SessionInvariantViolation[],
) => SessionMutationDetectorResult;

export function executeMutatedSession(
  testCase: SessionMutationCase,
  mutation: StateMutation,
): {
  baseline: MultiplayerSessionModel;
  mutated: MultiplayerSessionModel;
  violations: SessionInvariantViolation[];
  baselineValid: boolean;
  activated: boolean;
  firstViolationAction?: number;
} {
  let baseline = createSessionModel(testCase.arenaIds);
  let mutated = createSessionModel(testCase.arenaIds);
  let baselineValid = checkSessionInvariants(baseline).length === 0;
  let activated = false;
  let firstViolationAction: number | undefined;
  const observed = new Map<string, SessionInvariantViolation>();

  for (const [index, action] of testCase.actions.entries()) {
    const baselineBefore = baseline;
    baseline = applySessionAction(baselineBefore, action);
    if (checkSessionTransitionInvariants(baselineBefore, action, baseline).length > 0) {
      baselineValid = false;
    }

    const mutatedBefore = mutated;
    const canonicalAfter = applySessionAction(mutatedBefore, action);
    const expectedState = canonicalSessionState(canonicalAfter);
    mutated = mutation.apply(mutatedBefore, action, canonicalAfter);
    // Detect activation on the immediate action, not the terminal snapshot.
    if (canonicalSessionState(mutated) !== expectedState) activated = true;

    // Session actions are completed model transitions. Preserve a witnessed
    // invariant violation even if a subsequent action repairs the state.
    for (const violation of checkSessionTransitionInvariants(mutatedBefore, action, mutated)) {
      firstViolationAction ??= index;
      const key = JSON.stringify([violation.invariantId, violation.playerId, violation.arenaId]);
      if (!observed.has(key)) observed.set(key, violation);
    }
  }

  return {
    baseline,
    mutated,
    violations: [...observed.values()],
    baselineValid,
    activated,
    ...(firstViolationAction === undefined ? {} : { firstViolationAction }),
  };
}

/** Default oracle: an existing model invariant, not arbitrary output change. */
export const sessionInvariantDetector: SessionMutationDetector = (
  _baseline, _mutated, violations,
) => violations.length > 0
  ? {
      killed: true,
      evidence: `Invariant violation: ${violations.map(item => item.invariantId).join(", ")}`,
    }
  : { killed: false };

/** Explicit differential search only. State divergence is not independent
 * evidence that a gameplay defect or a particular invariant was detected. */
export const invariantOrStateDiffDetector: SessionMutationDetector = (
  baseline, mutated, violations,
) => {
  const result = sessionInvariantDetector(baseline, mutated, violations);
  if (result.killed) return result;
  if (canonicalSessionState(baseline) !== canonicalSessionState(mutated)) {
    return {
      killed: true,
      evidence: "Mutated terminal session state diverged from canonical model.",
    };
  }
  return { killed: false };
};

export function runSessionMutationCampaign(
  testCases: readonly SessionMutationCase[],
  mutations: readonly StateMutation[],
  detector: SessionMutationDetector = sessionInvariantDetector,
): MutationTestResult[] {
  const results: MutationTestResult[] = [];

  for (const mutation of mutations) {
    let killed: SessionMutationDetectorResult | undefined;
    let evaluated = false;
    let invalidBaseline = false;

    for (const testCase of testCases) {
      const execution = executeMutatedSession(testCase, mutation);
      if (!execution.baselineValid) {
        invalidBaseline = true;
        continue;
      }
      if (!execution.activated) continue;
      const detection = detector(
        execution.baseline,
        execution.mutated,
        execution.violations,
      );
      evaluated = true;
      if (detection.killed) {
        killed = detection;
        break;
      }
    }

    results.push({
      descriptor: mutation.descriptor,
      status: killed ? "killed" : evaluated ? "survived" : "invalid",
      ...(killed?.evidence ? { evidence: killed.evidence } :
        !evaluated ? {
          evidence: invalidBaseline
            ? "No activated mutation on an invariant-valid baseline."
            : "Mutation did not change canonical session state at any tested action.",
        } : {}),
    });
  }

  return results;
}

export function mutationScoreReport(
  results: readonly MutationTestResult[],
): MutationScoreReport {
  const byDomain: MutationScoreReport["byDomain"] = {};

  for (const result of results) {
    const domain = result.descriptor.domain;
    const bucket = byDomain[domain] ?? {
      total: 0,
      killed: 0,
      survived: 0,
      invalid: 0,
      score: 0,
    };

    bucket.total += 1;
    bucket[result.status] += 1;
    byDomain[domain] = bucket;
  }

  for (const bucket of Object.values(byDomain)) {
    const valid = bucket.killed + bucket.survived;
    bucket.score = valid === 0 ? 0 : bucket.killed / valid;
  }

  const killed = results.filter((item) => item.status === "killed").length;
  const survived = results.filter((item) => item.status === "survived").length;
  const invalid = results.filter((item) => item.status === "invalid").length;
  const valid = killed + survived;

  return {
    total: results.length,
    killed,
    survived,
    invalid,
    score: valid === 0 ? 0 : killed / valid,
    byDomain,
    results: [...results],
  };
}
