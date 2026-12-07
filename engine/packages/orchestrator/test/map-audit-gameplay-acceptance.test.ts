import { reconstructAuthoredJourneyCandidates } from
  "../src/inspection/gameplay-scenario-compiler.js";
import type {
  GameplayMechanicReconstruction,
  GameplaySourceFlowCandidate,
} from "../src/inspection/gameplay-scenario-model.js";
import type { GameplayIntentModel } from
  "../../gameplay-intent/src/index.js";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { packageDirectoryDeterministically } from "../../archive/src/index.js";
import {
  runSelectedMapAudit,
  analyzeSelectedMap,
  applySelectedMapAuditModelResponses,
  projectSelectedMapAuditModelHandoff,
  projectSelectedMapAuditHandoffSnapshot,
  pageSelectedMapAuditHandoffSnapshot,
  type SelectedMapAuditInput,
} from "../src/map-audit-pipeline.js";
import {
  summarizeAuditHandoffObligations,
  summarizeAuditSourceFailurePaths,
} from "../src/reporting/map-audit-model-handoff.js";
import {
  deriveAuditModelKnowledgeLookup,
  deriveAuditModelTaskPackets,
  planAuditModelInvestigationBatches,
  retrieveAuditTaskKnowledge,
} from "../src/map-audit-model-task.js";
import {
  formatSelectedMapAuditBrief,
  formatSelectedMapAuditFinalReport,
} from "../src/map-audit-output-v2.js";

/**
 * Synthetic authoring styles, not production game maps or runtime evidence.
 * Exercise the real .mcworld -> single selected-map audit -> operator output,
 * without a second extractor, a private map, or genre-specific expectations.
 */
type Case = "dialogue" | "animation" | "ambiguous-target" |
  "authored-content" | "ui-source-flow" | "objective-sequence";

async function syntheticMcworld(kind: Case): Promise<{
  archive: string;
  cleanup: () => Promise<void>;
}> {
  const root = await mkdtemp(join(tmpdir(), "m-bedrock-gameplay-acceptance-"));
  const world = join(root, "world");
  const first = join(world, "behavior_packs", "demo");
  const second = join(world, "behavior_packs", "other");
  const manifest = (uuid: string, moduleUuid: string) => ({
    format_version: 2,
    header: {
      name: "Synthetic source-flow acceptance",
      description: "Synthetic test world; no private assets",
      uuid,
      version: [1, 0, 0],
      min_engine_version: [1, 20, 0],
    },
    modules: [
      { type: "data", uuid: moduleUuid, version: [1, 0, 0] },
      ...((kind === "authored-content" || kind === "ui-source-flow" || kind === "objective-sequence") ? [{
        type: "script",
        language: "javascript",
        entry: "scripts/main.js",
        uuid: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaac",
        version: [1, 0, 0],
      }] : []),
    ],
  });
  try {
    await mkdir(join(first, "functions", "arena"), { recursive: true });
    await writeFile(join(world, "levelname.txt"), "Synthetic source-flow acceptance\n");
    await writeFile(join(first, "manifest.json"), JSON.stringify(manifest(
      "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab",
    )));
    await writeFile(join(first, "functions", "arena", "start.mcfunction"),
      kind === "animation"
        ? "setblock 1 64 1 stone\n"
        : "scoreboard players set @p session 1\ntp @p 5 70 5\n",
    );
    if (kind === "authored-content" || kind === "ui-source-flow") {
      // Generic .lang copy is NOT an automatic objective. These three
      // syntaxes mirror real, contrasting selected worlds: a building guide,
      // a team-victory announcement and a multi-mode party explanation.
      await mkdir(join(first, "texts"), { recursive: true });
      await writeFile(join(first, "texts", "en_US.lang"), [
        "pack.name=BlitzBuild synthetic BP",
        "item.demo:bed.name=Red Bed",
        "welcome.guide=Memorize the build, rebuild them as accurately and quickly as possible!",
        "daigon.ui.winner.red=§c§lRED WINS§r",
        "daigon.welcome.line2=Enter the podium to join a party. When everyone is ready, the countdown will start.",
      ].join("\n"));
      await mkdir(join(first, "scripts"), { recursive: true });
      await writeFile(join(first, "scripts", "main.js"), [
        'const game = { stages: [{ id: "stage_1", name: "Outpost", mobs: [',
        ' { wave: 1, spawn: [{type:"demo:melee",coordinates:"1 2 3"}] },',
        ' { wave: 2, spawn: [{type:"demo:boss",coordinates:"4 5 6"}] }',
        '] }] };',
        'export const games = [',
        ' {gameplayId:"combat_trial",gameplayName:"Combat Trial",gameplayNumber:1},',
        ' {gameplayId:"capture_run",gameplayName:"Capture Run",gameplayNumber:5}',
        '];',
        'export const GuessText = [',
        ' {text:"Camera",difficulty:"easy"},',
        ' {text:"Cart",difficulty:"easy"},',
        ' {text:"Globe",difficulty:"medium"}',
        '];',
        'const hud = {wave:"Wave", level:"Level"};',
        'const welcome = { translate: "welcome.guide" };',
        'const partyIntro = { translate: "daigon.welcome.line2" };',
        'const caption = "daigon.ui.winner.red";',
        'const dynamic = { translate: runtimeLocaleKey };',
        ...(kind === "ui-source-flow" ? [
          'import { world } from "@minecraft/server";',
          // A unique immutable const directly forwarded to a typed API.
          'world.sendMessage(welcome);',
          // Same-class static method handoff to a distinct typed UI call.
          'class ArenaUi {',
          '  static start() {',
          '    this.publish({ rawtext: [{ translate: "daigon.welcome.line2" }] });',
          '  }',
          '  static publish(text) { world.sendMessage(text); }',
          '}',
          // A spread leaves only navigation evidence; no typed UI bind.
          'const opaque = { translate: "daigon.ui.winner.red" };',
          'world.sendMessage({ ...opaque });',
        ] : []),
      ].join("\n"));
    }
    if (kind === "objective-sequence") {
      await mkdir(join(first, "scripts"), { recursive: true });
      await writeFile(join(first, "scripts", "main.js"), [
        'import { world } from "@minecraft/server";',
        'const OBJECTIVES = ["docks", "quarry", "relay", "ending"];',
        'const ACTIVE_GAMEPLAY_PHASES = ["docks", "quarry", "relay"];',
        'const DEVELOPMENT_LEVEL_TARGETS = ["all", "skip", "quarry", "relay"];',
        'function formatObjectiveLine(x) { return "Objective " + x; }',
        'function parseDevelopmentSkipTarget(x) { return x; }',
        'function startSession(player) {',
        '  return { sessionId: player.id, arenaId: "arena_1", activeObjective: "docks", status: "loading" };',
        '}',
        'function advanceQuarry(session) {',
        '  return { ...session, activeObjective: "quarry", status: "active" };',
        '}',
        'function advanceRelay(session) {',
        '  return { ...session, activeObjective: "relay", status: "active" };',
        '}',
        'function commitQuarry(session) {',
        '  if (session.status !== "active") return false;',
        '  return sessions().set(session.sessionId, { ...session, activeObjective: "quarry", status: "active" });',
        '}',
        'function commitRelay(session) {',
        '  if (session.arenaId !== "arena_1") return false;',
        '  return sessions().set(session.sessionId, { ...session, activeObjective: "relay", status: "active" });',
        '}',
        'function finish(session) { return { ...session, status: "completed" }; }',
        'world.afterEvents.playerSpawn.subscribe(event => { startSession(event.player); });',
      ].join("\n"));
    }
    const packs = [{
      pack_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
      version: [1, 0, 0],
    }];
    if (kind === "ambiguous-target") {
      await mkdir(join(second, "functions", "arena"), { recursive: true });
      await writeFile(join(second, "manifest.json"), JSON.stringify(manifest(
        "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbc",
      )));
      await writeFile(join(second, "functions", "arena", "start.mcfunction"),
        "summon zombie 3 70 3\n",
      );
      packs.push({
        pack_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
        version: [1, 0, 0],
      });
    }
    if (kind !== "animation") {
      await mkdir(join(first, "dialogue"), { recursive: true });
      await writeFile(join(first, "dialogue", "npc.json"), JSON.stringify({
        format_version: "1.17.0",
        "minecraft:npc_dialogue": {
          scenes: [{
            scene_tag: "synthetic:entry",
            npc_name: "Guide",
            text: "Choose an action.",
            buttons: [{
              name: "Start Challenge",
              commands: ["function arena/start"],
            }],
          }],
        },
      }));
    } else {
      await mkdir(join(first, "animations"), { recursive: true });
      await mkdir(join(first, "entities"), { recursive: true });
      await writeFile(join(first, "animations", "start.json"), JSON.stringify({
        format_version: "1.10.0",
        animations: {
          "animation.synthetic.start": {
            loop: false,
            timeline: { "0.2": ["/function arena/start"] },
          },
        },
      }));
      await writeFile(join(first, "entities", "trigger.json"), JSON.stringify({
        format_version: "1.16.0",
        "minecraft:entity": {
          description: {
            identifier: "synthetic:trigger",
            animations: { begin: "animation.synthetic.start" },
            scripts: { animate: ["begin"] },
          },
          components: {},
          events: {},
        },
      }));
    }
    await writeFile(join(world, "world_behavior_packs.json"), JSON.stringify(packs));
    const archive = join(root, kind + ".mcworld");
    await packageDirectoryDeterministically(world, archive);
    return { archive, cleanup: () => rm(root, { recursive: true, force: true }) };
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}

// The CLI provides reviewed upstream methodology by default; production
// callers can explicitly inject that same immutable source-reviewed snapshot.
// Native ZIP identities and independently locked Probe evidence must agree
// before the real synthetic selected-map audit consumes these REFERENCE cues.
function reviewedDeveloperPractice():
  NonNullable<SelectedMapAuditInput["developerPractice"]> {
  const practice = JSON.parse(readFileSync(
    "experiments/developer-practice-signals.json", "utf8",
  )) as NonNullable<SelectedMapAuditInput["developerPractice"]>;
  const native = JSON.parse(readFileSync(
    "skills/bedrock/source-lock.json", "utf8",
  )) as {
    skillsArchiveSha256: string;
    probe: { archiveSha256: string; skillsLockTag: string;
      skillsLockCommit: string };
  };
  expect(practice.sourceSnapshot.archiveSha256)
    .toBe(native.skillsArchiveSha256);
  expect(practice.probeSnapshot?.archiveSha256)
    .toBe(native.probe.archiveSha256);
  expect(practice.probeSnapshot?.observedSkillsLockTag)
    .toBe(native.probe.skillsLockTag);
  expect(practice.probeSnapshot?.observedSkillsLockCommit)
    .toBe(native.probe.skillsLockCommit);
  return practice;
}

// One acceptance boundary checks the real operator output, rather than
// treating individual source/Intent/Scenario helpers as product proof.
function expectReconstructionContract(
  result: Awaited<ReturnType<typeof runSelectedMapAudit>>,
): void {
  const discovery = result.inspection.gameplayDiscoveryClosure;
  const view = result.mapAuditReport.gameplayStructure;
  expect(discovery.sourceFileAccountingComplete).toBe(true);
  expect(discovery.inventoriedFileCount)
    .toBe(result.inspection.fileInventory.length);
  expect(discovery.sourceInventoryBalanced).toBe(true);
  expect(result.mapAuditReport.artifactFingerprint)
    .toBe(result.identity.artifactFingerprint);
  expect(result.mapAuditReport.artifactFingerprint)
    .toBe(result.inspection.fingerprint);
  expect(result.mapAuditReport.auditRevision)
    .toBe(result.auditRevision);
  expect(result.mapAuditReport.artifactFingerprint)
    .toMatch(/^[a-f0-9]{64}$/);
  const passes = result.demandReconciliation.sourceIndexPasses;
  expect(passes?.length).toBe(result.demandReconciliation.passCount);
  expect(passes?.[0]?.action).toBe("PARSED");
  expect(passes?.every((step, index) =>
    step.pass === index + 1 &&
    Number.isFinite(step.elapsedMs) &&
    step.elapsedMs >= 0 &&
    Number.isFinite(step.inspectionElapsedMs) &&
    step.inspectionElapsedMs! >= step.elapsedMs &&
    Number.isFinite(step.workingCopyElapsedMs) &&
    step.workingCopyElapsedMs! >= 0 &&
    Number.isFinite(step.nativeWorldDbElapsedMs) &&
    step.nativeWorldDbElapsedMs! >= 0 &&
    (index === 0
      ? Number.isFinite(step.archivePreparationElapsedMs) &&
        step.archivePreparationElapsedMs! >= 0
      : step.archivePreparationElapsedMs === undefined)
  )).toBe(true);
  if (passes?.length === 2 && passes[0]?.snapshotReusable) {
    expect(passes[1]?.action).toBe("REUSED");
  }
  // These are wall-clock observations of source/report production, NOT
  // Minecraft execution or evidence that a defect was found earlier.
  const timing = result.timingObservations;
  expect(timing?.scope).toBe("INITIAL_AUDIT_ONLY_NOT_EXECUTED_GAMEPLAY");
  for (const value of [
    timing?.inspectionReadyElapsedMs,
    timing?.scopedFindingProjectionElapsedMs,
    timing?.reportReadyElapsedMs,
  ]) {
    expect(Number.isFinite(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(0);
  }
  expect(timing!.inspectionReadyElapsedMs)
    .toBeLessThanOrEqual(timing!.scopedFindingProjectionElapsedMs);
  expect(timing!.scopedFindingProjectionElapsedMs)
    .toBeLessThanOrEqual(timing!.reportReadyElapsedMs);
  const projectedFindings = [
    ...result.issueLanes.BUG, ...result.issueLanes.DESIGN_MISMATCH,
  ];
  expect(timing?.provenCount).toBe(
    projectedFindings.filter(item => item.status === "PROVEN").length,
  );
  expect(timing?.needValidationCount).toBe(
    projectedFindings.filter(item => item.status === "NEED_VALIDATION").length,
  );
  if (projectedFindings.length === 0) {
    expect(timing?.firstScopedFinding).toBeUndefined();
  } else {
    expect(timing?.firstScopedFinding).toMatchObject({
      availableElapsedMs: timing?.scopedFindingProjectionElapsedMs,
    });
    expect(projectedFindings).toContainEqual(
      expect.objectContaining({
        causalLinkId: timing?.firstScopedFinding?.causalLinkId,
        status: timing?.firstScopedFinding?.status,
        issueType: timing?.firstScopedFinding?.issueType,
      }),
    );
  }
  if (result.modelTaskPackets.length === 0) {
    expect(timing?.firstNextDecision).toBeUndefined();
  } else {
    expect(timing?.firstNextDecision).toMatchObject({
      taskId: result.modelTaskPackets[0]?.id,
      stage: result.modelTaskPackets[0]?.stage,
      kind: result.modelTaskPackets[0]?.kind,
    });
    expect(timing!.firstNextDecision!.availableElapsedMs)
      .toBeGreaterThanOrEqual(timing!.scopedFindingProjectionElapsedMs);
    expect(timing!.firstNextDecision!.availableElapsedMs)
      .toBeLessThanOrEqual(timing!.reportReadyElapsedMs);
  }
  expect(result.mapAuditReport.auditTarget).toMatchObject({
    source: "selected-audit-runtime-target-not-live-observation",
  });
  expect(view).toBeDefined();

  const schema = JSON.parse(readFileSync(
    ".agents/schemas/map-audit-output-v2.schema.json", "utf8",
  )) as { properties: { gameplayStructure: {
    required: string[];
    properties: Record<string, unknown>;
  } } };
  for (const key of schema.properties.gameplayStructure.required) {
    // Keep the strict report contract aligned with the actual production
    // projection; a documented property without its producer is not accepted.
    expect(view).toHaveProperty(key);
    expect(schema.properties.gameplayStructure.properties).toHaveProperty(key);
  }
  expect(view!.sourceFlowCandidates.every(item =>
    item.runtimeStatus === "NOT_OBSERVED")).toBe(true);
  expect(view!.mechanicReconstructions.every(item =>
    item.runtimeStatus === "NOT_OBSERVED")).toBe(true);
  expect(view!.gameplayJourneyCandidates.every(item =>
    item.runtimeStatus === "NOT_OBSERVED" &&
    item.interpretation?.basis ===
      "DIRECTED_SELECTED_SOURCE_RELATIONS_NOT_PLAYER_SEQUENCE" &&
    item.interpretation.steps.length === item.subjectIds.length &&
    item.interpretation.relationships.length === item.relationIds.length &&
    item.interpretation.missingUnderstanding.includes("RUNTIME_NOT_OBSERVED")
  )).toBe(true);
  expect(result.mapAuditReport.gameplayFlowBasis)
    .toBe("AUDIT_CHECKLIST_NOT_OBSERVED_GAMEPLAY");
  expect(result.mapAuditReport.evidenceScope.archiveSourcesUsed).toBe(false);
  // Even when upstream ZIP methods are available, only exact current-map
  // Semantic IR evidence can select an INVESTIGATION hint. Hints never close
  // the canonical gameplay/proof gates or become selected-map design.
  for (const task of result.modelTaskPackets) {
    const reference = task.developerPractice;
    if (reference === undefined) continue;
    expect(reference.authority).toBe("REFERENCE");
    expect(reference.status).toBe("INVESTIGATION_HINTS_ONLY");
    expect(reference.selectedArtifactId).toBe(result.identity.artifactId);
    expect(reference.items.length).toBeLessThanOrEqual(2);
    for (const item of reference.items) {
      expect(item.methodology?.applicability)
        .toBe("MAP_SOURCE_INTERPRETATION");
      expect(item.matchingEvidenceIds.length).toBeGreaterThan(0);
      expect(item.sourceSha256).toMatch(/^[a-f0-9]{64}$/);
    }
  }
}

describe("Game Reconstruction selected-map production acceptance (synthetic)", () => {
  it("shares exact selected-map evidence with Document without producing audit authority", async () => {
    const fixture = await syntheticMcworld("dialogue");
    try {
      const sha = createHash("sha256").update(readFileSync(fixture.archive)).digest("hex");
      await expect(analyzeSelectedMap({ artifactPath: fixture.archive, expectedArtifactFingerprint: "bad" }))
        .rejects.toThrow("exact selected archive SHA-256");
      await expect(analyzeSelectedMap({ artifactPath: fixture.archive, expectedArtifactFingerprint: "0".repeat(64) }))
        .rejects.toThrow("differs from the acquired artifact");
      const analysis = await analyzeSelectedMap({ artifactPath: fixture.archive, expectedArtifactFingerprint: sha });
      const audit = await runSelectedMapAudit({ artifactPath: fixture.archive, expectedArtifactFingerprint: sha });
      expect(analysis.identity).toEqual(audit.identity);
      expect(analysis.releaseObservations).toEqual(audit.inspection.releaseIdentity.explicitReleaseObservations);
      expect(analysis.coverage).toEqual(audit.inspection.gameplayDiscoveryClosure);
      expect(analysis.intent).toEqual(audit.inspection.gameplayIntent.model);
      expect(analysis.stateClosure).toEqual(audit.inspection.gameplayWorld.stateClosure);
      expect(analysis.mechanicReconstructions).toEqual(
        audit.inspection.hiddenGameplayDefects.scenarioAudit.graph.mechanicReconstructions ?? null);
      expect(analysis.proofBoundary).toBe("SOURCE_ANALYSIS_NOT_GAMEPLAY_OR_AUDIT_PROOF");
      expect(analysis).not.toHaveProperty("mapAuditReport");
      expect(analysis).not.toHaveProperty("admission");
      expect(analysis).not.toHaveProperty("issueLanes");
      expect(analysis).not.toHaveProperty("auditRevision");
    } finally {
      await fixture.cleanup();
    }
  });

  it("follows NPC button -> unique function -> sourced score and teleport effects", async () => {
    const fixture = await syntheticMcworld("dialogue");
    try {
      const result = await runSelectedMapAudit({
        artifactPath: fixture.archive,
        developerPractice: reviewedDeveloperPractice(),
      });
      expectReconstructionContract(result);
      // A source report with the wrong selected archive SHA cannot become
      // frozen benchmark evidence, even when all V2 fields otherwise match.
      const freezeTemp = await mkdtemp(join(tmpdir(), "map-audit-sha-gate-"));
      try {
        const wrongReport = join(freezeTemp, "wrong-report.json");
        const output = join(freezeTemp, "should-not-exist.json");
        await writeFile(wrongReport, JSON.stringify({
          ...result.mapAuditReport,
          artifactFingerprint: "0".repeat(64),
        }));
        const attempt = spawnSync(process.execPath, [
          ".agents/skills/m-bedrock-system-improvement/references/benchmark/scripts/freeze-observed-map-audit.mjs",
          fixture.archive, wrongReport, output,
        ], { encoding: "utf8" });
        expect(attempt.status).not.toBe(0);
        expect(attempt.stderr).toContain("does not match");
      } finally {
        await rm(freezeTemp, { recursive: true, force: true });
      }
      const ir = result.inspection.semanticIrModel;
      const relation = ir.execution.authoredBehaviorRelations?.find(item =>
        item.kind === "dialogue-button-command");
      expect(relation?.interactionLabel).toBe("Start Challenge");
      expect(relation?.targetSource?.jsonPointer)
        .toBe("/minecraft:npc_dialogue/scenes/0/buttons/0/name");
      expect(relation?.source.jsonPointer)
        .toBe("/minecraft:npc_dialogue/scenes/0/buttons/0/commands/0");
      // Text and command are independently located on the exact SAME
      // button. A command is technical evidence, never a displayed claim.
      const intentEvidence = result.inspection.gameplayIntent.model.evidence;
      const buttonText = intentEvidence.find(item =>
        item.id === relation!.id + ":display-text");
      const authoredCommand = intentEvidence.find(item =>
        item.id === relation!.id);
      expect(buttonText).toMatchObject({
        origin: "dialogue", scope: "selected-artifact",
      });
      expect(buttonText?.locator)
        .toContain("#/minecraft:npc_dialogue/scenes/0/buttons/0/name");
      expect(authoredCommand?.origin).toBe("source-code");
      expect(authoredCommand?.locator)
        .toContain("#/minecraft:npc_dialogue/scenes/0/buttons/0/commands/0");
      expect(result.inspection.gameplayIntent.model.nodes.some(node =>
        node.label === "NPC interaction: Start Challenge" &&
        node.evidenceIds.includes(buttonText!.id) &&
        node.evidenceIds.includes(authoredCommand!.id))).toBe(true);
      expect(relation?.executionEdgeIds).toHaveLength(1);
      const edge = ir.execution.edges.find(item =>
        item.id === relation!.executionEdgeIds![0]);
      expect(edge?.resolution).toBe("resolved");
      expect(edge?.to).toBeDefined();
      const teleport = ir.execution.worldEffects?.find(effect =>
        effect.kind === "teleport" &&
        effect.executionRegionId === edge!.to);
      expect(teleport).toBeDefined();
      const sourceFlow = result.mapAuditReport.gameplayStructure
        ?.sourceFlowCandidates.find(flow =>
          flow.entryKind === "dialogue-command" &&
          flow.executionEdgeIds.includes(edge!.id));
      expect(sourceFlow?.sourceSteps.some(step => step.id === teleport!.id)).toBe(true);
      expect(sourceFlow?.sourceSteps.some(step =>
        step.kind === "state" && step.executionRegionId === edge!.to)).toBe(true);
      const directHandoff = sourceFlow?.sourceHandoffs?.find(item =>
        item.edgeId === edge!.id);
      expect(directHandoff).toMatchObject({
        edgeId: edge!.id,
        toRegionId: edge!.to,
        kind: "synchronous-call",
        proof: "RESOLVED_SOURCE_EDGE_NOT_RUNTIME_EXECUTION",
      });
      expect(directHandoff?.directTargetWorldEffectIds).toContain(teleport!.id);
      expect(directHandoff?.directTargetStateWriteIds.length).toBeGreaterThan(0);
      expect(result.inspection.gameplayIntent.model.nodes.some(node =>
        node.kind === "mechanic" &&
        node.label === "NPC interaction: Start Challenge" &&
        node.status === "inferred")).toBe(true);
      const brief = formatSelectedMapAuditBrief({
        report: result.mapAuditReport,
        intent: result.inspection.gameplayIntent.model,
        modelTaskPackets: result.modelTaskPackets,
      });
      expect(brief).toContain("# Selected Map Audit");
      expect(brief).toContain("NPC interaction: Start Challenge");
      expect(brief).toContain("Source-derived relations: activation");
      expect(brief).toContain("Cross-region source handoffs");
      expect(brief).toContain("RESOLVED CODE EDGES; NOT EXECUTION");
      expect(brief).toContain("NPC button text → source command");
      expect(brief).toContain("buttons/0/name");
      expect(brief).toContain("buttons/0/commands/0");
      const handoff = projectSelectedMapAuditModelHandoff(result);
      const focus = handoff.diagnosisNavigation.issueFirstFocus;
      expect(focus).toMatchObject({
        policy: "issue-first-source-navigation",
        auditRevision: result.auditRevision,
        canonicalTaskCount: result.modelTaskPackets.length,
        proofBoundary: "READ_ONLY_NAVIGATION_NOT_AUDIT_ADMISSION",
      });
      expect(focus.suggestions.length).toBeLessThanOrEqual(5);
      for (const item of focus.suggestions) {
        expect(result.modelTaskPackets[item.taskOffset]?.id).toBe(item.taskId);
        expect(item.proof).toBe("SOURCE_REVIEW_HINT_NOT_BUG_PROOF");
        expect(item.sourceLocators.length).toBeGreaterThan(0);
      }
      const buttonBinding = handoff.gameUnderstanding.playerFacingCommandBindings
        .find(item => item.sourceRelationId === relation!.id);
      expect(buttonBinding).toMatchObject({
        label: "Start Challenge",
        commandText: "function arena/start",
        proof: "EXACT_UI_BUTTON_COMMAND_SOURCE_NOT_EXECUTION",
      });
      expect(buttonBinding?.resolvedDirectTargetRegionIds).toContain(edge!.to);
      expect(buttonBinding?.directTargetWorldEffectIds).toContain(teleport!.id);
      expect(buttonBinding?.directTargetStateWriteIds.length)
        .toBeGreaterThan(0);
      expect(buttonBinding?.labelSource.jsonPointer)
        .toBe("/minecraft:npc_dialogue/scenes/0/buttons/0/name");
      expect(handoff.gameUnderstanding.sourceHandoffs.some(item =>
        item.edgeId === edge!.id && item.toRegionId === edge!.to &&
        item.directTargetWorldEffectIds.includes(teleport!.id))).toBe(true);
      expect(handoff.gameUnderstanding.sourceStateIdentityQuestions).toEqual([]);
      expect(handoff.gameUnderstanding.omittedSourceStateIdentityQuestions)
        .toBe(0);
      expect(handoff.gameUnderstanding.sourceReturnPolicyQuestions).toEqual([]);
      expect(handoff.gameUnderstanding.omittedSourceReturnPolicyQuestions)
        .toBe(0);
      expect(handoff.gameUnderstanding.sourceArenaPartitionQuestions)
        .toEqual([]);
      expect(handoff.gameUnderstanding.omittedSourceArenaPartitionQuestions)
        .toBe(0);
      expect(handoff.policy).toBe("selected-map-audit-model-handoff");
      expect(handoff.diagnosisNavigation.authority).toBe(
        "READ_ONLY_CANONICAL_GROUPS_NOT_REPORT_PROOF",
      );
      expect(handoff.diagnosisNavigation.admittedBugRootGroups.length)
        .toBeLessThanOrEqual(8);
      expect(handoff.diagnosisNavigation.pendingProofGroups.length)
        .toBeLessThanOrEqual(8);
      expect(handoff.diagnosisNavigation.pendingProofGroups.every(group =>
        group.verificationMode === "STATIC_PROOF_COMPLETION" ||
        group.verificationMode === "NARROW_RUNTIME_VERIFICATION",
      )).toBe(true);
      expect(handoff.artifactId).toBe(result.identity.artifactId);
      expect(handoff.artifactFingerprint).toBe(result.identity.artifactFingerprint);
      expect(handoff.auditRevision).toBe(result.auditRevision);
      expect(handoff.gameUnderstanding.gameplayFlowBasis)
        .toBe("AUDIT_CHECKLIST_NOT_OBSERVED_GAMEPLAY");
      expect(handoff.taskCount).toBe(result.modelTaskPackets.length);
      // Independent proof-navigation tasks must not leapfrog an earlier
      // canonical audit checkpoint in the model-facing task queue.
      const packetStageRanks = result.modelTaskPackets.map(task =>
        result.stageOrder.indexOf(task.stage));
      expect(packetStageRanks).toEqual(
        [...packetStageRanks].sort((left, right) => left - right),
      );
      expect(handoff.tasks.every(({ task }) =>
        task.auditRevision === result.auditRevision)).toBe(true);
      // A read-only snapshot must produce exactly the same pages, status,
      // evidence references and eligibility as the canonical audit projection.
      const snapshot = projectSelectedMapAuditHandoffSnapshot(result);
      expect(snapshot.auditStatus).toBe(result.status);
      for (const offset of [0, 12, 50, result.modelTaskPackets.length]) {
        for (const batchOffset of [0, 4, snapshot.investigationRows.length]) {
          expect(pageSelectedMapAuditHandoffSnapshot(snapshot, offset, 12, batchOffset))
            .toEqual(projectSelectedMapAuditModelHandoff(result, offset, 12, batchOffset));
        }
      }
      expect(snapshot.taskRows).toHaveLength(result.modelTaskPackets.length);
      const investigationOffsets = snapshot.investigationRows.flatMap(batch =>
        batch.members.map(member => member.taskOffset)).sort((a, b) => a - b);
      expect(investigationOffsets).toEqual(result.modelTaskPackets.map((_, i) => i));
      expect(snapshot.investigationRows.every(batch =>
        batch.members.length <= 8 &&
        batch.proofBoundary ===
          "SHARED_SOURCE_REVIEW_NOT_SHARED_PROOF_OR_MODEL_RESPONSE")).toBe(true);
      const timing = result.timingObservations;
      expect(timing).toMatchObject({
        scope: "INITIAL_AUDIT_ONLY_NOT_EXECUTED_GAMEPLAY",
        modelTaskCount: result.modelTaskPackets.length,
      });
      expect([timing?.auditControlElapsedMs, timing?.modelTaskGenerationElapsedMs,
        timing?.reportProjectionElapsedMs].every(ms =>
          typeof ms === "number" && Number.isFinite(ms) && ms >= 0)).toBe(true);
      expect(handoff.diagnosisNavigation.pendingObligationCount)
        .toBe(result.auditObligations.length);
      expect(handoff.diagnosisNavigation.pendingObligationGroupCount)
        .toBeGreaterThanOrEqual(handoff.diagnosisNavigation.pendingObligationGroups.length);
      for (const group of handoff.diagnosisNavigation.pendingObligationGroups) {
        expect(group.sampleTaskOffsets).toHaveLength(group.sampleObligationIds.length);
        group.sampleObligationIds.forEach((id, i) => {
          const offset = group.sampleTaskOffsets[i];
          expect(offset).not.toBeUndefined();
          if (offset == null) return;
          expect(result.modelTaskPackets[offset]?.unresolvedObligationIds).toContain(id);
        });
      }
      const emptyAnswers = {
        schemaVersion: 1 as const,
        policy: "selected-map-audit-model-responses" as const,
        artifactId: handoff.artifactId,
        artifactFingerprint: handoff.artifactFingerprint,
        auditRevision: handoff.auditRevision,
        resolutions: [],
      };
      expect(applySelectedMapAuditModelResponses({
        audit: result,
        responses: emptyAnswers,
      })).toBe(result);
      expect(() => applySelectedMapAuditModelResponses({
        audit: result,
        responses: { ...emptyAnswers, auditRevision: "stale-revision" },
      })).toThrow(/different selected artifact or audit revision/);
      expect(() => applySelectedMapAuditModelResponses({
        audit: result,
        responses: {
          ...emptyAnswers,
          resolutions: [{
            taskId: "fabricated-model-task",
            resolution: {
              causalLinkId: "fabricated-causal-link",
              disposition: "CONFIRMED_DEFECT_READY" as const,
            },
          }],
        },
      })).toThrow(/does not belong to a resolvable causal task/);
      expect(brief).toContain("Possible player journeys (NOT OBSERVED)");
      expect(brief).toContain("Source associations and knowledge lookup hints are not Minecraft runtime proof.");
      expect(result.mapAuditReport.gameplayFlowBasis)
        .toBe("AUDIT_CHECKLIST_NOT_OBSERVED_GAMEPLAY");
      const interaction = result.mapAuditReport.gameplayStructure?.features
        .find(item => item.label === "NPC interaction: Start Challenge");
      expect(interaction?.purpose).toContain("Gameplay purpose UNKNOWN");
      expect(interaction?.purpose).toContain("Source context:");
      expect(interaction?.grounding).toBe("SOURCE_EVIDENCED");
      expect(result.inspection.gameplayIntent.model.unknowns.some(item =>
        item.blockedSubjectIds.includes(interaction!.id))).toBe(true);
      const reconstructed = result.mapAuditReport.gameplayStructure
        ?.mechanicReconstructions.find(item =>
          item.name === "NPC interaction: Start Challenge");
      expect(reconstructed?.exactSourceFlowIds).toContain(sourceFlow!.id);
      const entry = reconstructed?.sourceActivationCandidates.find(item =>
        item.sourceFlowId === sourceFlow!.id);
      expect(entry?.entryKind).toBe("dialogue-command");
      expect(entry?.evidenceBasis).toBe("EXACT_SOURCE_ENTRY_REFERENCE");
      expect(entry?.supportingEvidenceIds).toContain(relation!.id);
      expect(entry?.runtimeStatus).toBe("NOT_OBSERVED");
      expect(reconstructed?.unresolvedDimensions)
        .not.toContain("NO_ACTIVATION_RELATION");
      expect(brief).toContain("Source entry (EXACT_SOURCE_ENTRY_REFERENCE; NOT EXECUTED)");
      expect(result.mapAuditReport.gameplayStructure
        ?.features.find(item => item.label === "NPC interaction: Start Challenge")
        ?.sourceBehaviorPaths.some(path =>
          path.effectId === teleport!.id &&
          path.association === "CALL_PATH_CONTEXT" &&
          path.executionEdgeIds.includes(edge!.id))).toBe(true);
    } finally {
      await fixture.cleanup();
    }
  });

  it("links entity animation alias -> timeline command -> unique function effect", async () => {
    const fixture = await syntheticMcworld("animation");
    try {
      const result = await runSelectedMapAudit({ artifactPath: fixture.archive });
      expectReconstructionContract(result);
      const ir = result.inspection.semanticIrModel;
      expect(ir.execution.authoredBehaviorRelations?.some(item =>
        item.kind === "entity-animation-activation" &&
        item.resolution === "EXACT_REFERENCE")).toBe(true);
      const timeline = ir.execution.authoredBehaviorRelations?.find(item =>
        item.kind === "animation-timeline-command");
      expect(timeline?.timingSeconds).toBe(0.2);
      expect(timeline?.executionEdgeIds).toHaveLength(1);
      const edge = ir.execution.edges.find(item =>
        item.id === timeline!.executionEdgeIds![0]);
      expect(edge?.resolution).toBe("resolved");
      const effect = ir.execution.worldEffects?.find(item =>
        item.kind === "block-mutation" &&
        item.executionRegionId === edge!.to);
      expect(effect).toBeDefined();
      const flow = result.mapAuditReport.gameplayStructure?.sourceFlowCandidates
        .find(item => item.entryKind === "behavior-animation" &&
          item.executionEdgeIds.includes(edge!.id));
      expect(flow?.sourceSteps.some(item => item.id === effect!.id)).toBe(true);
      expect(result.mapAuditReport.gameplayStructure?.authoredBehaviorRelationships
        .some(item => item.id === timeline!.id)).toBe(true);
      expect(result.mapAuditReport.gameDesign.winConditionGrounding)
        .not.toBe("authored");
    } finally {
      await fixture.cleanup();
    }
  });

  it("does not traverse either target when a command resolves to duplicate pack functions", async () => {
    const fixture = await syntheticMcworld("ambiguous-target");
    try {
      const result = await runSelectedMapAudit({
        artifactPath: fixture.archive,
        developerPractice: reviewedDeveloperPractice(),
      });
      expectReconstructionContract(result);
      const ir = result.inspection.semanticIrModel;
      const relation = ir.execution.authoredBehaviorRelations?.find(item =>
        item.kind === "dialogue-button-command");
      const edge = ir.execution.edges.find(item =>
        item.id === relation?.executionEdgeIds?.[0]);
      expect(edge?.resolution).toBe("unresolved");
      expect(edge?.to).toBeUndefined();
      // The button/command source relation stays valid even when the named
      // target function cannot be resolved. Never borrow either target's
      // write, effect or reported successful gameplay.
      const handoff = projectSelectedMapAuditModelHandoff(result);
      const binding = handoff.gameUnderstanding.playerFacingCommandBindings
        .find(item => item.sourceRelationId === relation?.id);
      expect(binding?.label).toBe("Start Challenge");
      expect(binding?.sourceCallEdgeIds).toContain(edge!.id);
      expect(binding?.resolvedDirectTargetRegionIds).toEqual([]);
      expect(binding?.directTargetStateWriteIds).toEqual([]);
      expect(binding?.directTargetWorldEffectIds).toEqual([]);
      expect(binding?.omittedDirectTargetHandoffs).toBeGreaterThan(0);
      const flow = result.mapAuditReport.gameplayStructure?.sourceFlowCandidates
        .find(item => item.entryKind === "dialogue-command" &&
          item.executionEdgeIds.includes(edge!.id));
      expect(flow?.unresolvedExecutionEdgeIds).toContain(edge?.id);
      // An unresolved edge cannot authorize an exact source-entry receipt.
      const activation = result.mapAuditReport.gameplayStructure
        ?.mechanicReconstructions.flatMap(item => item.sourceActivationCandidates) ?? [];
      expect(activation.every(item =>
        !item.supportingEvidenceIds.includes(edge!.id))).toBe(true);
      // Recognition succeeds, but ambiguity blocks exact target traversal;
      // it must not be converted to an understood or executed mechanic.
      expect(result.inspection.gameplayDiscoveryClosure.status).toBe("PARTIAL");
      expect(result.inspection.gameplayDiscoveryClosure.unresolvedSourceLinkIds)
        .toContain(edge!.id);
      expect(result.mapAuditReport.unresolved.unresolvedSourceLinkIds)
        .toContain(edge!.id);
      expect(result.mapAuditReport.unresolved.status).toBe("HAS_UNRESOLVED");
      expect(result.mapAuditReport.unresolved.total).toBeGreaterThan(0);
      expect(flow?.regionIds).toHaveLength(1);
      expect(flow?.sourceSteps.some(step =>
        step.executionRegionId !== flow.entryRegionId)).toBe(false);
      // An unresolved/duplicate target cannot be credited with effects
      // from either same-named function. No guessed call-path context.
      expect(result.mapAuditReport.gameplayStructure?.features
        .filter(item => item.label === "NPC interaction: Start Challenge")
        .flatMap(item => item.sourceBehaviorPaths)).toEqual([]);
      expect(result.mapAuditReport.control.status).toBe("BLOCKED");
      // A real unresolved function target must survive IR -> Intent ->
      // report/brief without becoming an effect, a guessed BUG or PASS.
      const ambiguousBrief = formatSelectedMapAuditBrief({
        report: result.mapAuditReport,
        intent: result.inspection.gameplayIntent.model,
        modelTaskPackets: result.modelTaskPackets,
      });
      expect(ambiguousBrief).toContain(
        "**Unresolved selected-source call edges:**");
      // The brief bounds each displayed source identifier to 300 chars.
      expect(ambiguousBrief).toContain(edge!.id.slice(0, 300));
      expect(ambiguousBrief.indexOf(
        "**Unresolved selected-source call edges:**"))
        .toBeLessThan(ambiguousBrief.indexOf("## Findings"));
      expect(ambiguousBrief).toContain(
        "this is NOT a gameplay defect or runtime proof");
      expect(result.mapAuditReport.gameplayFlowBasis)
        .toBe("AUDIT_CHECKLIST_NOT_OBSERVED_GAMEPLAY");
    } finally {
      await fixture.cleanup();
    }
  });
  it("connects exact map translation source through typed UI and the SAME operator report", async () => {
    const fixture = await syntheticMcworld("ui-source-flow");
    try {
      const audit = await runSelectedMapAudit({ artifactPath: fixture.archive });
      expectReconstructionContract(audit);
      const intent = audit.inspection.gameplayIntent.model;
      const handoff = projectSelectedMapAuditModelHandoff(audit);
      expect(handoff.auditRevision).toBe(audit.mapAuditReport.auditRevision);
      expect(handoff.artifactFingerprint).toBe(audit.mapAuditReport.artifactFingerprint);
      const cues = handoff.gameUnderstanding.playerFacingTextCues;
      const welcome = cues.find(item => item.key === "welcome.guide")
        ?.contractCandidate;
      const party = cues.find(item => item.key === "daigon.welcome.line2")
        ?.contractCandidate;
      const opaque = cues.find(item => item.key === "daigon.ui.winner.red")
        ?.contractCandidate;

      expect(welcome?.sourceStatus).toBe("EXACT_AUTHORED_UI_SEND_ATTEMPT");
      expect(welcome?.authoredUiSendCalls).toEqual(expect.arrayContaining([
        expect.objectContaining({receiverType: "World", method: "sendMessage"}),
      ]));
      expect(welcome?.authoredUiSendCalls[0]?.valueFlow?.hops
        .some(hop => hop.kind === "immutable-const-binding")).toBe(true);
      expect(party?.sourceStatus).toBe("EXACT_AUTHORED_UI_SEND_ATTEMPT");
      expect(party?.authoredUiSendCalls.some(call =>
        call.receiverType === "World" && call.method === "sendMessage" &&
        call.valueFlow?.hops.some(hop =>
          hop.kind === "local-this-method-parameter"))).toBe(true);
      expect(opaque?.sourceStatus).not.toBe("EXACT_AUTHORED_UI_SEND_ATTEMPT");
      for (const candidate of [welcome, party]) {
        expect(candidate?.authority).toBe(
          "SELECTED_MAP_SOURCE_CANDIDATE_NOT_APPROVED_DESIGN_OR_RUNTIME_PROOF");
        expect(candidate?.unresolved).toContain("PLAYER_DELIVERY");
        expect(candidate?.unresolved).toContain("INTENDED_GAMEPLAY");
      }
      const operator = formatSelectedMapAuditFinalReport({
        report: audit.mapAuditReport, intent,
      });
      const brief = formatSelectedMapAuditBrief({
        report: audit.mapAuditReport, intent,
        modelTaskPackets: audit.modelTaskPackets,
      });
      expect(operator).toContain("## Hubungan Pesan dan Kode (INDIKASI SOURCE)");
      expect(operator).toContain("World.sendMessage()");
      expect(operator).toContain("daigon.welcome.line2");
      expect(operator).toContain("Masih perlu dibuktikan");
      expect(brief).toContain("### Message-to-UI code links (SOURCE ONLY)");
      expect(brief).toContain("value handoffs: 1");
      // Source copy is not a tested win rule or a proven defect.
      expect(audit.mapAuditReport.gameDesign.objective).not.toContain("RED WINS");
    } finally {
      await fixture.cleanup();
    }
  });

  it("retains three independent authored source-content styles in the bounded model handoff", async () => {
    const fixture = await syntheticMcworld("authored-content");
    try {
      const audit = await runSelectedMapAudit({ artifactPath: fixture.archive });
      expectReconstructionContract(audit);
      const handoff = projectSelectedMapAuditModelHandoff(audit);
      const content = handoff.gameUnderstanding.authoredContent;
      const copy = handoff.gameUnderstanding.playerFacingTextCues;
      expect(copy.map(item => item.key)).toEqual(expect.arrayContaining([
        "welcome.guide", "daigon.ui.winner.red", "daigon.welcome.line2",
      ]));
      expect(handoff.gameUnderstanding.omittedPlayerFacingTextCues).toBe(0);
      expect(copy.every(item =>
        item.proof === "LITERAL_SELECTED_SOURCE_COPY_NOT_GAME_DESIGN" &&
        item.sourceLocator.includes("en_US.lang#L"))).toBe(true);
      expect(copy.some(item => item.key === "pack.name")).toBe(false);
      const textEvidence = audit.inspection.gameplayIntent.model.evidence
        .filter(item => item.playerFacingText !== undefined);
      expect(textEvidence).toHaveLength(3);
      const literalRefs = audit.inspection.gameplayIntent.model.evidence
        .filter(item => item.literalTranslationUse !== undefined);
      expect(literalRefs.map(item => item.literalTranslationUse!.key).sort())
        .toEqual(["daigon.welcome.line2", "welcome.guide"]);
      expect(literalRefs.every(item =>
        item.origin === "source-code" &&
        item.locator.includes("/scripts/main.js:") &&
        item.literalTranslationUse?.executionRegion !== undefined)).toBe(true);
      const guide = copy.find(item => item.key === "welcome.guide");
      const party = copy.find(item => item.key === "daigon.welcome.line2");
      const winner = copy.find(item => item.key === "daigon.ui.winner.red");
      for (const cue of [guide, party]) {
        expect(cue?.sourceReferenceStatus)
          .toBe("EXACT_LITERAL_TRANSLATE_SOURCE_REFERENCE");
        expect(cue?.literalTranslationReferences).toHaveLength(1);
        expect(cue?.literalTranslationReferences[0]?.sourceLocator)
          .toContain("/scripts/main.js:");
        expect(cue?.omittedLiteralTranslationReferences).toBe(0);
        const sourceContext = cue?.literalTranslationReferences[0]?.sourceContext;
        expect(sourceContext?.status).toBe("EXACT_IR_SOURCE_REGION_CONTEXT");
        expect(sourceContext?.executionRegionId).toContain("exec:script:");
        expect(sourceContext?.proof)
          .toBe("SOURCE_REGION_NAVIGATION_NOT_UI_DELIVERY_OR_GAME_CAUSALITY");
        expect(sourceContext?.incomingEdges).toEqual([]);
        expect(sourceContext?.directRegionSites).toBeDefined();
        expect(sourceContext?.sourceTraceEntries.every(item =>
          item.sourceTraceStatus === "SOURCE_ROOT_TRACE" ||
          item.sourceTraceStatus === "DISCONNECTED_SOURCE_REGION" ||
          item.sourceTraceStatus === "UNKNOWN")).toBe(true);
      }
      expect(winner?.sourceReferenceStatus)
        .toBe("NO_LITERAL_TRANSLATE_REFERENCE_FOUND");
      expect(winner?.literalTranslationReferences).toHaveLength(0);
      expect(winner?.matchingLocaleDefinitionCount).toBe(1);
      expect(audit.inspection.gameplayIntent.model.nodes.some(node =>
        node.label.includes("RED WINS") ||
        node.label.includes("Memorize the build"))).toBe(false);
      expect(audit.mapAuditReport.gameDesign.objective)
        .not.toContain("RED WINS");
      const copyBrief = formatSelectedMapAuditBrief({
        report: audit.mapAuditReport,
        intent: audit.inspection.gameplayIntent.model,
        modelTaskPackets: audit.modelTaskPackets,
      });
      expect(copyBrief).toContain("Localized player-facing text");
      expect(copyBrief).toContain("welcome.guide");
      expect(copyBrief).toContain("daigon.ui.winner.red");
      expect(copyBrief).toContain("Literal script translate-property references: 1");
      expect(copyBrief).toContain("Code-region context:");
      expect(copyBrief).toContain("Region identity is NOT player reachability");
      expect(copyBrief).toContain("Literal script translate-property references: 0");
      expect(copyBrief).toContain("not proof unused");
      expect(copyBrief).toContain("NOT GAME DESIGN");
      expect(content.basis).toBe("SOURCE_CONTAINMENT_ONLY_NOT_GAMEPLAY_ORDER");
      expect(handoff.gameUnderstanding.gameplayFlowBasis)
        .toBe("AUDIT_CHECKLIST_NOT_OBSERVED_GAMEPLAY");
      expect(content.omittedRoots).toBe(0);

      const stage = content.roots.find(item => item.label.includes("Outpost"));
      expect(stage?.children.map(item => item.label))
        .toEqual(["Wave 1", "Wave 2"]);
      expect(stage?.sourceLocator).toContain("scripts/main.js");
      expect(stage?.children[0]?.children.some(item =>
        item.label.startsWith("Spawn recipe "))).toBe(true);

      const catalogue = content.roots.filter(item =>
        item.label.startsWith("gameplay: "));
      expect(catalogue.map(item => item.label)).toEqual([
        "gameplay: Combat Trial (#1)",
        "gameplay: Capture Run (#5)",
      ]);
      expect(catalogue.every(item => item.directChildCount === 0))
        .toBe(true);

      const pool = content.roots.find(item => item.label === "GuessText");
      expect(pool?.children.map(item => item.label))
        .toEqual(["easy", "medium"]);
      expect(pool?.children[0]?.children.map(item => item.label))
        .toEqual(["Camera", "Cart"]);
      expect(content.roots.some(item => item.label === "Wave"))
        .toBe(false);
      // A literal content tree must never become a playable state or
      // a claimed player journey merely by entering an LLM handoff.
      expect(audit.inspection.gameplayIntent.model.nodes
        .filter(node => node.id.includes(":authored-source:"))
        .every(node => node.kind === "resource")).toBe(true);
    } finally {
      await fixture.cleanup();
    }
  });

});

describe("canonical obligation investigation groups", () => {
  it("surfaces source-backed failed-commit risks without losing stage gates or creating findings", () => {
    const make = (id: string, stage: "DISCOVERY" | "EVALUATE",
      source: "discovery-challenge" | "detection-gap",
      key: string, subjectIds: string[] = []) => ({
      id, stage, source, validationGroupKey: key, title: id,
      reason: "Unresolved selected-source path",
      missingProof: "Validate reachability, rollback and player outcome",
      validationTest: "Inspect this source caller and its failing branch",
      subjectIds, componentIds: [], evidenceIds: [],
    });
    const early = Array.from({ length: 36 }, (_, index) =>
      make("discovery:" + index, "DISCOVERY",
        "discovery-challenge", "early:" + index));
    const generic = make("other:detection", "EVALUATE",
      "detection-gap", "generic", ["scripts/other.ts:4:1"]);
    const counter = make("persistence:counter-before-payload-write", "EVALUATE",
      "detection-gap", "persistence:counter-payload-atomicity",
      ["scripts/persist.ts:14:2", "scripts/persist.ts:18:2"]);
    const ignored = make("unchecked-commit-before-feedback:scripts%2Fend.ts%3A22%3A3",
      "EVALUATE", "detection-gap",
      "source:unchecked-commit:scripts/end.ts:22:3",
      ["scripts/end.ts:22:3", "scripts/end.ts:25:3"]);
    const invalid = [
      { ...ignored, id: "unchecked-commit-before-feedback:foreign",
        source: "discovery-challenge" as const },
      { ...ignored, id: "unchecked-commit-before-feedback:unsited",
        subjectIds: ["scripts/unknown.ts"] },
    ];
    const obligations = [...early, generic, counter, ignored, ...invalid];
    const taskOffsets = new Map([
      [ignored.id, 40], [counter.id, 39], [generic.id, 38],
    ]);
    const summary = summarizeAuditSourceFailurePaths(obligations,
      taskOffsets);
    expect(summary.sourceFailurePathLeadCount).toBe(2);
    expect(summary.omittedSourceFailurePathLeads).toBe(0);
    expect(summary.sourceFailurePathLeads.map(item =>
      [item.obligationId, item.taskOffset])).toEqual([
        [ignored.id, 40], [counter.id, 39],
      ]);
    expect(summary.sourceFailurePathLeads[0]).toMatchObject({
      sourceLocators: ["scripts/end.ts:22:3", "scripts/end.ts:25:3"],
      proof: "SOURCE_ONLY_FAILURE_PATH_LEAD_NOT_BUG_PROOF",
    });
    // The existing stage-first preview stays unchanged and no ledger
    // entry, proof status, or required independent task is discarded.
    expect(summarizeAuditHandoffObligations(obligations, 12)
      .pendingObligationCount).toBe(obligations.length);
    const tasks = [early[0]!, generic, counter, ignored].map(item => ({
      id: "task:" + item.id, kind: "AUDIT_OBLIGATION",
      stage: item.stage, unresolvedObligationIds: [item.id],
      requiredKnowledgeIds: [], evidenceIds: [], decisionNeeded: item.reason,
    })) as any;
    const batches = planAuditModelInvestigationBatches({
      tasks, obligations,
    });
    expect(batches.map(batch => batch.members[0]?.obligationId)).toEqual([
      early[0]!.id, counter.id, ignored.id, generic.id,
    ]);
    expect(batches.every(batch =>
      batch.proofBoundary ===
        "SHARED_SOURCE_REVIEW_NOT_SHARED_PROOF_OR_MODEL_RESPONSE")).toBe(true);
  });

  it("conserves all obligations without combining different proof stages or owners", () => {
    const make = (id: string, stage: "DISCOVERY" | "UNDERSTAND",
      source: "discovery-challenge" | "detection-gap", key: string) => ({
      id, stage, source, validationGroupKey: key, title: id,
      reason: "open", missingProof: "source", validationTest: "check",
      subjectIds: [], componentIds: [], evidenceIds: [],
    });
    const obligations = [
      make("a", "DISCOVERY", "discovery-challenge", "shared"),
      make("b", "DISCOVERY", "discovery-challenge", "shared"),
      make("c", "UNDERSTAND", "discovery-challenge", "shared"),
      make("d", "DISCOVERY", "detection-gap", "shared"),
    ];
    const groups = summarizeAuditHandoffObligations(
      obligations, 12, new Map([["a", 7], ["b", 18], ["c", 19], ["d", 20]]));
    expect(groups.pendingObligationCount).toBe(4);
    expect(groups.pendingObligationGroupCount).toBe(3);
    expect(groups.pendingObligationGroups.reduce((sum, g) => sum + g.obligationCount, 0)).toBe(4);
    expect(groups.pendingObligationGroups[0]).toMatchObject({
      stage: "DISCOVERY", source: "discovery-challenge",
      obligationCount: 2, sampleObligationIds: ["a", "b"],
      sampleTaskOffsets: [7, 18], omittedObligationIds: 0,
      authority: "SHARED_VALIDATION_KEY_NOT_SHARED_ROOT_CAUSE",
    });
    const absent = summarizeAuditHandoffObligations(obligations, 12,
      new Map([["a", 7], ["c", 19], ["d", 20]]));
    expect(absent.pendingObligationGroups[0]?.sampleObligationIds).toEqual(["a", "b"]);
    expect(absent.pendingObligationGroups[0]?.sampleTaskOffsets).toEqual([7, null]);
    const limited = summarizeAuditHandoffObligations(obligations, 1);
    expect(limited.pendingObligationCount).toBe(4);
    expect(limited.omittedPendingObligationGroups).toBe(2);
  });
});

describe("model handoff Knowledge owner boundary", () => {
  it("keeps a foreign scenario requirement unresolved despite a SATISFIED receipt", () => {
    const required = {
      id: "knowledge:foreign:state",
      scenarioId: "scenario:foreign",
      domain: "state-flow",
      reason: "Foreign scenario state ownership",
      capabilityIds: ["state-flow"],
      dependsOnRequirementIds: [],
      subjectIds: ["state:foreign"],
      componentIds: ["state:foreign"],
    };
    const receipt = {
      requirementId: required.id,
      scenarioId: required.scenarioId,
      domain: required.domain,
      status: "SATISFIED",
      evidenceIds: ["e:foreign-knowledge"],
      knowledgeIds: ["fact:foreign"],
      capabilityIdsUsed: ["state-flow"],
      subjectIds: required.subjectIds,
      componentIds: required.componentIds,
      reason: "Valid evidence for a different scenario.",
    };
    const base = {
      admission: {
        status: "BLOCKED",
        firstBlockingStage: "PROVE",
        issues: [],
      },
      procedure: { checkpoints: [], blockingCheckpointIds: [] },
      graph: {
        scenarios: [{
          id: "scenario:owned",
          label: "Own scenario",
          gameplayStage: "PROGRESSION",
          purpose: "Resolve owned causal dependency",
        }],
        causalLinks: [{
          id: "link:owned",
          scenarioId: "scenario:owned",
          knowledgeRequirementIds: [required.id],
          status: "CONTRADICTED",
          evidenceIds: ["e:link"],
          subjectIds: ["state:owned"],
          componentIds: ["state:owned"],
        }],
        knowledgeRequirements: [required],
        knowledgeReceipts: [receipt],
      },
      defectResolution: {
        gameplayTranslationRequiredIds: ["link:owned"],
        counterProofSearchRequiredIds: [],
      },
      intent: { nodes: [], evidence: [] },
      auditRevision: "revision:owned",
      world: { platformKnowledge: { claims: [] } },
    } as any;
    const task = deriveAuditModelTaskPackets(base).find(
      (item) => item.kind === "GAMEPLAY_TRANSLATION",
    );
    expect(task?.scenarioId).toBe("scenario:owned");
    expect(task?.requiredKnowledgeIds).toEqual([required.id]);
    expect(task?.knowledgeContext).toEqual([{
      requirementId: required.id,
      domain: "unresolved",
      status: "MISSING_RECEIPT",
      capabilityIds: [],
      evidenceIds: [],
    }]);
    expect(task?.evidenceIds).not.toContain("e:foreign-knowledge");

    // Even a valid matching owner cannot borrow a duplicated receipt ID.
    const sameScenario = {
      ...base,
      graph: {
        ...base.graph,
        knowledgeRequirements: [{ ...required, scenarioId: "scenario:owned" }],
        knowledgeReceipts: [{ ...receipt, scenarioId: "scenario:owned" }],
      },
    };
    const admitted = deriveAuditModelTaskPackets(sameScenario).find(
      (item) => item.kind === "GAMEPLAY_TRANSLATION",
    );
    expect(admitted?.knowledgeContext[0]?.status).toBe("SATISFIED");
    expect(admitted?.knowledgeContext[0]?.evidenceIds)
      .toEqual(["e:foreign-knowledge"]);
  });
});

describe("model handoff platform context scope", () => {
  it("retains scenario claims, unknowns and explicit receipt references without unrelated platform context", () => {
    const requirement = {
      id: "knowledge:platform", scenarioId: "scenario:owned",
      domain: "platform-constraints", reason: "Platform behavior",
      capabilityIds: ["platform-knowledge-applicability"],
      dependsOnRequirementIds: [], subjectIds: ["state:owned"],
      componentIds: ["state:owned"],
    };
    const receipt = {
      requirementId: requirement.id, scenarioId: requirement.scenarioId,
      domain: requirement.domain, status: "SATISFIED",
      evidenceIds: ["analysis:platform-constraints"],
      knowledgeIds: ["claim:chunks", "claim:explicit"],
      capabilityIdsUsed: requirement.capabilityIds,
      subjectIds: requirement.subjectIds, componentIds: requirement.componentIds,
      reason: "Recorded scenario receipt",
    };
    const claim = (relationId: string, domain: string, status: string) => ({
      relationId, domain, status, kind: "requires", subject: "subject",
      object: "object", message: relationId,
      knowledgeSourceIds: ["source:official"], evidenceSourceIds: ["ev:platform"],
      sources: [{ id: "source:official", title: "Reference",
        url: "https://learn.microsoft.com/minecraft/creator/", authority: "official" }],
    });
    const claims = [
      claim("claim:chunks", "chunks", "satisfied"),
      claim("claim:unknown", "compatibility", "unknown"),
      claim("claim:unrelated", "persistence", "violation"),
      claim("claim:explicit", "world-state", "violation"),
      claim("claim:chunks-unknown", "chunks", "unknown"),
    ];
    const base = {
      admission: { status: "BLOCKED", firstBlockingStage: "PROVE", issues: [] },
      procedure: { checkpoints: [], blockingCheckpointIds: [] },
      graph: {
        scenarios: [{ id: "scenario:owned", label: "Own scenario",
          gameplayStage: "PROGRESSION", purpose: "Resolve owned causal dependency" }],
        causalLinks: [{
          id: "link:owned", scenarioId: "scenario:owned",
          knowledgeRequirementIds: [requirement.id], status: "CONTRADICTED",
          evidenceIds: ["e:link"], subjectIds: ["state:owned"], componentIds: ["state:owned"],
        }],
        knowledgeRequirements: [requirement, {
          ...requirement, id: "knowledge:chunks", domain: "chunk-simulation",
        }, {
          ...requirement, id: "knowledge:foreign", scenarioId: "scenario:foreign",
          domain: "persistence-recovery",
        }],
        knowledgeReceipts: [receipt],
      },
      defectResolution: { gameplayTranslationRequiredIds: ["link:owned"],
        counterProofSearchRequiredIds: [] },
      intent: { nodes: [], evidence: [] }, auditRevision: "revision:owned",
      world: { platformKnowledge: { claims } },
    } as any;
    const task = deriveAuditModelTaskPackets(base).find(item => item.kind === "GAMEPLAY_TRANSLATION");
    const context = task?.knowledgeContext[0];
    expect(context?.status).toBe("SATISFIED");
    expect(context?.evidenceIds).toEqual(receipt.evidenceIds);
    expect(context?.platformClaims).toEqual([claims[0], claims[1], claims[3], claims[4]]);
    expect(base.world.platformKnowledge.claims).toEqual(claims);

    const blocked = deriveAuditModelTaskPackets({
      ...base, graph: { ...base.graph, knowledgeReceipts: [] },
    }).find(item => item.kind === "GAMEPLAY_TRANSLATION");
    expect(blocked?.knowledgeContext[0]?.status).toBe("MISSING_RECEIPT");
    expect(blocked?.knowledgeContext[0]?.evidenceIds).toEqual([]);
    expect(blocked?.knowledgeContext[0]?.platformClaims).toEqual([claims[0], claims[1], claims[4]]);
    expect(blocked?.id).toBe(task?.id);
  });
});

describe("selected-map Knowledge consumption (read-only)", () => {
  const intent = {
    schemaVersion: 1 as const,
    id: "selected-map",
    evidence: [{
      id: "src:arena",
      origin: "source-code" as const,
      locator: "scripts/arena.ts:20",
      summary: "Arena cleanup source",
      scope: "selected-artifact" as const,
    }],
    nodes: [{
      id: "mechanic:arena-cleanup",
      kind: "mechanic" as const,
      label: "Arena cleanup",
      status: "inferred" as const,
      evidenceIds: ["src:arena"],
    }],
    edges: [], invariants: [], unknowns: [],
  };
  const catalog = {
    schemaVersion: 1 as const,
    sources: [{
      id: "source:official",
      title: "Minecraft Creator reference",
      url: "https://learn.microsoft.com/en-us/minecraft/creator/",
      authority: "official" as const,
      confidence: "documented" as const,
      retrievedDate: "2026-10-11",
    }],
    facts: [{
      id: "cleanup.arena-state-reset",
      domain: "arena-cleanup" as const,
      subject: "arena cleanup",
      statement: "Arena cleanup must reset old scoreboard and inventory surfaces.",
      classification: "derived-rule" as const,
      applicability: { editions: ["bedrock" as const] },
      sourceIds: ["source:official"],
      capabilityTags: ["arena-cleanup"],
      riskSurfaces: ["inventory-reset"],
    }, {
      id: "cleanup.education-reset",
      domain: "arena-cleanup" as const,
      subject: "arena cleanup",
      statement: "Arena cleanup Education-mode reset example.",
      classification: "engine-fact" as const,
      applicability: { editions: ["education" as const] },
      sourceIds: ["source:official"],
      capabilityTags: ["arena-cleanup"],
      riskSurfaces: [],
    }, {
      id: "chunks.unrelated",
      domain: "chunks" as const,
      subject: "remote chunk residency",
      statement: "Remote chunk residency has different runtime requirements.",
      applicability: { editions: ["bedrock" as const] },
      sourceIds: ["source:official"],
      capabilityTags: ["chunks"],
      riskSurfaces: [],
    }],
    relations: [],
  };

  it("selects only scoped knowledge with source and declared edition; does not treat a retrieved fact as bug proof", () => {
    const lookup = deriveAuditModelKnowledgeLookup(
      intent,
      "Why is arena cleanup missing inventory reset?",
      ["mechanic:arena-cleanup"],
    )!;
    const result = retrieveAuditTaskKnowledge({
      catalog,
      lookup,
      intent,
      edition: "bedrock",
    });
    expect(result.status).toBe("MATCHED");
    expect(result.references.map((item) => item.knowledgeId))
      .toEqual(["cleanup.arena-state-reset"]);
    expect(result.references[0]?.sourceIds).toEqual(["source:official"]);
    expect(result.references[0]?.editionCheck).toBe("MATCHED_EDITION_ONLY");
    expect(result.references[0]?.authority)
      .toBe("RETRIEVED_REFERENCE_NOT_BUG_PROOF");
    expect(result.references.some((item) =>
      item.knowledgeId === "chunks.unrelated")).toBe(false);

    const edu = retrieveAuditTaskKnowledge({
      catalog, lookup, intent, edition: "education",
    });
    expect(edu.references.map((item) => item.knowledgeId))
      .toEqual(["cleanup.education-reset"]);

    const noEdition = retrieveAuditTaskKnowledge({
      catalog, lookup, intent,
    });
    expect(noEdition.references.every((item) =>
      item.editionCheck === "NOT_EVALUATED")).toBe(true);
  });

  it("rejects one-term coincidences and missing source provenance after preselection", () => {
    const lookup = deriveAuditModelKnowledgeLookup(
      intent,
      "Why is arena cleanup missing inventory reset?",
      ["mechanic:arena-cleanup"],
    )!;
    const distractor = {
      ...catalog.facts[0]!, id: "noise.arena-only",
      subject: "arena", statement: "Arena players can wait.",
      capabilityTags: [], riskSurfaces: [],
    };
    const missingSource = {
      ...catalog.facts[0]!, id: "noise.missing-provenance",
      sourceIds: ["source:unavailable"],
    };
    const selection = retrieveAuditTaskKnowledge({
      catalog: { ...catalog, facts: [
        ...catalog.facts, distractor, missingSource,
      ] },
      lookup, intent, edition: "bedrock",
    });
    expect(selection.references.map(item => item.knowledgeId))
      .toEqual(["cleanup.arena-state-reset"]);
    expect(selection.references.every(item =>
      item.authority === "RETRIEVED_REFERENCE_NOT_BUG_PROOF"
    )).toBe(true);
  });

  it("rejects partial matches combined from different grounded mechanics", () => {
    const mixedIntent = {
      ...intent,
      nodes: [...intent.nodes, {
        ...intent.nodes[0]!, id: "mechanic:checkpoint", label: "Checkpoint respawn",
      }],
    };
    const distractor = {
      ...catalog.facts[0]!, id: "noise.cross-subject",
      domain: "inventory" as const,
      subject: "Arena checkpoint", statement: "Arena checkpoint inventory reset.",
      capabilityTags: [], riskSurfaces: [],
    };
    const lookup = deriveAuditModelKnowledgeLookup(
      mixedIntent, "Inspect inventory reset", mixedIntent.nodes.map(node => node.id),
    )!;
    expect(lookup.matchedSubjectIds).toEqual([
      "mechanic:arena-cleanup", "mechanic:checkpoint",
    ]);
    const selection = retrieveAuditTaskKnowledge({
      catalog: { ...catalog, facts: [catalog.facts[0]!, distractor] },
      lookup, intent: mixedIntent, edition: "bedrock",
    });
    expect(selection.references.map(item => item.knowledgeId))
      .toEqual(["cleanup.arena-state-reset"]);
    expect(retrieveAuditTaskKnowledge({
      catalog: { ...catalog, facts: [distractor] },
      lookup, intent: mixedIntent, edition: "bedrock",
    }).status).toBe("NO_SCOPED_MATCH");
  });

  it("retains a single-term mechanic when another subject has multiple terms", () => {
    const mixedIntent = {
      ...intent,
      nodes: [...intent.nodes, {
        ...intent.nodes[0]!, id: "mechanic:teleport", label: "Teleport",
      }],
    };
    const teleport = {
      ...catalog.facts[0]!, id: "teleport.cooldown",
      domain: "teleport" as const,
      subject: "Teleport", statement: "Teleport cooldown.",
      capabilityTags: [], riskSurfaces: [],
    };
    const mixedCatalog = { ...catalog, facts: [catalog.facts[0]!, teleport] };
    const lookup = deriveAuditModelKnowledgeLookup(
      mixedIntent, "Inspect inventory reset and cooldown", mixedIntent.nodes.map(node => node.id),
    )!;
    const selection = retrieveAuditTaskKnowledge({
      catalog: mixedCatalog, lookup, intent: mixedIntent, edition: "bedrock",
    });
    expect(selection.references.map(item => item.knowledgeId)).toEqual([
      "cleanup.arena-state-reset", "teleport.cooldown",
    ]);
    expect(selection.references[1]?.matchedMechanicTerms).toEqual(["teleport"]);
    expect(selection.references[1]?.sourceIds).toEqual(["source:official"]);
    expect(selection.references[1]?.authority).toBe("RETRIEVED_REFERENCE_NOT_BUG_PROOF");

    const single = deriveAuditModelKnowledgeLookup(
      mixedIntent, "Inspect cooldown", ["mechanic:teleport"],
    )!;
    expect(retrieveAuditTaskKnowledge({
      catalog: mixedCatalog, lookup: single, intent: mixedIntent, edition: "bedrock",
    }).references.map(item => item.knowledgeId)).toEqual(["teleport.cooldown"]);
  });

  it("does not retrieve from goal-only/historical-looking prompts without selected artifact grounding", () => {
    const lookup = deriveAuditModelKnowledgeLookup(
      intent, "Maybe a historical arena was faulty.", ["mechanic:missing"],
    )!;
    const result = retrieveAuditTaskKnowledge({ catalog, lookup, intent });
    expect(result.status).toBe("NO_SCOPED_MATCH");
    expect(result.references).toEqual([]);

    const spoof = retrieveAuditTaskKnowledge({
      catalog, intent,
      lookup: {
        ...lookup,
        grounding: "SELECTED_ARTIFACT",
        matchedSubjectIds: ["mechanic:arena-cleanup"],
        sourceEvidenceIds: ["nonexistent-source-evidence"],
      },
    });
    expect(spoof.references).toEqual([]);
  });
});

describe("source-grounded Knowledge search hints", () => {
  it("routes supported map mechanics without treating historical or unknown mechanics as established", () => {
    const intent = {
      schemaVersion: 1 as const,
      id: "selected-map",
      evidence: [{
        id: "src:arena", origin: "source-code" as const,
        locator: "scripts/arena.ts:20", summary: "Arena reset",
        scope: "selected-artifact" as const,
      }, {
        id: "old:arena", origin: "historical-diff" as const,
        locator: "old-version", summary: "Previous behavior",
        scope: "external-reference" as const,
      }],
      nodes: [{
        id: "mechanic:reset", kind: "mechanic" as const, label: "Arena cleanup",
        status: "inferred" as const, evidenceIds: ["src:arena"],
      }, {
        id: "mechanic:legacy", kind: "mechanic" as const, label: "Legacy mode",
        status: "hypothesis" as const, evidenceIds: ["old:arena"],
      }],
      edges: [], invariants: [], unknowns: [],
    };
    const lookup = deriveAuditModelKnowledgeLookup(
      intent,
      "Why does replay keep old inventory?",
      ["mechanic:reset", "mechanic:legacy", "mechanic:novel"],
    );
    expect(lookup?.grounding).toBe("SELECTED_ARTIFACT");
    expect(lookup?.query).toContain("Arena cleanup");
    expect(lookup?.query).not.toContain("Legacy mode");
    expect(lookup?.matchedSubjectIds).toEqual(["mechanic:reset"]);
    expect(lookup?.sourceEvidenceIds).toEqual(["src:arena"]);
    expect(lookup?.sourceLocators).toEqual(["scripts/arena.ts:20"]);
    expect(lookup?.omittedSupportedSubjectIds).toEqual([]);
    expect(lookup?.unresolvedSubjectIds).toEqual([
      "mechanic:legacy", "mechanic:novel",
    ]);
    expect(lookup?.authority).toBe("SEARCH_HINT_NOT_GAMEPLAY_PROOF");

    const unknownOnly = deriveAuditModelKnowledgeLookup(
      intent, "Investigate the new mechanic", ["mechanic:novel"],
    );
    expect(unknownOnly?.grounding).toBe("GOAL_ONLY");
    expect(unknownOnly?.query).toBe("Investigate the new mechanic");
    expect(deriveAuditModelKnowledgeLookup(intent, "all", [])).toBeUndefined();
  });
});



describe("source-linked Game Design path bridges (bounded source-only)", () => {
  it("retains an exact-source resource bridge without inventing play order or intent", () => {
    const evidence = [
      "e:action", "e:resource", "e:goal", "e:win",
      "e:link-resource", "e:link-goal", "e:link-win",
    ].map(id => ({
      id, origin: "source-code" as const, scope: "selected-artifact" as const,
      locator: "behavior_packs/a/scripts/game.js", summary: id,
    }));
    const nodes: GameplayIntentModel["nodes"] = [
      { id: "mechanic:start", kind: "mechanic", label: "Start",
        status: "inferred", evidenceIds: ["e:action"] },
      { id: "resource:score", kind: "resource", label: "Scoreboard score",
        status: "authored", evidenceIds: ["e:resource"] },
      { id: "objective:goal", kind: "objective", label: "Capture flag",
        status: "inferred", evidenceIds: ["e:goal"] },
      { id: "outcome:win", kind: "outcome", label: "Win",
        status: "inferred", evidenceIds: ["e:win"] },
    ];
    const model: GameplayIntentModel = {
      schemaVersion: 1, id: "intent:source-chain", artifactId: "artifact:1",
      evidence, nodes,
      edges: [
        { id: "link:resource", kind: "produces", from: "mechanic:start",
          to: "resource:score", status: "inferred",
          evidenceIds: ["e:link-resource"] },
        { id: "link:goal", kind: "transitions-to", from: "resource:score",
          to: "objective:goal", status: "inferred",
          evidenceIds: ["e:link-goal"] },
        { id: "link:win", kind: "wins-by", from: "objective:goal",
          to: "outcome:win", status: "inferred",
          evidenceIds: ["e:link-win"] },
      ],
      invariants: [], unknowns: [],
    };
    const reconstructions: GameplayMechanicReconstruction[] =
      (["mechanic", "objective", "outcome"] as const).map(kind => {
        const node = nodes.find(node => node.kind === kind)!;
        return {
          featureId: node.id, kind,
          name: node.label, meaningStatus: "INFERRED",
          declaredEvidenceIds: [...node.evidenceIds],
          exactSourceFlowIds: kind === "mechanic" ? ["flow:start"] : [],
          exactSourceStepIds: [], authoredBehaviorRelationIds: [],
          sourceGuardedTransitionCandidateIds: [],
          sourceActivationCandidates: [],
          relations: [], unresolvedDimensions: [],
          runtimeStatus: "NOT_OBSERVED",
        };
      });
    // Equal script filename is not a source-flow, branch or handoff witness.
    const sameFileOnly = reconstructAuthoredJourneyCandidates(model, reconstructions);
    expect(sameFileOnly.candidates.some(item =>
      item.subjectIds.join(",") ===
        "mechanic:start,resource:score,objective:goal,outcome:win")).toBe(false);
    const unsupported = sameFileOnly.candidates.find(item =>
      item.subjectIds.join(",") === "mechanic:start,resource:score");
    expect(unsupported?.boundary).toBe("SOURCE_JOIN_UNPROVEN");
    expect(unsupported?.interpretation?.sourceJoinGap?.previousSourceLocators)
      .toEqual(["behavior_packs/a/scripts/game.js"]);
    expect(unsupported?.interpretation?.sourceJoinGap?.nextSourceLocators)
      .toEqual(["behavior_packs/a/scripts/game.js"]);

    // Multiple relations carrying the SAME exact source witness may still
    // form a partial SOURCE-ONLY interpretation, never a player chronology.
    const sharedWitness = "e:exact-source-witness";
    const joined: GameplayIntentModel = {
      ...model,
      evidence: [...evidence, { id: sharedWitness,
        origin: "source-code" as const,
        scope: "selected-artifact" as const,
        locator: "behavior_packs/a/scripts/game.js", summary: "Exact source relation witness" }],
      edges: model.edges.map(edge => ({
        ...edge, evidenceIds: [...edge.evidenceIds, sharedWitness],
      })),
    };
    const result = reconstructAuthoredJourneyCandidates(joined, reconstructions);
    expect(result.candidates).toHaveLength(1);
    const path = result.candidates[0]!;
    expect(path.subjectIds).toEqual([
      "mechanic:start", "resource:score", "objective:goal", "outcome:win",
    ]);
    expect(path.interpretation?.sourceOutcome).toBe("WIN_RELATION_CANDIDATE");
    expect(path.interpretation?.relationships.map(item => item.kind))
      .toEqual(["produces", "transitions-to", "wins-by"]);
    expect(path.interpretation?.steps[1]?.meaningBasis).toBe("TECHNICAL_SOURCE_ONLY");
    expect(path.interpretation?.missingUnderstanding).toContain(
      "PLAYER_GOAL_NOT_INDEPENDENTLY_GROUNDED");
    expect(path.interpretation?.missingUnderstanding).toContain(
      "SOURCE_RELATION_DIRECTION_NOT_PLAY_ORDER");
    expect(path.interpretation?.missingUnderstanding).toContain(
      "RUNTIME_NOT_OBSERVED");
    // A source-authored draft cannot masquerade as an approved Game Design
    // rule simply because the node is marked authored. The same source
    // chain retains its evidence and uncertainty until approval is proven.
    const withDraft: GameplayIntentModel = {
      ...joined,
      evidence: [...joined.evidence, {
        id: "e:design-draft", origin: "game-design-spec",
        scope: "selected-artifact", locator: "behavior_packs/a/design/rules.json#win",
        designStatus: "draft", summary: "Unapproved objective draft.",
      }],
      nodes: joined.nodes.map(node => node.id === "objective:goal"
        ? { ...node, status: "authored" as const,
            evidenceIds: [...node.evidenceIds, "e:design-draft"] }
        : node),
    };
    const draftPath = reconstructAuthoredJourneyCandidates(
      withDraft, reconstructions,
    ).candidates[0];
    expect(draftPath?.interpretation?.steps.find(step =>
      step.subjectId === "objective:goal")?.meaningBasis)
      .toBe("TECHNICAL_SOURCE_ONLY");
    expect(draftPath?.interpretation?.missingUnderstanding)
      .toContain("PLAYER_GOAL_NOT_INDEPENDENTLY_GROUNDED");
    const withApproved: GameplayIntentModel = {
      ...withDraft,
      evidence: withDraft.evidence.map(item =>
        item.id === "e:design-draft"
          ? { ...item, designStatus: "approved" as const }
          : item),
    };
    const approvedPath = reconstructAuthoredJourneyCandidates(
      withApproved, reconstructions,
    ).candidates[0];
    expect(approvedPath?.interpretation?.steps.find(step =>
      step.subjectId === "objective:goal")?.meaningBasis)
      .toBe("EMBEDDED_DESIGN_TEXT");
    expect(approvedPath?.interpretation?.missingUnderstanding)
      .not.toContain("PLAYER_GOAL_NOT_INDEPENDENTLY_GROUNDED");
    // External text cannot bridge two current-artifact subjects. The partial
    // local source segment can remain visible; the win link cannot be invented.
    const foreign: GameplayIntentModel = {
      ...model,
      evidence: [...evidence, {
        id: "e:foreign", origin: "official-documentation",
        scope: "external-reference", locator: "external",
        summary: "Not selected map authority.",
      }],
      edges: model.edges.map(edge => edge.id === "link:goal"
        ? { ...edge, evidenceIds: ["e:foreign"] } : edge),
    };
    const rejected = reconstructAuthoredJourneyCandidates(foreign, reconstructions);
    expect(rejected.candidates.some(item =>
      item.subjectIds.includes("mechanic:start") &&
      item.subjectIds.includes("objective:goal"))).toBe(false);
    // Goal → outcome remains independently source-backed, and is retained.
    expect(rejected.candidates.some(item =>
      item.subjectIds.join(",") === "objective:goal,outcome:win")).toBe(true);
    expect(rejected.candidates.some(item =>
      item.subjectIds.join(",") === "mechanic:start,resource:score")).toBe(true);
  });

  it("splits independently sourced resource-bridge relations rather than fabricating a cross-module player loop", () => {
    const a = "behavior_packs/example/scripts/alpha.js";
    const b = "behavior_packs/example/scripts/beta.js";
    const locators: Record<string, string> = {
      "e:enter": a, "e:score": a, "e:goal": b,
      "e:done": b, "e:write": a, "e:read": b, "e:win": b,
      // One independently shared exact source witness makes the DOWNSTREAM
      // goal -> outcome segment admissible without file-name shortcuts.
      "e:downstream-join": b,
      "ir:call": a, "ir:effect": b,
    };
    const evidence: GameplayIntentModel["evidence"] =
      Object.entries(locators).map(([id, locator]) => ({
        id, locator, summary: id,
        origin: "source-code" as const,
        scope: "selected-artifact" as const,
      }));
    const nodes: GameplayIntentModel["nodes"] = [
      { id: "mechanic:enter", kind: "mechanic",
        label: "Enter", status: "inferred", evidenceIds: ["e:enter"] },
      { id: "resource:shared", kind: "resource",
        label: "Shared counter", status: "authored", evidenceIds: ["e:score"] },
      { id: "objective:goal", kind: "objective",
        label: "Goal", status: "inferred", evidenceIds: ["e:goal"] },
      { id: "outcome:done", kind: "outcome",
        label: "Done", status: "inferred", evidenceIds: ["e:done"] },
    ];
    const intent: GameplayIntentModel = {
      schemaVersion: 1, id: "intent:two-source-joins",
      artifactId: "art:two-source-joins",
      evidence, nodes, invariants: [], unknowns: [],
      edges: [
        { id: "rel:write", from: "mechanic:enter", to: "resource:shared",
          kind: "produces", status: "inferred", evidenceIds: ["e:write"] },
        { id: "rel:read", from: "resource:shared", to: "objective:goal",
          kind: "transitions-to", status: "inferred",
          evidenceIds: ["e:read", "e:downstream-join"] },
        { id: "rel:win", from: "objective:goal", to: "outcome:done",
          kind: "wins-by", status: "inferred",
          evidenceIds: ["e:win", "e:downstream-join"] },
      ],
    };
    const reconstructions: GameplayMechanicReconstruction[] =
      nodes.filter(node => node.kind !== "resource").map(node => ({
        featureId: node.id,
        kind: node.kind as GameplayMechanicReconstruction["kind"],
        name: node.label, meaningStatus: "INFERRED",
        declaredEvidenceIds: [...node.evidenceIds],
        exactSourceFlowIds: [], exactSourceStepIds: [],
        authoredBehaviorRelationIds: [],
        sourceGuardedTransitionCandidateIds: [],
        sourceActivationCandidates: [],
        relations: [], unresolvedDimensions: [],
        runtimeStatus: "NOT_OBSERVED",
      }));
    const unlinked = reconstructAuthoredJourneyCandidates(intent, reconstructions);
    expect(unlinked.truncated).toBe(false);
    expect(unlinked.candidates.some(path =>
      path.subjectIds.join(",") ===
        "mechanic:enter,resource:shared,objective:goal,outcome:done"))
      .toBe(false);
    const upstream = unlinked.candidates.find(path =>
      path.subjectIds.join(",") === "mechanic:enter,resource:shared");
    expect(upstream?.boundary).toBe("SOURCE_JOIN_UNPROVEN");
    expect(upstream?.interpretation?.sourceJoinGap).toMatchObject({
      viaSubjectId: "resource:shared",
      previousRelationId: "rel:write",
      nextRelationId: "rel:read",
      previousSourceLocators: [a],
      nextSourceLocators: [b],
      missingProof: "SHARED_EXACT_SOURCE_FLOW_OR_SAME_SOURCE_WITNESS",
    });
    expect(upstream?.interpretation?.missingUnderstanding)
      .toContain("CROSS_SOURCE_JOIN_UNPROVEN");
    const downstream = unlinked.candidates.find(path =>
      path.subjectIds.join(",") === "resource:shared,objective:goal,outcome:done");
    expect(downstream?.boundary).toBe("OUTCOME_SUBJECT");
    expect(downstream?.runtimeStatus).toBe("NOT_OBSERVED");

    // Two source facts observed on ONE exact IR flow retain a candidate
    // link, but the output still refuses player sequence and runtime proof.
    const sourceBacked: GameplayIntentModel = {
      ...intent, edges: intent.edges.map(edge =>
        edge.id === "rel:write"
          ? { ...edge, evidenceIds: [...edge.evidenceIds, "ir:call"] }
          : edge.id === "rel:read"
            ? { ...edge, evidenceIds: [...edge.evidenceIds, "ir:effect"] }
            : edge),
    };
    const sharedFlow: GameplaySourceFlowCandidate = {
      id: "source-flow:resolved-entry",
      entryRegionId: "event:entry",
      entryKind: "event-source",
      regionIds: ["event:entry", "function:target"],
      executionEdgeIds: ["ir:call"],
      unresolvedExecutionEdgeIds: [], temporalRelationIds: [],
      branchPoints: [],
      sourceSteps: [{
        id: "ir:effect", kind: "state",
        executionRegionId: "function:target",
        source: { artifactId: "art:two-source-joins", relativePath: b },
        operation: "write",
      }],
      authoredBehaviorRelationIds: [],
      sourceOrderScope: "PER_EXECUTION_REGION_ONLY",
      runtimeStatus: "NOT_OBSERVED",
    };
    const withFlow = reconstructAuthoredJourneyCandidates(
      sourceBacked, reconstructions, 128, 12, [sharedFlow]);
    expect(withFlow.candidates.some(path =>
      path.subjectIds.join(",") ===
        "mechanic:enter,resource:shared,objective:goal,outcome:done")).toBe(true);
    expect(withFlow.candidates.every(path =>
      path.runtimeStatus === "NOT_OBSERVED" &&
      path.interpretation?.missingUnderstanding.includes(
        "SOURCE_RELATION_DIRECTION_NOT_PLAY_ORDER"))).toBe(true);

    // One IR trace is a UNION of syntactically reachable alternatives.
    // It must not join a state/action on the TRUE arm to an outcome from
    // the FALSE arm of the same precisely authored guard site.
    const guardSource = { artifactId: "art:two-source-joins",
      relativePath: a, range: {
        lineStart: 10, lineEnd: 10, columnStart: 5, columnEnd: 21,
      } };
    const emptyArm = (branch: "true" | "false") => ({
      branch, executionEdgeIds: [] as string[],
      stateWriteOperationIds: [] as string[],
      returnOutcomeIds: [] as string[],
      resourceActionIds: [] as string[],
      resourceReleaseActionIds: [] as string[],
      worldEffectIds: [] as string[],
      precedenceEvidenceIds: [] as string[],
    });
    const leftArm = { ...emptyArm("true"),
      executionEdgeIds: ["ir:call"] };
    const rightArm = { ...emptyArm("false"),
      stateWriteOperationIds: ["ir:effect"] };
    const opposed: GameplaySourceFlowCandidate = {
      ...sharedFlow,
      branchPoints: [{
        expression: "phase === active", source: guardSource,
        branches: [leftArm, rightArm],
      }],
    };
    const sameFileEvidence: GameplayIntentModel = {
      ...sourceBacked,
      evidence: sourceBacked.evidence.map(item => ({
        ...item, locator: a,
      })),
    };
    const sameFileOpposed: GameplaySourceFlowCandidate = {
      ...opposed,
      sourceSteps: opposed.sourceSteps.map(step => ({
        ...step, source: { ...step.source, relativePath: a },
      })),
    };
    const contradictory = reconstructAuthoredJourneyCandidates(
      sameFileEvidence, reconstructions, 128, 12, [sameFileOpposed]);
    expect(contradictory.candidates.some(path =>
      path.subjectIds.join(",") ===
        "mechanic:enter,resource:shared,objective:goal,outcome:done")).toBe(false);
    const stopped = contradictory.candidates.find(path =>
      path.subjectIds.join(",") === "mechanic:enter,resource:shared");
    expect(stopped?.boundary).toBe("SOURCE_JOIN_UNPROVEN");
    expect(stopped?.interpretation?.sourceJoinGap?.missingProof)
      .toBe("OPPOSITE_AUTHORED_BRANCH_ARMS");
    expect(stopped?.interpretation?.sourceJoinGap?.previousSourceLocators)
      .toEqual([a]);
    expect(stopped?.interpretation?.sourceJoinGap?.nextSourceLocators)
      .toEqual([a]);

    // A coarse source trace cannot cancel the more precise opposite-arm
    // source counterexample from a second observation of the same source.
    const mixed = reconstructAuthoredJourneyCandidates(
      sameFileEvidence, reconstructions, 128, 12,
      [sharedFlow, sameFileOpposed]);
    expect(mixed.candidates.some(path =>
      path.subjectIds.join(",") ===
        "mechanic:enter,resource:shared,objective:goal,outcome:done"))
      .toBe(false);
    expect(mixed.candidates.find(path =>
      path.subjectIds.join(",") ===
        "mechanic:enter,resource:shared")
      ?.interpretation?.sourceJoinGap?.missingProof)
      .toBe("OPPOSITE_AUTHORED_BRANCH_ARMS");

    // Two exact IR facts in the SAME arm may remain a source candidate,
    // even while live branch satisfaction and actual value-flow are UNKNOWN.
    const sameArm: GameplaySourceFlowCandidate = {
      ...sameFileOpposed,
      branchPoints: [{
        expression: "phase === active", source: guardSource,
        branches: [{
          ...leftArm, stateWriteOperationIds: ["ir:effect"],
        }, { ...rightArm, stateWriteOperationIds: [] }],
      }],
    };
    const compatible = reconstructAuthoredJourneyCandidates(
      sameFileEvidence, reconstructions, 128, 12, [sameArm]);
    expect(compatible.candidates.some(path =>
      path.subjectIds.join(",") ===
        "mechanic:enter,resource:shared,objective:goal,outcome:done")).toBe(true);
    expect(compatible.candidates.every(path =>
      path.runtimeStatus === "NOT_OBSERVED")).toBe(true);

    // Without an explicitly selected artifact ID, an arbitrary trace from
    // an otherwise matching external world is NOT a current-map join proof.
    const { artifactId: _unselectedArtifact, ...unknownArtifact } = sourceBacked;
    // Absence of a selected artifact is not the same as an explicitly
    // present property whose value is undefined.
    const missingArtifact = reconstructAuthoredJourneyCandidates(
      unknownArtifact, reconstructions, 128, 12, [sharedFlow]);
    expect(missingArtifact.candidates.some(path =>
      path.subjectIds.join(",") ===
        "mechanic:enter,resource:shared,objective:goal,outcome:done")).toBe(false);

    // Unresolved edges and foreign-artifact flows never bridge the source.
    for (const rejectedFlow of [
      { ...sharedFlow, unresolvedExecutionEdgeIds: ["ir:call"] },
      { ...sharedFlow, sourceSteps: sharedFlow.sourceSteps.map(step => ({
        ...step, source: { ...step.source, artifactId: "other-artifact" },
      })) },
    ]) {
      const blocked = reconstructAuthoredJourneyCandidates(
        sourceBacked, reconstructions, 128, 12, [rejectedFlow]);
      expect(blocked.candidates.some(path =>
        path.subjectIds.includes("mechanic:enter") &&
        path.subjectIds.includes("objective:goal"))).toBe(false);
    }

    // A cycle with only ungrounded cross-source joins must terminate at
    // the bounded source segments; do not enqueue the same join forever.
    const cyclic = { ...intent, edges: [
      intent.edges[0]!,
      { id: "rel:back", from: "resource:shared", to: "mechanic:enter",
        kind: "recovers-to" as const,
        status: "inferred" as const, evidenceIds: ["e:read"] },
    ] };
    const bounded = reconstructAuthoredJourneyCandidates(cyclic, reconstructions);
    expect(bounded.truncated).toBe(false);
    expect(bounded.candidates).toHaveLength(2);
    expect(bounded.candidates.every(path =>
      path.boundary === "SOURCE_JOIN_UNPROVEN")).toBe(true);
  });

});

describe("source-declared objective sequence is a gameplay blueprint, not helper names", () => {
  it("connects a finite sequence to literal source state sites without inventing play order", async () => {
    const fixture = await syntheticMcworld("objective-sequence");
    try {
      const run = await runSelectedMapAudit({ artifactPath: fixture.archive });
      const intent = run.inspection.gameplayIntent.model;
      const sequences = intent.nodes.filter(node =>
        node.id.startsWith("objective:source-state-sequence:"));
      expect(sequences).toHaveLength(1);
      expect(sequences[0]?.label).toBe(
        "Source-declared objective states: docks → quarry → relay → ending");
      expect(sequences[0]?.status).toBe("inferred");
      expect(run.mapAuditReport.gameDesign.objective).toContain(
        "docks → quarry → relay → ending");
      expect(run.mapAuditReport.gameDesign.objectiveGrounding).toBe("inferred");
      expect(run.mapAuditReport.gameDesign.winConditionGrounding)
        .toBe("unresolved");
      expect(run.mapAuditReport.gameDesign.loseConditionGrounding)
        .toBe("unresolved");
      const declaredEnding = intent.nodes.find(node =>
        node.kind === "state" && node.label === "activeObjective = ending");
      expect(declaredEnding?.status).toBe("inferred");
      const writers = intent.evidence.filter(item =>
        item.sourceObjectiveStateWrite !== undefined);
      const committedQuarry = writers.find(item =>
        item.sourceObjectiveStateWrite?.executionRegion ===
          "function:commitQuarry");
      expect(committedQuarry?.sourceObjectiveStateWrite?.sourceUsage)
        .toMatchObject({
          kind: "set-call-argument",
          receiverExpression: "sessions()",
          keyExpression: "session.sessionId",
        });
      expect(committedQuarry?.sourceObjectiveStateWrite?.guards.some(guard =>
        guard.kind === "precedence" &&
        guard.expression.includes("session.status") &&
        guard.branch === "false")).toBe(true);
      const committedRelay = writers.find(item =>
        item.sourceObjectiveStateWrite?.executionRegion ===
          "function:commitRelay");
      expect(committedRelay?.sourceObjectiveStateWrite?.guards.some(guard =>
        guard.expression.includes("session.arenaId"))).toBe(true);
      expect(writers.some(item =>
        item.sourceObjectiveStateWrite?.value === "ending")).toBe(false);
      const reconstructed = run.mapAuditReport.gameplayStructure
        ?.mechanicReconstructions.find(item =>
          item.featureId === sequences[0]!.id);
      expect(reconstructed?.relations.some(edge =>
        edge.kind === "participates-in" &&
        edge.evidenceIds.some(id =>
          id.startsWith("source-objective-state-write:")))).toBe(true);
      const brief = formatSelectedMapAuditBrief({ report: run.mapAuditReport,
        intent, modelTaskPackets: run.modelTaskPackets });
      expect(brief).toContain("Source-declared objective states:");
      expect(brief).toContain("Source-declared objective-state context");
      expect(brief).toContain("set-call argument");
      expect(brief).toContain("session.sessionId");
      expect(brief).toContain("terminal outcome");
      const finalReport = formatSelectedMapAuditFinalReport({
        report: run.mapAuditReport, intent,
      });
      expect(finalReport).toContain("Source-declared objective-state context");
      expect(finalReport).toContain("Still NEED_VALIDATION");
      const edges = intent.edges.filter(edge =>
        edge.from === sequences[0]!.id);
      expect(edges).toHaveLength(4);
      expect(edges.every(edge => edge.kind === "participates-in" &&
        edge.status === "inferred")).toBe(true);
      const sources = edges.flatMap(edge => edge.evidenceIds)
        .map(id => intent.evidence.find(item => item.id === id)?.locator);
      expect(sources.some(site => site?.endsWith("#L11"))).toBe(true);
      expect(run.mapAuditReport.bugs.filter(item => item.status === "PROVEN"))
        .toEqual([]);
    } finally {
      await fixture.cleanup();
    }
  });
});
