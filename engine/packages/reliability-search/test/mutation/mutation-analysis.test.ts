// Source-preserving consolidation: original test cases remain in isolated lexical blocks.
import { describe, expect, it } from "vitest";
import { executeMutatedSession, invariantOrStateDiffDetector, type StateMutation, type SessionMutationCase } from "../../src/index.js";
import { mutateFunctionReference, mutateScoreboardObjective, mutateTagFilterOmission, mutateTiming, SESSION_STATE_MUTATIONS, mutateAbsoluteCoordinates, mutateCommandSource, mutateSelectorScope, mutateStructureReference, mutationScoreReport, runSessionMutationCampaign, aggregateBlindspotTasks, blindspotTasksFromMutationResults, recommendSearchBudget, summarizeOperatorEffectiveness } from "../../src/index.js";

// Consolidated suite from engine/packages/reliability-search/test/mutation/extended-mutations.test.ts
{
describe("extended Bedrock mutation operators", () => {
  it("redirects function references", () => {
    expect(mutateFunctionReference("function game/start")[0]?.mutated)
      .toContain("__mutation_missing__/game/start");
  });

  it("substitutes scoreboard objectives", () => {
    expect(
      mutateScoreboardObjective("scoreboard players set @s stage 1")[0]?.mutated,
    ).toContain("__mutation_missing__stage");
  });

  it("removes tag filters while preserving other selector filters", () => {
    expect(
      mutateTagFilterOmission("@a[tag=arena1,scores={stage=1..}]")[0]?.mutated,
    ).toContain("@a[scores={stage=1..}]");
  });

  it("shifts timed actions by one tick without creating negative ticks", () => {
    const mutations = mutateTiming([
      { tick: 0, action: { kind: "join", playerId: "p1" } },
      { tick: 2, action: { kind: "start", playerId: "p1" } },
    ]);

    expect(mutations.some((item) => item.actions[1]?.tick === 1)).toBe(true);
    expect(mutations.some((item) => item.actions[1]?.tick === 3)).toBe(true);
    expect(mutations.every((item) =>
      item.actions.every((entry) => entry.tick >= 0),
    )).toBe(true);
  });
});
}

// Consolidated suite from engine/packages/reliability-search/test/mutation/mutation.test.ts
{
describe("Bedrock-specific source mutations", () => {
  it("broadens scoped selectors", () => {
    const mutations = mutateSelectorScope(
      "scoreboard players set @a[tag=arena1,scores={stage=1..}] active 1",
    );
    expect(mutations.some((item) =>
      item.descriptor.operator === "selector-broaden" &&
      item.mutated.includes("@a active 1"),
    )).toBe(true);
  });

  it("shifts absolute fill coordinates by plus/minus one", () => {
    const mutations = mutateAbsoluteCoordinates(
      "fill 10 20 30 12 22 32 stone",
    );
    expect(mutations).toHaveLength(12);
    expect(mutations.map((item) => item.mutated)).toContain(
      "fill 11 20 30 12 22 32 stone",
    );
  });

  it("redirects structure load references", () => {
    const mutations = mutateStructureReference(
      "structure load demo:arena 0 0 0",
    );
    expect(mutations).toHaveLength(1);
    expect(mutations[0]?.mutated).toContain("demo:__mutation_missing__arena");
  });

  it("combines source mutation operators deterministically", () => {
    const mutations = mutateCommandSource(
      "fill 10 20 30 12 22 32 stone",
    );
    expect(mutations.map((item) => item.descriptor.id))
      .toEqual([...mutations.map((item) => item.descriptor.id)]);
  });
});

describe("session mutation campaign", () => {
  const sequence: SessionMutationCase = {
    arenaIds: ["arena1"],
    actions: [
      { kind: "join", playerId: "p1" },
      { kind: "assign", playerId: "p1", arenaId: "arena1" },
      { kind: "start", playerId: "p1" },
      { kind: "begin-playing", playerId: "p1" },
      { kind: "progress", playerId: "p1", amount: 3 },
      { kind: "disconnect", playerId: "p1" },
      { kind: "reconnect", playerId: "p1" },
    ],
  };
  const disconnect = SESSION_STATE_MUTATIONS.find(item =>
    item.descriptor.operator === "disconnect-preserve-progress")!;
  const phaseSkip = SESSION_STATE_MUTATIONS.find(item =>
    item.descriptor.operator === "phase-skip")!;

  it("detects a witnessed transition violation even after the final state recovers", () => {
    const execution = executeMutatedSession(sequence, disconnect);
    expect(execution.baselineValid).toBe(true);
    expect(execution.activated).toBe(true);
    expect(execution.baseline).toEqual(execution.mutated);
    expect(execution.firstViolationAction).toBe(5);
    expect(execution.violations.map(item => item.invariantId))
      .toContain("multiplayer.disconnect-resets-progress");
    expect(runSessionMutationCampaign([sequence], [disconnect])[0]?.status).toBe("killed");
  });

  it("detects a skipped start phase at its action boundary", () => {
    const startOnly = { ...sequence, actions: sequence.actions.slice(0, 3) };
    const execution = executeMutatedSession(startOnly, phaseSkip);
    expect(execution.baselineValid).toBe(true);
    expect(execution.activated).toBe(true);
    expect(execution.firstViolationAction).toBe(2);
    expect(execution.violations.map(item => item.invariantId))
      .toContain("multiplayer.start-enters-starting");
    expect(runSessionMutationCampaign([startOnly], [phaseSkip])[0]?.status).toBe("killed");
  });

  it("does not count changed progress without a witnessed invariant as detection", () => {
    const changedProgress: StateMutation = {
      descriptor: { ...phaseSkip.descriptor, id: "fixture:uncovered-progress" },
      apply(_before, action, after) {
        if (action.kind !== "progress") return after;
        const player = after.players[action.playerId];
        return player === undefined ? after : {
          ...after,
          players: { ...after.players, [action.playerId]: { ...player, progress: player.progress + 1 } },
        };
      },
    };
    const progressOnly = { ...sequence, actions: sequence.actions.slice(0, 5) };
    const execution = executeMutatedSession(progressOnly, changedProgress);
    expect(execution.baselineValid).toBe(true);
    expect(execution.activated).toBe(true);
    expect(execution.violations).toEqual([]);
    expect(runSessionMutationCampaign([progressOnly], [changedProgress])[0]?.status).toBe("survived");
    expect(runSessionMutationCampaign([progressOnly], [changedProgress], invariantOrStateDiffDetector)[0]?.status)
      .toBe("killed"); // explicit differential search, not invariant proof
  });

  it("detects reset progress residue and cross-arena cutscene interference", () => {
    const reset = SESSION_STATE_MUTATIONS.find(item =>
      item.descriptor.operator === "reset-preserve-progress")!;
    const lock = SESSION_STATE_MUTATIONS.find(item =>
      item.descriptor.operator === "shared-cutscene-lock")!;
    const resetCase: SessionMutationCase = {
      ...sequence, actions: [...sequence.actions.slice(0, 5),
        { kind: "reset-arena", arenaId: "arena1" }],
    };
    const parallel: SessionMutationCase = {
      arenaIds: ["arena1", "arena2"],
      actions: [
        { kind: "assign", playerId: "p1", arenaId: "arena1" },
        { kind: "assign", playerId: "p2", arenaId: "arena2" },
        { kind: "start", playerId: "p1" },
        { kind: "start", playerId: "p2" },
      ],
    };
    for (const [testCase, mutation, id] of [
      [resetCase, reset, "multiplayer.arena-reset-clears-progress"],
      [parallel, lock, "multiplayer.starting-requires-cutscene"],
    ] as const) {
      const execution = executeMutatedSession(testCase, mutation);
      expect(execution.baselineValid).toBe(true);
      expect(execution.activated).toBe(true);
      expect(execution.violations.map(item => item.invariantId)).toContain(id);
      expect(runSessionMutationCampaign([testCase], [mutation])[0]?.status).toBe("killed");
    }
  });

  it("excludes unactivated and order-only variants from the mutation score and blindspots", () => {
    const reorder: StateMutation = {
      descriptor: { ...phaseSkip.descriptor, id: "fixture:order-only" },
      apply(_before, _action, after) {
        return { ...after, arenas: Object.fromEntries(Object.entries(after.arenas).reverse()) };
      },
    };
    const result = runSessionMutationCampaign([
      { arenaIds: ["arena1", "arena2"], actions: [{ kind: "join", playerId: "p1" }] },
    ], [disconnect, reorder]);
    expect(result.map(item => item.status)).toEqual(["invalid", "invalid"]);
    expect(mutationScoreReport(result)).toMatchObject({ killed: 0, survived: 0, invalid: 2, score: 0 });
    expect(blindspotTasksFromMutationResults(result)).toEqual([]);
  });

  it("kills activated phase, disconnect and shared-lock faults while excluding unactivated reset", () => {
    const results = runSessionMutationCampaign(
      [
        {
          arenaIds: ["arena1"],
          actions: [
            { kind: "join", playerId: "p1" },
            { kind: "assign", playerId: "p1", arenaId: "arena1" },
            { kind: "start", playerId: "p1" },
            { kind: "begin-playing", playerId: "p1" },
            { kind: "progress", playerId: "p1", amount: 3 },
            { kind: "disconnect", playerId: "p1" },
          ],
        },
        {
          arenaIds: ["arena1", "arena2"],
          actions: [
            { kind: "join", playerId: "p1" },
            { kind: "join", playerId: "p2" },
            { kind: "assign", playerId: "p1", arenaId: "arena1" },
            { kind: "assign", playerId: "p2", arenaId: "arena2" },
            { kind: "start", playerId: "p1" },
            { kind: "start", playerId: "p2" },
          ],
        },
      ],
      SESSION_STATE_MUTATIONS,
    );

    const report = mutationScoreReport(results);
    expect(report.total).toBe(SESSION_STATE_MUTATIONS.length);
    expect(report.killed).toBeGreaterThan(0);
    expect(report.byDomain["state-reset"]?.total).toBeGreaterThan(0);
    expect(results.find(item => item.descriptor.operator === "phase-skip")?.status).toBe("killed");
    expect(results.find(item => item.descriptor.operator === "shared-cutscene-lock")?.status).toBe("killed");
    expect(results.find(item => item.descriptor.operator === "reset-preserve-progress")?.status).toBe("invalid");
  });
});
}

// Consolidated suite from engine/packages/reliability-search/test/mutation/operator-effectiveness.test.ts
{
function result(
  operator: string,
  domain: "command-coordinate" | "command-selector",
  status: "killed" | "survived",
) {
  return {
    descriptor: {
      id: `${operator}-${status}`,
      operator,
      domain,
      description: operator,
    },
    status,
  } as const;
}

describe("operator effectiveness and blindspot aggregation", () => {
  it("aggregates repeated survived classes across maps and campaigns", () => {
    const campaigns = [
      {
        campaignId: "c1",
        mapId: "map-a",
        results: [
          result("coordinate-shift", "command-coordinate", "survived"),
          result("selector-broaden", "command-selector", "killed"),
        ],
      },
      {
        campaignId: "c2",
        mapId: "map-b",
        results: [
          result("coordinate-shift", "command-coordinate", "survived"),
        ],
      },
    ];

    const effectiveness = summarizeOperatorEffectiveness(campaigns);
    const blindspots = aggregateBlindspotTasks(
      campaigns.flatMap((campaign) =>
        blindspotTasksFromMutationResults(campaign.results).map((task) => ({
          task,
          campaignId: campaign.campaignId,
          mapId: campaign.mapId,
        })),
      ),
    );
    const budget = recommendSearchBudget(effectiveness, blindspots);

    expect(effectiveness.operators[0]).toMatchObject({
      operator: "coordinate-shift",
      survived: 2,
      survivalRate: 1,
      mapsSeen: 2,
    });
    expect(blindspots.items[0]).toMatchObject({
      key: "command-coordinate:coordinate-shift",
      occurrences: 2,
      maps: ["map-a", "map-b"],
    });
    expect(budget.recommendations[0]).toMatchObject({
      operator: "coordinate-shift",
      action: "increase",
    });
  });

  it("can reduce redundant operator pressure after strong kill history", () => {
    const results = Array.from({ length: 12 }, (_, index) => ({
      descriptor: {
        id: `selector-${index}`,
        operator: "selector-broaden",
        domain: "command-selector" as const,
        description: "selector",
      },
      status: "killed" as const,
    }));

    const effectiveness = summarizeOperatorEffectiveness([{
      campaignId: "c",
      results,
    }]);
    const blindspots = aggregateBlindspotTasks([]);
    const budget = recommendSearchBudget(effectiveness, blindspots);

    expect(budget.recommendations[0]).toMatchObject({
      operator: "selector-broaden",
      action: "decrease",
    });
  });
});
}
