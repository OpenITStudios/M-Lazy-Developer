/** Read-only, human-facing projection of the canonical Map Audit Output V2.
 * Never creates findings, closes checkpoints, or supplies runtime proof.
 * Keep report assembly and source-state decisions in map-audit-output-v2.ts.
 */
import { parseLocalizedStageKey } from "../inspection/gameplay-intent-resource-text.js";
import { operatorMapTestStageFor } from "../map-audit-admission.js";
import type {
  ScriptWaveStage,
  ScriptAuthoredGameplayEntry,
  ScriptAuthoredContentCollection,
} from "../../../../analyzers/scripts/src/index.js";
import {
  reconstructMapNativePlayerFacingContracts,
  type GameplayIntentModel,
} from "../../../gameplay-intent/src/index.js";
import type { GameplayArchitectureNavigation } from "../inspection/gameplay-scenario-model.js";
import type { AuditModelTaskPacket } from "../map-audit-model-task.js";
import type { ReadyAuditCandidateGroup } from "../map-audit-candidate-grouping.js";
import type { AuditValidationTestGroup } from "../map-audit-validation-plan.js";
import type { MapAuditOutputV2 } from "../map-audit-output-v2.js";
import {
  CANONICAL_PLAYER_FLOW_STAGES,
  scenarioCrossPhaseReviewStages,
  type GameplayAuditScenarioKind,
} from "../../../diagnostic-reasoning/src/gameplay-audit-scenario-preset.js";


/**
 * Read-only operator projection of existing selected-map Gameplay Contract.
 * This is not a second parser, gameplay graph, or bug/proof decision.
 * Duplicate locale definitions share a source call; show that attempt once
 * per exact [translation key, API evidence ID], without guessing the locale.
 */
function authoredUiMessageRoutes(model: GameplayIntentModel): readonly {
  readonly key: string;
  readonly receiverType: string;
  readonly method: string;
  readonly sourceLocator: string;
  readonly handoffs: number;
}[] {
  const unique = new Map<string, {
    key: string; receiverType: string; method: string;
    sourceLocator: string; handoffs: number;
  }>();
  for (const candidate of reconstructMapNativePlayerFacingContracts(model)) {
    if (candidate.sourceStatus !== "EXACT_AUTHORED_UI_SEND_ATTEMPT") continue;
    for (const call of candidate.authoredUiSendCalls) {
      const key = JSON.stringify([candidate.key, call.apiCallEvidenceId]);
      if (unique.has(key)) continue;
      unique.set(key, {
        key: candidate.key, receiverType: call.receiverType,
        method: call.method, sourceLocator: call.sourceLocator,
        handoffs: call.valueFlow?.hops.length ?? 0,
      });
    }
  }
  return [...unique.values()].sort((a, b) =>
    a.key.localeCompare(b.key) ||
    a.sourceLocator.localeCompare(b.sourceLocator) ||
    a.method.localeCompare(b.method));
}

/** A duplicate evidence ID cannot supply an exact source locator in any
 * read-only operator view, even if one record belongs to the selected map.
 * This mirrors the canonical report's fail-closed ownership requirement.
 */
function uniquelyOwnedIntentEvidence(model: GameplayIntentModel) {
  const byId = new Map<string, GameplayIntentModel["evidence"][number]>();
  const duplicates = new Set<string>();
  for (const evidence of model.evidence) {
    if (byId.has(evidence.id)) duplicates.add(evidence.id);
    else byId.set(evidence.id, evidence);
  }
  for (const id of duplicates) byId.delete(id);
  return byId;
}

function pendingCounterproofSearch(
  finding: MapAuditOutputV2["bugs"][number],
): boolean {
  return finding.status === "NEED_VALIDATION" &&
    finding.reasoning?.unresolvedPredicates.some(id =>
      id.endsWith(":counterproof-clearance:none")) === true;
}

/**
 * The operator's FINAL summary has two finding categories: Bug and Design
 * Mismatch. PROVEN / NEED_VALIDATION are visible per-finding proof labels;
 * candidates remain unproven until source-scoped proof closes them.
 * SAFE remains internal. All unresolved material uses NEED_VALIDATION as
 * the sole operator-facing term, including unclassified proof work; canonical
 * issue status and audit obligations retain distinct internal semantics.
 * Canonical V2 and detailed technical evidence are unchanged by this view.
 */

/**
 * Source-bound operator navigation over the EXISTING map audit report.
 * QA preset questions are never treated as evidence that a map implements
 * those phases. Exact selected-source subjects and directed source relations
 * remain distinct from player chronology, actual UI and runtime proof.
 *
 * Keep game-subject scope independent: a feature shared by several games is
 * not silently assigned to one mode. Source-defined phases are not coerced
 * into generic lifecycle buckets based on lexical similarity.
 */
function formatSourceBoundGameplayFlowReview(
  report: MapAuditOutputV2,
  intent: GameplayIntentModel,
): readonly string[] {
  type Stage = (typeof CANONICAL_PLAYER_FLOW_STAGES)[number];
  // Only operator-friendly labels are local. Canonical stage names and
  // ordering come from one diagnostic owner; not a second stage registry.
  const descriptions: Record<Stage, {
    readonly group: string;
    readonly questions: string;
  }> = {
    ENTRY_JOIN: {group: "A. Entry / Waiting Lobby",
      questions: "Connect, spawn, selection and waiting if authored"},
    READY_START: {group: "B. Ready / Countdown",
      questions: "Role, quorum, countdown, cancellation if authored"},
    SETUP: {group: "B. Setup / Match Start",
      questions: "Arena readiness, teleport, loadout and start commit if authored"},
    ACTIVE_GAMEPLAY: {group: "C. Active Gameplay",
      questions: "Permitted inputs and mechanics actually found"},
    PROGRESSION: {group: "C. Progression",
      questions: "Objectives, stages, checkpoints and live score when applicable"},
    TERMINAL: {group: "D. Completion / Exit",
      questions: "Authored exit, final result, reward and UI when applicable"},
    CLEANUP_REPLAY: {group: "E. Cleanup / Return / Replay",
      questions: "Cancellation, release, restore, return and reuse if authored"},
    RECOVERY: {group: "F. Cross-Phase Recovery",
      questions: "Reconnect, respawn, reload and interruption at relevant boundaries"},
  };
  const phases = CANONICAL_PLAYER_FLOW_STAGES.map(stage => ({
    stage, ...descriptions[stage],
  }));
  const compact = (value: string): string =>
    value.replace(/\s+/g, " ").trim().slice(0, 120);
  const selectedEvidence = new Map([...uniquelyOwnedIntentEvidence(intent)]
    .filter(([, evidence]) => evidence.scope === "selected-artifact"));
  const locatorFor = (ids: readonly string[]): readonly string[] =>
    [...new Set(ids.flatMap(id => {
      const locator = selectedEvidence.get(id)?.locator;
      return locator && locator.trim() ? [locator] : [];
    }))].sort();
  const graph = report.gameplayStructure;
  const sourceFeatures = (graph?.features ?? [])
    .filter(feature => feature.grounding === "SOURCE_EVIDENCED" &&
      feature.sourceEvidenceIds.some(id => selectedEvidence.has(id)));
  const sourcePhaseFeatures = sourceFeatures.filter(f => f.kind === "phase");
  const checks = report.qaCoverage?.checks ?? [];
  const presetScenarios = (graph?.scenarios ?? []).filter(item =>
    item.id.startsWith("preset:"));
  const out: string[] = [
    "",
    "## Player Journey / Source-Bound Flow QA (NOT AN EXECUTED PLAYTHROUGH)",
    "Ordered stages are an applicability/reachability INVESTIGATION PLAN, " +
      "not an observed player sequence. World/pack initialization belongs " +
      "to LOAD/DISCOVERY. Lobby, scoring, results, rewards, replay and " +
      "multiplayer are conditional on the selected map.",
  ];

  // Source game subjects and scoped mode hints must not be blended:
  // one game can have several hints, and one source subject can be shared.
  const scopes = report.qaCoverage?.gameScopes ?? [];
  const modes = report.qaCoverage?.modeClassifications ?? [];
  if (scopes.length > 0) {
    out.push("**Selected-source game subjects (direct authored edges only):**");
    for (const group of scopes.slice(0, 8)) {
      const attachedModes = modes.filter(mode =>
        mode.gameSubjectId === group.gameSubjectId);
      const sourceRelations = group.directRelations.filter(relation =>
        relation.edgeEvidenceIds.some(id => selectedEvidence.has(id)));
      const related = sourceRelations.slice(0, 3).map(relation => {
        const subject = sourceFeatures.find(feature =>
          feature.id === relation.relatedSubjectId);
        return compact(subject?.label ?? relation.relatedSubjectId) +
          " [" + relation.edgeKind + "; " + relation.relatedKind + "]";
      });
      const sourceLocations = locatorFor(group.sourceEvidenceIds);
      out.push(
        "- " + compact(group.gameLabel) + " [" + group.gameSubjectId + "]: " +
          sourceRelations.length + " current direct relation(s)" +
          (group.omittedDirectRelations > 0
            ? "; +" + group.omittedDirectRelations + " omitted source relation(s)" : "") +
          "; shared subject(s) " + group.sharedSubjectIds.length +
          ". This does NOT establish gameplay or mode activation.",
        attachedModes.length > 0
          ? "  Mode hints (NOT runtime verification): " +
            attachedModes.map(mode => compact(mode.modeId) + " [" +
              mode.status + "; " + mode.mapType + "/" + mode.playerMode + "]").join("; ")
          : "  Mode classification: UNRESOLVED for this source game.",
        related.length > 0
          ? "  Exact source-linked subjects: " + related.join("; ") + "."
          : "  No exact source-linked feature shown; do not borrow sibling game mechanics.",
        sourceLocations.length > 0
          ? "  Game source: " + sourceLocations.slice(0, 2).join("; ") + "."
          : "  Game source locator: UNRESOLVED.",
      );
    }
    if (scopes.length > 8 || (report.qaCoverage?.omittedGameScopes ?? 0) > 0) {
      out.push("Additional source game subjects not shown: " +
        (scopes.length - 8 > 0 ? scopes.length - 8 : 0) +
        "; upstream omitted: " + (report.qaCoverage?.omittedGameScopes ?? 0) +
        ". Partial projection is not complete map coverage.");
    }
  } else {
    out.push("No exact source-linked game-subject group is available. " +
      "Do not infer a default minigame, waiting lobby or winning rule.");
  }
  const unscoped = report.qaCoverage?.unscopedActivitySubjectIds ?? [];
  if (unscoped.length > 0) out.push(
    "Unassigned source activity subjects: " + unscoped.length +
      (report.qaCoverage?.omittedUnscopedActivities
        ? "; +" + report.qaCoverage.omittedUnscopedActivities + " omitted"
        : "") + ". These must not inherit a neighboring game's rules.");

  out.push("**Canonical flow questions (optional mechanics require source evidence):**");
  for (const phase of phases) {
    const primary = presetScenarios.filter(s =>
      s.gameplayStage === phase.stage);
    const cross = presetScenarios.filter(s =>
      s.gameplayStage !== phase.stage &&
      scenarioCrossPhaseReviewStages(
        s.label as GameplayAuditScenarioKind).includes(phase.stage));
    const scenarioIds = new Set([...primary, ...cross].map(s => s.id));
    const linkedQa = checks.filter(check =>
      scenarioIds.has(check.scenarioId));
    const exactLabelPhases = sourcePhaseFeatures.filter(f =>
      f.label.trim() === phase.stage);
    out.push(
      "- **" + phase.group + " [" + phase.stage + "]**: " + phase.questions + ".",
      "  QA questions: " + primary.length + " primary / " + cross.length +
        " cross-phase scenario(s), " + linkedQa.length +
        " linked QA ID(s); shared pointers, NOT executed tests or PASS.",
      "  Exact phase-label SOURCE candidate(s): " + exactLabelPhases.length +
        (exactLabelPhases.length
          ? " (" + exactLabelPhases.slice(0, 2)
            .map(f => compact(f.label) + " @ " +
              (locatorFor(f.sourceEvidenceIds)[0] ?? "UNKNOWN")).join("; ") + ")"
          : "; phase activation/absence UNRESOLVED") + ".",
    );
  }
  const sourceDefined = sourcePhaseFeatures.filter(f =>
    !phases.some(phase => phase.stage === f.label.trim()));
  if (sourceDefined.length > 0) {
    out.push(
      "**Source-defined phase subjects (NOT forced into template):**",
      ...sourceDefined.slice(0, 12).map(f =>
        "- " + compact(f.label) + " [" + f.id + "] @ " +
          (locatorFor(f.sourceEvidenceIds)[0] ?? "UNKNOWN") +
          " — authored/inferred source label, NOT a verified player phase."),
    );
    if (sourceDefined.length > 12) out.push(
      "Additional source-defined phase subjects: " +
        (sourceDefined.length - 12) + " (retained in canonical graph).");
  }

  // Existing journey candidates encode exact directed selected-source edges
  // and source-join gaps. Display their own order without interpreting it as
  // a runtime sequence or attributing paths to unverified game modes.
  const journeys = graph?.gameplayJourneyCandidates ?? [];
  const currentJourneys = journeys.filter(journey =>
    journey.interpretation?.steps.some(step =>
      step.sourceEvidenceIds.some(id => selectedEvidence.has(id))));
  out.push("**Directed selected-source journey candidates (NOT player chronology):**");
  for (const journey of currentJourneys.slice(0, 5)) {
    const interpretation = journey.interpretation!;
    const steps = interpretation.steps
      .slice(0, 7).map(step => compact(step.label) +
        " [" + step.kind + "]").join(" -> ");
    const relatedSource = interpretation.relationships
      .slice(0, 3).map(relation => relation.kind + " @ " +
        (locatorFor(relation.sourceEvidenceIds)[0] ?? "UNKNOWN"));
    const touchedGames = scopes.filter(group =>
      journey.subjectIds.includes(group.gameSubjectId));
    out.push(
      "- " + journey.id + " [" + journey.boundary + "]: " + steps +
        (interpretation.steps.length > 7 ? " -> ... (truncated)" : ""),
      "  Source-directed edges: " +
        (relatedSource.length ? relatedSource.join("; ") : "UNRESOLVED") +
        ". Gameplay timing, guards and actual path are NOT established.",
      "  Source game-subject membership: " +
        (touchedGames.length > 0
          ? touchedGames.map(group => compact(group.gameLabel)).join("; ")
          : "UNRESOLVED") +
        "; mode/arena/player scope remains unverified.",
    );
    if (interpretation.sourceJoinGap) out.push(
      "  Unproven source join at " + interpretation.sourceJoinGap.viaSubjectId +
      ": " + interpretation.sourceJoinGap.missingProof +
      ". Do NOT bridge across this gap.");
    if (interpretation.missingUnderstanding.length > 0) out.push(
      "  Pending understanding: " +
      interpretation.missingUnderstanding.slice(0, 4).join("; ") +
      (interpretation.missingUnderstanding.length > 4 ? "; ..." : "") + ".");
  }
  if (!currentJourneys.length) out.push(
    "No current selected-source directed journey has an admissible " +
    "interpretation. This is UNKNOWN, not proof that the map lacks gameplay.");
  if (currentJourneys.length > 5 ||
      (graph?.gameplayJourneyTruncated ?? false)) out.push(
    "More journey candidates remain in the canonical graph: " +
    Math.max(0, currentJourneys.length - 5) +
    "; producer truncated=" + String(graph?.gameplayJourneyTruncated ?? false) +
    ". Do not infer a complete player route from this preview.");
  const unplaced = graph?.unplacedFeatureIds ?? [];
  const unrepresented = journeys.length - currentJourneys.length;
  const universalQa = checks.filter(c =>
    c.scenarioId === "preset:journey:full");
  out.push(
    "Universal journey QA ID(s): " + universalQa.length +
      " (counted once, never a phase PASS).",
    "Unplaced source features: " + unplaced.length +
      "; uninterpreted/unsourced directed journey candidates: " +
      unrepresented + ". Resolve these through existing UNDERSTAND/PROVE owners.",
    "Applicability: REQUIRED for selected-map identity and complete source/flow " +
      "accounting; CONDITIONAL_ACTIVE only with current-artifact evidence; " +
      "NOT_APPLICABLE requires affirmative source/design evidence plus adequate " +
      "coverage; otherwise UNRESOLVED. These are routing labels, not new " +
      "proof states. No phase name, code label or QA count proves gameplay PASS.",
    "",
  );
  return out;
}

/**
 * Read-only Skills Probe/QA coverage honesty. The selected-map method matches
 * are existing bounded model task references, NEVER an executable tester.
 * Canonical Audit Obligations own missing proof; absence of a matching
 * external reference never proves a probe capability is absent.
 */
function formatSelectedMapProbeCoverage(
  report: MapAuditOutputV2,
  intent: GameplayIntentModel,
  modelTaskPackets?: readonly AuditModelTaskPacket[],
): readonly string[] {
  const sourceEvidence = new Map(intent.evidence
    .filter(item => item.scope === "selected-artifact")
    .map(item => [item.id, item] as const));
  const compact = (value: string): string =>
    value.replace(/\s+/g, " ").trim().slice(0,190);
  const sourceLocators = (ids: readonly string[]): readonly string[] =>
    [...new Set(ids.flatMap(id => {
      const location = sourceEvidence.get(id)?.locator;
      return location && location.trim() ? [location] : [];
    }))].sort();
  const obligations = report.auditObligations ?? [];
  const methodOrSemanticGaps = obligations.filter(item =>
    item.source === "detection-gap" || item.source === "knowledge-gap");
  const runtimeProofGaps = obligations.filter(item =>
    item.source === "runtime-proof");
  const otherObligations = obligations.length -
    methodOrSemanticGaps.length - runtimeProofGaps.length;
  const matched = (modelTaskPackets ?? []).flatMap(task =>
    (task.developerPractice?.items ?? []).flatMap(guide => {
      const ids = guide.matchingEvidenceIds.filter(id =>
        sourceEvidence.has(id));
      if (ids.length === 0) return [];
      return [{
        taskId: task.id,
        patternId: guide.patternId,
        sourceId: guide.sourceId,
        locators: sourceLocators(ids),
        upstream: guide.upstreamProbes ?? [],
      }];
    }));
  const uniqueMethodMatches = [...new Map(matched
    .map(item => [item.taskId + "::" + item.patternId, item] as const))
    .values()].sort((a, b) =>
      a.taskId.localeCompare(b.taskId) ||
      a.patternId.localeCompare(b.patternId));
  const qa = report.qaCoverage;
  const out: string[] = [
    "",
    "## Skills Probe / QA Coverage (METHOD REFERENCES ARE NOT TEST EXECUTION)",
    "Current-map understanding and QA questions are distinct from upstream " +
      "Skills Probe sample results. The upstream versioned examples are " +
      "source references; only a genuinely executed current-map check may " +
      "claim execution or a measured gameplay result.",
    "Selected QA requirements: " + (qa?.selected ?? "UNAVAILABLE") +
      "; exact proven QA violations: " + (qa?.confirmedViolations ?? 0) +
      "; whole-requirement PASS from QA routing: " + (qa?.proofBound ?? 0) +
      ". These are not counts of Skills Probe tests run.",
    "Outstanding canonical Audit Obligations: " + obligations.length +
      " (semantic/knowledge gaps: " + methodOrSemanticGaps.length +
      "; external-only native-runtime evidence limits (outside ChatGPT QA): " + runtimeProofGaps.length +
      "; other audit/source obligations: " + otherObligations + ").",
  ];
  if (modelTaskPackets === undefined) {
    out.push(
      "Bounded source-matched Probe references are not part of this final " +
      "report input. Their availability and selected-map execution remain " +
      "UNVERIFIED, not unsupported.");
  } else {
    out.push(
      "Matched developer/Probe source-reference guidance in current model " +
        "tasks: " + uniqueMethodMatches.length + " task-method match(es) " +
        "across " + modelTaskPackets.length +
        " task(s). This is NOT an exhaustive Probe capability inventory.",
    );
    const revisionPairs = [...new Set(modelTaskPackets
      .filter(task => (task.developerPractice?.items.length ?? 0) > 0)
      .map(task => (task.developerPractice!.developerSourceRelease ?? "UNKNOWN") +
        " | " + (task.developerPractice!.probeInstalledSkillsLockTag ?? "UNKNOWN")))].sort();
    for (const pair of revisionPairs.slice(0, 2)) {
      const [developerTag, probeTag] = pair.split(" | ");
      out.push("Developer Skills / Skills Probe source versions: " + pair +
        (developerTag === probeTag
          ? " — matching declared tags, NOT native Minecraft or source-byte proof."
          : " — DIFFERENT/UNKNOWN releases; explicit compatibility review required."));
    }
    if (revisionPairs.length > 2) out.push(
      "Additional independent revision pairs not shown: " + (revisionPairs.length - 2) + ".");

    for (const item of uniqueMethodMatches.slice(0, 3)) {
      out.push(
        "- Reference " + compact(item.patternId) + " for " +
          compact(item.taskId) + " (source method " +
          compact(item.sourceId) + ").",
        "  Current map source: " +
          (item.locators.length
            ? item.locators.slice(0, 2).map(compact).join("; ")
            : "exact source locator not shown") +
          ". Reference matched, NOT executed on this map.",
      );
      if (item.upstream.length > 0) {
        const upstream = item.upstream[0]!;
        out.push(
          "  Upstream historical Probe report: " +
            compact(upstream.id) + " [" + compact(upstream.status) +
            "]; original fixture/revision only, NOT current-map proof.");
      }
    }
    if (uniqueMethodMatches.length > 3) out.push(
      "Additional matched reference pointers not displayed: " +
        (uniqueMethodMatches.length - 3) + ".");
    if (uniqueMethodMatches.length === 0) out.push(
      "No current bounded model task has an eligible source-matched " +
      "method reference. This does NOT demonstrate a missing or broken " +
      "Skills Probe capability; investigate selected-map source and " +
      "version compatibility before concluding that.");
  }
  for (const [label,items] of [
    ["Checker / knowledge proof not yet established", methodOrSemanticGaps],
    ["Minecraft-native observation — OUTSIDE ChatGPT QA scope (not an executable task)", runtimeProofGaps],
  ] as const) {
    if (items.length === 0) continue;
    out.push("**" + label + ":**");
    for (const item of items.slice(0, 3)) {
      const locators = sourceLocators(item.evidenceIds);
      out.push(
        "- " + compact(item.title) + " [" + compact(item.id) + "]" +
          (locators.length
            ? " @ " + locators.slice(0, 2).map(compact).join("; ")
            : " [source locator still unresolved]"),
        "  Missing: " + compact(item.missingProof),
        "  Deciding check (NOT EXECUTED by this description): " +
          compact(item.validationTest),
      );
    }
    if (items.length > 3) out.push(
      "Additional open obligations of this kind: " +
        (items.length - 3) +
        "; canonical full report retains each original ID.");
  }
  out.push(
    "If current methods genuinely cannot resolve a mechanic, keep its " +
      "original Audit Obligation and state the exact missing proof; never " +
      "manufacture a Probe, runtime receipt, PASS, BUG or new test runner.",
    "",
  );
  return out;
}

/** One read-only view of the already-owned objective declaration,
 * exact literal source writers and optional source-root IR context.
 * It never creates a new goal, transition, source admission or BUG. */
function formatObjectiveStateSourceContexts(
  report: MapAuditOutputV2,
  intent: GameplayIntentModel,
): readonly string[] {
  const evidenceById = uniquelyOwnedIntentEvidence(intent);
  const counts = new Map<string, number>();
  for (const node of intent.nodes) counts.set(node.id,
    (counts.get(node.id) ?? 0) + 1);
  const nodes = new Map(intent.nodes.filter(node =>
    counts.get(node.id) === 1).map(node => [node.id, node] as const));
  const authoredSequences = [...nodes.values()].filter(node =>
    node.id.startsWith("objective:source-state-sequence:"))
    .flatMap(node => {
      const witnesses = node.evidenceIds
        .map(id => evidenceById.get(id))
        .filter(item => item?.scope === "selected-artifact" &&
          item.sourceObjectiveStateSequence?.proof ===
            "DECLARED_SOURCE_SEQUENCE_NOT_PLAY_SEQUENCE");
      return witnesses.length === 1 ? [{
        node, sequence: witnesses[0]!.sourceObjectiveStateSequence!,
        locator: witnesses[0]!.locator,
      }] : [];
    }).sort((a,b) => a.node.id.localeCompare(b.node.id));
  if (authoredSequences.length === 0) return [];

  const clean = (value: string): string =>
    value.replace(/\s+/g, " ").trim().slice(0, 160);
  const entryKindsByRegion = new Map<string, Set<string>>();
  for (const flow of report.gameplayStructure?.sourceFlowCandidates ?? []) {
    if (flow.sourceTraceStatus !== "SOURCE_ROOT_TRACE") continue;
    for (const id of flow.regionIds) {
      const kinds = entryKindsByRegion.get(id) ?? new Set<string>();
      kinds.add(flow.entryKind);
      entryKindsByRegion.set(id, kinds);
    }
  }
  const out: string[] = [
    "",
    "### Source-declared objective-state context (NOT PLAY SEQUENCE)",
    "The source declares possible objective values and selected AST literal " +
      "sites. Enclosing functions, branch guards, set-call syntax and " +
      "IR root traces are investigative CONTEXT, not successful writes, " +
      "session/arena ownership, event delivery or terminal proof.",
  ];
  if (authoredSequences.length > 1) {
    out.push("**Ambiguous mode/session scope:** " +
      authoredSequences.length + " distinct source declarations; none " +
      "is automatically the map-wide player journey.");
  }
  for (const { node, sequence, locator } of authoredSequences.slice(0, 3)) {
    out.push("- " + clean(sequence.declarationName) + " / " +
      clean(sequence.statePropertyName) + " (" +
      sequence.values.length + " declared values; " +
      clean(locator) + ")");
    for (const [index, value] of sequence.values.entries()) {
      const owners = intent.edges.filter(edge =>
        edge.from === node.id && edge.kind === "participates-in" &&
        edge.status !== "hypothesis" &&
        nodes.get(edge.to)?.label ===
          sequence.statePropertyName + " = " + value);
      if (owners.length !== 1) {
        out.push("  " + (index + 1) + ". " + clean(value) +
          " — source-state owner ambiguous; NOT VERIFIED.");
        continue;
      }
      const state = nodes.get(owners[0]!.to)!;
      const writers = state.evidenceIds.flatMap(id => {
        const item = evidenceById.get(id);
        const site = item?.sourceObjectiveStateWrite;
        return item?.scope === "selected-artifact" &&
          site?.proof ===
            "EXACT_OBJECT_LITERAL_SOURCE_CONTEXT_NOT_EXECUTION" &&
          site.sequenceIndex === index &&
          site.value === value &&
          site.statePropertyName === sequence.statePropertyName &&
          site.declarationName === sequence.declarationName
          ? [{ site, locator: item.locator }] : [];
      }).sort((a,b) => a.locator.localeCompare(b.locator));
      out.push("  " + (index + 1) + ". " + clean(value) +
        " — exact literal sites: " + writers.length +
        (writers.length === 0
          ? "; declared value only (no verified source writer)." : "."));
      for (const { site, locator: writerLocator } of writers.slice(0, 2)) {
        const usage = site.sourceUsage;
        const writer = site.executionRegion +
          (usage.kind === "set-call-argument"
            ? " [set-call argument: " +
                clean(usage.receiverExpression) + ".set(" +
                clean(usage.keyExpression) + ", …) @ " +
                clean(usage.callLocator) + "]"
            : usage.kind === "return-object"
              ? " [returned object; persistence NOT proven]"
              : " [object literal; consumer unresolved]");
        const guards = site.guards.slice(0, 2).map(guard =>
          guard.kind + ":" + guard.branch + " " +
          clean(guard.expression));
        const roots = site.executionRegionId === undefined
          ? []
          : [...(entryKindsByRegion.get(site.executionRegionId) ?? [])]
              .sort();
        out.push("    - " + clean(writerLocator) + " — " +
          clean(writer) + "; branch conditions: " +
          (guards.length > 0 ? guards.join(" AND ") : "not evidenced") +
          "; IR entry-context: " +
          (roots.length > 0 ? roots.join(", ") : "unresolved") +
          " (NOT event delivery/write reachability).");
      }
      if (writers.length > 2) out.push("    - +" +
        (writers.length - 2) + " additional site(s) retained in " +
        "Gameplay Intent evidence.");
    }
  }
  if (authoredSequences.length > 3) out.push("+" +
    (authoredSequences.length - 3) +
    " further source-declared sequence(s) remain in canonical Intent.");
  out.push("**Still NEED_VALIDATION:** which event actually triggers each " +
    "state change; whether branch guards pass; whether set-call targets " +
    "persist the value under the correct session/player/arena key; and " +
    "whether the declared final state produces a real terminal outcome.", "");
  return out;
}

/**
 * Read-only operator snapshot from canonical audit evidence. It restores the
 * original map-audit questions (what is decided, what matters, which arenas)
 * without becoming a new verdict, replica checker, or source of gameplay facts.
 */
function formatOperationalOutcomeSnapshot(report: MapAuditOutputV2): string[] {
  const findings = [...report.bugs, ...report.designMismatches];
  const proven = findings.filter(item => item.status === "PROVEN");
  const pending = findings.filter(item => item.status === "NEED_VALIDATION");
  const obligations = report.auditObligations ?? [];
  const count = (value: number | null | undefined): string =>
    typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : "BELUM TERBUKTI";

  const out = [
    "## Ringkasan Operasional",
    "**Status audit:** " + report.control.status +
      ". Ini keputusan kelengkapan audit/bukti engine, bukan klaim Minecraft telah dijalankan.",
    ...(report.approvedDesign === undefined ? [] : [
      "**Cakupan PRD:** " + report.approvedDesign.rules.length +
        " aturan terikat, NOT_EVALUATED; status engine tidak mencakup aturan tersebut.",
    ]),
    "**Temuan:** " + proven.length + " PROVEN; " +
      pending.length + " NEED_VALIDATION (belum terbukti).",
    "**Bukti yang belum selesai:** " + obligations.length +
      " Audit Obligation; indeks unresolved " +
      (report.unresolved?.total ?? 0) + ". Ini bukan tambahan bug.",
  ];

  if (proven.length > 0) {
    out.push("**Temuan terbukti paling awal (rincian dan bukti di bawah):**");
    for (const item of proven.slice(0, 3)) {
      out.push("- " + item.issueType + ": " +
        item.issue.replace(/\s+/g, " ").trim().slice(0, 180) +
        " — dampak: " +
        item.playerImpact.replace(/\s+/g, " ").trim().slice(0, 180));
    }
    if (proven.length > 3) {
      out.push("- " + (proven.length - 3) +
        " temuan PROVEN lainnya tercatat pada bagian Bug/Design Mismatch.");
    }
  }

  const arena = report.multiArena;
  if (arena?.detected) {
    out.push(
      "**Inventaris arena:** terlihat " + count(arena.visibleArenaCount) +
        "; deklarasi source " + count(arena.declaredArenaCount) +
        ". Jumlah arena terlihat bukan bukti semua dapat dimainkan.",
      "**Kapasitas serentak:** batas deklarasi source " +
        count(arena.declaredConcurrentArenaLimit) +
        "; batas efektif yang dapat dipastikan dari audit " +
        count(arena.safeConcurrentArenaLimit) +
        ". Angka source dan anggaran ticking area tidak membuktikan " +
        "beberapa sesi benar-benar berjalan.",
    );
    if (arena.queueBehavior?.trim()) {
      out.push("**Antrean (model/source, bukan uji game):** " +
        arena.queueBehavior.replace(/\s+/g, " ").trim().slice(0, 260));
    }
    const replica = report.fullMapReplica;
    if (!replica || replica.replicaResults.length === 0) {
      out.push("**Perbandingan tiap arena:** BELUM TERBUKTI; " +
        "tidak ada receipt replica terperinci. Tidak boleh ditulis identik.");
    } else {
      out.push(
        "**Perbandingan arena terhadap baseline " +
          replica.replicaBaseline + ":** " +
          replica.replicaResults.length +
          " replica tercatat; status hanya berlaku untuk cakupan bukti yang dibandingkan.",
      );
      for (const item of replica.replicaResults.slice(0, 6)) {
        const interpretation =
          item.replicaStatus === "DIVERGENCE_REQUIRES_CLASSIFICATION"
            ? "perbedaan perlu penilaian materialitas; bukan otomatis BUG"
            : item.replicaStatus === "INCOMPLETE_PROOF"
              ? "bukti belum cukup; bukan identik"
              : item.replicaStatus === "BOUNDED_EQUIVALENCE"
                ? "setara pada cakupan terbatas; bukan seluruh map"
                : "setara pada cakupan pembuktian; bukan uji gameplay";
        out.push("- " + item.replicaId + ": " +
          item.replicaStatus + " — " + interpretation + ".");
      }
      if (replica.replicaResults.length > 6) {
        out.push("- " + (replica.replicaResults.length - 6) +
          " replica lainnya tetap ada dalam fullMapReplica kanonis.");
      }
      const expected = typeof arena.visibleArenaCount === "number" &&
        Number.isSafeInteger(arena.visibleArenaCount) &&
        arena.visibleArenaCount > 0
        ? arena.visibleArenaCount - 1 : undefined;
      const uniqueIds = new Set(replica.replicaResults.map(item => item.replicaId));
      if (expected === undefined ||
          uniqueIds.size !== expected ||
          replica.replicaResults.length !== expected ||
          !replica.baselineReusableForAllReplicas) {
        out.push("**Cakupan baseline:** BELUM TERBUKTI untuk seluruh arena. " +
          "Receipt saat ini " + replica.replicaResults.length +
          " entri / " + uniqueIds.size + " ID unik; " +
          "replica yang diharapkan: " + count(expected) +
          ". Tidak boleh mewariskan bukti kesetaraan ke arena yang belum dicakup.");
      } else {
        out.push("**Cakupan baseline:** semua " + expected +
          " replica mendapat receipt kesetaraan sesuai cakupan bukti. " +
          "Ini bukan bukti gameplay/multiplayer sudah dijalankan.");
      }
    }
  } else {
    out.push("**Cakupan arena:** " +
      (arena?.detected === false
        ? "multi-arena tidak terdeteksi pada bukti saat ini; bukan bukti fitur tidak ada."
        : "BELUM TERBUKTI; data multi-arena belum tersedia."));
  }

  if (report.control.blockingCheckpointIds?.length) {
    out.push("**Checkpoint penghambat:** " +
      report.control.blockingCheckpointIds.slice(0, 4).join("; ") +
      (report.control.blockingCheckpointIds.length > 4
        ? "; +" + (report.control.blockingCheckpointIds.length - 4) +
          " lainnya di hasil kanonis." : "."));
  }
  out.push("");
  return out;
}

export function formatSelectedMapAuditFinalReport(input: {
  readonly report: MapAuditOutputV2;
  readonly intent: GameplayIntentModel;
}): string {
  const { report, intent } = input;
  const concise = (value: string | undefined): string =>
    (value ?? "").replace(/\s+/g, " ").trim().slice(0, 500) ||
    "Belum dirinci dalam bukti audit";
  const evidenceById = uniquelyOwnedIntentEvidence(intent);
  const sourceLocatorsFor = (ids: readonly string[]): readonly string[] =>
    [...new Set(ids.flatMap(id => {
      const evidence = evidenceById.get(id);
      return evidence?.scope === "selected-artifact" &&
        evidence.locator.trim().length > 0 ? [evidence.locator] : [];
    }))].slice(0, 3);

  // Keep independent canonical axes: type (BUG / DESIGN_MISMATCH) and
  // proof status (PROVEN / NEED_VALIDATION). Publish pending hypotheses
  // clearly without turning them into confirmed defects. SAFE is internal.
  const bugs = report.bugs.filter(item => item.issueType === "BUG");
  const mismatches = report.designMismatches.filter(item =>
    item.issueType === "DESIGN_MISMATCH");
  const pending = [...bugs, ...mismatches].filter(item =>
    item.status === "NEED_VALIDATION");
  const obligations = report.auditObligations ?? [];
  const allFindings = [...bugs, ...mismatches];
  const classifiedIds = new Set(allFindings.map(item => item.id));
  const hasOpenEvidence = report.approvedDesign !== undefined || pending.length > 0 ||
    obligations.length > 0 ||
    (report.validationTests?.length ?? 0) > 0 ||
    (report.unresolved?.total ?? 0) > 0 ||
    (report.unresolved?.unknownSurfaceIds?.length ?? 0) > 0 ||
    (report.unresolved?.unresolvedSourceLinkIds?.length ?? 0) > 0 ||
    (report.gameplayClosure?.unaccountedSurfaceIds?.length ?? 0) > 0 ||
    (report.coverage?.records?.some(item =>
      item.status === "unknown" || item.status === "blocked") ?? false) ||
    report.unresolved?.status !== "CLEAR";

  const closed =
    !hasOpenEvidence &&
    report.control.status === "READY_FOR_REVIEW" &&
    report.coverage?.disposition === "accounted" &&
    report.gameplayClosure?.status === "CLOSED" &&
    report.honesty?.status === "PASS" &&
    report.unresolved?.status === "CLEAR" &&
    report.unresolved?.total === 0 &&
    report.qualityGates?.vitalGameplay?.status === "CLOSED";

  const out = [
    "# Hasil Pemeriksaan Map", "",
    "**Map:** " + concise(report.evidenceScope.selectedArtifact),
    "**Versi:** " + concise(report.mapVersion), "",
  ];
  out.push(...formatOperationalOutcomeSnapshot(report));
  // The operator can decide what was found before reading source inventory.
  // These fields are projections of the canonical gameDesign, not approved
  // design or observed gameplay.
  out.push(
    "## Game Design (bukti source, bukan playtest)",
    "**Tujuan (" + (report.gameDesign?.objectiveGrounding ?? "unresolved") +
      "):** " + concise(report.gameDesign?.objective),
    "**Kondisi menang (" + (report.gameDesign?.winConditionGrounding ?? "unresolved") +
      "):** " + concise(report.gameDesign?.winCondition),
    "**Kondisi kalah (" + (report.gameDesign?.loseConditionGrounding ?? "unresolved") +
      "):** " + concise(report.gameDesign?.loseCondition),
    "",
  );
  if (report.approvedDesign !== undefined) {
    out.push("**PRD terikat (belum diperiksa oleh engine):** " +
      concise(report.approvedDesign.designId) + " — " +
      report.approvedDesign.rules.length + " aturan; lakukan perbandingan source di ChatGPT.", "");
  }
  const technical: string[] = [];
  // Derived QA IDs remain pending until requirement-specific PROVE evidence.
  const qa = report.qaCoverage;
  if (qa) {
    technical.push(
      "## Klasifikasi QA — keputusan per kriteria",
      "Profil: " + qa.profile + "; pertanyaan terpilih: " +
        qa.selected + "; pelanggaran QA terbukti: " +
        (qa.confirmedViolations ?? 0) +
        "; source relation terhitung: " +
        (qa.sourceRelationsAccounted ?? 0) +
        "; QA ID dinyatakan lulus: " + qa.proofBound + ".",
      "Hanya keputusan PROVE dengan invariant QA dan temuan PROVEN yang " +
        "tepat dapat mengonfirmasi pelanggaran; kekurangan bukti bukan PASS.",
    );
    if (qa.profile === "UNRESOLVED_SOURCE_CANDIDATES") {
      technical.push("Klasifikasi tipe/mode belum dibuktikan. " +
        "Kandidat aktivitas source tidak otomatis menjadi jenis game.");
    }
    const routes = qa.modeClassifications ?? [];
    if (routes.length > 0) {
      technical.push("Profil minigame berbasis bukti (routing, bukan PASS):");
      for (const mode of routes.slice(0, 8)) {
        technical.push("- " + mode.modeId + " / " + mode.gameSubjectId +
          ": " + mode.mapType + " / " + mode.playerMode +
          " [" + mode.status + "].");
      }
      if (routes.length > 8) technical.push(
        "- " + (routes.length - 8) + " profil lain ada di qaCoverage.");
    }
    const gameScopes = qa.gameScopes ?? [];
    if (gameScopes.length > 0) {
      technical.push(
        "Relasi aktivitas game dari source (belum klasifikasi mode/game type):",
        ...gameScopes.slice(0, 4).map(group =>
          "- " + group.gameSubjectId + ": " +
          group.directRelations.length + " relasi source langsung; " +
          group.sharedSubjectIds.length + " subject berbagi game. " +
          "Tidak membuktikan mode permainan."),
      );
      if ((qa.omittedGameScopes ?? 0) > 0) {
        technical.push("- Kelompok game lain tidak ditampilkan: " +
          qa.omittedGameScopes + ".");
      }
    }
    if ((qa.unscopedActivitySubjectIds?.length ?? 0) > 0) {
      technical.push("Aktivitas tanpa relasi scope game yang terbukti: " +
        qa.unscopedActivitySubjectIds!.length +
        " (ini tetap perlu ditelusuri).");
    }
    const displayedQa = [...qa.checks].sort((a,b) =>
      Number(b.status === "QA_VIOLATION_PROVEN") -
      Number(a.status === "QA_VIOLATION_PROVEN"));
    for (const item of displayedQa.slice(0, 10)) {
      const binding = item.exactSourceQaRule;
      const bindingText = binding?.status ===
        "EXACT_SOURCE_RULE_WITH_CAUSAL_LEADS"
        ? "source-rule " + binding.invariantIds.join(", ") +
          "; causal lead " + binding.relatedCausalLinkIds.length +
          "; temuan PROVEN terkait " + binding.relatedProvenFindingIds.length
        : "belum ada rule QA terikat secara spesifik (" +
          (binding?.status ?? "UNKNOWN") + ")";
      const violation = item.status === "QA_VIOLATION_PROVEN"
        ? item.qaViolation : undefined;
      const sourceStatus = item.positiveSourceCoverage?.status ===
        "SOURCE_RELATIONS_ACCOUNTED"
        ? "source-scope terhitung, belum berarti SAFE/PASS"
        : item.positiveSourceCoverage?.status === "RUNTIME_PROOF_REQUIRED"
          ? "bukti Minecraft/native masih diperlukan"
          : undefined;
      technical.push("- " + item.id +
        (item.modeScope ? " [" + item.modeScope.modeId + "]" : "") +
        (violation ? " PELANGGARAN TERBUKTI — " :
          " BELUM TERVERIFIKASI — ") +
        item.question.slice(0, 135) + " (" +
        (violation
          ? "PROVE " + violation.causalLinkId +
            ", " + violation.issueType
          : bindingText) +
        (sourceStatus ? "; " + sourceStatus : "") +
        "; bukan QA PASS)");
    }
    if (qa.checks.length > 10) {
      technical.push("- " + (qa.checks.length - 10) +
        " ID lain tercatat di qaCoverage pada laporan yang sama.");
    }
    technical.push("");
  }
  // Explain the same source evidence already present in Gameplay Intent and
  // the model handoff. A typed send is NOT evidence of an observed message,
  // a real player/arena binding, an approved objective, or a new Bug.
  const sourceUiRoutes = authoredUiMessageRoutes(intent);
  if (sourceUiRoutes.length > 0) {
    technical.push(
      "## Hubungan Pesan dan Kode (INDIKASI SOURCE)",
      "Kode map menunjukkan tempat pesan *mungkin dikirim*. " +
        "Ini belum membuktikan pesan tampil kepada pemain atau mekaniknya berhasil.",
      ...sourceUiRoutes.slice(0, 6).map(route =>
        "- " + concise(route.key) + ": " + route.receiverType + "." +
        route.method + "() pada " + concise(route.sourceLocator) +
        (route.handoffs
          ? " (melewati " + route.handoffs + " penerusan nilai)."
          : " (argumen langsung).")),
      ...(sourceUiRoutes.length > 6
        ? ["Jalur tambahan tidak ditampilkan: " +
          (sourceUiRoutes.length - 6) + "."]
        : []),
      "**Masih perlu dibuktikan:** pemicu, kondisi permainan, penerima, " +
        "pemilihan bahasa/pack, dan apakah pesan benar-benar ditampilkan.",
      "",
    );
  }

  const describeIssue = (item: MapAuditOutputV2["bugs"][number]): string[] => {
    const pendingProof = item.status === "NEED_VALIDATION";
    const locations = sourceLocatorsFor(item.evidenceIds);
    const evidence = locations.length > 0
      ? locations.map(concise).join("; ")
      : item.evidenceIds.length > 0
        ? item.evidenceIds.slice(0, 3).map(concise).join("; ")
        : "Lokasi bukti belum tercatat";
    const relatedProof = obligations.filter(obligation => obligation.id === item.id);

    // The legacy producer's 'Observe whether:' step is an assertion, not
    // a player action. Never claim a made-up setup or executed playtest.
    const actions = item.reproduceSteps.map(step => step.trim())
      .filter(step => step.length > 0 && !/^Observe whether\s*:/i.test(step));
    const sourceFirst = pendingProof && item.proofNavigation?.runtimeRequired === false;
    const needsRuntime = pendingProof && item.proofNavigation?.runtimeRequired === true;
    const steps: string[] = sourceFirst
      ? [
        "Cari source atau bukti pada map yang dipilih: " + evidence + ".",
        ...(actions.length > 0
          ? ["Periksa apakah pemicu berikut dapat dijangkau: " +
            actions.map(concise).join("; ") + "."]
          : ["Pemicu belum cukup rinci; telusuri asalnya sebelum membuat langkah gameplay."]),
        "Periksa apakah jalur tersebut memang dapat menghasilkan: " +
          concise(item.actual) + ".",
        "Cari juga pengaman atau jalur alternatif yang mungkin mencegahnya.",
      ]
      : [
        "Gunakan map dan versi yang tercantum pada bagian atas laporan.",
        ...(item.scenarioLabel?.trim()
          ? ["Siapkan fase/mekanik: " + concise(item.scenarioLabel) + "."]
          : []),
        ...(actions.length > 0
          ? actions.map(concise)
          : ["Pemicu khusus belum diketahui; jangan mengarang aksi. " +
            "Kumpulkan kondisi awal dan langkah pemicu terlebih dahulu."]),
        "Amati hasil pada bagian terkait" +
          (item.affectedScope?.trim()
            ? " (" + concise(item.affectedScope) + ")" : "") + ".",
        "Bandingkan hasil dengan kondisi yang seharusnya: " +
          concise(item.expected) + ".",
      ];
    const notes: string[] = [];
    if (needsRuntime) {
      notes.push("Pengamatan Minecraft langsung berada di luar cakupan QA ChatGPT; " +
        "bukti source tidak membuktikan perilaku native yang belum teramati.");
    } else if (sourceFirst) {
      notes.push("Pemeriksaan source perlu dituntaskan sebelum meminta playtest.");
    }
    if (actions.length === 0) {
      notes.push("Reproduksi belum memiliki pemicu yang cukup spesifik. " +
        "Jangan menyimpulkan dari percobaan yang tidak memenuhi kondisi awal.");
    }
    if (!item.causalExplanation?.trim()) {
      notes.push("Penyebab teknis belum dibuktikan dari satu jalur source yang " +
        "terikat; jangan mengarang akar masalah.");
    }
    if (item.informationMismatch) {
      notes.push("Periksa juga informasi yang dilihat pemain, bukan hanya " +
        "perubahan state internal.");
    }

    return [
      "- **" + concise(item.issue) + "** — " +
        (pendingProof
          ? "**NEED_VALIDATION (dugaan, belum terbukti)**"
          : "**PROVEN (terbukti)**"),
      ...(item.scenarioLabel?.trim()
        ? ["  - Mekanik/fase: " + concise(item.scenarioLabel)] : []),
      ...(item.affectedScope?.trim()
        ? ["  - Bagian terdampak: " + concise(item.affectedScope)] : []),
      "  - Masalah: " + concise(item.issue),
      ...(item.causalExplanation?.trim() ? [
        "  - " + (pendingProof
          ? "Indikasi penyebab (belum terbukti): "
          : "Analisis penyebab (bukti source): ") +
          concise(item.causalExplanation),
      ] : []),
      "  - Seharusnya: " + concise(item.expected),
      (pendingProof ? "  - Kondisi yang dicurigai: "
        : "  - Kondisi yang ditunjukkan bukti: ") + concise(item.actual),
      (pendingProof ? "  - Potensi dampak: " : "  - Dampak: ") +
        concise(item.playerImpact),
      "  - Lokasi/ID bukti: " + evidence,
      ...(pendingProof ? [
        "  - Mengapa belum terbukti: " + concise(item.validationReason),
        "  - Bukti yang diperlukan: " + concise(item.missingProof),
        ...(pendingCounterproofSearch(item)
          ? ["  - Counterproof masih OPEN (source-only): pencarian bukti " +
              "pengaman/penyangkal belum tuntas; ini bukan bukti Bug atau Safe."]
          : []),
      ] : []),
      "  - " + (sourceFirst
        ? "Cara membuktikan (pemeriksaan source, bukan playtest):"
        : pendingProof
          ? "Cara membuktikan (panduan tester, belum dijalankan):"
          : "Cara reproduce (panduan tester, belum dijalankan):"),
      ...steps.map((step, index) => "    " + (index + 1) + ". " + step),
      ...(pendingProof ? [
        "  - Hasil yang mendukung dugaan: " + concise(item.actual),
        "  - Hasil yang tidak mendukung dugaan: " + concise(item.expected) +
          " (tidak otomatis berarti Safe).",
        "  - Pemeriksaan penentu: " + concise(item.validationTest),
        "  - Keputusan: status NEED_VALIDATION tetap berlaku sampai " +
          "bukti penentu benar-benar selesai diperiksa.",
      ] : [
        "  - Tanda masalah terulang: " + concise(item.actual),
        "  - Retest setelah perbaikan: ulangi langkah yang sama; hasil harus " +
          concise(item.expected) + " dan kondisi bermasalah tidak berulang.",
        "  - Arah perbaikan: telusuri lokasi bukti" +
          (item.causalExplanation?.trim()
            ? " dan penyebab yang dijelaskan di atas" : "") +
          "; sesuaikan mekanik hingga " + concise(item.expected) +
          ". Detail perubahan code tetap memerlukan review developer.",
      ]),
      ...relatedProof.flatMap(obligation => [
        "  - Pemeriksaan tambahan — NEED_VALIDATION: " + concise(obligation.reason),
        "  - Bukti tambahan diperlukan: " + concise(obligation.missingProof),
        "  - Cara memastikan: " + concise(obligation.validationTest),
      ]),
      ...(notes.length > 0 ? [
        "  - Notes:",
        ...notes.map(note => "    - " + note),
      ] : []),
    ];
  };

  const renderGroup = (
    label: "Bug" | "Design Mismatch",
    issues: MapAuditOutputV2["bugs"],
  ): void => {
    const proven = issues.filter(item => item.status === "PROVEN");
    const unproven = issues.filter(item => item.status === "NEED_VALIDATION");
    out.push("## " + label + " (" + proven.length + " terbukti; " +
      unproven.length + " perlu validasi)");
    if (proven.length === 0 && unproven.length === 0) {
      out.push("Tidak ada temuan dalam kategori ini pada bukti saat ini.");
    }
    for (const item of [...proven, ...unproven]) out.push(...describeIssue(item));
    out.push("");
  };
  renderGroup("Bug", bugs);
  renderGroup("Design Mismatch", mismatches);
  // Keep the same authored gameplay and QA evidence, but after admitted
  // findings so code/QA inventory never obscures actionable map outcomes.
  out.push(...formatSourceBoundGameplayFlowReview(report, intent));
  out.push(...formatObjectiveStateSourceContexts(report, intent));
  out.push(...technical);
  out.push(...formatSelectedMapProbeCoverage(report, intent));

  // Every still-material proof question uses ONE operator-facing label,
  // NEED_VALIDATION. Canonical audit obligations remain a distinct internal
  // source of truth; neither they nor index-only gaps become invented BUGs.
  const representedIds = new Set([
    ...classifiedIds,
    ...obligations.map(item => item.id),
    ...obligations.flatMap(item => item.subjectIds),
  ]);
  const residual = new Map<string, {
    readonly id: string;
    readonly title: string;
    readonly reason: string;
    readonly missingProof: string;
    readonly validationTest: string;
  }>();
  const addResidual = (
    id: string, title: string, reason: string,
    missingProof: string, validationTest: string,
  ): void => {
    if (!id.trim() || representedIds.has(id) || residual.has(id)) return;
    residual.set(id, { id, title, reason, missingProof, validationTest });
  };

  // Indexed material unknowns may not yet have a full issue or obligation
  // record. Keep their exact ID visible rather than relying on a count.
  for (const id of report.unresolved?.needValidationIds ?? []) {
    addResidual(id, "Temuan yang belum selesai ditelusuri",
      "Identitas temuan tercatat tetapi detailnya belum tersedia di laporan.",
      "Detail temuan dan bukti sesuai versi map terpilih.",
      "Temukan kembali identitas ini pada hasil pemeriksaan kanonis.");
  }
  for (const id of report.unresolved?.auditObligationIds ?? []) {
    addResidual(id, "Pemeriksaan yang belum terurai",
      "Identitas pemeriksaan tercatat tetapi detailnya belum tersedia.",
      "Alasan dan bukti yang diperlukan untuk identitas ini.",
      "Telusuri pemeriksaan berdasarkan identitas yang tercantum.");
  }
  for (const id of report.unresolved?.unknownSurfaceIds ?? []) {
    const surface = report.gameplayClosure?.surfaceInventory.find(item =>
      item.id === id);
    addResidual(id,
      surface?.label ?? "Mekanik yang belum dipahami",
      surface?.reason ?? "Mekanik map masih memiliki bukti yang belum lengkap.",
      "Bukti fungsi, hubungan mekanik dan konsekuensi pada gameplay.",
      "Telusuri mekanik ini dari pemicu, perubahan state, hingga hasilnya.");
  }
  for (const id of report.gameplayClosure?.unaccountedSurfaceIds ?? []) {
    addResidual(id, "Mekanik yang belum tercakup pemeriksaan",
      "Bagian map terdeteksi tetapi belum tercakup dalam kesimpulan.",
      "Tujuan mekanik, pemilik state, alur dan pengaruhnya pada gameplay.",
      "Telusuri sumber mekanik ini sebelum menentukan status masalah.");
  }
  for (const item of report.coverage?.records ?? []) {
    if (item.status !== "unknown" && item.status !== "blocked") continue;
    addResidual(item.surface, "Cakupan pemeriksaan belum selesai",
      item.reason ?? "Bukti cakupan mekanik belum mencukupi.",
      "Bukti penentu untuk cakupan mekanik ini.",
      "Lanjutkan pemeriksaan bagian ini sampai ada kesimpulan yang sah.");
  }
  for (const id of report.unresolved?.unresolvedSourceLinkIds ?? []) {
    addResidual(id, "Hubungan eksekusi source belum diketahui",
      "Target panggilan atau hubungan source belum dapat dipastikan.",
      "Target dan jalur eksekusi yang benar dari map terpilih.",
      "Telusuri panggilan dan pemilik eksekusi sebelum menyimpulkan dampaknya.");
  }
  for (const group of report.validationTests ?? []) {
    for (const id of group.findingIds) {
      addResidual(id, "Pemeriksaan penentu belum selesai",
        "Rencana validasi tercatat tanpa temuan yang terhubung dalam laporan.",
        group.missingProof.join("; "),
        group.assertions.find(item => item.findingId === id)?.test ??
          group.test);
    }
  }

  const unclassified = obligations.filter(item =>
    !classifiedIds.has(item.id));
  const additionalCount = unclassified.length + residual.size;
  // Keep every original obligation and unresolved identity in the canonical
  // structured V2 result. This human view is bounded to prevent thousands
  // of individually repeated proof recipes from obscuring admitted findings.
  // Show diverse source/stage families, not the first 12 IDs from one family.
  const maxUnclassifiedPreview = 12;
  const mandatoryC9 = unclassified.find(item =>
    item.id === "mandatory-checkpoint:C9");
  const visibleUnclassified = mandatoryC9 === undefined
    ? [] as typeof unclassified : [mandatoryC9];
  const byStageSource = new Map<string, {
    items: typeof unclassified;
    next: number;
  }>();
  for (const item of unclassified) {
    if (item.id === "mandatory-checkpoint:C9") continue;
    const key = item.stage + ":" + item.source;
    const group = byStageSource.get(key) ?? { items: [], next: 0 };
    group.items.push(item);
    byStageSource.set(key, group);
  }
  let hasNext = true;
  while (visibleUnclassified.length < maxUnclassifiedPreview && hasNext) {
    hasNext = false;
    for (const group of byStageSource.values()) {
      const item = group.items[group.next];
      if (item === undefined) continue;
      visibleUnclassified.push(item);
      group.next += 1;
      hasNext = true;
      if (visibleUnclassified.length >= maxUnclassifiedPreview) break;
    }
  }
  const visibleResidual = [...residual.values()].slice(0, 4);
  const omittedProofItems =
    additionalCount - visibleUnclassified.length - visibleResidual.length;
  if (additionalCount > 0) {
    out.push(
      "**Catatan pemeriksaan belum selesai (" + additionalCount +
        " NEED_VALIDATION belum terklasifikasi; bukan kategori baru)**",
      "Hal berikut masih perlu ditelusuri. Belum ada bukti cukup untuk " +
        "menyatakannya sebagai Bug atau Design Mismatch.",
    );
    for (const item of visibleUnclassified) {
      const locations = sourceLocatorsFor(item.evidenceIds);
      out.push(
        "- **" + concise(item.title) + "** — NEED_VALIDATION " +
          "(jenis masalah belum ditentukan)",
        "  - Alasan: " + concise(item.reason),
        "  - Bukti yang diperlukan: " + concise(item.missingProof),
        "  - Cara membuktikan:",
        "    1. Temukan bagian yang terdampak dari referensi dan bukti.",
        "    2. Periksa masalah pada bagian Alasan.",
        "    3. Kumpulkan bukti: " + concise(item.missingProof),
        "    4. Lakukan pemeriksaan penentu: " + concise(item.validationTest),
        "    5. Catat hasil; tentukan jenis masalah hanya setelah bukti cukup.",
        ...(item.subjectIds.length > 0
          ? ["  - Bagian terkait: " +
              item.subjectIds.map(id => concise(id)).join("; ")]
          : []),
        ...(locations.length > 0
          ? ["  - Lokasi bukti: " + locations.map(concise).join("; ")]
          : []),
        "  - Referensi: " + concise(item.id),
      );
    }
    for (const item of visibleResidual) {
      out.push(
        "- **" + concise(item.title) + "** — NEED_VALIDATION " +
          "(jenis masalah belum ditentukan)",
        "  - Alasan: " + concise(item.reason),
        "  - Bukti yang diperlukan: " + concise(item.missingProof),
        "  - Cara membuktikan:",
        "    1. Temukan bagian yang dicatat oleh ID di bawah.",
        "    2. Kumpulkan bukti: " + concise(item.missingProof),
        "    3. Pemeriksaan penentu: " + concise(item.validationTest),
        "  - Notes: Kondisi pemicu belum cukup diketahui untuk " +
          "membuat langkah reproduce gameplay yang andal.",
        "  - Referensi: " + concise(item.id),
      );
    }
    if (omittedProofItems > 0) {
      const counts = new Map<string, number>();
      for (const item of unclassified) {
        counts.set(item.source, (counts.get(item.source) ?? 0) + 1);
      }
      const bySource = [...counts.entries()].sort((a, b) =>
        b[1] - a[1] || a[0].localeCompare(b[0]));
      out.push(
        "**Ringkasan kelompok bukti:** " +
          bySource.slice(0, 6).map(([source, count]) =>
            source + ": " + count).join("; ") +
          (bySource.length > 6
            ? "; +" + (bySource.length - 6) + " kelompok lain." : "."),
        "**Rincian yang tidak ditampilkan:** " + omittedProofItems +
          " kewajiban/identitas; semuanya tetap tersimpan dengan ID, " +
          "alasan dan pemeriksaan penentu dalam Map Audit Output V2 " +
          "(auditObligations / unresolved). Status tetap NEED_VALIDATION; " +
          "tidak ada bukti baru atau kesimpulan gameplay dari peringkasan.",
      );
    }
    out.push("");
  }

  if (!closed || additionalCount > 0) {
    const distinctOpenIds = new Set([
      ...pending.map(item => item.id),
      ...obligations.map(item => item.id),
      ...residual.keys(),
    ]);
    const count = Math.max(report.unresolved?.total ?? 0, distinctOpenIds.size);
    out.push("**Pemeriksaan belum selesai:** " +
      (count > 0
        ? "setidaknya " + count + " hal masih memerlukan penyelesaian bukti."
        : "masih ada tahapan atau bukti audit yang belum ditutup.") +
      " Semua NEED_VALIDATION adalah hal yang belum terbukti, bukan Bug " +
      "atau Design Mismatch yang telah dikonfirmasi.");
    const externalOnly = obligations.filter(item => item.source === "runtime-proof").length;
    if (externalOnly > 0) {
      out.push("**Batas cakupan QA ChatGPT:** " + externalOnly +
        " kewajiban bukti Minecraft-native di luar cakupan eksekusi ChatGPT; " +
        (obligations.length - externalOnly) +
        " kewajiban lain masih perlu penanganan bukti source/semantik/" +
        "campuran sesuai identitas masing-masing. Angka canonical tidak diubah, " +
        "bukan PASS dan bukan pengujian yang di-skip.");
    }
    if ((report.control.blockingCheckpointIds?.length ?? 0) > 0) {
      out.push("**Tahap yang belum selesai:** " +
        report.control.blockingCheckpointIds.map(concise).join("; "));
    }
    if ((report.control.reasons?.length ?? 0) > 0) {
      out.push("**Alasan pemeriksaan belum selesai:** " +
        report.control.reasons.map(concise).join("; "));
    }
  } else {
    out.push("**Pemeriksaan selesai pada cakupan bukti audit ini.** " +
      "Ini tidak menyatakan eksekusi Minecraft yang belum dilakukan.");
  }
  return out.join("\n") + "\n";
}

/**
 * Human-facing read-only view of the canonical MapAuditOutputV2.
 * No new report schema, audit authority, or inferred Minecraft runtime proof.
 */
export function formatSelectedMapAuditBrief(input: {
  readonly report: MapAuditOutputV2;
  readonly intent: GameplayIntentModel;
  /** Existing architecture projection from the SAME selected-map audit run. */
  readonly architecture?: GameplayArchitectureNavigation;
  /** Selected-archive source recipes, never a claim of spawning. */
  readonly waveStages?: readonly ScriptWaveStage[];
  readonly gameplayCatalog?: readonly ScriptAuthoredGameplayEntry[];
  readonly contentCollections?: readonly ScriptAuthoredContentCollection[];
  /** Read-only map navigation from selected artifact, never runtime evidence. */
  readonly scriptSourceMapNavigation?: readonly import(
    "../inspection/inspect-source-index.js"
  ).InspectionScriptSourceMapNavigation[];
  /** Selected-source player lifecycle projection, not live session proof. */
  readonly playerSessionLifecycle?: import("../inspection/player-session-lifecycle-analysis.js").PlayerSessionLifecycleAnalysis;
  readonly modelTaskPackets: readonly AuditModelTaskPacket[];
  /** Existing admitted BUG root candidates; absent outside a full audit run. */
  readonly candidateGroups?: readonly ReadyAuditCandidateGroup[];
  /** Existing scoped NEED_VALIDATION proof groups, not runtime commands. */
  readonly validationTests?: readonly AuditValidationTestGroup[];
}): string {
  const { report, intent, modelTaskPackets } = input;
  const waveStages = input.waveStages ?? [];
  const gameplayCatalog = input.gameplayCatalog ?? [];
  const contentCollections = input.contentCollections ?? [];
  const concise = (value: string): string =>
    value.replace(/\s+/g, " ").trim().slice(0, 300) || "unresolved";
  const evidenceById = uniquelyOwnedIntentEvidence(intent);
  const features = report.gameplayStructure?.features ?? [];
  // A source-localized stage is navigational content, not a player state,
  // proof of a wave, or a causal link. Keep namespace/pack ownership intact.
  const localized = features.flatMap(feature => {
    if (feature.grounding !== "SOURCE_EVIDENCED") return [];
    const marker = feature.id.startsWith("phase:localized:")
      ? "phase:localized:" :
      feature.id.startsWith("mechanic:localized:")
        ? "mechanic:localized:" : undefined;
    if (marker === undefined) return [];
    let authored: string;
    try {
      authored = decodeURIComponent(feature.id.slice(marker.length));
    } catch {
      return [];
    }
    const separator = authored.lastIndexOf("#");
    if (separator < 1) return [];
    const path = authored.slice(0, separator);
    const key = authored.slice(separator + 1);
    const parsed = parseLocalizedStageKey(key);
    if (parsed === undefined) return [];
    const source = feature.sourceEvidenceIds.map(id => evidenceById.get(id))
      .find(item =>
        item?.scope === "selected-artifact" &&
        item.origin === "translation" &&
        item.locator.startsWith(path + "#L"));
    if (!source) return [];
    return [{
      feature,
      source: source.locator,
      group: [path, parsed.scopePrefix, parsed.kind, parsed.number].join("#"),
      path,
      parsed,
    }];
  });
  const localizedIds = new Set(localized.map(item => item.feature.id));
  const visibleFeatures = features.filter(feature =>
    !localizedIds.has(feature.id) &&
    // A feature supported ONLY by an old/external source is not a selected-map
    // mechanic; keep current unclassified features as unknown instead.
    !(feature.sourceEvidenceIds.length > 0 &&
      feature.sourceEvidenceIds.every(id =>
        evidenceById.get(id)?.scope === "external-reference")));
  const localizedGroups = new Map<string, typeof localized>();
  for (const item of localized) {
    const entries = localizedGroups.get(item.group) ?? [];
    entries.push(item);
    localizedGroups.set(item.group, entries);
  }
  const orderedGroups = [...localizedGroups.values()]
    .sort((a, b) =>
      a[0]!.path.localeCompare(b[0]!.path) ||
      a[0]!.parsed.scopePrefix.localeCompare(b[0]!.parsed.scopePrefix) ||
      a[0]!.parsed.kind.localeCompare(b[0]!.parsed.kind) ||
      a[0]!.parsed.number - b[0]!.parsed.number);

  const reconstructionByFeature = new Map(
    (report.gameplayStructure?.mechanicReconstructions ?? [])
      .map((mechanic) => [mechanic.featureId, mechanic] as const),
  );
  const journeys = report.gameplayStructure?.gameplayJourneyCandidates ?? [];
  const sourceStateAliasUnknowns = intent.unknowns
    .filter(item => item.id.startsWith("unknown:source-state-alias:"))
    .sort((a, b) => a.id.localeCompare(b.id));
  const returnPolicyUnknowns = intent.unknowns
    .filter(item => item.id.startsWith("unknown:outcome-policy-coverage:"))
    .sort((a, b) => a.id.localeCompare(b.id));
  // A twelve-item preview should show evidence-complete findings first.
  // For unresolved findings, use the existing proof-navigation task order.
  // Canonical issue lanes, proof state and next mandatory stage are unchanged.
  const proofOrder = new Map(modelTaskPackets.flatMap((task, index) =>
    task.kind === "PROOF_NAVIGATION" && task.causalLinkId !== undefined
      ? [[task.causalLinkId, index] as const] : []));
  const findings = [...report.bugs, ...report.designMismatches]
    .map((finding, index) => ({ finding, index }))
    .sort((a, b) => {
      if (a.finding.status !== b.finding.status) {
        return a.finding.status === "PROVEN" ? -1 : 1;
      }
      if (a.finding.status === "NEED_VALIDATION") {
        const left = proofOrder.get(a.finding.id);
        const right = proofOrder.get(b.finding.id);
        if (left !== undefined || right !== undefined) {
          if (left === undefined) return 1;
          if (right === undefined) return -1;
          if (left !== right) return left - right;
        }
      }
      return a.index - b.index;
    }).map(item => item.finding);
  const sourceIsolationRules = report.multiArena.isolationRules;
  const unresolvedSourceIsolation = sourceIsolationRules.filter(rule =>
    rule.includes("=partition-proof-required") ||
    rule.includes("=unknown"));
  const unresolvedSurfaces = report.gameplayClosure.surfaceInventory.filter(
    (item) => item.status === "blocked" || item.status === "unknown",
  );
  const out: string[] = [
    "# Selected Map Audit",
    "",
    "**Map:** " + concise(report.evidenceScope.selectedArtifact),
    "**Version:** " + concise(report.mapVersion),
    "**Status:** " + report.control.status + " / " +
      (report.control.operatorStage ?? operatorMapTestStageFor(report.control.currentStage)),
    "**Internal checkpoint:** " + report.control.currentStage +
      " (source/proof detail; no extra operator stage)",
    "**Next action:** " + report.control.allowedNextAction,
    "",
    "## Game Understanding",
    ...(report.approvedDesign === undefined ? [] : [
      "**Approved design:** " + concise(report.approvedDesign.designId) +
        " — " + report.approvedDesign.rules.length + " rules NOT_EVALUATED by engine.",
    ]),
    "**Objective (" + report.gameDesign.objectiveGrounding + "):** " +
      concise(report.gameDesign.objective),
    "**Win (" + report.gameDesign.winConditionGrounding + "):** " +
      concise(report.gameDesign.winCondition),
    "**Lose (" + report.gameDesign.loseConditionGrounding + "):** " +
      concise(report.gameDesign.loseCondition),
    "**State route topology:** " +
      (report.gameplayClosure.stateModelComplete
        ? "Source-connected structural routes; player reachability NOT proven."
        : "Incomplete or unresolved source state routes."),
    "**Game terminal proof:** " +
      (report.gameplayClosure.surfaceInventory.some(surface =>
        surface.id === "runtime:terminal-outcome" &&
        surface.status === "unknown")
        ? "UNKNOWN: a source-state sink is not a win/loss or settlement."
        : "See independently grounded win/lose conditions; runtime NOT proven."),
    "",
  ];
  out.push(...formatSourceBoundGameplayFlowReview(report, intent));
  out.push(...formatObjectiveStateSourceContexts(report, intent));
  const playerSession = input.playerSessionLifecycle;
  if (playerSession && (
      playerSession.playerJoinSubscriptions +
      playerSession.playerSpawnSubscriptions +
      playerSession.playerLeaveSubscriptions > 0 ||
      playerSession.persistentPlayerStateAccesses > 0)) {
    out.push(
      "## Player Session Source (NOT gameplay proof)",
      "Author-owned event subscriptions: join " +
        playerSession.playerJoinSubscriptions + ", spawn " +
        playerSession.playerSpawnSubscriptions + ", leave " +
        playerSession.playerLeaveSubscriptions + ".",
      "Player dynamic-property API sites: " +
        playerSession.persistentPlayerStateAccesses +
        "; authored leave playerId call arguments: " +
        playerSession.leaveIdArgumentSites +
        "; directly named Map/Set.delete(playerId) sites: " +
        playerSession.directLeaveCacheDeleteSites +
        "; source-resolved helper targets receiving playerId: " +
        playerSession.resolvedLeaveHelperSites +
        "; helper paths with direct Map/Set.delete(formal) source: " +
        playerSession.resolvedLeaveHelperDeletePaths +
        "; helper paths with playerId-linked arena membership release: " +
        playerSession.resolvedLeaveHelperArenaReleasePaths +
        "; same-helper arena generation writes: " +
        playerSession.resolvedLeaveHelperGenerationInvalidationPaths +
        "; helper paths with direct cleanup statement source order: " +
        playerSession.sourceOrderedLeaveCleanupPaths +
        " (lexical block order, NOT dominance); helper paths with deferred scheduling: " +
        playerSession.resolvedLeaveHelperDeferredWorkPaths +
        " (source candidates, NOT cleanup proof); initialSpawn flag read sites: " +
        playerSession.spawnInitialFlagReadSites + ".",
      "Leave cleanup: " + playerSession.leaveCleanupStatus +
        "; session readiness: " + playerSession.sessionReadinessStatus +
        ". Direct source statements do NOT prove every cache was evicted, " +
        "that a callback executed, or that respawn retained the intended locks/cooldowns.",
    );
    for (const site of playerSession.playerSessionSourceSites.slice(0, 4)) {
      out.push("- " + site.kind +
        (site.collection === undefined ? "" : " [" + concise(site.collection) + "]") +
        ": " + concise(site.source.relativePath + ":" +
          (site.source.range?.lineStart ?? "?") +
          (site.source.range?.columnStart === undefined
            ? "" : ":" + site.source.range.columnStart)) +
        (site.helperTarget === undefined ? "" :
          " → " + site.helperResolution + " helper " +
          concise(site.helperTarget.relativePath + ":" +
            (site.helperTarget.range?.lineStart ?? "?")) +
          " [source resolution, NOT cleanup proof]") +
        (site.helperCacheDeleteSites?.length
          ? "; authored delete candidate(s): " +
            site.helperCacheDeleteSites.map(deletion =>
              concise(deletion.collection + ".delete(" +
                deletion.parameterName + ") @ " +
                deletion.source.relativePath + ":" +
                (deletion.source.range?.lineStart ?? "?"))).join("; ") +
            (site.omittedHelperCacheDeleteSites
              ? " (+" + site.omittedHelperCacheDeleteSites + " further sites omitted)"
              : "") +
            " [NOT executed eviction]"
          : "") +
        (site.helperArenaReleaseSites?.length
          ? "; authored arena membership release candidate(s): " +
            site.helperArenaReleaseSites.map(release =>
              concise(release.arenaExpression + " @ " +
                release.membershipSource.relativePath + ":" +
                (release.membershipSource.range?.lineStart ?? "?") +
                (release.ambiguousGenerationInvalidationSites
                  ? " [arena generation writes AMBIGUOUS: " +
                    release.ambiguousGenerationInvalidationSites + "]"
                  : release.generationInvalidationSource === undefined
                    ? " [arena generation write not linked]"
                    : "; same-arena generation write @ " +
                    release.generationInvalidationSource.relativePath + ":" +
                    (release.generationInvalidationSource.range?.lineStart ?? "?")) +
                " [same-block lexical order: cache vs membership=" +
                release.cacheDeleteRelativeToMembership +
                ", generation vs membership=" +
                release.generationWriteRelativeToMembership +
                ", generation vs cache=" +
                release.generationWriteRelativeToCache +
                "; not control-flow or runtime proof]"))
              .join("; ") +
            (site.omittedHelperArenaReleaseSites
              ? " (+" + site.omittedHelperArenaReleaseSites + " more omitted)"
              : "") +
            " [NOT runtime or per-arena proof]"
          : "") +
        (site.helperDeferredWorkSites?.length
          ? "; authored deferred work candidate(s): " +
            site.helperDeferredWorkSites.map(callback =>
              concise(callback.scheduler + " @ " + callback.source.relativePath +
                ":" + (callback.source.range?.lineStart ?? "?") +
                " [scheduler vs generation write in same block=" +
                callback.schedulerRelativeToGenerationWrite +
                "; source order only]" +
                (callback.sourceGenerationCapture === undefined ? "" :
                  " [const generation snapshot candidate @ " +
                  callback.sourceGenerationCapture.captureSource.relativePath + ":" +
                  (callback.sourceGenerationCapture.captureSource.range?.lineStart ?? "?") +
                  "; arena/session identity NOT proven]") +
                (callback.sourceDirectMutationSites?.length
                  ? " [direct typed mutation candidates: " +
                    callback.sourceDirectMutationSites.slice(0, 3).map(item =>
                      item.kind + ":" + item.arenaExpression + " @" +
                      (item.source.range?.lineStart ?? "?") + "=" +
                      item.ownerExpressionRelation).join("; ") +
                    (callback.sourceDirectMutationSites.length > 3
                      ? "; +" + (callback.sourceDirectMutationSites.length - 3) + " more"
                      : "") + "; NOT runtime dominance]"
                  : "") +
                (callback.generationGuardSource === undefined
                  ? " [leading generation guard NOT evidenced]"
                  : callback.mentionsSameAuthoredArenaGeneration
                    ? " [guard cites one authored arena generation, identity NOT proven]"
                    : " [guard unrelated or arena-generation link UNKNOWN]")))
              .join("; ") +
            (site.omittedHelperDeferredWorkSites
              ? " (+" + site.omittedHelperDeferredWorkSites + " more omitted)"
              : "") +
            " [NOT scheduled or executed proof]"
          : ""));
    }
    if (playerSession.omittedPlayerSessionSourceSites > 0) {
      out.push("Additional source sites omitted: " +
        playerSession.omittedPlayerSessionSourceSites + ".");
    }
    out.push("");
  }
  // Preserve non-generic, authored locale wording as a source cue BEFORE
  // listing inferred mechanics. The original text and file/line are owned
  // by the canonical Gameplay Intent evidence, not a report-side classifier.
  const playerText = intent.evidence.filter(item =>
    item.scope === "selected-artifact" &&
    item.origin === "translation" &&
    item.playerFacingText !== undefined);
  const scriptLocaleRefs = intent.evidence.filter(item =>
    item.scope === "selected-artifact" &&
    item.origin === "source-code" &&
    item.literalTranslationUse !== undefined);
  const referencesByKey = new Map<string, typeof scriptLocaleRefs>();
  for (const item of scriptLocaleRefs) {
    const key = item.literalTranslationUse!.key;
    referencesByKey.set(key, [...(referencesByKey.get(key) ?? []), item]);
  }
  const definitionCounts = new Map<string, number>();
  for (const item of playerText) {
    const key = item.playerFacingText!.key;
    definitionCounts.set(key, (definitionCounts.get(key) ?? 0) + 1);
  }
  const words = (text: string) =>
    text.replace(/§./g, " ").replace(/[\uE000-\uF8FF]/g, " ")
      .trim().split(/\s+/).filter(Boolean).length;
  const rankedText = [...playerText].sort((a, b) =>
    Number((referencesByKey.get(b.playerFacingText!.key)?.length ?? 0) > 0) -
      Number((referencesByKey.get(a.playerFacingText!.key)?.length ?? 0) > 0) ||
    words(b.playerFacingText!.text) - words(a.playerFacingText!.text) ||
    a.locator.localeCompare(b.locator) || a.id.localeCompare(b.id));
  if (rankedText.length > 0) {
    out.push(
      "### Localized player-facing text (SOURCE COPY; NOT GAME DESIGN)",
      "These are authored messages, instructions or status labels, not " +
        "confirmed UI visibility, approved objectives, win rules or game execution.",
    );
    for (const cue of rankedText.slice(0, 6)) {
      const readable = cue.playerFacingText!.text
        .replace(/§./g, "").replace(/[\uE000-\uF8FF]/g, " ")
        .replace(/\s+/g, " ").trim();
      const key = cue.playerFacingText!.key;
      const refs = [...(referencesByKey.get(key) ?? [])]
        .sort((a, b) => a.locator.localeCompare(b.locator));
      const sameKeyDefinitions = definitionCounts.get(key) ?? 0;
      out.push("- " + concise(key) + ": " +
        concise(readable) + " (" + concise(cue.locator) + ").",
        "  Literal script translate-property references: " +
          refs.length + (refs.length === 0
            ? " found (dynamic/indirect usage UNKNOWN; not proof unused)."
            : " authored source site(s), NOT UI delivery.") +
          (sameKeyDefinitions > 1
            ? " Same key appears in " + sameKeyDefinitions +
              " selected locale sources; rendered choice UNKNOWN." : ""),
        ...(refs.length === 0 ? [] : [
          "  Exact literal source: " +
            refs.slice(0, 3).map(item => concise(item.locator +
              " [" + item.literalTranslationUse!.executionRegion + "]"))
              .join("; ") +
            (refs.length > 3 ? "; additional references omitted." : "."),
          ...refs.slice(0, 2).map(item => {
            const use = item.literalTranslationUse!;
            const conditions = use.sourceConditions ?? [];
            return "  Code-region context: " +
              concise(use.executionRegionId ?? "IR_REGION_UNRESOLVED") +
              "; lexical/early-exit condition(s) at expression: " +
              conditions.length +
              (conditions.length ? " [" +
                conditions.slice(0, 2).map(condition =>
                  concise(condition.condition) + " (" + condition.kind +
                  "/" + condition.branch + " @ " +
                  concise(condition.sourceLocator) + ")").join("; ") +
                (conditions.length > 2 ? "; others omitted" : "") +
                "]" : "") +
              ". Region identity is NOT player reachability or proof " +
              "that a later sendMessage delivered this translation.";
          }),
        ]),
      );
    }
    if (rankedText.length > 6) out.push(
      "Additional selected-source locale cues not shown: " +
        (rankedText.length - 6) + ".",
    );
    out.push("");
  }
  // The same canonical source/UI contract consumed by the model handoff is
  // projected in the human brief. Never convert these links into BUG or
  // runtime PASS, and never infer a flow from a translation key alone.
  const uiRoutes = authoredUiMessageRoutes(intent);
  if (uiRoutes.length > 0) {
    out.push(
      "### Message-to-UI code links (SOURCE ONLY)",
      "Exact authored UI call candidates, NOT observed player messages " +
        "or verified gameplay outcomes.",
      ...uiRoutes.slice(0, 6).map(route =>
        "- " + concise(route.key) + " -> " + route.receiverType + "." +
          route.method + "() @ " + concise(route.sourceLocator) +
          "; value handoffs: " + route.handoffs +
          "; delivery, player, guard and effective locale UNKNOWN."),
      ...(uiRoutes.length > 6
        ? ["Additional source UI links omitted: " + (uiRoutes.length - 6)]
        : []),
      "",
    );
  }
  // A compact decision appears BEFORE the potentially large authored
  // source inventory. It projects existing report and task data only:
  // no new verdict, proof receipt, gameplay route or second state owner.
  const provenBugs = report.bugs.filter(item => item.status === "PROVEN");
  const provenMismatches = report.designMismatches.filter(item =>
    item.status === "PROVEN");
  const pendingFindings = [...report.bugs, ...report.designMismatches]
    .filter(item => item.status === "NEED_VALIDATION");
  const sourcedFeatures = visibleFeatures.filter(feature =>
    feature.grounding === "SOURCE_EVIDENCED");
  const firstTask = modelTaskPackets[0];
  const firstObligation = report.auditObligations?.[0];
  out.push(
    "## Immediate Decision (CURRENT SOURCE ONLY)",
    "**Authored feature candidates:** " + sourcedFeatures.length +
      "; these do not establish playability or execution.",
    "**Findings:** BUG " + provenBugs.length + " PROVEN / " +
      report.bugs.filter(item => item.status === "NEED_VALIDATION").length +
      " NEED_VALIDATION; DESIGN_MISMATCH " + provenMismatches.length +
      " PROVEN / " + report.designMismatches.filter(item =>
        item.status === "NEED_VALIDATION").length + " NEED_VALIDATION.",
    "**Open audit obligations:** " + (report.auditObligations?.length ?? 0) +
      "; remaining evidence questions: " + report.unresolved.total +
      ". Neither is a bug verdict.",
  );
  // Diagnostic source candidates are a separate, optional navigation
  // preview: do not outrank admitted findings/obligations or inflate the
  // canonical unresolved count/quality gates.
  const pendingDeferred = report.unresolved.deferredMutationOwnership;
  if (pendingDeferred !== undefined && pendingDeferred.total > 0) {
    out.push(
      "**Deferred source leads (NOT audit blockers):** " +
        pendingDeferred.total + " authored callback(s) with unproven " +
        "mutation ownership. These are NOT included in the " +
        report.unresolved.total + " material unresolved question(s).",
    );
  }
  // One selected-source call can have several candidates in attached packs.
  // Show a bounded, stable identity for unresolved source edges near the next
  // decision, not only in the long technical trace. This does not establish
  // that a call executed, that either target was used, or that gameplay failed.
  const unresolvedCallEdges = [...new Set([
    ...(report.unresolved.unresolvedSourceLinkIds ?? []),
    ...(report.gameplayStructure?.sourceFlowCandidates ?? [])
      .flatMap((flow) => flow.unresolvedExecutionEdgeIds),
  ])].sort();
  if (unresolvedCallEdges.length > 0) {
    out.push(
      "**Unresolved selected-source call edges:** " +
        unresolvedCallEdges.length + " distinct source target(s); " +
        "IDs " + unresolvedCallEdges.slice(0, 3).map(concise).join("; ") +
        (unresolvedCallEdges.length > 3
          ? "; +" + (unresolvedCallEdges.length - 3) + " further."
          : ".") +
        " Resolve the exact authored target before attributing downstream " +
        "state/effects; this is NOT a gameplay defect or runtime proof.",
    );
  }
  if (input.candidateGroups !== undefined) {
    const includedLinks = new Set(input.candidateGroups.flatMap(group =>
      group.causalLinkIds));
    out.push(
      "**Admitted BUG root groups (not additional findings):** " +
        input.candidateGroups.length +
        " structural group(s) covering " + includedLinks.size +
        " PROVEN causal link(s). Candidate-grouping is only available " +
        "after canonical admission, and does not merge independent " +
        "downstream dependencies.",
    );
    for (const group of input.candidateGroups.slice(0, 3)) {
      out.push("- Root " + concise(group.technicalOwnerId) +
        " → " + concise(group.dependencyTargetId) +
        "; " + group.causalLinkIds.length +
        " related proven link(s); domains: " +
        group.failureDomains.slice(0, 3).map(concise).join(", "));
    }
    if (input.candidateGroups.length > 3) out.push(
      "Additional admitted root groups omitted: " +
        (input.candidateGroups.length - 3));
  }
  if (input.validationTests !== undefined) {
    const staticGroups = input.validationTests.filter(group =>
      group.verificationMode === "STATIC_PROOF_COMPLETION").length;
    const runtimeGroups = input.validationTests.length - staticGroups;
    out.push(
      "**Pending deciding-proof groups (NOT defects):** " + staticGroups +
        " source/formal group(s), " + runtimeGroups +
        " narrow-runtime group(s). The canonical earliest-stage " +
        "model task remains the next required decision.",
    );
  }
  // Actionable gameplay findings and deciding proof precede technical source navigation.
  out.push("", "## Findings",
    "Preview: PROVEN first; pending findings use source-linked proof-navigation order when available. No new severity or gameplay proof is inferred.");
  if (findings.length === 0) {
    out.push("No published finding; **this does not mean the map is free of bugs**.");
  }
  for (const finding of findings.slice(0, 12)) {
    const selectedSourceLocators = [...new Set(finding.evidenceIds.flatMap(id => {
      const evidence = evidenceById.get(id);
      return evidence?.scope === "selected-artifact" && evidence.locator
        ? [evidence.locator] : [];
    }))];
    out.push(
      "- [" + finding.status + "] " + finding.issueType + ": " +
        concise(finding.issue),
      "  Impact: " + concise(finding.playerImpact),
      "  Expected / actual: " + concise(finding.expected) + " / " +
        concise(finding.actual),
      ...(finding.evidenceIds.length === 0
        ? ["  Source evidence: UNRESOLVED"]
        : ["  Evidence IDs: " +
          finding.evidenceIds.slice(0, 5).map(concise).join("; ")]),
      ...(selectedSourceLocators.length === 0 ? [] :
        ["  Selected source location: " +
          selectedSourceLocators.slice(0, 3).map(concise).join("; ")]),
      ...(finding.reproduceSteps.length === 0 ? [] :
        ["  First reproduction step (NOT EXECUTED): " +
          concise(finding.reproduceSteps[0]!)]),
      ...(finding.missingProof === undefined ? [] :
        ["  Missing proof: " + concise(finding.missingProof)]),
      ...(pendingCounterproofSearch(finding) ? [
        "  Counterproof source: OPEN (search incomplete; neither BUG nor SAFE proof).",
      ] : []),
    );
  }
  if (findings.length > 12) {
    out.push("Additional findings omitted: " + (findings.length - 12));
  }
  if (report.control.status === "BLOCKED" && findings.length > 0) {
    out.push(
      "These are scoped audit findings, not an approved issue set. " +
      "Overall map review and publication remain BLOCKED.",
    );
  }
  out.push(...formatSelectedMapProbeCoverage(report, intent, modelTaskPackets));
  out.push("", "## Next Decision");
  if (firstTask !== undefined) {
    const locations = [...new Set([
      ...(firstTask.knowledgeLookup?.sourceLocators ?? []),
      ...firstTask.evidenceContext.flatMap(item =>
        item.kind === "selected-artifact-evidence" && item.locator
          ? [item.locator] : []),
    ])];
    out.push(
      "**Next decision [" + firstTask.stage + " / " + firstTask.kind +
        "]:** " + concise(firstTask.decisionNeeded),
      "**Required next action:** " + concise(firstTask.goal),
      ...(firstTask.subjectSelection === undefined ? [] : [
        "**Source subject selection (NOT checkpoint proof):** " +
          firstTask.subjectSelection.basis + "; omitted candidates " +
          firstTask.subjectSelection.omittedCandidates,
      ]),
      "**Stop when:** " + concise(firstTask.stopCondition),
      ...(locations.length === 0 ? [
        "**Source witness:** unresolved; do not substitute external guides.",
      ] : [
        "**Source witness:** " + locations.slice(0, 3).map(concise).join("; "),
      ]),
    );
    if (firstTask.developerPractice?.items.length) {
      const guide = firstTask.developerPractice.items[0]!;
      out.push(
        "**Developer reference (NOT proof):** " + concise(guide.question),
        ...((guide.matchingSourceLocators ?? []).length === 0 ? [] : [
          "**Selected source reference sites (NOT gameplay proof):** " +
            (guide.matchingSourceLocators ?? []).slice(0, 3).map(concise).join("; "),
        ]),
        ...(guide.methodology === undefined ? [] :
          guide.methodology.investigationSteps.slice(0, 3)
            .map((step, index) =>
              "**Developer investigation step " + (index + 1) + ":** " +
              concise(step))),
        "**Design counterexample to check:** " + concise(guide.negativeControl),
      );
    }
  } else if (firstObligation !== undefined) {
    out.push(
      "**Next obligation [" + firstObligation.stage + "]:** " +
        concise(firstObligation.title),
      "**Deciding evidence:** " + concise(firstObligation.missingProof),
      "**Next check:** " + concise(firstObligation.validationTest),
    );
  } else if (pendingFindings.length > 0) {
    out.push(
      "**Next unresolved contradiction:** " + concise(pendingFindings[0]!.issue),
      "**Deciding evidence:** " + concise(pendingFindings[0]!.missingProof ??
        pendingFindings[0]!.validationReason ?? "not identified"),
    );
  } else if (pendingDeferred !== undefined && pendingDeferred.total > 0 &&
             report.control.status !== "BLOCKED") {
    // This is NOT a new obligation/task or permission for execution.
    // A canonical BLOCKED stage still takes precedence over optional
    // source-only work that cannot close audit proof.
    const first = pendingDeferred.samples[0];
    out.push(
      "**Next source-only check (NOT an admitted audit obligation):** " +
        "Trace callback generation capture, its actual mutation owner and " +
        "all reachable invalidation paths before considering gameplay safety.",
      ...(first === undefined ? [] : [
        "**First selected source:** " + concise(
          first.source.relativePath + ":" +
          (first.source.range?.lineStart ?? "?")),
      ]),
      "**Proof boundary:** Source uncertainty alone cannot establish a BUG " +
        "or request Minecraft testing.",
    );
  } else {
    out.push(
      "**Next decision:** " +
        (report.control.status === "BLOCKED"
          ? "Current stage is blocked; no bounded source task was produced."
          : "No pending model task is present in this view."),
    );
  }
  // Preserve a small exact-site navigation view AFTER the canonical next
  // decision. Additional sites remain in the canonical inspection result.
  if (pendingDeferred !== undefined && pendingDeferred.total > 0) {
    out.push("", "### Deferred callback source leads (NOT GAMEPLAY PROOF)");
    for (const item of pendingDeferred.samples.slice(0, 3)) {
      out.push("- " + item.status + " [" + item.scheduler + "] @ " +
        concise(item.source.relativePath + ":" +
          (item.source.range?.lineStart ?? "?") + ":" +
          (item.source.range?.columnStart ?? "?")) +
        "; " + concise(item.reason));
    }
    if (pendingDeferred.total > 3) {
      out.push("Additional source candidates omitted from the brief: " +
        (pendingDeferred.total - 3) + ".");
    }
  }
  // Existing analyzer observations are investigative leads, not BUG proof.
  // Keep material selector risks visible before verbose source navigation.
  const globalSelectorLeads = report.multiArena.isolationRules.filter(rule =>
    rule.includes("=partition-proof-required") &&
    /(?:^|\s)@a(?:\[|\b)/i.test(rule)
  );
  if (globalSelectorLeads.length > 0) {
    out.push(
      "**Cross-arena command leads (SOURCE ONLY; NOT BUG VERDICTS):** " +
        globalSelectorLeads.length + " unresolved global-selector operation(s).",
      ...globalSelectorLeads.slice(0, 3).map(rule => "- " + concise(rule)),
      ...(globalSelectorLeads.length > 3 ? [
        "Additional selector leads in full source view: " +
          (globalSelectorLeads.length - 3) + ".",
      ] : []),
      "**Deciding check:** Prove whether each target set is restricted to " +
        "the active arena's players and bounds; source reachability is " +
        "not evidence of a live cross-arena mutation.",
    );
  }
  // A map with novel mechanics may have no recognized feature label at all.
  // The canonical Intent unknown + IR/source-effect projection already knows
  // the material source sites. Surface a BOUNDED, source-first decision
  // without inventing a mechanic, a game purpose or a defect verdict.
  const unidentified = report.gameplayStructure?.uninterpretedSourceFlows ?? [];
  const investigationByUnknown = new Map(modelTaskPackets
    .flatMap(task => task.sourceInvestigation?.entries ?? [])
    .map(entry => [entry.unknownId, entry] as const));
  const sourceByEntry = new Map((report.gameplayStructure?.sourceFlowCandidates ?? [])
    .map(flow => [flow.entryRegionId, flow] as const));
  const rankedUnidentified = [...unidentified].sort((a, b) => {
    const isRoot = (entry: string) =>
      sourceByEntry.get(entry)?.sourceTraceStatus === "SOURCE_ROOT_TRACE" ? 0 : 1;
    return isRoot(a.entryRegionId) - isRoot(b.entryRegionId) ||
      b.effectPaths.length - a.effectPaths.length ||
      b.materialEvidenceIds.length - a.materialEvidenceIds.length ||
      a.unknownId.localeCompare(b.unknownId);
  });
  if (rankedUnidentified.length > 0) {
    out.push(
      "**Unclassified material source entries (NOT GAMEPLAY OR BUG PROOF):** " +
        rankedUnidentified.length + " unresolved source path(s).",
    );
    for (const unknown of rankedUnidentified.slice(0, 4)) {
      const flow = sourceByEntry.get(unknown.entryRegionId);
      const ids = new Set(unknown.materialEvidenceIds);
      const located = [...new Set((flow?.sourceSteps ?? [])
        .filter(step => ids.has(step.id))
        .map(step => step.source.relativePath +
          (step.source.range?.lineStart === undefined ? "" :
            ":" + step.source.range.lineStart + ":" +
              (step.source.range.columnStart ?? 1))))];
      const evidenceLocators = [...new Set(unknown.materialEvidenceIds
        .map(id => evidenceById.get(id))
        .filter(item => item?.scope === "selected-artifact")
        .map(item => item!.locator))];
      const locators = located.length > 0 ? located : evidenceLocators;
      const effect = unknown.effectPaths[0];
      const investigation = investigationByUnknown.get(unknown.unknownId);
      const review = modelTaskPackets.flatMap(task =>
        task.sourceInterpretationReviews ?? [])
        .find(item => item.unknownId === unknown.unknownId);
      out.push(
        "- Source entry " + concise(unknown.entryRegionId) +
          " [" + (flow?.sourceTraceStatus ?? "UNKNOWN_ROOT") +
          "; " + unknown.materialEvidenceIds.length +
          " material operation(s); " + unknown.effectPaths.length +
          " traced effect(s)].",
        "  Selected source: " + (locators.length === 0 ? "UNRESOLVED" :
          locators.slice(0, 3).map(concise).join("; ")) + ".",
        ...(effect === undefined ? [
          "  Effect chain: unresolved; source state/resource/return sites remain candidates.",
        ] : [
          "  Example " + effect.effectKind + " effect: " +
            concise(effect.targetLabel ?? effect.effectId) +
            " [" + effect.evidenceStatus + "]; direct guard reads " +
            effect.guardStateReadIds.length + ", lexical guards " +
            effect.effectGuards.length + ", candidate code returns " +
            effect.candidateOutcomeIds.length + ", candidate source ingresses " +
            effect.matchingIngress.length + ".",
        ]),
        ...(review === undefined ? [] : [
          "  **AI source hypothesis (NOT game/bug proof):** " +
            review.sourceClaim + " / " + review.disposition + "; operations " +
            concise(review.fromStepId) + " / " + concise(review.toStepId) +
            (review.counterexample === undefined ? "." :
              "; authored guard at " +
              concise(review.counterexample.source.relativePath) +
              (review.counterexample.source.range?.lineStart === undefined
                ? "" : ":" + review.counterexample.source.range.lineStart) + "."),
          "  **Proposed meaning (UNVERIFIED):** " +
            concise(review.proposedGameplayMeaning),
          "  **Next source question:** " + concise(review.nextEvidenceQuestion),
        ]),
        ...(investigation?.gameplayEvidenceInquiry ? [
          "  **Gameplay purpose evidence (NOT source-to-design proof):** " +
            investigation.gameplayEvidenceInquiry.designDisposition +
            "; " + investigation.gameplayEvidenceInquiry.approvedDesignEvidenceIds.length +
            " linked approved design witness(es); " +
            investigation.gameplayEvidenceInquiry.playerFacingEvidenceIds.length +
            " linked player-facing source cue(s); " +
            investigation.gameplayEvidenceInquiry.subjectLinks.length +
            " selected Intent subject link(s).",
          ...investigation.gameplayEvidenceInquiry.questions.slice(0, 3)
            .map(inquiry =>
              "  **Question [" + inquiry.focus + "]:** " +
                concise(inquiry.question) +
                (inquiry.evidenceIds.length === 0 ? " [NO INDEPENDENT WITNESS]" :
                  " [source evidence " +
                    inquiry.evidenceIds.slice(0, 3).map(concise).join(", ") + "]")),
          ...(investigation.gameplayEvidenceInquiry.independentCues.length === 0 ? [] : [
            "  **Independent selected-source cue(s), NOT delivered gameplay:** " +
              investigation.gameplayEvidenceInquiry.independentCues.slice(0, 2)
                .map(cue => cue.approval + " @" + concise(cue.locator) +
                  (cue.literalPlayerText === undefined ? "" :
                    " (literal copy: " + concise(cue.literalPlayerText) + ")"))
                .join("; ") + ".",
          ]),
          ...(investigation.candidateJourneyIds?.length ? [
            "  **Exact authored journey candidates (NOT playable sequence):** " +
              investigation.candidateJourneyIds.map(concise).join("; ") + ".",
          ] : []),
        ] : []),
        ...(investigation?.behaviorShape ? [
          "  Source structural shape (NOT gameplay equivalence): " +
            investigation.behaviorShape.status +
            "; " + investigation.behaviorShape.effectShapes.length +
            " normalized effect shape(s)" +
            (investigation.behaviorShape.limitations.length
              ? "; source gaps: " +
                investigation.behaviorShape.limitations.slice(0, 2).map(concise).join("; ")
              : "") + ".",
        ] : []),
        ...(investigation?.effectPaths?.length ? [
          "  Candidate source effect chains (NOT gameplay/runtime proof): " +
            investigation.effectPaths.slice(0, 2).map(effect =>
              concise(effect.effectKind + " " +
                (effect.targetLabel ?? effect.effectId)) +
              " [" + effect.evidenceStatus + "; " +
                effect.sourceLocalStateValueHandoffs.length +
                " local guard-value handoff(s); " +
                effect.candidateOutcomeIds.length +
                " source-ordered return(s); " +
                effect.temporalBoundaryCount +
                " temporal boundary/boundaries]")
              .join("; ") +
            ((investigation.omittedEffectPaths ?? 0) > 0
              ? "; +" + investigation.omittedEffectPaths + " omitted." : "."),
        ] : []),
        ...(investigation === undefined ? [] : [
          "  Exact IR source operations (not gameplay classification): " +
            investigation.steps.slice(0, 3).map(step =>
              concise(step.kind + (step.operation ? ":" + step.operation : "") +
                (step.targetLabel ? " -> " + step.targetLabel : "") +
                " @" + step.executionRegionId)).join("; ") +
              (investigation.omittedSteps > 0
                ? "; +" + investigation.omittedSteps + " omitted." : "."),
          "  Authored source conditions (bounded): " +
            investigation.branchContexts.length + " branch context(s)" +
            (investigation.omittedBranchContexts > 0
              ? " (+" + investigation.omittedBranchContexts + " omitted)" : "") + ", " +
            investigation.handoffs.length + " directly matched call handoff(s)" +
            (investigation.omittedHandoffs > 0
              ? " (+" + investigation.omittedHandoffs + " omitted)" : "") + ", " +
            investigation.unresolvedExecutionEdgeIds.length + " unresolved edge(s)" +
            (investigation.omittedUnresolvedExecutionEdges > 0
              ? " (+" + investigation.omittedUnresolvedExecutionEdges + " omitted)" : "") +
            ". Source paths are NOT runtime proof.",
        ]),
      );
    }
    if (rankedUnidentified.length > 4) out.push(
      "Additional unclassified source paths omitted from this brief: " +
        (rankedUnidentified.length - 4) + ".",
    );
    const shapeAnalogs = modelTaskPackets.flatMap(task =>
      task.sourceInvestigation?.structuralAnalogs ?? []);
    if (shapeAnalogs.length > 0) {
      out.push("**Cross-implementation source analogy candidates (NOT SAME GAMEPLAY):** " +
        shapeAnalogs.slice(0, 3).map(item =>
          concise(item.leftUnknownId) + " ~ " + concise(item.rightUnknownId) +
          (item.comparison.entryKindsDiffer
            ? " [different authored entry kinds]" : "") +
          (item.gameplayContrast.missingIndependentDesignFor.length > 0
            ? " [design ungrounded for " +
              item.gameplayContrast.missingIndependentDesignFor.map(concise).join(", ") + "]"
            : " [independently linked design cues; applicability unverified]"))
          .join("; ") +
        (shapeAnalogs.length > 3 ? "; other source analogs omitted." : ".") +
        " Confirm player purpose, state owner, guards and observed outcomes independently.");
      out.push(
        "**Analog deciding question (NOT gameplay equivalence):** " +
          concise(shapeAnalogs[0]!.gameplayContrast.question),
      );
    }
    out.push(
      "**Next understanding check:** Trace each selected-source entry, guard, " +
        "state mutation, effect and return; establish its exact player/mode/" +
        "session scope and independent intended outcome before naming a mechanic. " +
        "A source call or code return does not prove game execution or victory.",
    );
  }
  out.push(
    "",
    "## Detailed Source Navigation (NOT A PLAYER PLAYTHROUGH)",
    "Technical source trees below are investigative references. They do not " +
      "override the game understanding, confirmed findings or next decision above.",
    "",
  );
  if (sourcedFeatures.length > 0) {
    out.push("**Selected-source mechanics to trace (sample):**");
    for (const feature of sourcedFeatures.slice(0, 5)) {
      const locations = feature.sourceEvidenceIds
        .map(id => evidenceById.get(id))
        .filter(item => item?.scope === "selected-artifact")
        .map(item => item!.locator);
      out.push("- " + concise(feature.label) +
        (locations.length === 0 ? " — source site unresolved" :
          " — " + [...new Set(locations)].slice(0, 2).map(concise).join("; ")));
    }
    if (sourcedFeatures.length > 5) {
      out.push("Other authored candidates not listed: " +
        (sourcedFeatures.length - 5) + ".");
    }
  }
  if (input.scriptSourceMapNavigation?.length) {
    // Put maps supporting the current bounded investigation first, rather
    // than sampling unrelated bundles by inventory order.
    const relevantLocators = firstTask?.knowledgeLookup?.sourceLocators ?? [];
    const applicable = (path: string): boolean =>
      relevantLocators.some(locator =>
        locator === path || locator.startsWith(path + ":") ||
        locator.startsWith(path + "#") || locator.startsWith(path + "@"));
    const entries = [...input.scriptSourceMapNavigation].sort((a, b) =>
      Number(applicable(b.generatedPath)) - Number(applicable(a.generatedPath)) ||
      a.generatedPath.localeCompare(b.generatedPath));
    out.push("**Bundled script source-map navigation (NOT gameplay proof):**");
    for (const mapping of entries.slice(0, 3)) {
      out.push("- " + concise(mapping.generatedPath) + " → " +
        (mapping.mapPath === undefined ? "unavailable map" :
          concise(mapping.mapPath)) + " [" + mapping.status + "]",
        ...(mapping.reason === undefined ? [] :
          ["  Limit: " + concise(mapping.reason)]));
      for (const site of mapping.sites.slice(0, 3)) {
        out.push("  " + concise(site.generatedLocator) +
          " → claimed original " + concise(site.originalLocator) +
          " [" + concise(site.symbol) + "; UNVERIFIED original source]");
      }
      // Esbuild may embed source-file section comments without shipping a .map.
      // These are claimed filenames only: never infer original line numbers,
      // claim that the raw source was supplied, or close an audit checkpoint.
      const sections = mapping.claimedSourceSections ?? [];
      if (sections.length > 0) {
        // A source path without a generated line cannot localize the relevant
        // section of a big bundle; do not silently use the first module.
        // Only exact selected-generated-file locators may steer the view.
        const requestedLines = relevantLocators.flatMap((locator) => {
          if (!locator.startsWith(mapping.generatedPath)) return [];
          const suffix = locator.slice(mapping.generatedPath.length);
          const match = /^(?::|#L)([1-9][0-9]*)(?::[0-9]+|#.*|$)/.exec(suffix);
          if (!match) return [];
          const line = Number(match[1]);
          return Number.isSafeInteger(line) ? [line] : [];
        });
        const lastIndexedLine = sections[sections.length - 1]!.generatedLine;
        const relevantSections = [...new Map(requestedLines.flatMap(line => {
          // Beyond a truncated section index the nearest retained header may
          // be wrong; abstain rather than claim false module ownership.
          if ((mapping.omittedSourceSections ?? 0) > 0 &&
              line > lastIndexedLine) return [];
          const candidate = [...sections].reverse().find(section =>
            section.generatedLine <= line);
          return candidate === undefined ? [] : [[candidate.generatedLocator, candidate] as const];
        })).values()];
        const chosen = relevantSections.length > 0
          ? relevantSections.slice(0, 3) : sections.slice(0, 3);
        out.push("  Compiler source-section hints (UNVERIFIED filenames; original line unknown):");
        for (const section of chosen) {
          out.push("  " + concise(section.generatedLocator) +
            " → claimed source file " + concise(section.claimedOriginalPath));
        }
        const hidden = Math.max(0, sections.length - chosen.length) +
          (mapping.omittedSourceSections ?? 0);
        if (hidden > 0) out.push("  Other source-section hints not shown: " + hidden + ".");
        if ((mapping.omittedSourceSections ?? 0) > 0 &&
            requestedLines.some(line => line > lastIndexedLine)) {
          out.push("  Limit: target generated line exceeds retained section index; source filename unresolved.");
        }
      }
      if (mapping.omittedSites) out.push("  Other typed sites omitted: " +
        mapping.omittedSites);
    }
    if (entries.length > 3) out.push("Other source-map references omitted: " +
      (entries.length - 3));
  }
  // Orphaned source-region operations must remain visible to investigation
  // without inflating rooted gameplay-flow or activation counts. A missing
  // source edge is an evidence gap, NOT proof that Minecraft cannot reach it.
  const flowCandidates = report.gameplayStructure?.sourceFlowCandidates ?? [];
  const disconnectedFlows = flowCandidates.filter(flow =>
    flow.sourceTraceStatus === "DISCONNECTED_SOURCE_REGION");
  if (disconnectedFlows.length > 0) {
    out.push(
      "Disconnected source regions with material operations: " +
      disconnectedFlows.length +
      " (not traced from an authored source entry; investigation only, " +
      "NOT activation, proof of absence or a player journey).",
    );
  }
  const unclassifiedFlows = flowCandidates.filter(flow =>
    flow.sourceTraceStatus === undefined).length;
  if (unclassifiedFlows > 0) {
    out.push("Source root provenance UNKNOWN for " +
      unclassifiedFlows + " legacy flow records; no rooted-flow support inferred.");
  }
  // Unlike broad trace co-membership, these are literal resolved IR edges.
  // Their target steps belong directly to the target region, but still
  // require player/session reachability and guard evaluation before any BUG.
  const sourceHandoffs = new Map<string, {
    readonly flowId: string;
    readonly edge: NonNullable<
      NonNullable<MapAuditOutputV2["gameplayStructure"]>["sourceFlowCandidates"][number]["sourceHandoffs"]
    >[number];
  }>();
  for (const flow of report.gameplayStructure?.sourceFlowCandidates ?? []) {
    for (const edge of flow.sourceHandoffs ?? []) {
      if (!sourceHandoffs.has(edge.edgeId)) {
        sourceHandoffs.set(edge.edgeId, { flowId: flow.id, edge });
      }
    }
  }
  // The report is a bounded navigation preview. Show the exact authored
  // event-bus bridge before generic calls so the Party→Session handoff does
  // not vanish from the first eight records in a large modular world.
  const selectedHandoffs = [...sourceHandoffs.values()]
    .sort((a, b) =>
      Number(b.edge.kind === "internal-event-dispatch") -
        Number(a.edge.kind === "internal-event-dispatch") ||
      a.edge.edgeId.localeCompare(b.edge.edgeId));
  if (selectedHandoffs.length > 0) {
    out.push(
      "### Cross-region source handoffs (RESOLVED CODE EDGES; NOT EXECUTION)",
      "Each entry records a resolved source dependency, call or callback " +
        "link to its DIRECT target region. Event registration sites are " +
        "source-reachable candidates, NOT proof that a listener was installed " +
        "or delivered an event. Other steps in a broad trace are not " +
        "presumed causal successors.",
    );
    for (const { edge } of selectedHandoffs.slice(0, 8)) {
      const site = edge.source.relativePath +
        (edge.source.range?.lineStart === undefined ? "" :
          ":" + edge.source.range.lineStart);
      out.push(
        "- " + edge.kind +
          (edge.scheduler === undefined ? "" : " [" + edge.scheduler + "]") +
          ": " + concise(edge.fromRegionId) + " → " +
          concise(edge.toRegionId),
        "  Source site: " + concise(site) +
          "; generation guard: " + edge.generationGuard +
          (edge.registrationRegionId === undefined ? "" :
            "; registration region: " + concise(edge.registrationRegionId)) +
          (edge.internalSubscriptionRegionId === undefined ? "" :
            "; internal bus subscriber: " +
              concise(edge.internalSubscriptionRegionId) +
              " (SOURCE-ONLY; event delivery unobserved)"),
        "  Direct target state writes: " +
          edge.directTargetStateWriteIds.slice(0, 4).map(concise).join("; ") +
          "; world effect attempts: " +
          edge.directTargetWorldEffectIds.slice(0, 4).map(concise).join("; ") +
          "; resource releases: " +
          edge.directTargetReleaseIds.slice(0, 4).map(concise).join("; ") +
          "; additional target steps omitted: " + edge.omittedDirectTargetSteps,
      );
    }
    if (selectedHandoffs.length > 8) {
      out.push("Additional resolved source handoffs not expanded: " +
        (selectedHandoffs.length - 8));
    }
    const truncated = (report.gameplayStructure?.sourceFlowCandidates ?? [])
      .reduce((n, flow) => n + (flow.omittedSourceHandoffs ?? 0), 0);
    if (truncated > 0) out.push("Other handoffs truncated at source flow: " +
      truncated + " (not proof of absence).");
  }
  // Exact button text is a player-facing ACTION CUE, not automatically
  // the objective or result of a game. The command belongs to a different
  // authored JSON pointer, and even uniquely resolved source targets do
  // not imply NPC presentation, player access or command success.
  const sourceButtons = (report.gameplayStructure?.authoredBehaviorRelationships ?? [])
    .filter(relation => {
      if (relation.kind !== "dialogue-button-command" ||
          relation.resolution !== "EXACT_REFERENCE" ||
          !relation.interactionLabel?.trim() ||
          !relation.targetSource?.jsonPointer ||
          !relation.source.jsonPointer ||
          relation.source.artifactId !== relation.targetSource.artifactId ||
          relation.source.relativePath !== relation.targetSource.relativePath) {
        return false;
      }
      const labelPath = relation.targetSource.jsonPointer;
      const base = labelPath.replace(/\/(?:name|text)$/, "");
      return base !== labelPath &&
        relation.source.jsonPointer.startsWith(base + "/commands/");
    })
    .sort((a, b) =>
      a.source.relativePath.localeCompare(b.source.relativePath) ||
      (a.source.jsonPointer ?? "").localeCompare(b.source.jsonPointer ?? "") ||
      a.id.localeCompare(b.id));
  if (sourceButtons.length > 0) {
    out.push("", "### NPC button text → source command (NOT PLAYER EXECUTION)",
      "A displayed-looking label is a player-facing ACTION CUE, not a proven " +
      "game-design goal. Same-button JSON sites are bound exactly; downstream " +
      "effects remain source candidates.");
    for (const relation of sourceButtons.slice(0, 6)) {
      const directHandoffs = (relation.executionEdgeIds ?? [])
        .flatMap(id => {
          const entry = sourceHandoffs.get(id);
          return entry === undefined ? [] : [entry.edge];
        });
      out.push(
        "- **" + concise(relation.interactionLabel!) + "** — command " +
          concise(relation.to) + " [source only].",
        "  Text: " + concise(relation.targetSource!.relativePath + "#" +
          relation.targetSource!.jsonPointer) +
          "; command: " + concise(relation.source.relativePath + "#" +
            relation.source.jsonPointer) + ".",
        "  Source target calls: " + (relation.executionEdgeIds?.length ?? 0) +
          "; direct resolved handoffs shown: " + directHandoffs.length +
          "; command-local effect/state sites: " +
          (relation.worldEffectIds?.length ?? 0) + "/" +
          (relation.stateOperationIds?.length ?? 0) + ".",
        "  Direct callee write/effect/release candidates: " +
          directHandoffs.reduce((count, handoff) =>
            count + handoff.directTargetStateWriteIds.length +
              handoff.directTargetWorldEffectIds.length +
              handoff.directTargetReleaseIds.length, 0) +
          "; player activation, final objective and effect success: UNKNOWN.",
      );
    }
    if (sourceButtons.length > 6) out.push(
      "Additional NPC source button commands omitted: " +
        (sourceButtons.length - 6) + ".");
  }
  // Navigation over the EXISTING canonical Intent owns edges. This is
  // source-structure containment, never a chronological player journey.
  // Show the discovered shape first, before technical evidence inventories.
  const authoredNodes=intent.nodes.filter(node =>
    (node.id.includes(":authored-source:") ||
     node.id.startsWith("resource:authored-content:")) &&
    node.evidenceIds.some(id=>
      evidenceById.get(id)?.scope==="selected-artifact"));
  const authoredIds=new Set(authoredNodes.map(node=>node.id));
  const authoredOwnership=intent.edges.filter(edge =>
    edge.id.startsWith("authored-content-owns:") &&
    edge.kind==="owns" && edge.status==="inferred" &&
    authoredIds.has(edge.from) && authoredIds.has(edge.to) &&
    edge.evidenceIds.some(id=>
      evidenceById.get(id)?.scope==="selected-artifact"));
  const children=new Map<string,typeof authoredOwnership>();
  const contained=new Set<string>();
  for(const edge of authoredOwnership){
    children.set(edge.from,[...(children.get(edge.from)??[]),edge]);
    contained.add(edge.to);
  }
  const authoredById=new Map(authoredNodes.map(node=>[node.id,node]));
  const sourceRef=(id:string):string=>{
    const node=authoredById.get(id);
    const site=node?.evidenceIds.map(x=>evidenceById.get(x))
      .find(e=>e?.scope==="selected-artifact");
    return site?.locator??"UNKNOWN";
  };
  // Source coordinates define authored order. Lexical comparison of
  // ":100:..." and ":20:..." would otherwise misorder stages.
  const sourceOrder=(left:string,right:string):number=>{
    const parsed=(locator:string)=>{
      const match=/^(.*):(\d+):(\d+)$/.exec(locator);
      return match ? {
        path:match[1]!,line:Number(match[2]),column:Number(match[3]),
      } : {path:locator,line:0,column:0};
    };
    const a=parsed(sourceRef(left)),b=parsed(sourceRef(right));
    return a.path.localeCompare(b.path) ||
      a.line-b.line || a.column-b.column || left.localeCompare(right);
  };
  const orderedChildren=(id:string)=>
    [...(children.get(id)??[])].sort((a,b)=>
      sourceOrder(a.to,b.to));
  const rootNodes=authoredNodes.filter(node=>!contained.has(node.id))
    .sort((a,b)=>sourceOrder(a.id,b.id));
  if(rootNodes.length>0){
    out.push("", "### Game design content graph (SOURCE HIERARCHY ONLY)");
    out.push("Literal authored containment, not player progression. "+
      "The root overview is shown before bounded per-branch details so "+
      "a spawn-heavy early stage cannot hide later levels, modes or rounds. "+
      "No node proves activation, completion, actual spawning, or a "+
      "delivered result.");

    // Root coverage is independent of the cost of rendering grandchildren.
    // Keep per-root and per-branch limits explicit; never confuse a
    // presentation omission with a missing authored design node.
    const maxRoots=64;
    const visibleRoots=rootNodes.slice(0,maxRoots);
    out.push("**Authored root overview:** "+
      visibleRoots.length+" of "+rootNodes.length+
      " source root(s) represented.");
    for(const root of visibleRoots){
      const immediate=orderedChildren(root.id);
      out.push("- **"+concise(root.label)+"**"+
        " — "+immediate.length+" direct content item(s); source "+
        concise(sourceRef(root.id)));
      if(immediate.length>0){
        const labels=immediate.slice(0,36).map(edge=>
          authoredById.get(edge.to)?.label ?? "UNKNOWN");
        out.push("  Direct children: "+labels.map(concise).join(" | ")+
          (immediate.length>36
            ? " | +"+(immediate.length-36)+
              " more authored children (not listed in overview)" : ""));
      }
    }
    if(rootNodes.length>maxRoots){
      out.push("Additional authored roots not expanded in this brief: "+
        (rootNodes.length-maxRoots)+
        ". All remain in the canonical Intent Graph.");
    }

    const maxDirectTotal=240;
    const maxDirectPerRoot=Math.max(1,Math.min(48,
      Math.floor(maxDirectTotal/visibleRoots.length)));
    const directShownCount=visibleRoots.reduce((total,root)=>
      total+Math.min(orderedChildren(root.id).length,maxDirectPerRoot),0);
    const maxLeafTotal=150;
    // Give compact pools enough room for all authored choices (e.g. 8
    // per difficulty) while the shared budget still limits large maps.
    const maxLeafPerDirect=Math.max(1,Math.min(12,
      Math.floor(maxLeafTotal/Math.max(1,directShownCount))));
    const addAuthoredConfig=(id:string,indent:string):void=>{
      const node=authoredById.get(id);
      if(!node)return;
      let decodedId="";
      try { decodedId=decodeURIComponent(id); } catch {}
      const detailed=decodedId.includes("#wave:") ||
        decodedId.includes("#spawn:") ||
        decodedId.includes("#wave-end:") ||
        decodedId.includes("#config:");
      if(!detailed)return;
      const sourceFact=node.evidenceIds
        .filter(x=>x.startsWith("authored-content-evidence:"))
        .map(x=>evidenceById.get(x))
        .find(x=>x?.scope==="selected-artifact");
      const summary=sourceFact?.summary.split(
        " Source-authored content only;")[0] ?? "";
      if(summary)out.push(indent+"  Authored config: "+
        concise(summary));
    };
    out.push("", "**Branch details (balanced source samples, NOT OBSERVED):**");
    for(const root of visibleRoots){
      const direct=orderedChildren(root.id);
      const directShown=direct.slice(0,maxDirectPerRoot);
      out.push("- **"+concise(root.label)+"** [authored root]");
      addAuthoredConfig(root.id,"  ");
      if(direct.length===0){
        out.push("  Source: "+concise(sourceRef(root.id)));
        continue;
      }
      for(const edge of directShown){
        const node=authoredById.get(edge.to);
        if(!node)continue;
        const nested=orderedChildren(edge.to);
        out.push("  - **"+concise(node.label)+"**"+
          " ["+nested.length+" nested source item(s)]"+
          " — "+concise(sourceRef(edge.to)));
        addAuthoredConfig(edge.to,"    ");
        for(const child of nested.slice(0,maxLeafPerDirect)){
          const leaf=authoredById.get(child.to);
          if(!leaf)continue;
          out.push("    - "+concise(leaf.label)+
            " — "+concise(sourceRef(leaf.id)));
          addAuthoredConfig(leaf.id,"      ");
          const deeper=orderedChildren(leaf.id);
          if(deeper.length>0)out.push(
            "      Deeper authored items not expanded: "+deeper.length);
        }
        if(nested.length>maxLeafPerDirect)
          out.push("    Additional authored items in "+
            concise(node.label)+": "+
            (nested.length-maxLeafPerDirect)+
            " (not displayed; canonical source graph retains them).");
      }
      if(direct.length>directShown.length)
        out.push("  Additional direct children of "+
          concise(root.label)+": "+(direct.length-directShown.length)+
          " (not expanded; see overview and canonical graph).");
    }
    const unjoined=(
      waveStages.length>0 && orderedGroups.length>0
    ) || (gameplayCatalog.length>0 && waveStages.length>0);
    if(unjoined){
      out.push("Cross-source content relationships (e.g. localized "+
        "stage labels versus script stage definitions, or mode versus wave "+
        "ownership) remain UNKNOWN unless exact selected-source dependency "+
        "evidence connects them.");
    }
  }
  if (gameplayCatalog.length > 0) {
    out.push("", "### Script-authored gameplay/mode catalog (NOT OBSERVED)");
    out.push("These are independently labelled source catalog entries, not " +
      "proof of a playable mode, active challenge, wave, player progression, " +
      "or implementation of its described mechanics.");
    const ordered = [...gameplayCatalog].sort((a,b) =>
      a.source.relativePath.localeCompare(b.source.relativePath) ||
      (a.number ?? Number.MAX_SAFE_INTEGER) -
        (b.number ?? Number.MAX_SAFE_INTEGER) ||
      a.id.localeCompare(b.id));
    for (const entry of ordered.slice(0, 50)) {
      const ordinal = entry.number === undefined ? "" : " #" + entry.number;
      const source = entry.source.relativePath +
        (entry.source.range === undefined ? "" :
          ":" + entry.source.range.lineStart + ":" +
          (entry.source.range.columnStart ?? 1));
      out.push("- **" + entry.kind + ordinal + ": " +
        concise(entry.name) + "** / id=" + concise(entry.id) +
        " [source-labelled; gameplay semantics UNKNOWN]",
        "  Source: " + concise(source));
    }
    if (ordered.length > 50) {
      out.push("Additional source catalog entries omitted: " +
        (ordered.length - 50));
    }
    if (waveStages.length === 0) {
      out.push("No direct nested stage/wave recipes were extracted in this " +
        "view. This is not evidence that the map contains no waves.");
    }
  }
  const contentDependencyEdges = intent.edges.filter(edge =>
    edge.id.startsWith("source-content-requires:") &&
    edge.kind === "requires" &&
    edge.status === "inferred" &&
    edge.evidenceIds.some(id =>
      evidenceById.get(id)?.scope === "selected-artifact"));
  if (contentDependencyEdges.length > 0) {
    out.push("", "### Source-content dependencies (INTENT GRAPH; NOT OBSERVED)");
    out.push("These are exact static import/use references. They do not " +
      "prove selected rounds, execution of a reader, state progression, " +
      "gameplay purpose, or score settlement.");
    const intentNodes = new Map(intent.nodes.map(node => [node.id,node]));
    for (const edge of contentDependencyEdges.slice(0, 30)) {
      const from = intentNodes.get(edge.from);
      const to = intentNodes.get(edge.to);
      if (!from || !to) continue;
      const sites = edge.evidenceIds.map(id => evidenceById.get(id))
        .filter(item => item?.scope === "selected-artifact")
        .map(item => concise(item!.locator));
      out.push("- **" + concise(from.label) + "** --(requires; SOURCE ONLY)--> " +
        "**" + concise(to.label) + "**",
        "  Source: " + [...new Set(sites)].slice(0, 4).join("; "));
      const writes = from.evidenceIds
        .filter(id => id.startsWith("source-content-context:"))
        .map(id => evidenceById.get(id))
        .filter(record => record?.scope === "selected-artifact");
      if (writes.length > 0) {
        out.push("  Source-local assignments (NOT execution/causation):");
        for (const write of writes.slice(0, 12)) {
          out.push("  - " + concise(write!.summary),
            "    Source: " + concise(write!.locator));
        }
        if (writes.length > 12) {
          out.push("  Additional source-local assignments omitted: " +
            (writes.length - 12));
        }
      }
    }
    if (contentDependencyEdges.length > 30) {
      out.push("Additional authored source-content references omitted: " +
        (contentDependencyEdges.length - 30));
    }
  }
  // A navigable source tree over the SAME Intent edges, not a second graph.
  // Source call direction is a technical dependency, not play chronology.
  const ownedMaps = intent.nodes.filter(node =>
    node.id.startsWith("resource:source-class-map:"));
  if(ownedMaps.length>0){
    out.push("", "### Source keyed storage ownership (KEY IDENTITY UNKNOWN)");
    out.push("One source class initializes a Map and calls set/get on the "+
      "same field. This connects source code to a collection, NOT a stable "+
      "runtime arena/session/player or equivalent read/write key.");
    for(const map of ownedMaps.slice(0,12)){
      out.push("- **"+concise(map.label)+"**");
      const definition=map.evidenceIds.map(id=>evidenceById.get(id))
        .find(e=>e?.id.startsWith("source-class-map-definition:"));
      if(definition)out.push("  - Declaration: "+
        concise(definition.locator));
      const sites=map.evidenceIds.map(id=>evidenceById.get(id))
        .filter(e=>e?.scope==="selected-artifact" &&
          e.id.startsWith("source-class-map-access:"));
      for(const site of sites.slice(0,28)){
        out.push("  - "+concise(site!.summary),
          "    Source: "+concise(site!.locator));
      }
      if(sites.length>28)out.push("  Additional access sites omitted: "+
        (sites.length-28));
      const unknown=intent.unknowns.find(u=>
        u.id.startsWith("unknown:source-map-key-identity:") &&
        u.blockedSubjectIds.includes(map.id));
      if(unknown)out.push("  - Key identity unresolved: "+
        concise(unknown.question));
    }
    if(ownedMaps.length>12)out.push("Additional owned Maps omitted: "+
      (ownedMaps.length-12));
  }
  const designCallEdges = intent.edges.filter(edge =>
    (edge.id.startsWith("source-method-call:") ||
     edge.id.startsWith("source-instance-candidate:")) &&
    edge.kind === "requires" && edge.status === "inferred");
  if (designCallEdges.length > 0) {
    const byNode = new Map(intent.nodes.map(node => [node.id,node]));
    const outgoing = new Map<string, typeof designCallEdges>();
    const inbound = new Set<string>();
    for (const edge of designCallEdges) {
      if (!byNode.has(edge.from) || !byNode.has(edge.to)) continue;
      outgoing.set(edge.from,[...(outgoing.get(edge.from) ?? []),edge]);
      inbound.add(edge.to);
    }
    const stateNodes = new Map<string,string[]>();
    for (const edge of intent.edges) {
      if (!edge.id.startsWith("source-method-state:") ||
          edge.kind !== "participates-in" ||
          edge.status !== "inferred") continue;
      const label = byNode.get(edge.to)?.label;
      if (!label) continue;
      stateNodes.set(edge.from,[...(stateNodes.get(edge.from) ?? []),label]);
    }
    const informative = (id:string):boolean =>
      (stateNodes.get(id)?.length ?? 0) > 0 ||
      (byNode.get(id)?.evidenceIds.some(ref =>
        ref.startsWith("source-method-property-site:") ||
        ref.startsWith("source-unresolved-receiver-site:")) ?? false);
    const reachableInformative = (id:string,visited:Set<string>,
      depth:number):boolean => {
      if (informative(id)) return true;
      if (depth >= 5) return false;
      for (const edge of outgoing.get(id) ?? []) {
        if (visited.has(edge.to)) continue;
        const next = new Set(visited);
        next.add(edge.to);
        if (reachableInformative(edge.to,next,depth+1)) return true;
      }
      return false;
    };
    const roots = [...outgoing.keys()]
      .filter(id=>!inbound.has(id))
      .sort((a,b)=>
        Number(reachableInformative(b,new Set([b]),0)) -
        Number(reachableInformative(a,new Set([a]),0)) ||
        a.localeCompare(b));
    // Cyclic graphs have no root; expose each technical component once as
    // a candidate rather than fabricate a source entry.
    const entries = roots.length ? roots : [...outgoing.keys()].sort();
    const maxRoots = 12;
    let visitedBudget = 0;
    const maxNodes = 120;
    const outputTree = (id:string, depth:number, seen:Set<string>,
      relation?:string):void => {
      if(visitedBudget>=maxNodes)return;
      visitedBudget++;
      const node=byNode.get(id);
      if(!node)return;
      const indent="  ".repeat(depth);
      out.push(indent + "- " +
        (relation ? relation + " → " : "") +
        "**" + concise(node.label) + "**" +
        (seen.has(id)?" [cycle]":""));
      if(seen.has(id))return;
      for(const label of (stateNodes.get(id)??[]).slice(0,3))
        out.push(indent + "  - Authored state value: " + concise(label) +
          " [NOT OBSERVED]");
      const facts=(node.evidenceIds??[])
        .filter(ref=>ref.startsWith("source-method-property-site:") ||
          ref.startsWith("source-unresolved-receiver-site:"))
        .map(ref=>evidenceById.get(ref))
        .filter(item=>item?.scope==="selected-artifact");
      for (const fact of facts.slice(0,3)) out.push(indent +
        "  - " + concise(fact!.summary));
      if(depth>=5)return;
      const next=new Set(seen);next.add(id);
      for(const edge of (outgoing.get(id)??[]).slice(0,12)) {
        if(visitedBudget>=maxNodes)break;
        outputTree(edge.to,depth+1,next,
          edge.id.startsWith("source-instance-candidate:")
            ? "candidate receiver" : "source call");
      }
    };
    if(entries.length) {
      out.push("", "### Source-backed method dependency tree (NOT PLAY SEQUENCE)");
      out.push("Source call and candidate receiver links are navigational " +
        "only. State labels and property writes are authored source facts, " +
        "not a guaranteed player route, score settlement or observed result.");
      for(const root of entries.slice(0,maxRoots)) {
        if(visitedBudget>=maxNodes)break;
        outputTree(root,0,new Set());
      }
      if(entries.length>maxRoots || visitedBudget>=maxNodes)
        out.push("Additional source branches omitted by presentation limit; " +
          "the existing Intent/Semantic IR graph remains the authority.");
    }
  }
  const methodCallEdges = intent.edges.filter(edge =>
    edge.id.startsWith("source-method-call:") &&
    edge.kind === "requires" && edge.status === "inferred");
  if (methodCallEdges.length > 0) {
    out.push("", "### Source-local method call graph (NOT PLAY ORDER)");
    out.push("Each directed call comes from an exact, uniquely resolved " +
      "Semantic IR source site near an exact content reader or " +
      "authored literal state-write anchor. It does not prove method execution, " +
      "state activation, gameplay sequence or scoring success.");
    const byNode = new Map(intent.nodes.map(node => [node.id,node]));
    // Terminal/state-bearing methods and methods with exact property or
    // unresolved receiver calls are easier to interpret than arbitrary
    // early-file helpers. Ranking is navigation, NOT semantic proof.
    const stateOwners = new Set(intent.edges.filter(edge =>
      edge.id.startsWith("source-method-state:")).map(edge => edge.from));
    const relevance = (id: string): number => {
      const node = byNode.get(id);
      return (stateOwners.has(id) ? 4 : 0) +
        (node?.evidenceIds.some(e => e.startsWith(
          "source-method-property-site:")) ? 2 : 0) +
        (node?.evidenceIds.some(e => e.startsWith(
          "source-unresolved-receiver-site:")) ? 1 : 0);
    };
    const orderedMethodCalls = [...methodCallEdges].sort((a,b) =>
      relevance(b.from) + relevance(b.to) -
      relevance(a.from) - relevance(a.to) ||
      a.id.localeCompare(b.id));
    for (const edge of orderedMethodCalls.slice(0, 96)) {
      const from = byNode.get(edge.from);
      const to = byNode.get(edge.to);
      if (!from || !to) continue;
      const sites = edge.evidenceIds.map(id => evidenceById.get(id))
        .filter(item => item?.scope === "selected-artifact" &&
          item.id.startsWith("source-method-site:"));
      out.push("- **" + concise(from.label) + "** --(source call)--> **" +
        concise(to.label) + "**");
      for (const site of sites.slice(0, 4)) {
        out.push("  - " + concise(site!.summary),
          "    Source: " + concise(site!.locator));
      }
    }
    if (methodCallEdges.length > 96) {
      out.push("Additional source method relationships omitted: " +
        (methodCallEdges.length - 96) +
        ". Full source topology remains in the canonical Semantic IR.");
    }
  }
  const methodPropertyNodes = intent.nodes.flatMap(node => {
    const writes = node.evidenceIds
      .filter(id => id.startsWith("source-method-property-site:"))
      .map(id => evidenceById.get(id))
      .filter(record => record?.scope === "selected-artifact");
    return writes.length ? [{node,writes}] : [];
  });
  if (methodPropertyNodes.length > 0) {
    out.push("", "### Source method property changes (NOT SETTLED RESULTS)");
    out.push("These are exact authored JavaScript assignments in source methods " +
      "identified by the local call graph. A score-looking property write is " +
      "not proof of a player award, durable ledger, terminal ranking or " +
      "player-visible match result.");
    for (const entry of methodPropertyNodes.slice(0, 24)) {
      out.push("- **" + concise(entry.node.label) + "**");
      for (const write of entry.writes.slice(0, 12)) {
        out.push("  - " + concise(write!.summary),
          "    Source: " + concise(write!.locator));
      }
      if (entry.writes.length > 12) {
        out.push("  Additional direct writes omitted: " +
          (entry.writes.length - 12));
      }
    }
    if (methodPropertyNodes.length > 24) {
      out.push("Additional source methods omitted: " +
        (methodPropertyNodes.length - 24));
    }
  }
  const unresolvedReceiverMethods = intent.nodes.flatMap(node => {
    const calls = node.evidenceIds
      .filter(id => id.startsWith("source-unresolved-receiver-site:"))
      .map(id => evidenceById.get(id))
      .filter(item => item?.scope === "selected-artifact");
    return calls.length > 0 ? [{node,calls}] : [];
  });
  if (unresolvedReceiverMethods.length > 0) {
    out.push("", "### Authored cross-object calls (TARGET UNRESOLVED)");
    out.push("These exact source calls may belong to a session object, UI, " +
      "repository or external service. Without receiver binding, no " +
      "cross-module method edge, finished result or delivered player " +
      "message is established.");
    for (const item of unresolvedReceiverMethods.slice(0, 24)) {
      out.push("- **" + concise(item.node.label) + "**");
      for (const call of item.calls.slice(0, 16)) {
        out.push("  - " + concise(call!.summary),
          "    Source: " + concise(call!.locator));
      }
      if (item.calls.length > 16) out.push(
        "  Additional calls omitted: " + (item.calls.length - 16));
    }
    if (unresolvedReceiverMethods.length > 24) out.push(
      "Additional methods omitted: " +
      (unresolvedReceiverMethods.length - 24));
  }
  const receiverCandidates = intent.edges.filter(edge =>
    edge.id.startsWith("source-instance-candidate:") &&
    edge.status === "inferred" && edge.kind === "requires");
  if (receiverCandidates.length > 0) {
    out.push("", "### Cross-module receiver candidates (SOURCE CHAIN ONLY)");
    out.push("Each candidate has authored class construction, constructor " +
      "field storage, direct this-argument handoff, stable local parameter " +
      "forwarding and a uniquely declared receiving method. A candidate " +
      "does NOT prove all receiver instances, runtime invocation, matching " +
      "results, durable settlement or delivered presentation.");
    const byId = new Map(intent.nodes.map(node => [node.id,node]));
    for (const edge of receiverCandidates.slice(0, 48)) {
      const from=byId.get(edge.from),to=byId.get(edge.to);
      if (!from || !to) continue;
      const sourceRefs=[...new Set(edge.evidenceIds
        .map(id=>evidenceById.get(id))
        .filter(ev=>ev?.scope === "selected-artifact")
        .map(ev=>concise(ev!.locator)))];
      out.push("- **" + concise(from.label) + "** --(candidate receiver)--> **" +
        concise(to.label) + "**",
        "  Authored witnesses: " + sourceRefs.slice(0, 7).join("; "));
    }
    if (receiverCandidates.length > 48) out.push(
      "Additional receiver candidates omitted: " +
      (receiverCandidates.length - 48));
  }
  const sourceMethodStateEdges = intent.edges.filter(edge =>
    edge.id.startsWith("source-method-state:") &&
    edge.kind === "participates-in" && edge.status === "inferred");
  if (sourceMethodStateEdges.length > 0) {
    out.push("", "### Source method → authored state values (NOT OBSERVED)");
    out.push("The method contains an exact source state-write site. " +
      "This is not a completed transition, player sequence, or confirmed " +
      "state lifetime.");
    const byId = new Map(intent.nodes.map(node => [node.id,node]));
    for (const edge of sourceMethodStateEdges.slice(0, 32)) {
      const from = byId.get(edge.from), to = byId.get(edge.to);
      if (!from || !to) continue;
      const sources = edge.evidenceIds.map(id=>evidenceById.get(id))
        .filter(e=>e?.scope === "selected-artifact" &&
          e.id.startsWith("source-method-state-site:"));
      out.push("- **" + concise(from.label) +
        "** --(contains state assignment)--> **" +
        concise(to.label) + "**");
      for (const site of sources.slice(0, 3)) {
        out.push("  Source: " + concise(site!.locator) +
          "; " + concise(site!.summary));
      }
    }
    if (sourceMethodStateEdges.length > 32) out.push(
      "Additional method/state records omitted: " +
      (sourceMethodStateEdges.length - 32));
  }
  const sourceLocalStateEdges = intent.edges.filter(edge =>
    edge.id.startsWith("source-content-state-context:") &&
    edge.kind === "participates-in" && edge.status === "inferred");
  if (sourceLocalStateEdges.length > 0) {
    const byNode = new Map(intent.nodes.map(node => [node.id,node]));
    out.push("", "### Source-local state association (NOT CAUSAL)");
    out.push("A content access and state mutation occur in the same source " +
      "method; neither an effective phase transition nor selected " +
      "player/arena owner is established.");
    for (const edge of sourceLocalStateEdges.slice(0, 20)) {
      const from = byNode.get(edge.from);
      const to = byNode.get(edge.to);
      if (!from || !to) continue;
      out.push("- " + concise(from.label) +
        " --(same-method source assignment)--> " + concise(to.label));
    }
    if (sourceLocalStateEdges.length > 20) {
      out.push("Additional state associations omitted: " +
        (sourceLocalStateEdges.length - 20));
    }
  }
  if (contentCollections.length > 0) {
    out.push("", "### Script-authored content choices (NOT OBSERVED)");
    out.push("These are categorized literal source choices, not verified " +
      "round selection, scoring, guessing, building, or player presentation.");
    for (const collection of contentCollections.slice(0, 20)) {
      const locator = (ref: ScriptAuthoredContentCollection["source"]): string =>
        concise(ref.relativePath + (ref.range
          ? ":" + ref.range.lineStart + ":" +
            (ref.range.columnStart ?? 1)
          : ""));
      out.push("- **" + concise(collection.name) + "** / " +
        collection.entries.length + " literal choices" +
        (collection.incomplete ? " + unresolved entries" : "") +
        "; label field=" + collection.textField +
        "; classification field=" + collection.classificationField,
        "  Source: " + locator(collection.source));
      const groups = new Map<string,
        ScriptAuthoredContentCollection["entries"][number][]>();
      for (const item of collection.entries) {
        const values = groups.get(item.classification) ?? [];
        values.push(item);
        groups.set(item.classification, values);
      }
      for (const [category, items] of groups) {
        out.push("  - " + concise(category) + ": " + items.length + " choice(s)");
        for (const item of items.slice(0, 50)) {
          out.push("    - " + concise(item.text) +
            " / source " + locator(item.source));
        }
        if (items.length > 50) {
          out.push("    Additional choices omitted: " + (items.length - 50));
        }
      }
    }
    if (contentCollections.length > 20) {
      out.push("Additional content collections omitted: " +
        (contentCollections.length - 20));
    }
  }
  if (orderedGroups.length > 0) {
    out.push("", "### Source-labelled level/stage hierarchy (NOT OBSERVED)");
    out.push("Grouping follows exact selected-artifact locale keys; neither " +
      "stage execution nor chronological transitions are proven. Wave counts, " +
      "spawn recipes and coordinates require independent script/world evidence.");
    for (const group of orderedGroups.slice(0, 24)) {
      const first = group[0]!;
      const type = first.parsed.kind.charAt(0).toUpperCase() +
        first.parsed.kind.slice(1);
      out.push("- **" + type + " " + first.parsed.number + "**" +
        " [source-labelled; activation UNKNOWN]" +
        (first.parsed.scopePrefix
          ? " / namespace: " + concise(first.parsed.scopePrefix)
          : ""));
      const entries = [...group].sort((a, b) => {
        const priority = (section: typeof a.parsed.section) =>
          section === "guide" ? 0 : section === "task" ? 1 : 2;
        return priority(a.parsed.section) - priority(b.parsed.section) ||
          (a.parsed.taskNumber ?? 0) - (b.parsed.taskNumber ?? 0);
      });
      for (const item of entries.slice(0, 16)) {
        const category = item.parsed.section === "guide"
          ? "Guide" : item.parsed.section === "task"
            ? "Task " + item.parsed.taskNumber
            : "Success text (not proof of completion)";
        const content = item.feature.label.slice(
          item.feature.label.indexOf(": ") + 2,
        );
        out.push("  - " + category + ": " + concise(content),
          "    Source: " + concise(item.source));
      }
      if (entries.length > 16) {
        out.push("  Additional source-labelled items omitted: " +
          (entries.length - 16));
      }
    }
    if (orderedGroups.length > 24) {
      out.push("Additional source-labelled stages omitted: " +
        (orderedGroups.length - 24));
    }
  }
  if (waveStages.length > 0) {
    out.push("", "### Script-authored stage → wave → spawn hierarchy (NOT OBSERVED)");
    out.push("These are direct nested literal source recipes, not verified " +
      "spawns, entity-load success, arena offsets, wave completion, or " +
      "runtime progression. Dynamic type/event expressions remain unresolved.");
    const locator = (ref: ScriptWaveStage["source"]): string =>
      concise(ref.relativePath + (ref.range === undefined
        ? "" : ":" + ref.range.lineStart + ":" +
          (ref.range.columnStart ?? 1)));
    for (const stage of waveStages) {
      out.push("- **" + concise(stage.sourceCollection) + " / " +
        concise(stage.id) + "**" +
        (stage.name ? " — " + concise(stage.name) : "") +
        " [authored configuration; activation UNKNOWN]",
        "  Source: " + locator(stage.source));
      for (const wave of stage.waves) {
        out.push("  - **Wave " + wave.number + "**" +
          " / " + wave.recipes.length + " literal spawn recipe(s)" +
          (wave.recipeListIncomplete
            ? " + UNKNOWN dynamic/unsupported entries" : "") +
          (wave.delaySpawn === undefined ? "" :
            " / delay_spawn=" + wave.delaySpawn) +
          (wave.nextWaveMinMob === undefined ? "" :
            " / next_wave_min_mob=" + wave.nextWaveMinMob) +
          " (configured threshold, not proven completion)",
          "    Source: " + locator(wave.source));
        for (const [index, recipe] of wave.recipes.entries()) {
          const identity = recipe.typeId ??
            (recipe.typeExpression
              ? recipe.typeExpression + " [dynamic ID unresolved]" :
              "UNKNOWN");
          const position = recipe.coordinates === undefined
            ? recipe.coordinateExpression
              ? recipe.coordinateExpression + " [coordinate unresolved]"
              : "UNKNOWN"
            : [recipe.coordinates.x, recipe.coordinates.y,
              recipe.coordinates.z].join(" ");
          out.push("    - Spawn recipe " + (index + 1) +
            ": type=" + concise(identity) +
            "; position=" + concise(position) +
            (recipe.event === undefined && recipe.eventExpression === undefined
              ? "" : "; event=" +
                concise(recipe.event ?? recipe.eventExpression!) +
                (recipe.eventExpression === undefined
                  ? "" : " [expression unresolved]")) +
            (recipe.tag === undefined ? "" :
              "; tag=" + concise(recipe.tag)),
            "      Source: " + locator(recipe.source));
        }
        for (const command of wave.endCommands) {
          out.push("    - Authored end command: " +
            concise(command.command) +
            (command.delay === undefined ? "" :
              "; delay=" + command.delay) +
            " [NOT EXECUTED]",
            "      Source: " + locator(command.source));
        }
        if (wave.endCommandsIncomplete) {
          out.push("    - Other end commands: UNKNOWN / dynamic entries");
        }
      }
    }
  }
  if (report.stateTransitions.length > 0) {
    out.push("", "### Source-derived state transitions (NOT OBSERVED)");
    out.push("Relations are from selected source, not evidence a player " +
      "entered these states in Minecraft.");
    for (const transition of report.stateTransitions.slice(0, 12)) {
      out.push("- " + concise(transition.from) + " --(" +
        concise(transition.event) + ")--> " +
        concise(transition.to) +
        (transition.notes ? "; " + concise(transition.notes) : ""));
    }
    if (report.stateTransitions.length > 12) {
      out.push("Additional state relationships omitted: " +
        (report.stateTransitions.length - 12));
    }
  }
  // The source analysis already reconstructs strict guard-read -> state-write
  // candidates and source-ordered continuation. Present that known path
  // before listing isolated mechanic names. These are NOT player transitions.
  const guarded = [...(report.gameplayStructure?.guardedSourceTransitions ?? [])]
    .sort((a, b) =>
      a.guardComparisonSource.relativePath.localeCompare(
        b.guardComparisonSource.relativePath) ||
      (a.guardComparisonSource.range?.lineStart ?? 0) -
        (b.guardComparisonSource.range?.lineStart ?? 0) ||
      a.readOperationId.localeCompare(b.readOperationId) ||
      a.writeOperationId.localeCompare(b.writeOperationId));
  if (guarded.length > 0) {
    out.push("", "### Condition → state write → source continuation (NOT EXECUTED)");
    out.push("Exact guard/write identities can show a conditional source path. " +
      "A source return is NOT a game terminal, a resource release site is " +
      "NOT successful settlement, and a world-effect site is NOT player feedback.");
    for (const transition of guarded.slice(0, 8)) {
      const candidateId = transition.readOperationId + ":" + transition.writeOperationId;
      const directReferences = [...reconstructionByFeature.values()]
        .filter(feature => feature.sourceGuardedTransitionCandidateIds.includes(candidateId))
        .map(feature => feature.name).sort();
      const sourceContexts = [...reconstructionByFeature.values()]
        .filter(feature => (feature.sourceGuardedTransitionContexts ?? [])
          .some(context => context.readOperationId === transition.readOperationId &&
            context.writeOperationId === transition.writeOperationId))
        .map(feature => feature.name).sort();
      const continuation = transition.continuation;
      const calleeReleaseReturnPairs = continuation.directSynchronousCallees
        .reduce((sum, callee) => sum + callee.releaseReturnPairs.length, 0);
      const location = transition.guardComparisonSource;
      out.push(
        "- **" + concise(transition.fromValue) + " → " +
          concise(transition.toValue) + "** [" + transition.status +
          "] / source state " + concise(transition.surfaceId) + ".",
        "  Guard source: " + concise(location.relativePath +
          (location.range?.lineStart === undefined ? "" :
            ":" + location.range.lineStart + ":" +
            (location.range.columnStart ?? 1))) +
          "; owning execution region " + concise(transition.executionRegionId) + ".",
        "  Exact evidence: read " + concise(transition.readOperationId) +
          "; write " + concise(transition.writeOperationId) + ".",
        "  Mechanic matching: direct write-evidence=" +
          directReferences.length + (directReferences.length === 0 ? "" :
            " [" + directReferences.slice(0, 3).map(concise).join("; ") +
            (directReferences.length > 3 ? "; additional omitted" : "") + "]") +
          "; same exact execution-region context (NOT ownership)=" +
          sourceContexts.length + (sourceContexts.length === 0 ? "" :
            " [" + sourceContexts.slice(0, 3).map(concise).join("; ") +
            (sourceContexts.length > 3 ? "; additional omitted" : "") + "]") + ".",
        "  Same-path source candidates: world-effect " +
          continuation.sourceOrderedWorldEffectIds.length +
          ", release " + continuation.sourceOrderedResourceReleaseIds.length +
          ", return " + continuation.sourceOrderedReturnOutcomeIds.length +
          ", release-before-return pairs " +
          continuation.sourceOrderedReleaseReturnPairs.length + ".",
        "  Resolved direct call candidates: " +
          continuation.directSynchronousCallees.length +
          "; callee release-before-return pairs: " + calleeReleaseReturnPairs +
          "; unresolved execution boundaries: " +
          continuation.unsupportedBoundaryEdgeIds.length +
          (continuation.truncated ? "; source exploration TRUNCATED." : "."),
        ...(transition.interveningWriteOperationIds.length === 0 ? [] : [
          "  Conflicting/intervening source writes: " +
            transition.interveningWriteOperationIds.slice(0, 3)
              .map(concise).join("; ") + ".",
        ]),
        "  Game terminal, successful settlement and delivered player feedback: UNKNOWN.",
      );
    }
    if (guarded.length > 8) {
      out.push("Additional guarded transitions omitted: " +
        (guarded.length - 8) + ".");
    }
  }

  // No second semantic extractor: the canonical Gameplay Architecture
  // projection already reconciles exact source operation/return pairs with
  // existing scenario links. Render their evidence and missing proof openly.
  const sourceRelations = input.architecture?.semanticIrCoverage
    .observedSourceRelationships ?? [];
  const relationsByOutcome = new Map<string, typeof sourceRelations>();
  for (const relation of sourceRelations) {
    const list = relationsByOutcome.get(relation.outcomeId) ?? [];
    relationsByOutcome.set(relation.outcomeId, [...list, relation]);
  }
  if (relationsByOutcome.size > 0) {
    const returnSteps = (report.gameplayStructure?.sourceFlowCandidates ?? [])
      .flatMap(flow => flow.sourceSteps.filter(step => step.kind === "return"));
    const returnsById = new Map(returnSteps.map(step => [step.id, step]));
    const relationshipKinds = [
      "entry-to-outcome", "direct-call-to-outcome",
      "state-write-to-outcome", "resource-action-to-outcome",
      "world-effect-to-outcome",
    ] as const;
    out.push("", "### Source entry / state / resource / effect → code return (NOT GAME RESULT)");
    out.push("Pairs have exact source IDs, but their adjacency or source " +
      "order does not prove reachability, execution, settlement, or victory. " +
      "An existing PROVEN scenario link is source-scoped, not Minecraft runtime proof.");
    const outcomeGroups = [...relationsByOutcome].sort(([a], [b]) =>
      a.localeCompare(b));
    for (const [outcomeId, relations] of outcomeGroups.slice(0, 8)) {
      const returnStep = returnsById.get(outcomeId);
      const knownProvenLinkIds = [...new Set(relations.flatMap(
        relation => relation.exactProvenCausalLinkIds))].sort();
      const gaps = [...new Set(relations.flatMap(relation =>
        relation.gap === null ? [] : [relation.gap]))].sort();
      out.push(
        "- **Authored code return:** " +
          concise(returnStep?.targetLabel ?? outcomeId) + ".",
        "  Source: " + (returnStep === undefined ? "exact return locator unresolved" :
          concise(returnStep.source.relativePath +
            (returnStep.source.range?.lineStart === undefined ? "" :
              ":" + returnStep.source.range.lineStart +
              ":" + (returnStep.source.range.columnStart ?? 1)))) + ".",
        "  Source associations: " + relationshipKinds
          .map(kind => kind + "=" + relations.filter(item =>
            item.kind === kind).length).join("; ") + ".",
        "  Existing exact source-scoped scenario links: " +
          knownProvenLinkIds.length + "; outstanding relation gaps: " +
          (gaps.length > 0 ? gaps.join(", ") : "none in measured source pairs") + ".",
        "  Player goal / terminal result / settlement / feedback: NOT PROVEN.",
      );
      for (const relation of relations.slice(0, 3)) {
        out.push("  - " + relation.kind +
          " [" + relation.sourceBasis + "; " +
          (relation.gap ?? "SOURCE_LINK_ACCOUNTED") +
          "] from " + concise(relation.fromEvidenceId) + ".");
      }
      if (relations.length > 3) {
        out.push("  Additional exact source associations omitted: " +
          (relations.length - 3) + ".");
      }
    }
    if (outcomeGroups.length > 8) {
      out.push("Additional code return groups omitted: " +
        (outcomeGroups.length - 8) + ".");
    }
  }
  // Unified technical state-surface view: typed script tag calls and
  // authored command accesses refer to the SAME normalized Semantic IR
  // resource identity. A named tag/scoreboard is not a gameplay objective,
  // shared player-state identity or evidence the operation succeeded.
  const technicalSourceSteps = new Map<string,
    NonNullable<GameplayArchitectureNavigation["gameplayStructure"][
      "sourceFlowCandidates"]>[number]["sourceSteps"][number]>();
  for (const flow of input.architecture?.gameplayStructure.sourceFlowCandidates ?? []) {
    for (const step of flow.sourceSteps) {
      if (step.kind === "state") technicalSourceSteps.set(step.id, step);
    }
  }
  const technicalResources = intent.nodes.filter(node =>
    node.kind === "resource" &&
    (node.id.startsWith("resource:tag:") ||
      node.id.startsWith("resource:scoreboard:")) &&
    node.evidenceIds.some(id =>
      evidenceById.get(id)?.scope === "selected-artifact" &&
      technicalSourceSteps.has(id)))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (technicalResources.length > 0) {
    out.push("", "### Tag and scoreboard technical state (SOURCE ONLY)");
    out.push("Same technical key across different actors, arenas or sessions " +
      "does NOT prove shared live storage, gameplay phase or successful " +
      "mutation. Unresolved receiver aliases and dynamic keys remain unknown.");
    for (const resource of technicalResources.slice(0, 12)) {
      const steps = resource.evidenceIds
        .flatMap(id => {
          const step = technicalSourceSteps.get(id);
          return step === undefined ? [] : [step];
        });
      const locations = [...new Set(steps.map(step =>
        step.source.relativePath +
        (step.source.range?.lineStart === undefined ? "" :
          ":" + step.source.range.lineStart)))].sort();
      out.push(
        "- **" + concise(resource.label) + "**" +
          " [source-observed technical surface; game rule UNKNOWN].",
        "  Access candidates: read=" + steps.filter(step =>
          step.operation === "read").length +
          ", write=" + steps.filter(step => step.operation === "write").length +
          ", delete=" + steps.filter(step => step.operation === "delete").length +
          ", other=" + steps.filter(step =>
            !["read", "write", "delete"].includes(step.operation ?? "")).length + ".",
        "  Source: " + (locations.length === 0 ? "UNRESOLVED" :
          locations.slice(0, 3).map(concise).join("; ")) +
          (locations.length > 3 ? "; additional sources omitted" : "") + ".",
      );
    }
    if (technicalResources.length > 12) {
      out.push("Additional technical surfaces omitted: " +
        (technicalResources.length - 12) + ".");
    }
  }

  const dynamicTagQuestions = intent.unknowns
    .filter(unknown => unknown.id.startsWith("unknown:script-tag-dynamic-key:"))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (dynamicTagQuestions.length > 0) {
    out.push("", "### Unresolved dynamic tag state (SOURCE EVIDENCE; UNKNOWN)");
    out.push("Computed tag keys are NOT collapsed into a fictitious literal " +
      "tag name. Source references are preserved without attributing a " +
      "gameplay condition or player/arena instance.");
    for (const question of dynamicTagQuestions.slice(0, 6)) {
      const sourceLocations = [...new Set((question.evidenceIds ?? [])
        .flatMap(id => {
          const evidence = evidenceById.get(id);
          return evidence?.scope === "selected-artifact"
            ? [evidence.locator] : [];
        }))].sort();
      out.push(
        "- Dynamic tag group: " + (question.evidenceIds ?? []).length +
          " exact source operation(s); key and effective state UNKNOWN.",
        "  Source: " + (sourceLocations.length === 0 ? "UNRESOLVED" :
          sourceLocations.slice(0, 3).map(concise).join("; ")) + ".",
      );
    }
    if (dynamicTagQuestions.length > 6) {
      out.push("Additional unresolved tag source groups omitted: " +
        (dynamicTagQuestions.length - 6) + ".");
    }
  }

  out.push("", "### Other mechanics (source inspection; not gameplay execution)");
  if (features.length === 0) {
    out.push("No recognized gameplay features in this view; the map may still contain unclassified gameplay.");
  }
  if (sourceIsolationRules.length > 0) {
    out.push("", "### State ownership (SOURCE ONLY; NOT RUNTIME)");
    out.push("State isolation is not established by variable names or parser " +
      "receiver hints; even an authored arena-keyed source partition is " +
      "not proof of a distinct live player/arena instance.");
    out.push("Source observations: " + sourceIsolationRules.length +
      "; unresolved partition proof: " + unresolvedSourceIsolation.length + ".");
    for (const item of unresolvedSourceIsolation.slice(0, 5)) {
      out.push("- " + concise(item));
    }
    if (unresolvedSourceIsolation.length > 5) {
      out.push("Additional source isolation gaps omitted: " +
        (unresolvedSourceIsolation.length - 5));
    }
  }
  for (const feature of visibleFeatures.slice(0, 12)) {
    const references = feature.sourceEvidenceIds.flatMap((id) => {
      const e = evidenceById.get(id);
      return e === undefined || e.scope === "external-reference" ||
        e.scope === "runtime" ? [] : [concise(e.locator)];
    });
    const directEffects = new Set(feature.sourceBehaviorPaths
      .filter((path) => path.association === "DIRECT_EFFECT_EVIDENCE")
      .map((path) => path.effectId)).size;
    out.push(
      "- **" + concise(feature.label) + "** [" + feature.grounding +
        "; source effects: " + directEffects + "] — " +
        concise(feature.purpose),
      references.length > 0
        ? "  Source: " + references.slice(0, 3).join("; ")
        : "  Source locator: unresolved",
      "  Source-derived relations: activation " +
        feature.activationRelationIds.length + ", effects " +
        feature.effectRelationIds.length + ", transitions " +
        feature.transitionRelationIds.length + ", outcomes " +
        feature.outcomeRelationIds.length + ".",
      ...((reconstructionByFeature.get(feature.id)?.sourceActivationCandidates ?? [])
        .slice(0, 2).map(candidate =>
          "  Source entry (" + candidate.evidenceBasis + "; NOT EXECUTED): " +
          concise(candidate.entryKind + " " + candidate.entryRegionId) +
          "; linked source IDs " + candidate.supportingEvidenceIds.length +
          "; material steps " + candidate.materialSourceStepIds.length +
          "; branch points " + candidate.branchPointCount +
          "; unresolved call edges " + candidate.unresolvedExecutionEdgeIds.length +
          ". No player reachability or game-design activation proven.")),
      ...((reconstructionByFeature.get(feature.id)?.sourceActivationCandidates.length ?? 0) > 2
        ? ["  Additional entry candidates omitted: " +
          (reconstructionByFeature.get(feature.id)!.sourceActivationCandidates.length - 2)]
        : []),
      ...((reconstructionByFeature.get(feature.id)?.sourceGuardedTransitionContexts ?? [])
        .slice(0, 2).map(context =>
          "  Guarded state candidate (SAME_EXECUTION_REGION; NOT CAUSAL): " +
          concise(context.readOperationId) + " → " + concise(context.writeOperationId) +
          " [" + context.candidateStatus + "; region " +
          concise(context.executionRegionId) + "; feature source witnesses " +
          context.featureRegionEvidenceIds.slice(0, 2).map(concise).join("; ") +
          (context.featureRegionEvidenceIds.length > 2 ? "; additional omitted" : "") +
          "; shared flow candidates " + context.sharedSourceFlowIds.length + "].")),
      ...((reconstructionByFeature.get(feature.id)?.sourceGuardedTransitionContextOmitted ?? 0) > 0
        ? ["  Additional guarded source-flow contexts omitted: " +
          reconstructionByFeature.get(feature.id)!.sourceGuardedTransitionContextOmitted]
        : []),
      ...feature.sourceBehaviorPaths.slice(0, 2).map(path =>
        "  Candidate effect (" + path.association + "; " + path.evidenceStatus +
        "): " + concise(path.effectKind +
          (path.effectTarget === null ? "" : " " + path.effectTarget)) +
        (path.preconditions.length === 0 ? "; guards unresolved."
          : "; authored guard candidates: " +
            path.preconditions.slice(0, 2).map(guard =>
              concise(guard.expression) + "=" + guard.branch).join("; ") +
            ". Not evaluated at runtime.")),
      ...(reconstructionByFeature.get(feature.id)?.unresolvedDimensions.length
        ? ["  Unresolved mechanics: " +
          reconstructionByFeature.get(feature.id)!.unresolvedDimensions.join(", ")]
        : []),
    );
  }
  if (visibleFeatures.length > 12) {
    out.push("Additional features omitted: " + (visibleFeatures.length - 12));
  }
  if (sourceStateAliasUnknowns.length > 0) {
    out.push("", "### State identity questions (SOURCE ONLY; UNRESOLVED)");
    out.push("Identical state labels in distinct source-memory targets do NOT " +
      "prove shared runtime storage or distinct player/arena state.");
    for (const unknown of sourceStateAliasUnknowns.slice(0, 5)) {
      const sourceLocations = [...new Set((unknown.evidenceIds ?? [])
        .flatMap(id => {
          const record = evidenceById.get(id);
          return record?.scope === "selected-artifact"
            ? [record.locator] : [];
        }))].sort();
      out.push(
        "- " + concise(unknown.id) + ": " +
          unknown.blockedSubjectIds.length + " source-owned state subjects; " +
          "runtime alias/scope unresolved.",
        "  Exact subjects: " + unknown.blockedSubjectIds.slice(0, 4)
          .map(concise).join("; "),
        "  Sources: " + (sourceLocations.length
          ? sourceLocations.slice(0, 3).map(concise).join("; ")
          : "unresolved"),
      );
    }
    if (sourceStateAliasUnknowns.length > 5) {
      out.push("Additional state identity questions omitted: " +
        (sourceStateAliasUnknowns.length - 5));
    }
  }
  if (returnPolicyUnknowns.length > 0) {
    out.push("", "### Return policy questions (SOURCE ONLY; UNRESOLVED)");
    out.push("Equal return/guard counts, similar function names and missing " +
      "source spans do NOT establish that an outcome is guarded.");
    for (const unknown of returnPolicyUnknowns.slice(0, 5)) {
      const ids = unknown.evidenceIds ?? [];
      const sourceLocations = [...new Set(ids.flatMap(id => {
        const record = evidenceById.get(id);
        return record?.scope === "selected-artifact"
          ? [record.locator] : [];
      }))].sort();
      out.push(
        "- " + concise(unknown.id) + ": " + concise(unknown.question),
        "  Subjects: " + unknown.blockedSubjectIds
          .slice(0, 3).map(concise).join("; "),
        "  Source: " + (sourceLocations.length > 0
          ? sourceLocations.slice(0, 3).map(concise).join("; ")
          : "unresolved"),
      );
    }
    if (returnPolicyUnknowns.length > 5) {
      out.push("Additional return-policy questions omitted: " +
        (returnPolicyUnknowns.length - 5));
    }
  }
  out.push("", "### Possible player journeys (NOT OBSERVED)");
  out.push("A directed source relation does NOT prove chronological gameplay, player access or engine execution.");
  if (journeys.length === 0) {
    out.push("No connected source-design path could be grounded; game loop remains UNKNOWN.");
  }
  for (const journey of journeys.slice(0, 5)) {
    const reading = journey.interpretation;
    if (reading === undefined) {
      out.push("- " + concise(journey.id) + " [" +
        journey.meaningStatus + "; " + journey.boundary +
        "] subjects: " + concise(journey.subjectIds.join(", ")));
      continue;
    }
    const route = reading.steps.map((step, index) => {
      const name = concise(step.label) + " [" + step.kind + ", " +
        step.meaningBasis + "]";
      return index === 0 ? name
        : " --(" + (reading.relationships[index - 1]?.kind ?? "unknown") +
          ")--> " + name;
    }).join("");
    const evidenceLocations = journey.evidenceIds.flatMap(id => {
      const source = evidenceById.get(id);
      return source?.scope === "selected-artifact"
        ? [source.locator] : [];
    });
    out.push(
      "- **Source-design candidate:** " + route,
      "  Outcome: " + reading.sourceOutcome +
        "; boundary: " + journey.boundary + "; runtime: NOT OBSERVED.",
      "  Exact source-flow links: " + journey.exactSourceFlowIds.length +
        "; selected source relation evidence: " + journey.evidenceIds.length + ".",
      evidenceLocations.length > 0
        ? "  Source: " + [...new Set(evidenceLocations)]
          .slice(0, 3).map(concise).join("; ")
        : "  Source locator: unresolved",
      "  Still unknown: " + reading.missingUnderstanding.join(", "),
      ...(reading.sourceJoinGap === undefined ? [] : [
        "  Unverified source join via " +
          concise(reading.sourceJoinGap.viaSubjectId) + ": " +
          concise(reading.sourceJoinGap.previousRelationId) + " → " +
          concise(reading.sourceJoinGap.nextRelationId) + ".",
        "  Source groups: " +
          reading.sourceJoinGap.previousSourceLocators.slice(0, 2)
            .map(concise).join("; ") + " / " +
          reading.sourceJoinGap.nextSourceLocators.slice(0, 2)
            .map(concise).join("; ") +
          (reading.sourceJoinGap.missingProof === "OPPOSITE_AUTHORED_BRANCH_ARMS"
            ? ". Opposite exact authored true/false branch arms; " +
              "no compatible source route demonstrated."
            : ". Missing shared exact source evidence or compatible " +
              "resolved IR flow; a common filename is insufficient."),
      ]),
    );
  }
  if (journeys.length > 5) {
    out.push("Additional candidates omitted: " + (journeys.length - 5));
  }
  // Use the canonical Audit Obligations rather than hiding them behind
  // optional model tasks or reconstructing a separate report-state owner.
  // Keep C9 prominent and leave every omitted entry in the full JSON output.
  const auditObligations = [
    ...(report.auditObligations ?? []).filter((item) =>
      item.id === "mandatory-checkpoint:C9"
    ),
    ...(report.auditObligations ?? []).filter((item) =>
      item.id !== "mandatory-checkpoint:C9"
    ),
  ];
  out.push(
    "",
    "## Next Investigations",
    "Unresolved material: " + report.unresolved.total +
      " / Gameplay closure: " + report.gameplayClosure.status,
  );
  if (auditObligations.length > 0) {
    out.push(
      "",
      "### Audit Obligations (NOT BUG FINDINGS)",
      "Unresolved proof work: " + auditObligations.length +
        "; these are not approved findings.",
    );
    for (const obligation of auditObligations.slice(0, 10)) {
      out.push(
        "- [" + obligation.stage + "] " + concise(obligation.title) +
          " (" + concise(obligation.id) + ")",
        "  Reason: " + concise(obligation.reason),
        "  Missing proof: " + concise(obligation.missingProof),
        "  Next check: " + concise(obligation.validationTest),
      );
    }
    if (auditObligations.length > 10) {
      out.push(
        "Additional audit obligations omitted from this brief: " +
          (auditObligations.length - 10) +
          ". All remain in the structured Map Audit output.",
      );
    }
  }
  if (modelTaskPackets.length === 0 &&
      unresolvedSurfaces.length === 0 &&
      auditObligations.length === 0) {
    out.push("No specific investigation task in the current audit view.");
  }
  for (const task of modelTaskPackets.slice(0, 8)) {
    const locations = [...new Set([
      ...(task.knowledgeLookup?.sourceLocators ?? []),
      ...task.evidenceContext.flatMap((e) =>
        e.kind === "selected-artifact-evidence" &&
        e.locator !== undefined ? [e.locator] : []),
    ])];
    out.push(
      "- " + task.kind + " [" + concise(task.id) + "]: " +
        concise(task.decisionNeeded),
      ...(task.causalLinkId === undefined ? []
        : ["  Causal link: " + concise(task.causalLinkId)]),
      ...(task.unresolvedEvidenceIds.length === 0 ? []
        : ["  Missing source evidence: " +
          task.unresolvedEvidenceIds.slice(0, 5).map(concise).join("; ")]),
      "  Stop condition: " + concise(task.stopCondition),
      ...(task.subjectSelection === undefined ? [] : [
        "  Checkpoint source navigation (NOT proof of its blocker): " +
          task.subjectSelection.basis + "; omitted " +
          task.subjectSelection.omittedCandidates + " candidates",
      ]),
      ...(locations.length === 0 ? [] :
        ["  Source: " + locations.slice(0, 4).map(concise).join("; ")]),
      ...(task.knowledgeLookup === undefined ? [] :
        ["  Search hint (not proof): " +
          concise(task.knowledgeLookup.query)]),
      ...(task.developerPractice?.items.length ? [
        "  Developer ZIP release claim: " +
          concise(task.developerPractice.developerSourceRelease ?? "UNKNOWN") +
          "; independent Probe installed-skills lock: " +
          concise(task.developerPractice.probeInstalledSkillsLockTag ?? "UNKNOWN") +
          (task.developerPractice.probeInstalledSkillsLockCommit === undefined
            ? "" : " @ " +
              task.developerPractice.probeInstalledSkillsLockCommit) +
          " (source references only; NOT selected-map gameplay proof).",
      ] : []),
      ...(task.developerPractice?.items ?? []).slice(0, 2).flatMap(guide => [
        "  Developer method version applicability: " +
          concise(guide.versionApplicability) +
          " (independent current-map runtime applicability NOT verified).",
        "  Developer source guide (REFERENCE; NOT map proof): " +
          concise(guide.question),
        "  Counterexample: " + concise(guide.negativeControl),
        "  Forbidden inference: " + concise(guide.prohibits),
        ...(guide.methodology === undefined ? [] : [
          "  Developer method (EXTERNAL REFERENCE; NOT map proof): " +
            concise(guide.methodology.objective),
          "  Source chapters: " + guide.methodology.sourceSections
            .slice(0, 4).map(concise).join("; "),
          ...guide.methodology.investigationSteps.slice(0, 3)
            .map((step, index) =>
              "  Method step " + (index + 1) + ": " + concise(step)),
          "  Disconfirm before diagnosis: " +
            concise(guide.methodology.disconfirmingCase),
        ]),
        ...(guide.sourceTests ?? []).slice(0, 2).map(test =>
          "  Developer unit-test source (NOT RUN): " +
            concise(test.path) + " / sha256:" + test.sha256),
        ...(guide.methodTools ?? []).slice(0, 2).map(item =>
          "  Upstream developer checker source (REFERENCE; NOT RUN): " +
            concise(item.path) + " / sha256:" + item.sha256),
        ...(guide.probeMirrors ?? []).slice(0, 2).map(item =>
          "  Probe installed module mirror (EXTERNAL, NOT RUN): " +
            concise(item.path) + " / sha256:" + item.sha256),
        "  Exact selected-IR evidence IDs: " +
          guide.matchingEvidenceIds.slice(0, 4).map(concise).join("; "),
        ...((guide.matchingSourceLocators ?? []).length === 0 ? [] : [
          "  Exact selected-source navigation (REFERENCE, NOT result): " +
            (guide.matchingSourceLocators ?? []).slice(0, 4).map(concise).join("; "),
        ]),
        ...(guide.omittedMatchingSourceLocators === undefined ? [] : [
          "  Additional distinct selected-source sites omitted: " +
            guide.omittedMatchingSourceLocators +
            " (not a missing proof, bug or evidence absence).",
        ]),
        ...(guide.referenceCode === undefined ? [] : [
          "  External code example: " + concise(guide.referenceCode.path) +
            " / sha256:" + guide.referenceCode.sha256,
        ]),
        ...(guide.manifestDeclarations ?? []).slice(0, 2).map(item =>
          "  Pack manifest declaration (NOT observed runtime): " +
            concise(item.sourcePath) + "; min_engine=" +
            concise(item.minEngineVersion ?? "unresolved") +
            "; module dependencies=" + item.scriptModules
              .map(module => module.moduleName + "@" + module.version)
              .slice(0, 3).join(", ")),
        ...(guide.upstreamProbes ?? []).slice(0, 2).map(item =>
          "  External probe (NOT selected map proof): " +
            concise(item.sourcePath) + " [" + item.status + "]" +
            (item.reportArchiveSha256 === undefined ? "" :
              "; report ZIP sha256: " + item.reportArchiveSha256) +
            (item.reportedRevisionPin === undefined ? "" :
              "; reported revision: " + concise(item.reportedRevisionPin)) +
            (item.targetBasis === undefined ? "" :
              "; reported target: " + concise(item.targetBasis))),
        ...(guide.omittedUpstreamProbes === undefined ? [] : [
          "  Additional eligible historical Probe reports omitted from this" +
            " bounded context: " + guide.omittedUpstreamProbes +
            "; omission is NOT a PASS or absence of failures.",
        ]),
      ]),
      ...(task.retrievedKnowledge?.references ?? []).flatMap((reference) => [
        "  Knowledge reference (NOT bug or detector proof): " +
          concise(reference.knowledgeId) + " — " +
          concise(reference.statement),
        "  Source: " + reference.sources
          .map((source) => concise(source.title) + " (" + concise(source.url) + ")")
          .join("; "),
        "  Applicability: " + reference.editionCheck +
          "; declared editions: " + reference.applicability.editions.join(", ") +
          "; version, experiments and runtime behavior NOT VERIFIED.",
      ]),
      ...((task.retrievedKnowledge?.omitted ?? 0) > 0
        ? ["  Additional scoped references omitted: " +
          task.retrievedKnowledge!.omitted]
        : []),
    );
  }
  if (modelTaskPackets.length > 8) {
    out.push("Additional model tasks omitted: " +
      (modelTaskPackets.length - 8));
  }
  for (const surface of unresolvedSurfaces.slice(0, 6)) {
    out.push("- Unresolved: " + concise(surface.label) +
      (surface.reason === undefined ? "" :
        " — " + concise(surface.reason)));
  }
  if (unresolvedSurfaces.length > 6) {
    out.push("Additional unresolved surfaces omitted: " +
      (unresolvedSurfaces.length - 6));
  }
  out.push(
    "",
    "## Evidence Boundary",
    "Gameplay flow labels are audit checklist stages, not an observed player route.",
    "Source associations and knowledge lookup hints are not Minecraft runtime proof.",
    ...(report.control.status === "BLOCKED"
      ? ["Audit is BLOCKED. Missing findings cannot be read as bug absence."]
      : []),
    ...(report.unresolved.total > 0
      ? ["Unresolved evidence remains; this is not a complete defect inventory."]
      : []),
  );
  return out.join("\n") + "\n";
}
