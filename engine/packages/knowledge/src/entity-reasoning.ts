import type {
  EffectiveKnowledgeProfile,
  KnowledgeCatalog,
} from "./types.js";
import { effectiveRelations } from "./effective.js";

export interface EntityKnowledgeState {
  activeComponents: readonly string[];
  availableCapabilities?: readonly string[];
  /** Configuration evidence belonging to one active component, not its siblings. */
  componentCapabilities?: ReadonlyMap<string, readonly string[]>;
}

export interface EntityKnowledgeFinding {
  relationId: string;
  sourceIds: string[];
  subject: string;
  requirement: string;
  message: string;
  severity: "info" | "warning";
}

export function assessEntityKnowledge(
  catalog: KnowledgeCatalog,
  profile: EffectiveKnowledgeProfile,
  state: EntityKnowledgeState,
): EntityKnowledgeFinding[] {
  const active = new Set(state.activeComponents);
  const capabilities = new Set(state.availableCapabilities ?? []);
  const relations = effectiveRelations(catalog, profile);
  const findings: EntityKnowledgeFinding[] = [];

  for (const relation of relations) {
    const subject = relation.subject;
    if (!active.has(subject) ||
        (relation.kind !== "requires" && relation.kind !== "requires-any")) continue;

    const local = state.componentCapabilities?.get(subject);
    const hasRequirement = (value: string) =>
      active.has(value) || capabilities.has(value) || local?.includes(value) === true;
    const choices = relation.kind === "requires"
      ? [relation.object]
      : relation.object.split("|").map((value) => value.trim()).filter(Boolean);
    if (choices.some(hasRequirement)) continue;

    findings.push({
      relationId: relation.id,
      sourceIds: [...relation.sourceIds],
      subject,
      requirement: relation.object,
      severity: relation.diagnosticSeverity === "info" ? "info" : "warning",
      message: relation.diagnosticHint ?? (relation.kind === "requires"
        ? `${subject} requires ${relation.object} according to knowledge catalog.`
        : `${subject} requires at least one of: ${choices.join(", ")}.`),
    });
  }

  return findings.sort((a, b) =>
    a.subject.localeCompare(b.subject) ||
    a.relationId.localeCompare(b.relationId)
  );
}
