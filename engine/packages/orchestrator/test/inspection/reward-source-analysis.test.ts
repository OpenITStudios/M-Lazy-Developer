import { describe, expect, it } from "vitest";
import {
  parseEntityDefinition,
} from "../../../../analyzers/entities/src/index.js";
import { parseMcFunction } from "../../../../analyzers/functions/src/index.js";
import {
  parseScriptFile,
} from "../../../../analyzers/scripts/src/index.js";
import {
  analyzeRewardSources,
} from "../../src/inspection/reward-source-analysis.js";

describe("reward source analysis", () => {
  it("surfaces engine/script death reward overlap as a candidate", () => {
    const entity = parseEntityDefinition(
      {
        "minecraft:entity": {
          description: {
            identifier: "demo:zombie",
          },
          components: {
            "minecraft:loot": {
              table:
                "loot_tables/entities/zombie.json",
            },
          },
        },
      },
      {
        artifactId: "fixture",
        relativePath:
          "entities/zombie.json",
      },
    );

    const script = parseScriptFile(
      "main",
      [
        "world.afterEvents.entityDie.subscribe((event) => {",
        "  if (event.deadEntity.typeId !== 'demo:zombie') return;",
        "  grantReward(event.deadEntity);",
        "});",
        "function grantReward(player) {",
        "  const token = new ItemStack('minecraft:gold_nugget');",
        "  player.getComponent('inventory').container.addItem(token);",
        "}",
      ].join("\n"),
      {
        artifactId: "fixture",
        relativePath: "scripts/main.ts",
      },
    );

    const result = analyzeRewardSources(
      [script],
      [],
      [entity],
    );

    expect(result.engineLootEntities).toBe(1);
    expect(result.deathRewardPaths).toBe(1);
    expect(
      result.deathRewardSourceOverlapCandidates,
    ).toBe(1);
    expect(
      result.deathRewardSourceOverlapUnresolved,
    ).toBe(0);
    expect(result.sourceKinds).toEqual(
      expect.arrayContaining([
        "ENGINE_LOOT_TABLE",
        "SCRIPT_INVENTORY_GRANT",
      ]),
    );
  });

  it("keeps generic death reward overlap unresolved without entity binding", () => {
    const entity = parseEntityDefinition(
      {
        "minecraft:entity": {
          description: {
            identifier: "demo:zombie",
          },
          components: {
            "minecraft:loot": {
              table:
                "loot_tables/entities/zombie.json",
            },
          },
        },
      },
      {
        artifactId: "fixture",
        relativePath:
          "entities/zombie.json",
      },
    );

    const script = parseScriptFile(
      "main",
      [
        "world.afterEvents.entityDie.subscribe((event) => {",
        "  grantReward(event.deadEntity);",
        "});",
        "function grantReward(player) {",
        "  const token = new ItemStack('minecraft:gold_nugget');",
        "  player.getComponent('inventory').container.addItem(token);",
        "}",
      ].join("\n"),
      {
        artifactId: "fixture",
        relativePath: "scripts/main.ts",
      },
    );

    const result = analyzeRewardSources(
      [script],
      [],
      [entity],
    );

    expect(
      result.deathRewardSourceOverlapCandidates,
    ).toBe(0);
    expect(
      result.deathRewardSourceOverlapUnresolved,
    ).toBe(1);
  });

  it("does not let unrelated global cleanup satisfy a world-drop reward path", () => {
    const script = parseScriptFile(
      "main",
      [
        "world.afterEvents.entityDie.subscribe((event) => {",
        "  dropReward(event.deadEntity.dimension);",
        "});",
        "function dropReward(dimension) {",
        "  const token = new ItemStack('minecraft:gold_nugget');",
        "  dimension.spawnItem(token, { x: 0, y: 0, z: 0 });",
        "}",
        "function unrelatedCleanup(item) {",
        "  item.remove();",
        "}",
      ].join("\n"),
      {
        artifactId: "fixture",
        relativePath: "scripts/main.ts",
      },
    );

    const result = analyzeRewardSources(
      [script],
      [],
      [],
    );

    expect(
      result.worldDropRewardPathsWithoutCleanup,
    ).toBe(1);
    expect(result.dropCleanupSurfaces).toBe(1);
  });

  it("finds pickup-to-currency paths without assuming they are defects", () => {
    const script = parseScriptFile(
      "main",
      [
        "world.afterEvents.entityItemPickup.subscribe((event) => {",
        "  award(event.entity);",
        "});",
        "function award(player) {",
        "  credits.addScore(player, 1);",
        "}",
      ].join("\n"),
      {
        artifactId: "fixture",
        relativePath: "scripts/main.ts",
      },
    );

    const result = analyzeRewardSources(
      [script],
      [],
      [],
    );

    expect(result.pickupCurrencyPaths).toBe(1);
    expect(
      result.pickupCurrencyWithoutConsumeCandidates,
    ).toBe(1);
  });

  it("reuses parsed nested score commands and keeps unknown arithmetic separate from delivery", () => {
    const source = { artifactId: "fixture", relativePath: "scripts/score.ts" };
    const script = parseScriptFile("score", [
      'import { world } from "@minecraft/server";',
      'world.afterEvents.entityItemPickup.subscribe(() => award());',
      'function award() {',
      '  const dim = world.getDimension("overworld");',
      '  dim.runCommand("execute as @a run scoreboard players add @s score 3");',
      '  dim.runCommand("execute as @a run scoreboard players remove @s score 1");',
      '  dim.runCommand("execute as @a run scoreboard players set @s score 5");',
      '  dim.runCommand("execute as @a run scoreboard players operation @s score += @s bonus");',
      '  dim.runCommand("execute as @a run scoreboard players get @s score");',
      '  const unused = "scoreboard players add @a score 999";',
      '}',
    ].join("\n"), source);
    const fn = parseMcFunction("finish", [
      'execute as @a run execute if score @s score matches 1.. run scoreboard players add @s bonus 2',
      'scoreboard players operation @s total = @s score',
      'scoreboard players get @s total',
    ].join("\n"), { ...source, relativePath: "functions/finish.mcfunction" });
    const result = analyzeRewardSources([script], [fn], []);
    expect(result.scoreboardCredits).toBe(2);
    expect(result.scoreboardDebits).toBe(1);
    expect(result.scoreboardWrites).toBe(1);
    expect(result.scoreboardAdjustments).toBe(2);
    expect(result.pickupCurrencyPaths).toBe(1);
    expect(result.paths[0]).toMatchObject({
      scoreCredits: 1, scoreDebits: 1, scoreWrites: 1, scoreAdjustments: 1,
    });
    const adjustmentOnly = analyzeRewardSources([], [parseMcFunction("adjust",
      "scoreboard players operation @s total = @s score", fn.source)], []);
    expect(adjustmentOnly.sourceKinds).toContain("SCOREBOARD_CURRENCY");
    expect(adjustmentOnly.scoreboardCredits).toBe(0);
    expect(adjustmentOnly.scoreboardWrites).toBe(0);
    expect(adjustmentOnly.scoreboardAdjustments).toBe(1);
    const scopedAdjustment = analyzeRewardSources([{ ...script,
      commandLiterals: script.commandLiterals.filter(item =>
        item.command.includes("scoreboard players operation")),
    }], [], []);
    expect(scopedAdjustment.paths[0]?.scoreAdjustments).toBe(1);
    expect(scopedAdjustment.pickupCurrencyPaths).toBe(0);
    // A supplied embedded-only source record cannot become an authored call.
    const embeddedOnly = analyzeRewardSources([{ ...script, commandLiterals: [{
      command: "scoreboard players add @a score 999",
      source, mechanism: "embedded-literal",
      executionRegion: result.paths[0]!.callbackRegion,
    }] }], [], []);
    expect(embeddedOnly.scoreboardCredits).toBe(0);
    expect(embeddedOnly.pickupCurrencyPaths).toBe(0);
  });

  it("credits a reachable persistent operation guard as reward idempotency evidence", () => {
    const script = parseScriptFile(
      "main",
      [
        "world.afterEvents.entityDie.subscribe((event) => {",
        "  award(event.deadEntity, resultId);",
        "});",
        "function award(player, resultId) {",
        "  const applied = world.getDynamicProperty('rewardOp');",
        "  if (applied !== resultId) credits.addScore(player, 1);",
        "  world.setDynamicProperty('rewardOp', resultId);",
        "}",
      ].join("\n"),
      {
        artifactId: "fixture",
        relativePath: "scripts/main.ts",
      },
    );

    const result = analyzeRewardSources(
      [script],
      [],
      [],
    );

    expect(result.deathRewardPaths).toBe(1);
    expect(
      result.rewardPathsWithoutIdempotency,
    ).toBe(0);
    expect(result.paths[0]).toMatchObject({
      idempotencyGuards: 1,
      scoreCredits: 1,
    });
  });

  it("proves direct cleanup source order after the reward journal in the same block", () => {
    const script = parseScriptFile(
      "main",
      [
        "world.afterEvents.entityDie.subscribe((event) => award(event.deadEntity, resultId));",
        "function award(player, resultId) {",
        "  const applied = world.getDynamicProperty('rewardOp');",
        "  if (applied !== resultId) credits.addScore(player, 1);",
        "  world.setDynamicProperty('rewardOp', resultId);",
        "  credits.removeParticipant(player);",
        "}",
      ].join("\n"),
      {
        artifactId: "fixture",
        relativePath: "scripts/main.ts",
      },
    );

    const result = analyzeRewardSources(
      [script],
      [],
      [],
    );

    expect(
      result.cleanupAfterRewardJournalProven,
    ).toBe(1);
    expect(result.paths[0]).toMatchObject({
      rewardCleanupOrdering:
        "proven-after-journal",
      cleanupReleases: 1,
    });
  });

  it("proves direct cleanup source order before the reward journal as an ordering contradiction", () => {
    const script = parseScriptFile(
      "main",
      [
        "world.afterEvents.entityDie.subscribe((event) => award(event.deadEntity, resultId));",
        "function award(player, resultId) {",
        "  const applied = world.getDynamicProperty('rewardOp');",
        "  credits.removeParticipant(player);",
        "  if (applied !== resultId) credits.addScore(player, 1);",
        "  world.setDynamicProperty('rewardOp', resultId);",
        "}",
      ].join("\n"),
      {
        artifactId: "fixture",
        relativePath: "scripts/main.ts",
      },
    );

    const result = analyzeRewardSources(
      [script],
      [],
      [],
    );

    expect(
      result.cleanupBeforeRewardJournalRisks,
    ).toBe(1);
    expect(result.paths[0]).toMatchObject({
      rewardCleanupOrdering:
        "contradicted-before-journal",
    });
  });

  it("keeps minified ordering exact and refuses cross-block or nested-call ordering proof", () => {
    const source = { artifactId: "fixture", relativePath: "scripts/main.ts" };
    const marker = "const applied = world.getDynamicProperty('rewardOp'); if (applied !== resultId) credits.addScore(player, 1); world.setDynamicProperty('rewardOp', resultId);";
    const cleanup = "credits.removeParticipant(player);";
    const inspect = (body: string) => {
      const script = parseScriptFile("main", [
        "world.afterEvents.entityDie.subscribe((event) => award(event.deadEntity, resultId));",
        "function award(player, resultId) { " + body + " }",
      ].join("\n"), source);
      return analyzeRewardSources([script], [], []);
    };
    const before = inspect(cleanup + " " + marker);
    expect(before.cleanupBeforeRewardJournalRisks).toBe(1);
    expect(before.cleanupAfterRewardJournalProven).toBe(0);
    expect(inspect(marker + " " + cleanup).cleanupAfterRewardJournalProven).toBe(1);
    for (const body of [
      "if (flag) { " + marker + " } else { " + cleanup + " }",
      "if (flag) { " + cleanup + " } else { " + marker + " }",
      marker + " if (flag) { " + cleanup + " }",
      marker + " observe(credits.removeParticipant(player));",
    ]) {
      const result = inspect(body);
      expect(result.paths[0]?.rewardCleanupOrdering).toBe("unresolved");
      expect(result.cleanupAfterRewardJournalProven).toBe(0);
      expect(result.cleanupBeforeRewardJournalRisks).toBe(0);
    }
  });

});
