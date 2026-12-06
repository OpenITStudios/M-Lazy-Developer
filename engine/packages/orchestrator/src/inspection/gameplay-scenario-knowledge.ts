import {
  BUILTIN_ANALYSIS_CAPABILITIES,
  createAnalysisCapabilityRegistry,
  type AnalysisExecutionContext,
} from "../../../analysis-planner/src/index.js";
import type {
  GameplayIntentEdge,
  GameplayIntentEdgeKind,
  GameplayIntentModel,
  GameplayIntentNode,
} from "../../../gameplay-intent/src/index.js";
import type {
  GameplayAuditScenarioKind,
} from "../../../diagnostic-reasoning/src/index.js";
import type {
  GameplayWorldModel,
} from "./gameplay-world-model.js";
import type {
  GameplayKnowledgeDomain,
  GameplayKnowledgeReceipt,
  GameplayKnowledgeRequirement,
  GameplayScenarioGraph,
} from "./gameplay-scenario-model.js";

type KnowledgeGraph = Pick<GameplayScenarioGraph, "knowledgeRequirements" | "knowledgeReceipts">;

function uniqueRequirement(
  owners: readonly GameplayKnowledgeRequirement[],
  scenarioId: string,
): GameplayKnowledgeRequirement | undefined {
  return owners.length === 1 && owners[0]?.scenarioId === scenarioId
    ? owners[0] : undefined;
}

/** A Knowledge requirement ID has one source/ownership identity graph-wide. */
export function uniqueScenarioKnowledgeRequirement(
  graph: Pick<GameplayScenarioGraph, "knowledgeRequirements">,
  requirementId: string,
  scenarioId: string,
): GameplayKnowledgeRequirement | undefined {
  return uniqueRequirement(graph.knowledgeRequirements.filter(item =>
    item.id === requirementId), scenarioId);
}

function assessKnowledgeRows(
  requirement: GameplayKnowledgeRequirement | undefined,
  receipts: readonly GameplayKnowledgeReceipt[],
) {
  if (requirement === undefined) return undefined;
  // A foreign second receipt with the same ID also makes ownership ambiguous.
  const receipt = receipts.length === 1 &&
    receipts[0]?.scenarioId === requirement.scenarioId &&
    receipts[0].domain === requirement.domain ? receipts[0] : undefined;
  const satisfiedReceipt = receipt?.status === "SATISFIED" &&
    receipt.evidenceIds.length > 0 ? receipt : undefined;
  return { requirement, receipt, satisfiedReceipt };
}

/** Resolve one current owner and its unique matching receipt. */
export function assessScenarioKnowledgeReceipt(
  graph: KnowledgeGraph,
  requirementId: string,
  scenarioId: string,
) {
  const requirement = uniqueScenarioKnowledgeRequirement(graph, requirementId, scenarioId);
  if (requirement === undefined) return undefined;
  return assessKnowledgeRows(requirement, graph.knowledgeReceipts.filter(item =>
    item.requirementId === requirementId));
}

/** The canonical source-scoped Knowledge proof condition. */
export function satisfiedScenarioKnowledgeReceipt(
  graph: KnowledgeGraph,
  requirement: GameplayKnowledgeRequirement,
): GameplayKnowledgeReceipt | undefined {
  const assessment = assessScenarioKnowledgeReceipt(graph, requirement.id, requirement.scenarioId);
  return assessment?.requirement.domain === requirement.domain
    ? assessment.satisfiedReceipt : undefined;
}

function hasReceiptOwner(
  owners: readonly GameplayKnowledgeRequirement[],
  receipt: GameplayKnowledgeReceipt,
): boolean {
  return owners.some(requirement =>
    requirement.id === receipt.requirementId &&
    requirement.scenarioId === receipt.scenarioId &&
    requirement.domain === receipt.domain);
}

/** Structural ownership is not unique ownership or sufficient proof. */
export function hasScenarioKnowledgeReceiptOwner(
  graph: Pick<GameplayScenarioGraph, "knowledgeRequirements">,
  receipt: GameplayKnowledgeReceipt,
): boolean {
  return hasReceiptOwner(graph.knowledgeRequirements, receipt);
}

/** Ephemeral lookup for a batch of checks on the same graph snapshot.
 * Keep all duplicate rows; never let an index select a winning owner.
 */
export function prepareScenarioKnowledgeAssessment(graph: KnowledgeGraph) {
  const group = <T>(items: readonly T[], key: (item: T) => string) => {
    const rows = new Map<string, T[]>();
    for (const item of items) {
      const id = key(item);
      const existing = rows.get(id);
      if (existing) existing.push(item);
      else rows.set(id, [item]);
    }
    return rows;
  };
  const requirements = group(graph.knowledgeRequirements, item => item.id);
  const receipts = group(graph.knowledgeReceipts, item => item.requirementId);
  return {
    assess: (id: string, scenarioId: string) => assessKnowledgeRows(
      uniqueRequirement(requirements.get(id) ?? [], scenarioId),
      receipts.get(id) ?? [],
    ),
    hasOwner: (receipt: GameplayKnowledgeReceipt) =>
      hasReceiptOwner(requirements.get(receipt.requirementId) ?? [], receipt),
  };
}

const registry = createAnalysisCapabilityRegistry(
  BUILTIN_ANALYSIS_CAPABILITIES,
);

const DOMAIN_DEPENDENCIES: Readonly<Partial<Record<
  GameplayKnowledgeDomain,
  readonly GameplayKnowledgeDomain[]
>>> = {
  "arena-lifecycle": ["state-flow"],
  "multiplayer-interleaving": [
    "state-flow",
    "arena-lifecycle",
  ],
  "chunk-simulation": ["state-flow", "platform-constraints"],
  "entity-behavior": [
    "state-flow",
    "chunk-simulation",
  ],
  "combat-lifecycle": [
    "state-flow",
    "entity-behavior",
  ],
  "inventory-state": ["state-flow"],
  "persistence-recovery": ["state-flow"],
  "world-structure": ["state-flow"],
  "economy-reward": [
    "state-flow",
    "inventory-state",
  ],
  "spatial-authority": ["state-flow"],
  "temporal-ownership": ["state-flow"],
  "platform-constraints": ["state-flow"],
};

function capabilityIdsForDomain(
  domain: GameplayKnowledgeDomain,
  context: AnalysisExecutionContext,
): readonly string[] {
  return registry.capabilities
    .filter((capability) =>
      capability.contexts.includes(context) &&
      capability.evidenceLevel !== "runtime" &&
      capability.evidenceLevel !== "intervention" &&
      (capability.knowledgeDomains ?? [])
        .includes(domain)
    )
    .map((capability) => capability.id)
    .sort();
}

function executedCapabilityIdsForDomain(
  world: GameplayWorldModel,
  domain: GameplayKnowledgeDomain,
): readonly string[] {
  const executed = new Set(
    world.analysisExecution.executedCapabilityIds,
  );
  return registry.capabilities
    .filter((capability) =>
      (capability.knowledgeDomains ?? [])
        .includes(domain) &&
      executed.has(capability.id)
    )
    .map((capability) => capability.id)
    .sort();
}

function domainExecuted(
  world: GameplayWorldModel,
  domain: GameplayKnowledgeDomain,
): boolean {
  return executedCapabilityIdsForDomain(
    world,
    domain,
  ).length > 0;
}

/** Shared domain scope for platform receipts and read-only task context. */
export function platformClaimDomainsForScenario(
  scenarioId: string,
  requirements: readonly GameplayKnowledgeRequirement[],
): ReadonlySet<string> {
  const siblingDomains = new Set(
    requirements
      .filter((item) => item.scenarioId === scenarioId)
      .map((item) => item.domain),
  );
  const domains = new Set<string>([
    "compatibility",
    "education-runtime",
    "education",
  ]);

  if (siblingDomains.has("chunk-simulation")) {
    domains.add("chunks");
  }
  if (
    siblingDomains.has("arena-lifecycle") ||
    siblingDomains.has("multiplayer-interleaving")
  ) {
    domains.add("multiplayer");
    domains.add("world-state");
  }
  if (siblingDomains.has("entity-behavior")) {
    domains.add("entity-runtime");
  }
  if (siblingDomains.has("temporal-ownership")) {
    domains.add("event-ordering");
    domains.add("script-api");
  }
  if (siblingDomains.has("persistence-recovery")) {
    domains.add("persistence");
  }
  if (siblingDomains.has("world-structure")) {
    domains.add("world-mutation");
  }

  return domains;
}

export function knowledgeIdsForRequirement(
  world: GameplayWorldModel,
  requirement: GameplayKnowledgeRequirement,
  requirements: readonly GameplayKnowledgeRequirement[],
): readonly string[] {
  if (requirement.domain !== "platform-constraints") return [];

  const relevantDomains = platformClaimDomainsForScenario(
    requirement.scenarioId,
    requirements,
  );

  return world.platformKnowledge.claims
    .filter(
      (claim) =>
        relevantDomains.has(claim.domain) &&
        claim.status !== "unknown",
    )
    .map((claim) => claim.relationId)
    .filter((id, index, values) => values.indexOf(id) === index)
    .sort();
}

function domainEvidence(
  world: GameplayWorldModel,
  domain: GameplayKnowledgeDomain,
  requirement?: GameplayKnowledgeRequirement,
  requirements: readonly GameplayKnowledgeRequirement[] = [],
): readonly string[] {
  if (!domainExecuted(world, domain)) return [];
  switch (domain) {
    case "state-flow":
      return ["analysis:state-flow"];
    case "arena-lifecycle":
      return ["analysis:arena-lifecycle"];
    case "multiplayer-interleaving":
      return ["analysis:multiplayer-interleaving"];
    case "chunk-simulation":
      return ["analysis:chunk-simulation"];
    case "entity-behavior":
      return ["analysis:entity-behavior"];
    case "combat-lifecycle":
      return ["analysis:combat-lifecycle"];
    case "inventory-state":
      return ["analysis:inventory-state"];
    case "persistence-recovery":
      return ["analysis:persistence-recovery"];
    case "world-structure":
      return ["analysis:world-structure"];
    case "economy-reward":
      return ["analysis:economy-reward"];
    case "spatial-authority":
      return ["analysis:spatial-authority"];
    case "temporal-ownership":
      return ["analysis:temporal-ownership"];
    case "platform-constraints": {
      if (requirement === undefined) return [];
      const relevantDomains =
        platformClaimDomainsForScenario(
          requirement.scenarioId,
          requirements,
        );
      const decisiveClaims =
        world.platformKnowledge.claims.filter(
          (claim) =>
            relevantDomains.has(claim.domain) &&
            claim.status !== "unknown",
        );
      return decisiveClaims.length > 0
        ? ["analysis:platform-constraints"]
        : [];
    }
  }
}

function add(
  domains: Set<GameplayKnowledgeDomain>,
  domain: GameplayKnowledgeDomain,
): void {
  domains.add(domain);
}

/**
 * Content authored in literal catalogues, stage/wave recipes and content
 * pools is navigation-only evidence, not a runtime gameplay resource.
 * Keep these canonical Intent nodes intact, but do not allow them to
 * silently create scenario obligations or connect unrelated mechanics.
 */
export function isAuthoredSourceContentNode(
  node: GameplayIntentNode,
): boolean {
  return node.id.includes(":authored-source:") ||
    node.id.startsWith("resource:authored-content:");
}

const SCENARIO_STRUCTURAL_EDGE_KINDS =
  new Set<GameplayIntentEdgeKind>([
    "owns",
    "participates-in",
    "valid-during",
    "scoped-to",
    "located-in",
  ]);

const SCENARIO_FORWARD_EDGE_KINDS =
  new Set<GameplayIntentEdgeKind>([
    "produces",
    "consumes",
    "transitions-to",
    "resets",
    "persists",
    "requires",
    "recovers-to",
    "wins-by",
    "loses-by",
  ]);

const SCENARIO_REVERSE_CONTEXT_EDGE_KINDS =
  new Set<GameplayIntentEdgeKind>([
    "produces",
    "transitions-to",
    "recovers-to",
    "wins-by",
    "loses-by",
  ]);

const SCENARIO_STOP_NODE_KINDS =
  new Set<GameplayIntentNode["kind"]>([
    "phase",
    "objective",
    "outcome",
    "policy",
    "spatial-region",
  ]);

/**
 * Prepare directional adjacency once for the current Intent snapshot.
 * A scenario still owns its own visited set; shared phases, objectives,
 * outcomes, policies and spatial boundaries cannot bridge sibling scopes.
 * This index preserves the previous traversal, not new causal proof.
 */
function prepareGameplayScenarioNeighborhood(model: GameplayIntentModel) {
  // Match the compiler's component admission. A declaration-only
  // hypothesis stays in Intent, but must not bridge gameplay scenarios.
  const known = new Set(model.nodes
    .filter(node => node.status !== "hypothesis" &&
      !isAuthoredSourceContentNode(node))
    .map(node => node.id));
  const nodeById = new Map<string, GameplayIntentNode>();
  for (const node of model.nodes) {
    // Preserve the previous Array.find first-match behavior.
    if (!nodeById.has(node.id)) nodeById.set(node.id, node);
  }
  const neighbors = new Map<string, Set<string>>();
  const connect = (from: string, to: string): void => {
    const existing = neighbors.get(from);
    if (existing) existing.add(to);
    else neighbors.set(from, new Set([to]));
  };
  for (const edge of model.edges) {
    if (edge.status === "hypothesis" ||
        !known.has(edge.from) || !known.has(edge.to)) continue;
    if (SCENARIO_STRUCTURAL_EDGE_KINDS.has(edge.kind)) {
      connect(edge.from, edge.to);
      connect(edge.to, edge.from);
    } else if (SCENARIO_FORWARD_EDGE_KINDS.has(edge.kind)) {
      connect(edge.from, edge.to);
      const targetKind = nodeById.get(edge.to)?.kind;
      if ((targetKind === "objective" ||
           targetKind === "outcome" ||
           targetKind === "phase") &&
          SCENARIO_REVERSE_CONTEXT_EDGE_KINDS.has(edge.kind)) {
        connect(edge.to, edge.from);
      }
    }
  }

  return (anchorId: string): readonly string[] => {
    if (!known.has(anchorId)) return [];
    const visited = new Set([anchorId]);
    const queue = [anchorId];
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const current = queue[cursor]!;
      const node = nodeById.get(current);
      if (current !== anchorId &&
          (node === undefined || SCENARIO_STOP_NODE_KINDS.has(node.kind))) continue;
      for (const neighbor of neighbors.get(current) ?? []) {
        if (visited.has(neighbor)) continue;
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
    return [...visited].sort();
  };
}

/** Standalone lookup uses the same directional scenario traversal. */
export function gameplayScenarioNeighborhoodNodeIds(
  model: GameplayIntentModel,
  anchorId: string,
): readonly string[] {
  return prepareGameplayScenarioNeighborhood(model)(anchorId);
}

function semanticDomains(
  node: GameplayIntentNode,
  world: GameplayWorldModel,
  relatedKinds: ReadonlySet<GameplayIntentNode["kind"]>,
  relatedEdgeKinds: ReadonlySet<GameplayIntentEdgeKind>,
): Set<GameplayKnowledgeDomain> {
  const domains = new Set<GameplayKnowledgeDomain>([
    "state-flow",
  ]);

  const hasActor = relatedKinds.has("actor") || relatedKinds.has("role");
  if (hasActor) add(domains, "entity-behavior");
  const hasSpatialRegion = relatedKinds.has("spatial-region");
  if (hasActor && hasSpatialRegion) {
    add(domains, "chunk-simulation");
  }
  if (hasSpatialRegion) {
    add(domains, "spatial-authority");
    add(domains, "world-structure");
  }
  if (relatedKinds.has("resource")) {
    if (
      world.inventory.regions > 0 ||
      world.inventory.grantRegions > 0
    ) {
      add(domains, "inventory-state");
    }
    if (world.economy.sourceKinds.length > 0) {
      add(domains, "economy-reward");
    }
  }
  if (
    relatedEdgeKinds.has("persists") ||
    relatedEdgeKinds.has("recovers-to") ||
    relatedEdgeKinds.has("resets")
  ) {
    if ((world.persistence?.properties ?? 0) > 0) {
      add(domains, "persistence-recovery");
    }
  }
  if (
    (relatedEdgeKinds.has("owns") || relatedEdgeKinds.has("scoped-to")) &&
    world.arenas.detected
  ) {
    add(domains, "arena-lifecycle");
  }
  if (
    node.kind === "lifecycle" &&
    world.arenas.detected
  ) {
    add(domains, "arena-lifecycle");
  }
  if (
    world.combat.hurtHandlers > 0 ||
    world.combat.deathHandlers > 0
  ) {
    if (
      relatedKinds.has("actor") ||
      relatedKinds.has("lifecycle") ||
      relatedKinds.has("outcome")
    ) {
      add(domains, "combat-lifecycle");
    }
  }

  expandConditionalKnowledgeDomains(
    domains,
    world,
  );
  return domains;
}

function expandConditionalKnowledgeDomains(
  domains: Set<GameplayKnowledgeDomain>,
  world: GameplayWorldModel,
): void {
  const hasInventory =
    world.inventory.regions > 0 ||
    world.inventory.grantRegions > 0 ||
    world.inventory.dropRegions > 0;
  const hasEconomy =
    world.economy.sourceKinds.length > 0;
  const hasPersistence =
    (world.persistence?.properties ?? 0) > 0;
  const hasArena =
    world.arenas.detected;
  const hasChunk =
    world.chunks.tickingAreaAcquires > 0 ||
    world.chunks.tickingAreaReadinessStates > 0 ||
    world.chunks.readinessProbes > 0 ||
    world.chunks.entityResidencyObservability !== "absent";
  const hasEntity =
    world.entities.definitions > 0;
  const hasCombat =
    world.combat.hurtHandlers > 0 ||
    world.combat.deathHandlers > 0 ||
    world.combat.damageApplications > 0;

  // Conditional dependencies are activated only by coexistence of relevant
  // selected-artifact surfaces. They are proof pressure, not assumptions that
  // a defect exists.
  if (domains.has("inventory-state")) {
    if (hasPersistence) {
      domains.add("persistence-recovery");
    }
    if (hasEconomy) {
      domains.add("economy-reward");
    }
    if (hasArena) {
      domains.add("arena-lifecycle");
    }
  }

  if (domains.has("economy-reward")) {
    if (hasInventory) {
      domains.add("inventory-state");
    }
    if (hasPersistence) {
      domains.add("persistence-recovery");
    }
    domains.add("temporal-ownership");
  }

  if (domains.has("arena-lifecycle")) {
    domains.add("multiplayer-interleaving");
    if (hasChunk) {
      domains.add("chunk-simulation");
    }
  }

  if (domains.has("chunk-simulation")) {
    domains.add("platform-constraints");
    if (hasEntity) {
      domains.add("entity-behavior");
    }
  }

  if (domains.has("entity-behavior")) {
    if (hasChunk) {
      domains.add("chunk-simulation");
    }
    if (hasCombat) {
      domains.add("combat-lifecycle");
    }
  }

  if (domains.has("persistence-recovery")) {
    domains.add("temporal-ownership");
    if (hasArena) {
      domains.add("arena-lifecycle");
    }
    if (hasInventory) {
      domains.add("inventory-state");
    }
  }

  if (domains.has("combat-lifecycle")) {
    if (hasEntity) {
      domains.add("entity-behavior");
    }
    domains.add("temporal-ownership");
  }

  if (domains.has("world-structure")) {
    domains.add("spatial-authority");
    domains.add("temporal-ownership");
  }
}

function applicable(
  world: GameplayWorldModel,
  domain: GameplayKnowledgeDomain,
): boolean {
  switch (domain) {
    case "arena-lifecycle":
    case "multiplayer-interleaving":
      return world.arenas.detected;
    case "chunk-simulation":
      return (
        world.chunks.tickingAreaAcquires > 0 ||
        world.chunks.tickingAreaReadinessStates > 0 ||
        world.chunks.readinessProbes > 0 ||
        world.chunks.entityResidencyObservability !== "absent"
      );
    case "entity-behavior":
      return world.entities.definitions > 0;
    case "combat-lifecycle":
      return (
        world.combat.hurtHandlers > 0 ||
        world.combat.deathHandlers > 0 ||
        world.combat.damageApplications > 0
      );
    case "inventory-state":
      return (
        world.inventory.regions > 0 ||
        world.inventory.grantRegions > 0 ||
        world.inventory.dropRegions > 0
      );
    case "persistence-recovery":
      return (world.persistence?.properties ?? 0) > 0;
    case "world-structure":
      return (
        world.structures.definitions > 0 ||
        world.structures.loads > 0 ||
        world.structures.runtimeLogicLoads > 0
      );
    case "economy-reward":
      return world.economy.sourceKinds.length > 0;
    case "spatial-authority":
      return (
        world.spatial.resolvedScriptEffects > 0 ||
        world.spatial.structurePlacements > 0 ||
        world.spatial.authority.configured
      );
    case "platform-constraints":
      return world.platformKnowledge.profileResolved;
    case "state-flow":
    case "temporal-ownership":
      return true;
  }
}

export function requiredKnowledgeDomainsForPreset(
  kind: GameplayAuditScenarioKind,
  world: GameplayWorldModel,
): readonly GameplayKnowledgeDomain[] {
  const domains = new Set<GameplayKnowledgeDomain>([
    "state-flow",
  ]);
  const addIfApplicable = (
    domain: GameplayKnowledgeDomain,
  ) => {
    if (applicable(world, domain)) add(domains, domain);
  };

  switch (kind) {
    case "full-journey":
      // Full journey is a composition scenario. Its knowledge set is
      // derived by the scenario compiler from the concrete child scenarios.
      break;
    case "solo":
    case "two-player":
    case "max-party":
    case "party-capacity-plus-one":
      addIfApplicable("arena-lifecycle");
      addIfApplicable("multiplayer-interleaving");
      break;
    case "disconnect-reconnect":
      addIfApplicable("arena-lifecycle");
      addIfApplicable("multiplayer-interleaving");
      addIfApplicable("combat-lifecycle");
      addIfApplicable("inventory-state");
      addIfApplicable("persistence-recovery");
      break;
    case "multi-arena-parallel":
    case "arena-capacity-plus-one":
      addIfApplicable("arena-lifecycle");
      addIfApplicable("multiplayer-interleaving");
      add(domains, "platform-constraints");
      addIfApplicable("chunk-simulation");
      break;
    case "arena-replica-integrity":
      addIfApplicable("arena-lifecycle");
      addIfApplicable("world-structure");
      addIfApplicable("multiplayer-interleaving");
      break;
    case "reload-recovery":
      addIfApplicable("persistence-recovery");
      addIfApplicable("inventory-state");
      addIfApplicable("entity-behavior");
      addIfApplicable("combat-lifecycle");
      break;
    case "deferred-ownership":
      add(domains, "temporal-ownership");
      addIfApplicable("arena-lifecycle");
      addIfApplicable("persistence-recovery");
      add(domains, "platform-constraints");
      addIfApplicable("chunk-simulation");
      break;
    case "terminal-collision":
      add(domains, "temporal-ownership");
      addIfApplicable("combat-lifecycle");
      addIfApplicable("economy-reward");
      addIfApplicable("arena-lifecycle");
      break;
    case "transaction-atomicity":
      addIfApplicable("economy-reward");
      addIfApplicable("inventory-state");
      addIfApplicable("persistence-recovery");
      add(domains, "temporal-ownership");
      break;
    case "simulation-distance":
      // The scenario itself proves that simulation ownership is material.
      // Missing ticking/readiness evidence must remain visible rather than
      // making the domain appear not applicable.
      add(domains, "chunk-simulation");
      add(domains, "platform-constraints");
      addIfApplicable("entity-behavior");
      addIfApplicable("arena-lifecycle");
      addIfApplicable("spatial-authority");
      break;
    case "progression-wave-integrity":
      domains.add("chunk-simulation");
      domains.add("platform-constraints");
      addIfApplicable("entity-behavior");
      addIfApplicable("combat-lifecycle");
      addIfApplicable("arena-lifecycle");
      add(domains, "temporal-ownership");
      break;
    case "information-correctness":
      addIfApplicable("economy-reward");
      addIfApplicable("inventory-state");
      addIfApplicable("persistence-recovery");
      addIfApplicable("arena-lifecycle");
      break;
    case "player-capability-integrity":
      addIfApplicable("arena-lifecycle");
      addIfApplicable("spatial-authority");
      add(domains, "platform-constraints");
      break;
    case "world-rule-authority":
      add(domains, "platform-constraints");
      addIfApplicable("entity-behavior");
      addIfApplicable("world-structure");
      break;
    case "client-server-reconciliation":
      add(domains, "platform-constraints");
      addIfApplicable("spatial-authority");
      addIfApplicable("world-structure");
      break;
    case "spatial-containment":
      addIfApplicable("spatial-authority");
      addIfApplicable("world-structure");
      addIfApplicable("arena-lifecycle");
      add(domains, "platform-constraints");
      break;
    case "repeated-run":
      addIfApplicable("arena-lifecycle");
      addIfApplicable("world-structure");
      addIfApplicable("entity-behavior");
      addIfApplicable("inventory-state");
      addIfApplicable("economy-reward");
      addIfApplicable("persistence-recovery");
      break;
  }

  expandConditionalKnowledgeDomains(
    domains,
    world,
  );
  return [...domains].sort();
}

/** One source neighborhood determines both scenario membership and Knowledge
 * demand. Neither result implies that the source behavior actually runs.
 */
export function prepareIntentScenarioScope(
  model: GameplayIntentModel,
  world: GameplayWorldModel,
): (node: GameplayIntentNode) => {
  readonly componentIds: readonly string[];
  readonly requiredDomains: readonly GameplayKnowledgeDomain[];
} {
  const neighborhood = prepareGameplayScenarioNeighborhood(model);
  // Knowledge demand depends only on kinds inside the current neighborhood.
  // Retain all node kinds for duplicate IDs (the previous filter did so);
  // neither this index nor a matching relation establishes proof.
  const kindsById = new Map<string, Set<GameplayIntentNode["kind"]>>();
  for (const node of model.nodes) {
    const kinds = kindsById.get(node.id) ?? new Set<GameplayIntentNode["kind"]>();
    kinds.add(node.kind);
    kindsById.set(node.id, kinds);
  }
  const edgesByFrom = new Map<string, GameplayIntentEdge[]>();
  for (const edge of model.edges) {
    if (edge.status === "hypothesis") continue;
    const edges = edgesByFrom.get(edge.from);
    if (edges) edges.push(edge);
    else edgesByFrom.set(edge.from, [edge]);
  }
  return node => {
    const componentIds = neighborhood(node.id);
    const relatedIds = new Set(componentIds);
    const relatedKinds = new Set<GameplayIntentNode["kind"]>();
    const relatedEdgeKinds = new Set<GameplayIntentEdgeKind>();
    for (const id of componentIds) {
      for (const kind of kindsById.get(id) ?? []) relatedKinds.add(kind);
      for (const edge of edgesByFrom.get(id) ?? []) {
        if (relatedIds.has(edge.to)) relatedEdgeKinds.add(edge.kind);
      }
    }
    const domains = semanticDomains(node, world, relatedKinds, relatedEdgeKinds);
    if (domains.has("chunk-simulation")) {
      domains.add("platform-constraints");
    }
    return {
      componentIds,
      requiredDomains: [...domains]
        .filter(
          (domain) =>
            domain === "chunk-simulation" ||
            domain === "platform-constraints" ||
            applicable(world, domain),
        )
        .sort(),
    };
  };
}

/** Preserve the standalone caller contract. */
export function assessIntentScenarioScope(
  node: GameplayIntentNode,
  model: GameplayIntentModel,
  world: GameplayWorldModel,
) {
  return prepareIntentScenarioScope(model, world)(node);
}

export function requiredKnowledgeDomainsForIntentScenario(
  node: GameplayIntentNode,
  model: GameplayIntentModel,
  world: GameplayWorldModel,
): readonly GameplayKnowledgeDomain[] {
  return assessIntentScenarioScope(node, model, world).requiredDomains;
}

export function buildGameplayKnowledgeRequirements(
  scenarioId: string,
  domains: readonly GameplayKnowledgeDomain[],
  scope: {
    readonly subjectIds?: readonly string[];
    readonly componentIds?: readonly string[];
  } = {},
  context: AnalysisExecutionContext = "REMOTE_GITHUB",
): readonly GameplayKnowledgeRequirement[] {
  const domainSet = new Set(domains);
  return domains.map((domain) => {
    const capabilityIds = capabilityIdsForDomain(
      domain,
      context,
    );
    const dependsOnRequirementIds =
      (DOMAIN_DEPENDENCIES[domain] ?? [])
        .filter((dependency) =>
          domainSet.has(dependency)
        )
        .map(
          (dependency) =>
            "knowledge:" +
            scenarioId +
            ":" +
            dependency,
        )
        .sort();
    return {
      id: "knowledge:" + scenarioId + ":" + domain,
      scenarioId,
      domain,
      reason:
        "Gameplay scenario requires " +
        domain +
        " evidence to close its causal chain.",
      capabilityIds,
      dependsOnRequirementIds,
      subjectIds: [...(scope.subjectIds ?? [])].sort(),
      componentIds: [...(scope.componentIds ?? [])].sort(),
    };
  });
}

export function expandGameplayKnowledgeRequirementIds(
  requirementIds: readonly string[],
  requirements: readonly GameplayKnowledgeRequirement[],
): readonly string[] {
  const byId = new Map(
    requirements.map((item) => [item.id, item]),
  );
  const expanded = new Set<string>();
  const visiting = new Set<string>();

  const visit = (id: string): void => {
    if (expanded.has(id) || visiting.has(id)) return;
    const requirement = byId.get(id);
    if (requirement === undefined) return;

    visiting.add(id);
    for (const dependencyId of requirement.dependsOnRequirementIds) {
      visit(dependencyId);
    }
    visiting.delete(id);
    expanded.add(id);
  };

  for (const id of requirementIds) {
    visit(id);
  }
  return [...expanded].sort();
}

export function buildGameplayKnowledgeReceipts(
  requirements: readonly GameplayKnowledgeRequirement[],
  world: GameplayWorldModel,
): readonly GameplayKnowledgeReceipt[] {
  const byId = new Map(
    requirements.map((requirement) => [
      requirement.id,
      requirement,
    ]),
  );
  const receipts = new Map<
    string,
    GameplayKnowledgeReceipt
  >();
  const visiting = new Set<string>();

  const resolve = (
    requirement: GameplayKnowledgeRequirement,
  ): GameplayKnowledgeReceipt => {
    const existing = receipts.get(requirement.id);
    if (existing) return existing;

    if (visiting.has(requirement.id)) {
      const cycleReceipt: GameplayKnowledgeReceipt = {
        requirementId: requirement.id,
        scenarioId: requirement.scenarioId,
        domain: requirement.domain,
        status: "BLOCKED_BY_PREREQUISITE",
        subjectIds: [...requirement.subjectIds],
        componentIds: [...requirement.componentIds],
        evidenceIds: [],
        knowledgeIds: [],
        capabilityIdsUsed: [],
        reason:
          "Required Inspection Graph contains a prerequisite cycle at " +
          requirement.id +
          ".",
      };
      receipts.set(requirement.id, cycleReceipt);
      return cycleReceipt;
    }

    visiting.add(requirement.id);
    const blockedDependencies: string[] = [];
    for (const dependencyId of
      requirement.dependsOnRequirementIds) {
      const dependency = byId.get(dependencyId);
      if (!dependency) {
        blockedDependencies.push(
          dependencyId + " (missing node)",
        );
        continue;
      }
      const receipt = resolve(dependency);
      if (receipt.status !== "SATISFIED") {
        blockedDependencies.push(dependencyId);
      }
    }
    visiting.delete(requirement.id);

    if (blockedDependencies.length > 0) {
      const receipt: GameplayKnowledgeReceipt = {
        requirementId: requirement.id,
        scenarioId: requirement.scenarioId,
        domain: requirement.domain,
        status: "BLOCKED_BY_PREREQUISITE",
        subjectIds: [...requirement.subjectIds],
        componentIds: [...requirement.componentIds],
        evidenceIds: [],
        knowledgeIds: [],
        capabilityIdsUsed: [],
        reason:
          "Required prerequisite inspection node(s) are not satisfied: " +
          blockedDependencies.sort().join(", ") +
          ".",
      };
      receipts.set(requirement.id, receipt);
      return receipt;
    }

    const capabilityIdsUsed =
      executedCapabilityIdsForDomain(
        world,
        requirement.domain,
      ).filter((capabilityId) =>
        requirement.capabilityIds.includes(
          capabilityId,
        )
      );
    const evidenceIds =
      domainEvidence(
        world,
        requirement.domain,
        requirement,
        requirements,
      );
    const knowledgeIds = knowledgeIdsForRequirement(
      world,
      requirement,
      requirements,
    );

    if (requirement.capabilityIds.length === 0) {
      const receipt: GameplayKnowledgeReceipt = {
        requirementId: requirement.id,
        scenarioId: requirement.scenarioId,
        domain: requirement.domain,
        status: "CAPABILITY_GAP",
        subjectIds: [...requirement.subjectIds],
        componentIds: [...requirement.componentIds],
        evidenceIds,
        knowledgeIds,
        capabilityIdsUsed: [],
        reason:
          "No analysis-planner capability is registered for this required gameplay knowledge domain.",
      };
      receipts.set(requirement.id, receipt);
      return receipt;
    }

    if (
      capabilityIdsUsed.length === 0 ||
      evidenceIds.length === 0 ||
      (
        requirement.domain === "platform-constraints" &&
        knowledgeIds.length === 0
      )
    ) {
      const receipt: GameplayKnowledgeReceipt = {
        requirementId: requirement.id,
        scenarioId: requirement.scenarioId,
        domain: requirement.domain,
        status: "MISSING_REQUIRED_KNOWLEDGE",
        subjectIds: [...requirement.subjectIds],
        componentIds: [...requirement.componentIds],
        evidenceIds: [],
        knowledgeIds: [],
        capabilityIdsUsed: [],
        reason:
          requirement.domain === "platform-constraints"
            ? "Platform capability/profile exists, but no decisive applicable platform relation claim is available for this scenario. A synthetic platform receipt alone cannot satisfy RIG."
            : "A registered capability exists, but no matching capability execution receipt returned to the scenario for this required domain.",
      };
      receipts.set(requirement.id, receipt);
      return receipt;
    }

    const receipt: GameplayKnowledgeReceipt = {
      requirementId: requirement.id,
      scenarioId: requirement.scenarioId,
      domain: requirement.domain,
      status: "SATISFIED",
      subjectIds: [...requirement.subjectIds],
      componentIds: [...requirement.componentIds],
      evidenceIds,
      knowledgeIds,
      capabilityIdsUsed,
      reason:
        requirement.domain === "platform-constraints"
          ? "Required platform knowledge is backed by an executed capability and at least one decisive applicable platform relation claim for this scenario."
          : "Required gameplay knowledge is present and tied to executed analysis capability receipt(s): " +
            capabilityIdsUsed.join(", ") +
            ".",
    };
    receipts.set(requirement.id, receipt);
    return receipt;
  };

  for (const requirement of requirements) {
    resolve(requirement);
  }

  return requirements.map(
    (requirement) => receipts.get(requirement.id)!,
  );
}
