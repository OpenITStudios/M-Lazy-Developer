import type { SourceRef } from "../../../project-model/src/index.js";
import { sourceSiteStrictlyAfter } from "../../../semantic-ir/src/index.js";
import {
  analyzeCommand,
  flattenCommandEffects,
  type CommandAnalysis,
} from "../../../../analyzers/commands/src/index.js";
import {
  extractEntityLootSemantics,
  type ParsedEntityDefinition,
} from "../../../../analyzers/entities/src/index.js";
import type {
  ParsedFunction,
} from "../../../../analyzers/functions/src/index.js";
import type {
  ParsedScriptFile,
  ScriptEconomyEvidence,
} from "../../../../analyzers/scripts/src/index.js";

export type RewardSourceKind =
  | "ENGINE_LOOT_TABLE"
  | "LOOT_COMMAND"
  | "SCRIPT_INVENTORY_GRANT"
  | "WORLD_ITEM_DROP"
  | "DROPPED_ITEM_PICKUP"
  | "SCOREBOARD_CURRENCY";

export interface ScriptRewardPathAssessment {
  scriptId: string;
  trigger: "death" | "pickup";
  callbackRegion: string;
  reachableRegions: readonly string[];
  inventoryGrants: number;
  worldDrops: number;
  lootCommands: number;
  scoreCredits: number;
  scoreDebits: number;
  scoreAdjustments: number;
  scoreWrites: number;
  itemConsumes: number;
  dropCleanupSurfaces: number;
  deathEntityTypeGuards: readonly string[];
  idempotencyGuards: number;
  cleanupReleases: number;
  rewardCleanupOrdering:
    | "proven-after-journal"
    | "contradicted-before-journal"
    | "unresolved"
    | "not-applicable";
}

export interface RewardSourceAnalysis {
  sourceKinds: readonly RewardSourceKind[];
  engineLootEntities: number;
  engineLootTables: number;
  unresolvedEngineLootTables: number;
  scriptInventoryGrants: number;
  worldDrops: number;
  pickupObservers: number;
  scriptLootCommands: number;
  functionLootCommands: number;
  scoreboardCredits: number;
  scoreboardDebits: number;
  scoreboardAdjustments: number;
  scoreboardWrites: number;
  itemConsumes: number;
  dropCleanupSurfaces: number;
  worldDropRewardPathsWithoutCleanup: number;
  rewardPathsWithoutIdempotency: number;
  cleanupAfterRewardJournalProven: number;
  cleanupBeforeRewardJournalRisks: number;
  cleanupRewardJournalOrderingUnresolved: number;
  deathRewardPaths: number;
  pickupCurrencyPaths: number;
  deathRewardSourceOverlapCandidates: number;
  deathRewardSourceOverlapUnresolved: number;
  pickupCurrencyWithoutConsumeCandidates: number;
  paths: readonly ScriptRewardPathAssessment[];
}

function graphFor(
  script: ParsedScriptFile,
): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  for (const call of script.localFunctionCalls) {
    const next =
      graph.get(call.callerRegion) ??
      new Set<string>();
    next.add(call.targetRegion);
    graph.set(call.callerRegion, next);
  }
  return graph;
}

function reachable(
  graph: ReadonlyMap<string, ReadonlySet<string>>,
  root: string,
): string[] {
  const seen = new Set<string>([root]);
  const queue = [root];

  for (let index = 0; index < queue.length; index++) {
    const current = queue[index]!;
    for (const next of graph.get(current) ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }

  return [...seen].sort();
}

function normalizedCommand(
  command: string,
): string {
  return command
    .trim()
    .replace(/^\//, "")
    .toLowerCase();
}

function isLootCommand(
  command: string,
): boolean {
  return normalizedCommand(command)
    .startsWith("loot ");
}

// Reuse the command parser, including nested execute bodies. These are
// authored operations, not proof of delivered points or currency meaning.
type ScoreCommandKind = "credit" | "debit" | "adjust" | "write";
function scoreboardCommandKind(analysis: CommandAnalysis): ScoreCommandKind | undefined {
  const effect = flattenCommandEffects(analysis).find(item =>
    item.kind === "scoreboard-access" && item.access !== "read");
  if (effect?.kind !== "scoreboard-access") return undefined;
  switch (effect.operation) {
    case "add": return "credit";
    case "remove": return "debit";
    case "set": return "write";
    case "operation": return "adjust";
    default: return undefined;
  }
}

type RewardCommand = {
  raw: string;
  scoreKind: ScoreCommandKind | undefined;
  executionRegion?: string;
};

function scriptRewardCommands(script: ParsedScriptFile): RewardCommand[] {
  return script.commandLiterals
    .filter(item => item.mechanism !== "embedded-literal")
    .map(item => ({
      raw: item.command,
      scoreKind: scoreboardCommandKind(analyzeCommand(item.command, item.source)),
      ...(item.executionRegion === undefined ? {} : { executionRegion: item.executionRegion }),
    }));
}

function scoreCounts(
  economy: readonly ScriptEconomyEvidence[],
  commands: readonly RewardCommand[],
) {
  const counts = { scoreCredits: 0, scoreDebits: 0, scoreAdjustments: 0, scoreWrites: 0 };
  for (const item of economy) {
    switch (item.kind) {
      case "score-credit": counts.scoreCredits++; break;
      case "score-debit": counts.scoreDebits++; break;
      case "score-adjust": counts.scoreAdjustments++; break;
      case "score-write": counts.scoreWrites++; break;
    }
  }
  for (const item of commands) {
    switch (item.scoreKind) {
      case "credit": counts.scoreCredits++; break;
      case "debit": counts.scoreDebits++; break;
      case "adjust": counts.scoreAdjustments++; break;
      case "write": counts.scoreWrites++; break;
    }
  }
  return counts;
}

function countKind(
  evidence: readonly ScriptEconomyEvidence[],
  kind: ScriptEconomyEvidence["kind"],
): number {
  return evidence.filter(
    (item) => item.kind === kind,
  ).length;
}

/** Exact lexical block identity, not a guarantee of successful execution. */
function blockIdentity(source: SourceRef): string | undefined {
  const r = source.range;
  if (r?.lineStart === undefined || r.columnStart === undefined ||
      r.lineEnd === undefined || r.columnEnd === undefined) return undefined;
  return JSON.stringify([source.artifactId, source.relativePath, source.jsonPointer ?? null,
    r.lineStart, r.columnStart, r.lineEnd, r.columnEnd]);
}

function pathAssessment(
  script: ParsedScriptFile,
  graph: ReadonlyMap<string, ReadonlySet<string>>,
  scriptCommands: readonly RewardCommand[],
  trigger: "death" | "pickup",
  root: string,
): ScriptRewardPathAssessment {
  const reachableRegions = reachable(graph, root);
  const regionSet = new Set(reachableRegions);
  const economy = (script.economyEvidence ?? []).filter(item =>
    regionSet.has(item.executionRegion));
  const commands = scriptCommands.filter(item =>
    item.executionRegion !== undefined && regionSet.has(item.executionRegion));
  const idempotencyGuardEvidence =
    (
      script.persistenceIdempotencyGuards ??
      []
    ).filter(
      (guard) =>
        regionSet.has(
          guard.executionRegion,
        ),
    );
  const idempotencyGuards =
    idempotencyGuardEvidence.length;
  const cleanupReleases =
    (
      script.cleanupResourceEvidence ??
      []
    ).filter(
      (item) =>
        item.action === "release" &&
        regionSet.has(
          item.executionRegion,
        ),
    );

  const cleanupOrdering = (() => {
    if (cleanupReleases.length === 0) {
      return "not-applicable" as const;
    }
    if (idempotencyGuardEvidence.length === 0) {
      return "unresolved" as const;
    }

    let unresolved = false;
    for (const cleanup of cleanupReleases) {
      const sameRegion =
        idempotencyGuardEvidence.filter(
          (guard) =>
            guard.executionRegion ===
              cleanup.executionRegion,
        );
      if (sameRegion.length === 0) {
        unresolved = true;
        continue;
      }

      const releaseSite = cleanup.sourceSequence;
      const block = releaseSite?.directCall ? blockIdentity(releaseSite.block) : undefined;
      if (!releaseSite || block === undefined) {
        unresolved = true;
        continue;
      }

      for (const guard of sameRegion) {
        const journalSite = guard.journalSourceSequence;
        if (!journalSite?.directCall || blockIdentity(journalSite.block) !== block) {
          unresolved = true;
          continue;
        }
        // Compare direct sibling statements AND exact disjoint spans. A
        // different branch or nested expression is not a proven ordering.
        if (releaseSite.statementIndex < journalSite.statementIndex &&
            sourceSiteStrictlyAfter(cleanup.source, guard.journalWriteSource)) {
          return "contradicted-before-journal" as const;
        }
        if (!(releaseSite.statementIndex > journalSite.statementIndex &&
              sourceSiteStrictlyAfter(guard.journalWriteSource, cleanup.source))) {
          unresolved = true;
        }
      }
    }

    return unresolved
      ? "unresolved" as const
      : "proven-after-journal" as const;
  })();

  return {
    scriptId: script.identifier,
    trigger,
    callbackRegion: root,
    reachableRegions,
    inventoryGrants:
      countKind(
        economy,
        "inventory-grant",
      ),
    worldDrops:
      countKind(
        economy,
        "world-drop",
      ),
    lootCommands: commands.filter(item => isLootCommand(item.raw)).length,
    ...scoreCounts(economy, commands),
    itemConsumes:
      countKind(
        economy,
        "item-consume",
      ),
    dropCleanupSurfaces:
      countKind(
        economy,
        "item-consume",
      ) +
      commands.filter(item => isItemCleanupCommand(item.raw)).length,
    deathEntityTypeGuards: [
      ...new Set(
        economy.flatMap((item) =>
          item.kind ===
            "death-entity-type-guard" &&
          item.entityIdentifier !== undefined
            ? [item.entityIdentifier]
            : [],
        ),
      ),
    ].sort(),
    idempotencyGuards,
    cleanupReleases:
      cleanupReleases.length,
    rewardCleanupOrdering:
      cleanupOrdering,
  };
}

function scriptRewardPaths(
  script: ParsedScriptFile,
  commands: readonly RewardCommand[],
): ScriptRewardPathAssessment[] {
  const roots: {
    trigger: "death" | "pickup";
    region: string;
  }[] = [];

  for (
    const evidence of
      script.combatLifecycleEvidence ?? []
  ) {
    if (
      evidence.kind ===
      "death-subscription"
    ) {
      roots.push({
        trigger: "death",
        region:
          evidence.executionRegion,
      });
    }
  }

  for (
    const evidence of
      script.economyEvidence ?? []
  ) {
    if (
      evidence.kind ===
      "pickup-subscription"
    ) {
      roots.push({
        trigger: "pickup",
        region:
          evidence.executionRegion,
      });
    }
  }

  const graph = graphFor(script);
  return roots.map(root => pathAssessment(script, graph, commands, root.trigger, root.region));
}

function isItemCleanupCommand(
  command: string,
): boolean {
  const normalized =
    normalizedCommand(command);
  return (
    normalized.startsWith("kill ") &&
    /type\s*=\s*(?:minecraft:)?item\b/i.test(
      normalized,
    )
  );
}

function hasRewardDelivery(
  path: ScriptRewardPathAssessment,
): boolean {
  return (
    path.inventoryGrants > 0 ||
    path.worldDrops > 0 ||
    path.lootCommands > 0 ||
    path.scoreCredits > 0 ||
    path.scoreWrites > 0
  );
}

export function analyzeRewardSources(
  scripts: readonly ParsedScriptFile[],
  functions: readonly ParsedFunction[],
  entities: readonly ParsedEntityDefinition[],
): RewardSourceAnalysis {
  const entityLoot =
    entities.map(
      extractEntityLootSemantics,
    );
  const engineLootEntities =
    entityLoot.filter(
      (item) =>
        item.configuredStates > 0,
    ).length;
  const engineLootEntityKeys =
    new Set(
      entityLoot
        .filter(
          (item) =>
            item.configuredStates > 0,
        )
        .map((item) => item.entityKey),
    );
  const engineLootTables =
    new Set(
      entityLoot.flatMap(
        (item) => item.lootTables,
      ),
    ).size;
  const unresolvedEngineLootTables =
    entityLoot.reduce(
      (sum, item) =>
        sum +
        item.states.filter(
          (state) =>
            state.configured &&
            state.lootTable === undefined,
        ).length,
      0,
    );

  const economy =
    scripts.flatMap(
      (script) =>
        script.economyEvidence ?? [],
    );
  // Classify each source command once for both global and scoped counts.
  const scriptEntries = scripts.map(script => ({ script, commands: scriptRewardCommands(script) }));
  const scriptCommands = scriptEntries.flatMap(entry => entry.commands);
  const functionCommands: RewardCommand[] = functions.flatMap(fn =>
    fn.commands.map(item => ({ raw: item.raw, scoreKind: scoreboardCommandKind(item.analysis) })));

  const paths = scriptEntries
    .flatMap(entry => scriptRewardPaths(entry.script, entry.commands))
    .sort((a, b) =>
      a.trigger.localeCompare(b.trigger) ||
      a.scriptId.localeCompare(b.scriptId) ||
      a.callbackRegion.localeCompare(
        b.callbackRegion,
      )
    );
  const deathRewardPaths =
    paths.filter(
      (item) =>
        item.trigger === "death" &&
        hasRewardDelivery(item),
    );
  const pickupCurrencyPaths =
    paths.filter(
      (item) =>
        item.trigger === "pickup" &&
        (
          item.scoreCredits > 0 ||
          item.scoreWrites > 0
        ),
    );

  const scriptLootCommands = scriptCommands.filter(item => isLootCommand(item.raw)).length;
  const functionLootCommands = functionCommands.filter(item => isLootCommand(item.raw)).length;
  const {
    scoreCredits: scoreboardCredits,
    scoreDebits: scoreboardDebits,
    scoreAdjustments: scoreboardAdjustments,
    scoreWrites: scoreboardWrites,
  } = scoreCounts(economy, [...scriptCommands, ...functionCommands]);

  const sourceKinds =
    new Set<RewardSourceKind>();
  if (engineLootEntities > 0) {
    sourceKinds.add("ENGINE_LOOT_TABLE");
  }
  if (
    scriptLootCommands +
      functionLootCommands >
    0
  ) {
    sourceKinds.add("LOOT_COMMAND");
  }
  if (
    countKind(
      economy,
      "inventory-grant",
    ) > 0
  ) {
    sourceKinds.add(
      "SCRIPT_INVENTORY_GRANT",
    );
  }
  if (
    countKind(
      economy,
      "world-drop",
    ) > 0
  ) {
    sourceKinds.add("WORLD_ITEM_DROP");
  }
  if (
    countKind(
      economy,
      "pickup-subscription",
    ) > 0
  ) {
    sourceKinds.add(
      "DROPPED_ITEM_PICKUP",
    );
  }
  if (
    scoreboardCredits +
      scoreboardDebits +
      scoreboardAdjustments +
      scoreboardWrites >
    0
  ) {
    sourceKinds.add(
      "SCOREBOARD_CURRENCY",
    );
  }

  const itemConsumes =
    countKind(
      economy,
      "item-consume",
    );
  const dropCleanupSurfaces =
    itemConsumes +
    [
      ...scriptCommands,
      ...functionCommands,
    ].filter(item => isItemCleanupCommand(item.raw)).length;
  const rewardRelevantPaths = [
    ...deathRewardPaths,
    ...pickupCurrencyPaths,
  ];
  const worldDropRewardPathsWithoutCleanup =
    deathRewardPaths.filter(
      (path) =>
        path.worldDrops > 0 &&
        path.dropCleanupSurfaces === 0,
    ).length;
  const rewardPathsWithoutIdempotency =
    rewardRelevantPaths.filter(
      (path) =>
        path.idempotencyGuards === 0,
    ).length;
  const cleanupAfterRewardJournalProven =
    rewardRelevantPaths.filter(
      (path) =>
        path.rewardCleanupOrdering ===
          "proven-after-journal",
    ).length;
  const cleanupBeforeRewardJournalRisks =
    rewardRelevantPaths.filter(
      (path) =>
        path.rewardCleanupOrdering ===
          "contradicted-before-journal",
    ).length;
  const cleanupRewardJournalOrderingUnresolved =
    rewardRelevantPaths.filter(
      (path) =>
        path.rewardCleanupOrdering ===
          "unresolved",
    ).length;

  return {
    sourceKinds:
      [...sourceKinds].sort(),
    engineLootEntities,
    engineLootTables,
    unresolvedEngineLootTables,
    scriptInventoryGrants:
      countKind(
        economy,
        "inventory-grant",
      ),
    worldDrops:
      countKind(
        economy,
        "world-drop",
      ),
    pickupObservers:
      countKind(
        economy,
        "pickup-subscription",
      ),
    scriptLootCommands,
    functionLootCommands,
    scoreboardCredits,
    scoreboardDebits,
    scoreboardAdjustments,
    scoreboardWrites,
    itemConsumes,
    dropCleanupSurfaces,
    worldDropRewardPathsWithoutCleanup,
    rewardPathsWithoutIdempotency,
    cleanupAfterRewardJournalProven,
    cleanupBeforeRewardJournalRisks,
    cleanupRewardJournalOrderingUnresolved,
    deathRewardPaths:
      deathRewardPaths.length,
    pickupCurrencyPaths:
      pickupCurrencyPaths.length,
    deathRewardSourceOverlapCandidates:
      deathRewardPaths.filter((path) =>
        path.deathEntityTypeGuards.some(
          (entityKey) =>
            engineLootEntityKeys.has(
              entityKey,
            ),
        ),
      ).length,
    deathRewardSourceOverlapUnresolved:
      engineLootEntities > 0
        ? deathRewardPaths.filter(
            (path) =>
              path.deathEntityTypeGuards
                .length === 0,
          ).length
        : 0,
    pickupCurrencyWithoutConsumeCandidates:
      pickupCurrencyPaths.filter(
        (path) =>
          path.itemConsumes === 0,
      ).length,
    paths,
  };
}
