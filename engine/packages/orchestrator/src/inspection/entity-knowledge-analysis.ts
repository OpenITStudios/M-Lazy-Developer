import type { KnowledgeCatalog } from "../../../knowledge/src/index.js";
import {
  assessEntityKnowledge,
  type EntityKnowledgeFinding,
} from "../../../knowledge/src/index.js";
import type { EffectiveKnowledgeProfile } from "../../../knowledge/src/index.js";
import type { ParsedEntityDefinition } from "../../../../analyzers/entities/src/index.js";
import { deriveEntityStateGraph } from "../../../../analyzers/entities/src/index.js";
import { extractNavigationCapabilities } from "../../../../analyzers/entities/src/index.js";
import { extractTargetingSemantics } from "../../../../analyzers/entities/src/index.js";
import { extractAttackSemantics } from "../../../../analyzers/entities/src/index.js";
import { extractSensorSemantics } from "../../../../analyzers/entities/src/index.js";
import { analyzeEntityTransitionReachability } from "../../../../analyzers/entities/src/index.js";

export interface EntityStateKnowledgeFinding extends EntityKnowledgeFinding {
  stateId: string;
  activeGroups: string[];
  viaEvent?: string;
}

export interface EntityKnowledgeAnalysis {
  identifier?: string;
  runtimeIdentifier?: string;
  states: number;
  eventEdges: number;
  targetingProviders: number;
  configuredTargetProviders: number;
  attackBehaviors: number;
  sensors: number;
  configuredSensorEvents: number;
  reachableEvents: number;
  brokenTransitions: number;
  internallyUnreachedEvents: number;
  findings: EntityStateKnowledgeFinding[];
  staticAnalysisLimits: string[];
}

export function analyzeEntityWithKnowledge(
  entity: ParsedEntityDefinition,
  catalog: KnowledgeCatalog,
  profile: EffectiveKnowledgeProfile,
  externalRootEvents: readonly string[] = [],
): EntityKnowledgeAnalysis {
  const graph = deriveEntityStateGraph(entity);
  const findings: EntityStateKnowledgeFinding[] = [];
  let targetingProviders = 0;
  let configuredTargetProviders = 0;
  let attackBehaviors = 0;
  let sensors = 0;
  let configuredSensorEvents = 0;

  for (const state of graph.candidates) {
    const navigation = extractNavigationCapabilities(state);
    const targeting = extractTargetingSemantics(state);
    targetingProviders += targeting.length;
    configuredTargetProviders += targeting.filter(
      (item) => item.configuredTargetTypes > 0,
    ).length;

    const targetingCapabilities = targeting.flatMap((item) => item.capabilities);
    const attacks = extractAttackSemantics(state);
    const sensorSemantics = extractSensorSemantics(state);
    attackBehaviors += attacks.length;
    sensors += sensorSemantics.length;
    configuredSensorEvents += sensorSemantics.filter((item) => item.emittedEvents.length > 0).length;
    const attackCapabilities = attacks.flatMap((item) => item.capabilities);
    // These two predicates describe the owning component's configuration.
    // Other capabilities (such as a target provider for a pursuing goal) are entity-wide.
    const sensorCapabilities = sensorSemantics.flatMap((item) => item.capabilities);
    const componentCapabilities = new Map(
      [...targeting, ...sensorSemantics].map((item) => [item.component, item.capabilities] as const),
    );

    for (const finding of assessEntityKnowledge(catalog, profile, {
      activeComponents: state.activeComponents,
      availableCapabilities: [
        ...navigation.capabilities,
        ...targetingCapabilities.filter((value) => value !== "targeting:configured-entity-types"),
        ...attackCapabilities,
        ...sensorCapabilities.filter((value) => value !== "sensor:configured-event"),
      ],
      componentCapabilities,
    })) {
      findings.push({
        ...finding,
        stateId: state.id,
        activeGroups: [...state.activeGroups],
        ...(state.viaEvent ? { viaEvent: state.viaEvent } : {}),
      });
    }
  }

  const reachability = analyzeEntityTransitionReachability(entity, {
    externalRootEvents,
  });
  const brokenTransitions =
    reachability.undefinedSensorEvents.length +
    reachability.undefinedTriggeredEvents.length +
    reachability.missingComponentGroups.length;

  const staticAnalysisLimits: string[] = [...(graph.staticAnalysisLimits ?? [])];
  if (entity.runtimeIdentifier) {
    staticAnalysisLimits.push(
      `runtime_identifier=${entity.runtimeIdentifier} may add engine-code behavior not represented in entity JSON.`,
    );
  }

  return {
    ...(entity.identifier ? { identifier: entity.identifier } : {}),
    ...(entity.runtimeIdentifier ? { runtimeIdentifier: entity.runtimeIdentifier } : {}),
    states: graph.candidates.length,
    eventEdges: graph.eventEdges.length,
    targetingProviders,
    configuredTargetProviders,
    attackBehaviors,
    sensors,
    configuredSensorEvents,
    reachableEvents: reachability.reachableEvents.length,
    brokenTransitions,
    internallyUnreachedEvents: reachability.internallyUnreachedEvents.length,
    findings,
    staticAnalysisLimits,
  };
}
