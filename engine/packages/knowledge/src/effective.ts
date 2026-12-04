import type {
  EffectiveKnowledgeProfile,
  KnowledgeCatalog,
  KnowledgeFact,
  KnowledgeRelation,
  VersionScope,
} from "./types.js";
import { compareDottedNumericVersions, compareScriptSemver } from "../../runtime-profile/src/index.js";

function versionMatches(
  profile: EffectiveKnowledgeProfile,
  scope: VersionScope | undefined,
): boolean {
  if (!scope) return true;

  const bounds = [
    [profile.minecraftVersion, scope.minMinecraftVersion, "min"],
    [profile.minecraftVersion, scope.maxMinecraftVersion, "max"],
    [profile.formatVersion, scope.minFormatVersion, "min"],
    [profile.formatVersion, scope.maxFormatVersion, "max"],
  ] as const;
  for (const [actual, bound, direction] of bounds) {
    if (!bound) continue;
    const comparison = actual === undefined
      ? undefined
      : compareDottedNumericVersions(actual, bound);
    if (comparison === undefined ||
        (direction === "min" && comparison < 0) ||
        (direction === "max" && comparison > 0)) return false;
  }

  if (scope.scriptModule) {
    const actual = profile.scriptModules?.[scope.scriptModule];
    if (!actual) return false;
    if (scope.scriptModuleVersion) {
      const comparison = compareScriptSemver(actual, scope.scriptModuleVersion);
      if (comparison === undefined || comparison < 0) return false;
    }
  }

  return true;
}

function applicabilityMatches(
  applicability: KnowledgeFact["applicability"],
  profile: EffectiveKnowledgeProfile,
): boolean {
  if (!applicability.editions.includes(profile.edition)) return false;

  for (const experiment of applicability.experiments ?? []) {
    if (!profile.experiments?.includes(experiment)) return false;
  }

  return versionMatches(profile, applicability.versions);
}

export function knowledgeFactApplies(
  fact: KnowledgeFact,
  profile: EffectiveKnowledgeProfile,
): boolean {
  return applicabilityMatches(fact.applicability, profile);
}

export function knowledgeRelationApplies(
  relation: KnowledgeRelation,
  profile: EffectiveKnowledgeProfile,
): boolean {
  return applicabilityMatches(relation.applicability, profile);
}

export function effectiveKnowledge(
  catalog: KnowledgeCatalog,
  profile: EffectiveKnowledgeProfile,
): KnowledgeFact[] {
  return catalog.facts
    .filter((fact) => knowledgeFactApplies(fact, profile))
    .sort((a, b) => a.domain.localeCompare(b.domain) || a.id.localeCompare(b.id));
}

export function effectiveRelations(
  catalog: KnowledgeCatalog,
  profile: EffectiveKnowledgeProfile,
): KnowledgeRelation[] {
  return (catalog.relations ?? [])
    .filter((relation) => knowledgeRelationApplies(relation, profile))
    .sort((a, b) => a.domain.localeCompare(b.domain) || a.id.localeCompare(b.id));
}
