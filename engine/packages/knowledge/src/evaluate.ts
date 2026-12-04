import { effectiveRelations } from "./effective.js";
import type {
  EffectiveKnowledgeProfile,
  KnowledgeCatalog,
  KnowledgeRelationKind,
} from "./types.js";

export type EvidenceState = "present" | "absent" | "unknown";

export interface KnowledgeEvidence {
  state: EvidenceState;
  sourceIds?: readonly string[];
  note?: string;
}

export type KnowledgeEvidenceMap = Readonly<Record<string, KnowledgeEvidence>>;

export interface KnowledgeRelationAssessment {
  relationId: string;
  kind: KnowledgeRelationKind;
  subject: string;
  object: string;
  status: "satisfied" | "violation" | "unknown";
  message: string;
  knowledgeSourceIds: readonly string[];
  evidenceSourceIds: readonly string[];
  diagnosticSeverity?: "info" | "minor" | "medium" | "critical";
  causalConsequences?: readonly string[];
  causalCorroborators?: Readonly<Record<string, readonly string[]>>;
  causalOutcomePredicates?: Readonly<Record<string, readonly string[]>>;
  causalCorroborationMinSources?: Readonly<Record<string, number>>;
}

function evidenceFor(
  evidence: KnowledgeEvidenceMap,
  key: string,
): KnowledgeEvidence {
  return evidence[key] ?? { state: "unknown" };
}

function alternatives(value: string): string[] {
  return value.split("|").map((item) => item.trim()).filter(Boolean);
}

export function assessKnowledgeRelations(
  catalog: KnowledgeCatalog,
  profile: EffectiveKnowledgeProfile,
  evidence: KnowledgeEvidenceMap,
): KnowledgeRelationAssessment[] {
  const results: KnowledgeRelationAssessment[] = [];

  for (const relation of effectiveRelations(catalog, profile)) {
    const subject = evidenceFor(evidence, relation.subject);
    const object = evidenceFor(evidence, relation.object);
    const evidenceIds = new Set<string>([
      ...(subject.sourceIds ?? []),
      ...(object.sourceIds ?? []),
    ]);

    if (relation.kind === "requires") {
      if (subject.state !== "present") continue;
      const status = object.state === "present"
        ? "satisfied"
        : object.state === "absent" ? "violation" : "unknown";
      results.push({
        relationId: relation.id,
        kind: relation.kind,
        subject: relation.subject,
        object: relation.object,
        status,
        message: status === "violation"
          ? `${relation.subject} requires ${relation.object}, but evidence marks it absent.`
          : status === "unknown"
          ? `${relation.subject} requires ${relation.object}, but current evidence cannot prove it.`
          : `${relation.subject} requirement ${relation.object} is satisfied.`,
        knowledgeSourceIds: relation.sourceIds,
        evidenceSourceIds: [...evidenceIds],
        ...(relation.diagnosticSeverity === undefined
          ? {}
          : { diagnosticSeverity: relation.diagnosticSeverity }),
        ...(relation.causalConsequences === undefined
          ? {}
          : { causalConsequences: relation.causalConsequences }),
        ...(relation.causalCorroborators === undefined
          ? {}
          : { causalCorroborators: relation.causalCorroborators }),
        ...(relation.causalOutcomePredicates === undefined
          ? {}
          : { causalOutcomePredicates: relation.causalOutcomePredicates }),
        ...(relation.causalCorroborationMinSources === undefined
          ? {}
          : {
              causalCorroborationMinSources:
                relation.causalCorroborationMinSources,
            }),
      });
      continue;
    }

    if (relation.kind === "requires-any") {
      if (subject.state !== "present") continue;
      const choices = alternatives(relation.object);
      const alternativesEvidence = choices.map((choice) => evidenceFor(evidence, choice));
      const states = alternativesEvidence.map((item) => item.state);
      for (const item of alternativesEvidence) {
        for (const sourceId of item.sourceIds ?? []) evidenceIds.add(sourceId);
      }
      const status = states.includes("present")
        ? "satisfied"
        : states.every((state) => state === "absent") ? "violation" : "unknown";
      results.push({
        relationId: relation.id,
        kind: relation.kind,
        subject: relation.subject,
        object: relation.object,
        status,
        message: status === "violation"
          ? `${relation.subject} requires one of ${choices.join(", ")}, but all are explicitly absent.`
          : status === "unknown"
          ? `${relation.subject} requires one of ${choices.join(", ")}, but evidence is incomplete.`
          : `${relation.subject} has a satisfied alternative requirement.`,
        knowledgeSourceIds: relation.sourceIds,
        evidenceSourceIds: [...evidenceIds],
        ...(relation.diagnosticSeverity === undefined
          ? {}
          : { diagnosticSeverity: relation.diagnosticSeverity }),
        ...(relation.causalConsequences === undefined
          ? {}
          : { causalConsequences: relation.causalConsequences }),
        ...(relation.causalCorroborators === undefined
          ? {}
          : { causalCorroborators: relation.causalCorroborators }),
        ...(relation.causalOutcomePredicates === undefined
          ? {}
          : { causalOutcomePredicates: relation.causalOutcomePredicates }),
        ...(relation.causalCorroborationMinSources === undefined
          ? {}
          : {
              causalCorroborationMinSources:
                relation.causalCorroborationMinSources,
            }),
      });
      continue;
    }

    if (relation.kind === "gates") {
      if (object.state !== "present") continue;
      const status = subject.state === "present"
        ? "satisfied"
        : subject.state === "absent" ? "violation" : "unknown";
      results.push({
        relationId: relation.id,
        kind: relation.kind,
        subject: relation.subject,
        object: relation.object,
        status,
        message: status === "violation"
          ? `${relation.object} is present while required gate ${relation.subject} is absent.`
          : status === "unknown"
          ? `${relation.object} is present but gate ${relation.subject} is unproven.`
          : `${relation.object} is backed by gate ${relation.subject}.`,
        knowledgeSourceIds: relation.sourceIds,
        evidenceSourceIds: [...evidenceIds],
        ...(relation.diagnosticSeverity === undefined
          ? {}
          : { diagnosticSeverity: relation.diagnosticSeverity }),
        ...(relation.causalConsequences === undefined
          ? {}
          : { causalConsequences: relation.causalConsequences }),
        ...(relation.causalCorroborators === undefined
          ? {}
          : { causalCorroborators: relation.causalCorroborators }),
        ...(relation.causalOutcomePredicates === undefined
          ? {}
          : { causalOutcomePredicates: relation.causalOutcomePredicates }),
        ...(relation.causalCorroborationMinSources === undefined
          ? {}
          : {
              causalCorroborationMinSources:
                relation.causalCorroborationMinSources,
            }),
      });
      continue;
    }

    if (relation.kind === "deactivates") {
      if (subject.state !== "present" || object.state === "unknown") continue;
      const status = object.state === "absent" ? "satisfied" : "violation";
      results.push({
        relationId: relation.id,
        kind: relation.kind,
        subject: relation.subject,
        object: relation.object,
        status,
        message: status === "violation"
          ? `${relation.subject} should deactivate ${relation.object}, but both are explicitly present.`
          : `${relation.subject} deactivation of ${relation.object} is reflected in evidence.`,
        knowledgeSourceIds: relation.sourceIds,
        evidenceSourceIds: [...evidenceIds],
        ...(relation.diagnosticSeverity === undefined
          ? {}
          : { diagnosticSeverity: relation.diagnosticSeverity }),
        ...(relation.causalConsequences === undefined
          ? {}
          : { causalConsequences: relation.causalConsequences }),
        ...(relation.causalCorroborators === undefined
          ? {}
          : { causalCorroborators: relation.causalCorroborators }),
        ...(relation.causalOutcomePredicates === undefined
          ? {}
          : { causalOutcomePredicates: relation.causalOutcomePredicates }),
        ...(relation.causalCorroborationMinSources === undefined
          ? {}
          : {
              causalCorroborationMinSources:
                relation.causalCorroborationMinSources,
            }),
      });
      continue;
    }

    if (relation.kind === "restores") {
      if (subject.state !== "present") continue;
      const status = object.state === "present"
        ? "satisfied"
        : object.state === "absent" ? "violation" : "unknown";
      results.push({
        relationId: relation.id,
        kind: relation.kind,
        subject: relation.subject,
        object: relation.object,
        status,
        message: status === "violation"
          ? `${relation.subject} should restore ${relation.object}, but evidence marks it absent.`
          : status === "unknown"
          ? `${relation.subject} should restore ${relation.object}, but restoration is unverified.`
          : `${relation.subject} restoration of ${relation.object} is satisfied.`,
        knowledgeSourceIds: relation.sourceIds,
        evidenceSourceIds: [...evidenceIds],
        ...(relation.diagnosticSeverity === undefined
          ? {}
          : { diagnosticSeverity: relation.diagnosticSeverity }),
        ...(relation.causalConsequences === undefined
          ? {}
          : { causalConsequences: relation.causalConsequences }),
        ...(relation.causalCorroborators === undefined
          ? {}
          : { causalCorroborators: relation.causalCorroborators }),
        ...(relation.causalOutcomePredicates === undefined
          ? {}
          : { causalOutcomePredicates: relation.causalOutcomePredicates }),
        ...(relation.causalCorroborationMinSources === undefined
          ? {}
          : {
              causalCorroborationMinSources:
                relation.causalCorroborationMinSources,
            }),
      });
    }
  }

  return results.sort((a, b) =>
    a.status.localeCompare(b.status) ||
    a.relationId.localeCompare(b.relationId)
  );
}
