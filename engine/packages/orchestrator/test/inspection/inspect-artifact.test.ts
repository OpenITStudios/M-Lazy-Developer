import { mkdtemp, mkdir, writeFile, rename, rmdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { packageDirectoryDeterministically } from "../../../archive/src/index.js";
import { sha256File } from "../../../artifact/src/index.js";
import { deriveMandatoryAuditProcedureReceipt } from "../../src/inspection/mandatory-audit-procedure.js";
import type { GameplayScenarioGraph } from "../../src/inspection/gameplay-scenario-model.js";
import {
  inspectArtifact,
  withPreparedArtifactInspection,
} from "../../src/inspection/inspect-artifact.js";

async function createSyntheticWorldTree(
  root: string,
  includeOpaqueStructure = true,
  includeModularScripts = false,
): Promise<void> {
  const pack = join(root, "behavior_packs/demo");
  await mkdir(join(pack, "functions"), { recursive: true });
  await mkdir(join(pack, "structures/demo"), { recursive: true });

  await writeFile(join(root, "levelname.txt"), "M-Bedrock-Dev Synthetic Fixture\n");
  await writeFile(join(pack, "manifest.json"), JSON.stringify({
    format_version: 2,
    header: {
      name: "Demo",
      description: "Synthetic fixture",
      uuid: "00000000-0000-0000-0000-000000000101",
      version: [1, 0, 0],
      min_engine_version: [1, 20, 0]
    },
    modules: [{
      type: "data",
      uuid: "00000000-0000-0000-0000-000000000102",
      version: [1, 0, 0]
    }]
  }, null, 2));

  await writeFile(
    join(pack, "functions/start.mcfunction"),
    [
      "structure load demo:test 0 0 0",
      "function missing/reset"
    ].join("\n") + "\n",
  );

  if (includeOpaqueStructure) {
    await writeFile(join(pack, "structures/demo/test.mcstructure"), "opaque-fixture");
  }
  if (includeModularScripts) {
    await mkdir(join(pack, "scripts"), { recursive: true });
    await writeFile(join(pack, "scripts/round-helper.js"), [
      'export function resolveRound() {',
      '  return "ready";',
      '}',
    ].join("\n"));
    await writeFile(join(pack, "scripts/round-manager.js"), [
      'import { resolveRound } from "./round-helper.js";',
      'export function beginRound() {',
      '  return resolveRound();',
      '}',
    ].join("\n"));
  }
}

describe("inspectArtifact", () => {
  it("packages then inspects a synthetic mcworld-shaped archive", async () => {
    const root = await mkdtemp(join(tmpdir(), "m-bedrock-artifact-"));
    const tree = join(root, "tree");
    const archive = join(root, "fixture.mcworld");

    await mkdir(tree, { recursive: true });
    await createSyntheticWorldTree(tree);
    await packageDirectoryDeterministically(tree, archive);

    const result = await inspectArtifact(
      archive, {}, undefined, [], undefined, undefined,
      await sha256File(archive),
    );

    await expect(inspectArtifact(
      archive, {}, undefined, [], undefined, undefined,
      "0".repeat(64),
    )).rejects.toThrow(/SHA-256 differs/);

    expect(result.archiveEntries).toBeGreaterThan(0);
    // Malformed native structures are not eligible for parsed-index reuse.
    expect(result.sourceIndexWork).toMatchObject({
      action: "PARSED",
      snapshotReusable: false,
    });
    expect(result.sourceIndexWork?.parseFailures).toBeGreaterThan(0);
    expect(result.sourceIndexWork?.structureParseWork?.attemptedFiles).toBe(1);
    expect(result.sourceIndexWork?.structureParseWork?.sourceBytes)
      .toBe(Buffer.byteLength("opaque-fixture"));
    expect(result.sourceIndexWork?.structureParseWork?.elapsedMs)
      .toBeGreaterThanOrEqual(0);
    expect(result.packs[0]?.type).toBe("behavior_pack");
    expect(result.functions).toBe(1);
    // The fixture contains a malformed physical .mcstructure. Inventory it,
    // but never count it as a successfully parsed source structure.
    expect(result.fileInventory.some(file =>
      file.relativePath.endsWith("structures/demo/test.mcstructure"),
    )).toBe(true);
    expect(result.structures).toBe(0);
    // Neither the missing function nor the opaque structure reference may
    // disappear from the unresolved graph merely because parsing failed.
    expect(result.unresolvedReferences).toBe(2);
    expect(
      result.mandatoryAuditProcedure.checkpoints.find(
        (checkpoint) => checkpoint.id === "A1",
      )?.status,
    ).toBe("CLOSED");
    expect(result.gameplayDiscoveryClosure.unresolvedReferences).toBe(2);
    expect(result.gameplayDiscoveryClosure.status).not.toBe("COMPLETE");
    expect(result.gameplayDiscoveryClosure.semanticUnderstandingGapPaths)
      .toEqual([...result.gameplayDiscoveryClosure.semanticUnderstandingGapPaths].sort());

    // Exercise the actual checkpoint producer using this synthetic inspection,
    // with a controlled repeated-run contract. No second map inspection needed.
    const preset = {
      id: "fixture:second-run", kind: "repeated-run" as const,
      flowStage: "CLEANUP_REPLAY" as const, proofMode: "static-first" as const,
      reason: "Synthetic repeat contract", questions: [],
    };
    const scenarioId = "preset:" + preset.id;
    const evidenceId = "fixture:reset-source";
    const componentIds = ["fixture:reset-state", "fixture:baseline"];
    const requirement = {
      id: "fixture:state-knowledge", scenarioId, domain: "state-flow" as const,
      reason: "Baseline state", capabilityIds: [], dependsOnRequirementIds: [],
      subjectIds: [], componentIds,
    };
    const receipt = {
      requirementId: requirement.id, scenarioId, domain: requirement.domain,
      status: "SATISFIED" as const, evidenceIds: [evidenceId], knowledgeIds: [],
      capabilityIdsUsed: [], subjectIds: [], componentIds, reason: "Fixture witness",
    };
    const scenario: GameplayScenarioGraph["scenarios"][number] = {
      id: scenarioId, label: preset.kind, gameplayStage: preset.flowStage,
      purpose: "Restore baseline", sourceSubjectIds: [], componentIds,
      causalLinkIds: ["fixture:reset-link"], requiredKnowledgeIds: [requirement.id],
      playerCounts: [1], composedScenarioIds: [],
    };
    const link: GameplayScenarioGraph["causalLinks"][number] = {
      id: scenario.causalLinkIds[0]!, scenarioId, fromComponentId: componentIds[0]!,
      toComponentId: componentIds[1]!, purpose: "Restore baseline",
      evidenceIds: [evidenceId], subjectIds: [], componentIds,
      knowledgeRequirementIds: [requirement.id], impactPathComponentIds: [],
      impactPathEvidenceIds: [], dimensionEvidence: {}, intentEdgeKind: "resets",
      status: "PROVEN", reason: "Fixture source coverage, not gameplay proof",
    };
    const graph: GameplayScenarioGraph = {
      schemaVersion: 1, policy: "scenario-driven-causal-audit",
      scenarios: [scenario], components: componentIds.map(id => ({
        id, label: id, kind: "state", technicalRole: "source", gameplayPurpose: "Restore baseline",
        evidenceIds: [evidenceId], usedByScenarioIds: [scenarioId], orphan: false,
      })), causalLinks: [link], knowledgeRequirements: [requirement], knowledgeReceipts: [receipt],
      requiredInspectionGraph: { policy: "required-inspection-graph",
        nodes: [requirement], receipts: [receipt] },
    };
    const c8 = (candidate: GameplayScenarioGraph) => deriveMandatoryAuditProcedureReceipt({
      artifactId: result.artifactId, artifactFingerprint: result.fingerprint,
      archiveEntries: result.archiveEntries, discovery: result.gameplayDiscoveryClosure,
      world: result.gameplayWorld, intent: { ...result.gameplayIntent.model,
        evidence: [...result.gameplayIntent.model.evidence, {
          id: evidenceId, scope: "selected-artifact", origin: "source-code",
          locator: "behavior_packs/demo/functions/start.mcfunction:1", summary: "Fixture reset",
        }],
      }, semanticIr: result.semanticIrModel, boundaries: result.gameplayBoundaries,
      multiplayer: result.multiplayerStateValidation, hidden: {
        ...result.hiddenGameplayDefects,
        auditScenarioPreset: { ...result.hiddenGameplayDefects.auditScenarioPreset, scenarios: [preset] },
        scenarioAudit: { ...result.hiddenGameplayDefects.scenarioAudit, graph: candidate },
      },
    }).checkpoints.find(item => item.id === "C8")!;
    expect(c8(graph).status).toBe("CLOSED");
    expect(c8(graph).evidenceIds).toContain(evidenceId);
    for (const candidate of [
      { ...graph, causalLinks: [] },
      { ...graph, causalLinks: [{ ...link, status: "DETECTION_GAP" as const }] },
      { ...graph, scenarios: [{ ...scenario, requiredKnowledgeIds: [] }],
        causalLinks: [{ ...link, knowledgeRequirementIds: [] }], knowledgeRequirements: [], knowledgeReceipts: [] },
      { ...graph, knowledgeReceipts: [{ ...receipt, evidenceIds: [] }] },
      { ...graph, causalLinks: [{ ...link, scenarioId: "fixture:foreign" }] },
    ]) {
      const checkpoint = c8(candidate);
      expect(checkpoint.status).toBe("PARTIAL");
      expect(checkpoint.blocksPublication).toBe(true);
    }
    expect(c8({ ...graph, causalLinks: [{ ...link, status: "RUNTIME_BLOCKED" }] }).status)
      .toBe("CLOSED");

  });

  it("loads wrapped raw source delivery through the same world inspection without compiling it", async () => {
    const root = await mkdtemp(join(tmpdir(), "m-bedrock-raw-"));
    const tree = join(root, "tree");
    const raw = join(tree, "delivery");
    const world = join(raw, "world");
    const pack = join(raw, "packs/BP");
    await mkdir(world, { recursive: true });
    await createSyntheticWorldTree(world, false, true);
    // An empty authored NBT compound is not native gameplay evidence.
    await writeFile(join(world, "level.dat"), Buffer.from([8, 0, 0, 0, 4, 0, 0, 0, 10, 0, 0, 0]));
    await mkdir(join(raw, "packs"), { recursive: true });
    await rename(join(world, "behavior_packs/demo"), pack);
    await rmdir(join(world, "behavior_packs"));
    await writeFile(join(pack, "scripts/entry.ts"), "export function start() {}");
    await writeFile(join(pack, "scripts/entry.test.ts"), "throw new Error('developer fixture');");
    await writeFile(join(raw, "README.txt"), "source delivery");
    const archive = join(root, "fixture-raw.zip");
    await packageDirectoryDeterministically(tree, archive);
    const sha = await sha256File(archive);
    const result = await inspectArtifact(archive, {}, undefined, [], undefined, undefined, sha);
    expect(result.fingerprint).toBe(sha);
    expect(result.packs[0]?.root).toBe("behavior_packs/BP");
    expect(result.fileInventory.map(file => file.relativePath)).toEqual(expect.arrayContaining([
      "level.dat", "README.txt", "behavior_packs/BP/scripts/entry.ts",
      "behavior_packs/BP/scripts/entry.test.ts",
    ]));
    expect(result.scripts).toBe(3);
    expect(result.semanticIrModel.execution.regions.some(region =>
      region.source?.relativePath.endsWith("entry.test.ts"))).toBe(false);
    await mkdir(join(world, "behavior_packs"), { recursive: true });
    await writeFile(join(world, "behavior_packs/conflict.txt"), "ambiguous");
    const conflict = join(root, "conflict-raw.zip");
    await packageDirectoryDeterministically(tree, conflict);
    await expect(inspectArtifact(conflict)).rejects.toThrow(/Ambiguous raw world layout/);
  });

  it("normalizes named Raw World and Raw Pack deliveries, retaining unbound build source", async () => {
    const root = await mkdtemp(join(tmpdir(), "m-bedrock-named-raw-"));
    const tree = join(root, "tree");
    const world = join(tree, "Raw World");
    const rawPack = join(tree, "Raw Pack");
    await mkdir(world, { recursive: true });
    await createSyntheticWorldTree(world, false, true);
    await writeFile(join(world, "level.dat"), Buffer.from([8, 0, 0, 0, 4, 0, 0, 0, 10, 0, 0, 0]));
    await mkdir(join(rawPack, "packs"), { recursive: true });
    await rename(join(world, "behavior_packs/demo"), join(rawPack, "packs/BP"));
    await rmdir(join(world, "behavior_packs"));
    await mkdir(join(rawPack, "tests/scripts"), { recursive: true });
    await writeFile(join(rawPack, "tests/scripts/round-manager.js"), "throw new Error('developer fixture');");
    await writeFile(join(rawPack, "package.json"), '{"private":true}');
    await mkdir(join(rawPack, "packs/data"));
    await writeFile(join(rawPack, "packs/data/settings.json"), '{"unbound":true}');
    const archive = join(root, "named-raw.zip");
    await packageDirectoryDeterministically(tree, archive);
    const sha = await sha256File(archive);
    const result = await inspectArtifact(archive, {}, undefined, [], undefined, undefined, sha);
    expect(result.fingerprint).toBe(sha);
    expect(result.levelName).toBe("M-Bedrock-Dev Synthetic Fixture");
    expect(result.packs.map(pack => pack.root)).toEqual(["behavior_packs/BP"]);
    expect(result.scripts).toBe(2);
    const unbound = ["Raw Pack/tests/scripts/round-manager.js", "Raw Pack/package.json",
      "Raw Pack/packs/data/settings.json"];
    expect(result.fileInventory.map(file => file.relativePath)).toEqual(expect.arrayContaining([
      "level.dat", "behavior_packs/BP/scripts/round-manager.js", ...unbound,
    ]));
    expect(result.gameplayDiscoveryClosure.unsupportedRelevantSourcePaths).toEqual(expect.arrayContaining(unbound));
    expect(result.gameplayDiscoveryClosure.sourceFileAccountingComplete).toBe(true);
    expect(result.gameplayDiscoveryClosure.sourceCoverageComplete).toBe(false);
    expect(result.semanticIrModel.execution.regions.some(region =>
      unbound.includes(region.source?.relativePath ?? ""))).toBe(false);

    await mkdir(join(rawPack, "packs/other"));
    await writeFile(join(rawPack, "packs/other/manifest.json"), "{}");
    const unknown = join(root, "unknown-raw-pack.zip");
    await packageDirectoryDeterministically(tree, unknown);
    await expect(inspectArtifact(unknown)).rejects.toThrow(/Unsupported raw world layout/);
    await rm(join(rawPack, "packs/other"), { recursive: true });
    await mkdir(join(tree, "world"));
    await writeFile(join(tree, "world", "level.dat"), Buffer.from([0]));
    const mixed = join(root, "mixed-raw.zip");
    await packageDirectoryDeterministically(tree, mixed);
    await expect(inspectArtifact(mixed)).rejects.toThrow(/Ambiguous raw world layout/);
  });

  it("keeps a root-world Source tree out of gameplay while preserving its files", async () => {
    const root = await mkdtemp(join(tmpdir(), "m-bedrock-root-world-"));
    const tree = join(root, "tree");
    await mkdir(tree, { recursive: true });
    await createSyntheticWorldTree(tree, false, true);
    await writeFile(join(tree, "level.dat"), Buffer.from([8, 0, 0, 0, 4, 0, 0, 0, 10, 0, 0, 0]));
    await mkdir(join(tree, "Source/assets/world"), { recursive: true });
    await createSyntheticWorldTree(join(tree, "Source/assets/world"), false, true);
    await writeFile(join(tree, "Source/assets/world/level.dat"), Buffer.from([0]));
    const archive = join(root, "root-world.zip");
    await packageDirectoryDeterministically(tree, archive);
    const sha = await sha256File(archive);
    const result = await inspectArtifact(archive, {}, undefined, [], undefined, undefined, sha);
    expect(result.fingerprint).toBe(sha);
    expect(result.packs.map(pack => pack.root)).toEqual(["behavior_packs/demo"]);
    expect(result.scripts).toBe(2);
    const unbound = "Source/assets/world/behavior_packs/demo/scripts/round-manager.js";
    expect(result.fileInventory.map(file => file.relativePath)).toContain(unbound);
    expect(result.gameplayDiscoveryClosure.unsupportedRelevantSourcePaths).toContain(unbound);
    expect(result.gameplayDiscoveryClosure.sourceFileAccountingComplete).toBe(true);
    expect(result.gameplayDiscoveryClosure.sourceCoverageComplete).toBe(false);
    expect(result.semanticIrModel.execution.regions.some(region =>
      region.source?.relativePath.startsWith("Source/"))).toBe(false);
    await mkdir(join(tree, "world"));
    await writeFile(join(tree, "world", "level.dat"), Buffer.from([0]));
    const mixed = join(root, "ambiguous-root-world.zip");
    await packageDirectoryDeterministically(tree, mixed);
    await expect(inspectArtifact(mixed)).rejects.toThrow(/Ambiguous raw world layout/);
  });

  it("normalizes embedded-world deliveries without admitting unbound duplicate or divergent source", async () => {
    const root = await mkdtemp(join(tmpdir(), "m-bedrock-embedded-raw-"));
    const tree = join(root, "tree");
    const world = join(tree, "world");
    await mkdir(world, { recursive: true });
    await createSyntheticWorldTree(world, false, true);
    await writeFile(join(world, "level.dat"), Buffer.from([8, 0, 0, 0, 4, 0, 0, 0, 10, 0, 0, 0]));
    await writeFile(join(world, "world_behavior_packs.json"), JSON.stringify([
      { pack_id: "00000000-0000-0000-0000-000000000101", version: [1, 0, 0] },
    ]));
    for (const sibling of ["BP", "source/packs/BP", "source/behavior_packs/BP"]) {
      const pack = join(tree, sibling);
      await mkdir(join(pack, "scripts"), { recursive: true });
      await writeFile(join(pack, "manifest.json"), JSON.stringify({
        format_version: 2,
        header: {
          name: "Unbound", description: "Synthetic",
          uuid: sibling === "BP" ? "00000000-0000-0000-0000-000000000101" : "00000000-0000-0000-0000-000000000201",
          version: [1, 0, 0],
        },
        modules: [{ type: "data", uuid: "00000000-0000-0000-0000-000000000202", version: [1, 0, 0] }],
      }));
      await writeFile(join(pack, "scripts/round-manager.js"), "throw new Error('unbound');");
    }
    const archive = join(root, "fixture-embedded.zip");
    await packageDirectoryDeterministically(tree, archive);
    const sha = await sha256File(archive);
    const result = await inspectArtifact(archive, {}, undefined, [], undefined, undefined, sha);
    expect(result.fingerprint).toBe(sha);
    expect(result.levelName).toBe("M-Bedrock-Dev Synthetic Fixture");
    expect(result.packs.map(pack => [pack.root, pack.worldAttachment])).toEqual([
      ["behavior_packs/demo", "listed"],
    ]);
    expect(result.scripts).toBe(2);
    const unbound = ["BP", "source/packs/BP", "source/behavior_packs/BP"]
      .flatMap(pack => [pack + "/manifest.json", pack + "/scripts/round-manager.js"]);
    expect(result.fileInventory.map(file => file.relativePath)).toEqual(expect.arrayContaining([
      "level.dat", "behavior_packs/demo/scripts/round-manager.js", ...unbound,
    ]));
    expect(result.gameplayDiscoveryClosure.unsupportedRelevantSourcePaths).toEqual(expect.arrayContaining(unbound));
    expect(result.gameplayDiscoveryClosure.sourceCoverageComplete).toBe(false);
    expect(result.gameplayDiscoveryClosure.sourceFileAccountingComplete).toBe(true);
    expect(result.gameplayDiscoveryClosure.sourceInventoryBalanced).toBe(true);
    expect(result.semanticIrModel.execution.regions.some(region =>
      unbound.includes(region.source?.relativePath ?? ""))).toBe(false);

    // A sibling colliding with the selected world remains an input failure.
    await mkdir(join(world, "source"));
    await writeFile(join(world, "source", "collision.txt"), "collision");
    const conflict = join(root, "fixture-embedded-conflict.zip");
    await packageDirectoryDeterministically(tree, conflict);
    await expect(inspectArtifact(conflict)).rejects.toThrow(/Ambiguous raw world layout/);
  });

  it("reuses one hash-pinned source across separate inspection passes", async () => {
    const root = await mkdtemp(join(tmpdir(), "m-bedrock-audit-passes-"));
    const world = join(root, "world");
    const archive = join(root, "selected.mcworld");
    await mkdir(world, { recursive: true });
    // Cache-eligible fixture: the separate parse-failure case above keeps
    // the malformed structure, but this one must exercise source reuse.
    await createSyntheticWorldTree(world, false, true);
    await mkdir(join(world, "resource_packs/demo/texts"), { recursive: true });
    await writeFile(join(world, "resource_packs/demo/texts/en_US.lang"),
      "# locale fixture\nmap.stage1.guide=Enter arena\n");
    await packageDirectoryDeterministically(world, archive);
    const fingerprint = await sha256File(archive);
    // Distinct RIG demand is the reason production can require pass two.
    // An empty requested-domain list would exercise the same semantics
    // twice and miss stale graph, knowledge and report projections.
    const expandedTarget = {
      requiredKnowledgeDomains: [
        "economy-reward",
        "inventory-state",
        "temporal-ownership",
      ] as const,
    };

    const passes = await withPreparedArtifactInspection(
      archive,
      async (inspect) => {
        const initial = await inspect({});
        // Mutating a first-pass public result must never contaminate the
        // prepared native source snapshot used by the next RIG pass.
        const originalNativeScan = structuredClone(initial.worldDatabase.nativeScan);
        initial.worldDatabase.nativeScan!.chunkSignals.push({
          chunkX: 900, chunkZ: 900, dimensionId: 0, kinds: ["poisoned"],
        });
        // The source-only IR snapshot must also be isolated from callers.
        const originalIr = structuredClone(initial.semanticIrModel);
        const firstRegion = initial.semanticIrModel.execution.regions[0]!;
        const regionId = firstRegion.id;
        Object.assign(firstRegion, { id: "poisoned-region" });
        const expanded = await inspect(expandedTarget);
        Object.assign(firstRegion, { id: regionId });
        expect(expanded.semanticIrModel).toEqual(originalIr);
        expect(expanded.worldDatabase.nativeScan).toEqual(originalNativeScan);
        expect(initial.artifactId).toBe(expanded.artifactId);
        expect(initial.fingerprint).toBe(expanded.fingerprint);
        expect(initial.archiveEntries).toBe(expanded.archiveEntries);
        expect(initial.functions).toBe(expanded.functions);
        expect(initial.gameplayWorld.analysisDemand)
          .not.toContain("temporal-ownership");
        expect(expanded.gameplayWorld.analysisDemand)
          .toEqual(expect.arrayContaining([...expandedTarget.requiredKnowledgeDomains]));
        // Source meaning is independent of downstream demand expansion.
        expect(initial.gameplayIntent.model)
          .toEqual(expanded.gameplayIntent.model);
        expect(initial.gameplayDiscoveryClosure.sourceParseFailures).toBe(0);
        expect(expanded.gameplayDiscoveryClosure.sourceParseFailures).toBe(0);
        expect(initial.sourceIndexWork).toMatchObject({
          action: "PARSED",
          snapshotReusable: true,
          parseFailures: 0,
        });
        expect(expanded.sourceIndexWork).toMatchObject({
          action: "REUSED",
          snapshotReusable: true,
          parseFailures: 0,
        });
        // A reused source index must not report stale structure parsing.
        expect(initial.sourceIndexWork?.structureParseWork).toBeUndefined();
        expect(expanded.sourceIndexWork?.structureParseWork).toBeUndefined();
        for (const pass of [initial, expanded]) {
          expect(pass.inspectionTiming).toBeDefined();
          for (const key of [
            "archivePreparationElapsedMs",
            "workingCopyElapsedMs",
            "nativeWorldDbElapsedMs",
          ] as const) {
            expect(Number.isFinite(pass.inspectionTiming?.[key])).toBe(true);
            expect(pass.inspectionTiming?.[key]).toBeGreaterThanOrEqual(0);
          }
          expect(pass.sourceIndexWork?.elapsedMs).toBeGreaterThanOrEqual(0);
          expect(Number.isFinite(pass.sourceIndexWork?.elapsedMs)).toBe(true);
          expect(pass.sourceIndexWork?.indexedFiles)
            .toBe(pass.gameplayDiscoveryClosure.sourceIndexedFiles);
        }
        expect(expanded.fingerprint).toBe(fingerprint);
        return [initial, expanded];
      },
      fingerprint,
    );
    expect(passes).toHaveLength(2);
    // The modular JavaScript importer exercises cross-file AST analysis,
    // not only the mcfunction source-index clone. A resolved, source-owned
    // call must survive reuse without manufacturing player chronology.
    const resolvedHandoff = passes[1]?.semanticIrModel.execution.edges.find(
      edge => edge.kind === "synchronous-call" &&
        edge.resolution === "resolved" &&
        edge.targetLabel === "resolveRound"
    );
    expect(resolvedHandoff).toBeDefined();
    expect(resolvedHandoff?.to).toContain("round-helper.js");

    // The second pass must stay semantically equivalent to a standalone
    // inspection that does not share physical-inventory or LevelDB results.
    const fresh = await inspectArtifact(archive, expandedTarget);
    expect(fresh.sourceIndexWork?.action).toBe("PARSED");
    expect(passes[1]?.sourceIndexWork?.indexedFiles)
      .toBe(fresh.sourceIndexWork?.indexedFiles);
    expect(passes[1]?.fileInventory).toEqual(fresh.fileInventory);
    expect(passes[1]?.authoredWaveStages).toEqual(fresh.authoredWaveStages);
    expect(passes[1]?.authoredContentCollections)
      .toEqual(fresh.authoredContentCollections);
    expect(passes[1]?.scriptSourceMapNavigation)
      .toEqual(fresh.scriptSourceMapNavigation);
    expect(passes[1]?.gameplayIntent.model).toEqual(fresh.gameplayIntent.model);
    expect(passes[1]?.semanticIrModel).toEqual(fresh.semanticIrModel);
    expect(passes[1]?.gameplayDiscoveryClosure).toEqual(fresh.gameplayDiscoveryClosure);
    // Semantic and defect decisions must agree with a cold analysis of the
    // same artifact and exact expanded knowledge requirements. Comparing only
    // parser/Intent output would not detect stale analysis downstream.
    expect(passes[1]?.gameplayWorld).toEqual(fresh.gameplayWorld);
    expect(passes[1]?.hiddenGameplayDefects.scenarioAudit.graph)
      .toEqual(fresh.hiddenGameplayDefects.scenarioAudit.graph);
    expect(passes[1]?.hiddenGameplayDefects.scenarioAudit.defectResolution)
      .toEqual(fresh.hiddenGameplayDefects.scenarioAudit.defectResolution);
    expect(passes[1]?.mandatoryAuditProcedure)
      .toEqual(fresh.mandatoryAuditProcedure);
    expect(passes[1]?.diagnostics).toEqual(fresh.diagnostics);
    expect(passes[1]?.worldDatabase.nativeScan).toEqual(fresh.worldDatabase.nativeScan);
    expect(await sha256File(archive)).toBe(fingerprint);
  });

  it("retains source capability evidence after native arena refinement", async () => {
    const root = await mkdtemp(join(tmpdir(), "m-bedrock-world-source-"));
    const world = join(root, "world");
    const archive = join(root, "selected.mcworld");
    await mkdir(world, { recursive: true });
    await createSyntheticWorldTree(world, false);
    const scripts = join(world, "behavior_packs/demo/scripts");
    await mkdir(scripts, { recursive: true });
    await writeFile(join(scripts, "debug-tool.js"), [
      'import { world } from "@minecraft/server";',
      'world.afterEvents.itemUse.subscribe(event => {',
      '  event.source.sendMessage("debug coordinates");',
      '});',
    ].join("\n"));
    await packageDirectoryDeterministically(world, archive);
    const result = await inspectArtifact(archive);
    // A real authored interaction must produce a nonempty source assessment;
    // comparing two empty outputs would not catch a dropped input.
    expect(result.capabilityExposure.exposures.length).toBeGreaterThan(0);
    expect(result.gameplayWorld.capabilityExposure).toMatchObject({
      exposed: result.capabilityExposure.exposed,
      potentiallyExposed: result.capabilityExposure.potentiallyExposed,
      releaseBlocking: result.capabilityExposure.releaseBlocking,
      unresolved: result.capabilityExposure.unresolved,
    });
    expect(result.gameplayWorld.capabilityExposure.exposures.map(item => item.capabilityId))
      .toEqual(result.capabilityExposure.exposures.map(item => item.capabilityId));
  });

  it("produces byte-identical archives for identical trees", async () => {
    const root = await mkdtemp(join(tmpdir(), "m-bedrock-determinism-"));
    const tree = join(root, "tree");
    const first = join(root, "a.mcworld");
    const second = join(root, "b.mcworld");

    await mkdir(tree, { recursive: true });
    await createSyntheticWorldTree(tree);

    await packageDirectoryDeterministically(tree, first);
    await packageDirectoryDeterministically(tree, second);

    expect(await sha256File(first)).toBe(await sha256File(second));
  });
});
