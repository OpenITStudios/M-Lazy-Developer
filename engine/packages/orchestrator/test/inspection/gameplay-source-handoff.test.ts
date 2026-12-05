import { describe, expect, it } from "vitest";
import { sourceFlowCandidates, compileGameplayScenarioGraph } from "../../src/inspection/gameplay-scenario-compiler.js";
import { buildInspectionSemanticIr } from "../../src/diagnosis/semantic-ir-stage.js";
import { prepareImpactPathSearch, prepareScopedImpactPathSearch, provenImpactPathFrom } from "../../src/inspection/gameplay-impact-path.js";
import { parseScriptFile } from "../../../../analyzers/scripts/src/index.js";
import type { SemanticIr } from "../../../semantic-ir/src/index.js";
import type { GameplayIntentModel } from "../../../gameplay-intent/src/index.js";
import { reconcileSourceGuardedStateTransitions } from "../../../behavior-model/src/index.js";

const origin = { artifactId: "selected", relativePath: "scripts/start.ts" };
const target = { artifactId: "selected", relativePath: "scripts/round.ts" };
const other = { artifactId: "other", relativePath: "scripts/foreign.ts" };

function sample(overrideTarget = target): SemanticIr {
  return {
    schemaVersion: 1,
    execution: {
      regions: [
        { id: "entry", ownerId: "start", label: "start",
          kind: "script-module", source: origin },
        { id: "callback", ownerId: "round", label: "callback",
          kind: "script-callback", source: overrideTarget },
        { id: "unrelated", ownerId: "other", label: "other",
          kind: "script-callback", source: target },
      ],
      edges: [
        { id: "edge:deferred", from: "entry", to: "callback",
          kind: "deferred", targetLabel: "round-callback",
          resolution: "resolved", source: origin,
          scheduler: "runTimeout", guardEvidence: "unresolved" },
        { id: "edge:unknown", from: "entry",
          kind: "synchronous-call", targetLabel: "dynamic-target",
          resolution: "unresolved", source: origin },
      ],
      worldEffects: [{
        id: "effect:teleport", executionRegionId: "callback",
        kind: "teleport", mechanism: "script-api",
        targetLabel: "player", precision: "typed-method",
        source: overrideTarget,
      }],
    },
    state: {
      surfaces: [{ id: "state:round",
        ref: { kind: "dynamic-property", key: "round" } }],
      operations: [{
        id: "op:round-write", executionRegionId: "callback",
        surfaceId: "state:round", operation: "write", source: overrideTarget,
      }, {
        id: "op:unrelated", executionRegionId: "unrelated",
        surfaceId: "state:round", operation: "write", source: target,
      }],
      resourceActions: [{
        id: "release:join-pad", executionRegionId: "callback",
        surface: "tag", action: "release", key: "join-pad",
        precision: "exact", source: overrideTarget,
      }],
      authorityBindings: [],
    },
    temporal: { relations: [] },
  };
}

describe("cross-region source handoff tracing", () => {

  it("carries known modular/minified Boolean RHS syntax into canonical source-flow steps", () => {
    const selected = {
      artifactId: "selected",
      relativePath: "behavior_packs/demo/scripts/main.js",
    };
    const parsed = parseScriptFile("source-form", [
      "class TestReady {",
      "  setReady(member, ready) {",
      "    member.ready = ready && member.teamId !== undefined;",
      "  }",
      "  reset(member) { member.ready = false; }",
      "  minified(e,n) {",
      "    e.ready = !!n && this.loading.sweep(e,n);",
      "    n.ready = !1;",
      "  }",
      "}",
    ].join("\n"), selected);
    const ir = buildInspectionSemanticIr({
      parsedFunctions: [],
      parsedScripts: [{ parsed }],
    });
    const writes = ir.state.operations.filter(op =>
      op.operation === "write" &&
      op.authoredBooleanPropertyWrite !== undefined &&
      op.source.artifactId === selected.artifactId);
    expect(writes.map(op => op.authoredBooleanPropertyWrite?.form))
      .toContain("logical-expression");
    expect(writes.map(op => op.authoredBooleanPropertyWrite?.form))
      .toContain("literal-false");
    const steps = sourceFlowCandidates(ir).flatMap(flow => flow.sourceSteps);
    for (const write of writes) {
      const matches = steps.filter(step => step.id === write.id &&
        step.source.artifactId === selected.artifactId);
      expect(matches.length).toBeGreaterThan(0);
      expect(matches.every(step => step.authoredWriteValueSyntax ===
        "boolean:" + write.authoredBooleanPropertyWrite?.form)).toBe(true);
    }
    // The parser owns this syntax; a source-flow view does not prove
    // that either branch ran or the two receiver objects are identical.
  });


  it("reconstructs equivalent guarded transitions from nested and early-exit source styles", () => {
    const transitions = (body: string, name = "advance", key = "phase") => {
      const code = [
        'import { world } from "@minecraft/server";',
        "export function " + name + "() {",
        body.replaceAll("PHASE", key),
        "}",
      ].join("\n");
      const parsed = parseScriptFile(name, code, {
        artifactId: "selected", relativePath: "scripts/" + name + ".js",
      });
      return reconcileSourceGuardedStateTransitions(buildInspectionSemanticIr({
        parsedFunctions: [], parsedScripts: [{ parsed }],
      })).filter(item => item.toValue === "active");
    };
    const read = 'world.getDynamicProperty("PHASE")';
    const write = 'world.setDynamicProperty("PHASE", "active");';
    const expected = { fromValue: "ready", toValue: "active",
      status: "GUARDED_SOURCE_CANDIDATE" };
    expect(transitions('if (' + read + ' === "ready") { ' + write + ' }'))
      .toEqual([expect.objectContaining(expected)]);
    for (const body of [
      'if (' + read + ' === "ready") { ' + write + ' }',
      'if (' + read + ' !== "ready") return;\n' + write,
      'if ("ready" !== ' + read + ') { throw new Error("skip"); }\n' + write,
      'if (' + read + ' === "ready") {} else return;\n' + write,
    ]) {
      const result = transitions(body, "f_7", "state_key");
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject(expected);
      expect(result[0]?.provenance.evidenceCeiling).toBe("inferred");
    }
    // No exit, wrong surviving arm, unrelated comparison or additional
    // unresolved precedence cannot supply the necessary old-state guard.
    for (const body of [
      'if (' + read + ' !== "ready") {}\n' + write,
      'if (' + read + ' === "ready") return;\n' + write,
      'const matches = ' + read + ' === "ready";\n' + write,
      'if (' + read + ' !== "ready") return;\nif (Math.random() > 0.5) return;\n' + write,
      'if (world.getDynamicProperty("other") !== "ready") return;\n' + write,
    ]) expect(transitions(body)).toEqual([]);
    const guarded = 'if (' + read + ' !== "ready") return;\n';
    for (const mutation of [
      'world.setDynamicProperty("PHASE", "paused");',
      'world.setDynamicProperty("PHASE", void 0);',
      'world.clearDynamicProperties();',
      'world.setDynamicProperty(String(Math.random()), "paused");',
    ]) {
      for (const body of [
        guarded + mutation + "\n" + write,
        'if (' + read + ' === "ready") {\n' + mutation + "\n" + write + "\n}",
      ]) {
        const intervening = transitions(body);
        expect(intervening).toHaveLength(1);
        expect(intervening[0]?.status).toBe("UNRESOLVED");
        expect(intervening[0]?.interveningWriteOperationIds).toHaveLength(1);
        expect(intervening[0]?.provenance.evidenceIds)
          .toContain(intervening[0]?.interveningWriteOperationIds[0]);
      }
    }
    for (const body of [
      guarded + 'world.setDynamicProperty("other", "paused");\n' + write,
      guarded + write + '\nworld.clearDynamicProperties();',
    ]) expect(transitions(body)).toEqual([expect.objectContaining(expected)]);
  });

  it("links a resolved deferred edge to only its DIRECT callback state/teleport/cleanup", () => {
    const flows = sourceFlowCandidates(sample());
    const entry = flows.find(flow => flow.entryRegionId === "entry");
    expect(entry).toBeDefined();
    expect(entry?.sourceTraceStatus).toBe("SOURCE_ROOT_TRACE");
    const disconnected = flows.find(flow =>
      flow.entryRegionId === "unrelated");
    expect(disconnected?.sourceTraceStatus).toBe("DISCONNECTED_SOURCE_REGION");
    expect(disconnected?.sourceSteps.map(step => step.id)).toEqual([
      "op:unrelated",
    ]);
    expect(entry?.sourceHandoffs).toEqual([
      expect.objectContaining({
        edgeId: "edge:deferred",
        fromRegionId: "entry", toRegionId: "callback",
        kind: "deferred", scheduler: "runTimeout",
        generationGuard: "UNRESOLVED",
        directTargetStateWriteIds: ["op:round-write"],
        directTargetWorldEffectIds: ["effect:teleport"],
        directTargetReleaseIds: ["release:join-pad"],
        proof: "RESOLVED_SOURCE_EDGE_NOT_RUNTIME_EXECUTION",
      }),
    ]);
    expect(entry?.sourceHandoffs?.[0]?.directTargetStepIds)
      .not.toContain("op:unrelated");
    expect(entry?.sourceHandoffs?.some(item =>
      item.edgeId === "edge:unknown")).toBe(false);
  });

  it("keeps directly authored objective impact evidence without inventing runtime success", () => {
    const implementation = {
      id: "source:open", origin: "source-code" as const,
      scope: "selected-artifact" as const, locator: "scripts/mode.ts:8:2",
      summary: "Exact authored mechanism-to-outcome relation",
    };
    const outcomeSource = {
      id: "source:outcome", origin: "source-code" as const,
      scope: "selected-artifact" as const, locator: "scripts/mode.ts:10:2",
      summary: "Exact authored outcome site",
    };
    const approved = {
      id: "design:objective", origin: "game-design-spec" as const,
      scope: "selected-artifact" as const, designStatus: "approved" as const,
      locator: "design/approved.json#/player-objective",
      summary: "Approved selected-world player outcome",
    };
    const base = {
      schemaVersion: 1 as const, id: "intent:direct-impact",
      artifactId: "selected",
      evidence: [implementation, outcomeSource, approved],
      nodes: [{
        id: "mechanic:action", kind: "mechanic" as const,
        label: "Unknown action", status: "authored" as const,
        evidenceIds: ["source:open"],
      }, {
        id: "outcome:result", kind: "outcome" as const,
        label: "Open objective", status: "authored" as const,
        evidenceIds: ["source:outcome", "design:objective"],
        description: "Open the selected-world objective",
      }],
      edges: [{
        id: "relation:direct", kind: "produces" as const,
        from: "mechanic:action", to: "outcome:result",
        status: "authored" as const, evidenceIds: ["source:open"],
      }],
      invariants: [], unknowns: [],
    };
    const world = {
      arenas: { detected: false, cleanup: { resourceLedger: { resources: 0 } } },
      chunks: { tickingAreaAcquires: 0, tickingAreaReadinessStates: 0,
        capacityUncheckedLeases: 0 },
      entities: { definitions: 0 },
      combat: { hurtHandlers: 0, deathHandlers: 0, damageApplications: 0 },
      inventory: { regions: 0, grantRegions: 0 },
      structures: { loads: 0, runtimeLogicLoads: 0 },
      economy: { sourceKinds: [] },
      worldRules: { writes: 0, manualEntitySpawnPaths: 0 },
      playerCapabilities: { gamemodeWrites: 0, abilityWrites: 0,
        commandPermissionWrites: 0, privilegedGuardReferences: 0,
        protectionDefinitions: 0 },
      capabilityExposure: { exposed: 0, potentiallyExposed: 0, unresolved: 0 },
      clientReconciliation: { predictedMutationCancellations: 0 },
      spatial: { resolvedScriptEffects: 0, structurePlacements: 0,
        authority: { configured: false } },
    } as unknown as import("../../src/inspection/gameplay-world-model.js").GameplayWorldModel;
    const compile = (intent: GameplayIntentModel) =>
      compileGameplayScenarioGraph({
        intent,
        world,
        preset: { scenarios: [] } as unknown as
          import("../../../diagnostic-reasoning/src/index.js").GameplayAuditScenarioPreset,
      });
    const directLink = (intent: GameplayIntentModel) =>
      compile(intent).causalLinks.find(item =>
        item.scenarioId === "scenario:mechanic:action" &&
        item.fromComponentId === "mechanic:action" &&
        item.toComponentId === "outcome:result");
    const link = directLink(base);
    expect(link?.status).toBe("PROVEN");
    expect(link?.impactPathComponentIds).toEqual([
      "mechanic:action", "outcome:result",
    ]);
    expect(link?.impactPathEvidenceIds).toEqual([
      "design:objective", "source:open",
    ]);
    // No independent approved design, or no current implementation site:
    // neither a name nor a design assertion alone grants impact proof.
    const draft = directLink({ ...base, evidence: [
      implementation, outcomeSource, { ...approved, designStatus: "draft" as const },
    ] });
    expect(draft?.impactPathComponentIds).toEqual([]);
    const external = directLink({ ...base, evidence: [
      { ...implementation, scope: "external-reference" as const },
      outcomeSource, approved,
    ] });
    expect(external?.impactPathComponentIds).toEqual([]);
    const designOnly = directLink({ ...base, edges: [{
      ...base.edges[0]!, evidenceIds: ["design:objective"],
    }] });
    expect(designOnly?.impactPathComponentIds).toEqual([]);
    const sameSiteDesign = directLink({ ...base, evidence: [
      implementation, outcomeSource, {
        ...approved, locator: implementation.locator,
      },
    ] });
    expect(sameSiteDesign?.impactPathComponentIds).toEqual([]);
    const structuralOnly = directLink({ ...base, edges: [{
      ...base.edges[0]!, kind: "owns",
    }] });
    expect(structuralOnly?.impactPathComponentIds).toEqual([]);
    const inferredOnly = directLink({ ...base, edges: [{
      ...base.edges[0]!, status: "inferred",
    }] });
    expect(inferredOnly?.impactPathComponentIds).toEqual([]);
  });

  it("keeps direct source helper calls in Intent but outside gameplay causal proof", () => {
    const source = { artifactId: "selected", relativePath: "scripts/game.ts" };
    const callId = "exec-edge:exact-helper-call";
    const relationId = "intent-evidence:relation:requires:caller:helper";
    const implementationId = "source:grounded-behavior";
    const evidence = [
      { id: callId, origin: "source-code", scope: "selected-artifact",
        locator: "scripts/game.ts:8:3", summary: "Exact Semantic IR call edge from parsed source location; gameplay dependency remains inferred." },
      { id: relationId, origin: "source-code", scope: "selected-artifact",
        locator: "scripts/game.ts:8:3",
        summary: "A semantically classified source region directly calls another classified gameplay region." },
      { id: implementationId, origin: "source-code", scope: "selected-artifact",
        locator: "scripts/game.ts:11:3", summary: "Independent authored gameplay effect" },
    ] as const;
    const nodes = [
      { id: "mechanic:caller", kind: "mechanic", label: "Caller",
        status: "authored", evidenceIds: [implementationId] },
      { id: "mechanic:helper", kind: "mechanic", label: "Helper",
        status: "authored", evidenceIds: [implementationId] },
    ] as const;
    const helper = {
      id: "intent-edge:requires:caller:helper", kind: "requires",
      from: "mechanic:caller", to: "mechanic:helper",
      status: "inferred", evidenceIds: [callId, relationId],
    } as const;
    const gameplay = {
      id: "intent-edge:requires:independent", kind: "requires",
      from: "mechanic:helper", to: "mechanic:caller",
      status: "authored", evidenceIds: [implementationId],
    } as const;
    const intent: GameplayIntentModel = {
      schemaVersion: 1, id: "intent:helper-not-causality",
      artifactId: "selected", evidence: [...evidence],
      nodes: [...nodes], edges: [helper, gameplay],
      invariants: [], unknowns: [],
    };
    const baseIr = sample();
    const semanticIr: SemanticIr = {
      ...baseIr, execution: { ...baseIr.execution, edges: [
        ...baseIr.execution.edges, { id: callId, from: "entry",
          to: "callback", kind: "synchronous-call", targetLabel: "helper",
          resolution: "resolved", source },
      ] },
    };
    const world = {
      arenas: { detected: false, cleanup: { resourceLedger: { resources: 0 } } },
      chunks: { tickingAreaAcquires: 0, tickingAreaReadinessStates: 0,
        capacityUncheckedLeases: 0 },
      entities: { definitions: 0 },
      combat: { hurtHandlers: 0, deathHandlers: 0, damageApplications: 0 },
      inventory: { regions: 0, grantRegions: 0 },
      structures: { loads: 0, runtimeLogicLoads: 0 },
      economy: { sourceKinds: [] },
      worldRules: { writes: 0, manualEntitySpawnPaths: 0 },
      playerCapabilities: { gamemodeWrites: 0, abilityWrites: 0,
        commandPermissionWrites: 0, privilegedGuardReferences: 0,
        protectionDefinitions: 0 },
      capabilityExposure: { exposed: 0, potentiallyExposed: 0, unresolved: 0 },
      clientReconciliation: { predictedMutationCancellations: 0 },
      analysisExecution: { executedCapabilityIds: [] },
      spatial: { resolvedScriptEffects: 0, structurePlacements: 0,
        authority: { configured: false } },
    } as unknown as import("../../src/inspection/gameplay-world-model.js").GameplayWorldModel;
    const compile = (model: GameplayIntentModel, ir?: SemanticIr) =>
      compileGameplayScenarioGraph({ intent: model, world,
        ...(ir === undefined ? {} : { semanticIr: ir }),
        preset: { scenarios: [] } as unknown as
          import("../../../diagnostic-reasoning/src/index.js").GameplayAuditScenarioPreset });
    const output = compile(intent, semanticIr);
    expect(intent.edges).toHaveLength(2); // Original technical source still exists.
    expect(output.causalLinks.some(link => link.intentEdgeKind === "requires" &&
      link.fromComponentId === "mechanic:caller" &&
      link.toComponentId === "mechanic:helper")).toBe(false);
    expect(output.causalLinks.some(link => link.intentEdgeKind === "requires" &&
      link.fromComponentId === "mechanic:helper" &&
      link.toComponentId === "mechanic:caller")).toBe(true);
    // The published scenario bindings are derived from the emitted graph,
    // not the initial Intent-edge inventory. Preserve exact Knowledge row
    // order and omit source-call-only links from every scenario.
    for (const scenario of output.scenarios) {
      expect(scenario.causalLinkIds).toEqual(output.causalLinks
        .filter(link => link.scenarioId === scenario.id).map(link => link.id).sort());
      expect(scenario.requiredKnowledgeIds).toEqual(output.knowledgeRequirements
        .filter(item => item.scenarioId === scenario.id).map(item => item.id));
      expect(scenario.requiredKnowledgeIds).toContain("knowledge:" + scenario.id + ":state-flow");
      expect(scenario.causalLinkIds).not.toContain("edge:" + scenario.id + ":" + helper.id);
    }
    // Local edge indexing must preserve full-scan membership, source order
    // and duplicates (ambiguity is handled by the downstream graph gate).
    const repeated = { ...intent, edges: [helper, gameplay, { ...gameplay }] };
    const indexed = compile(repeated);
    for (const scenario of indexed.scenarios) {
      const expected = repeated.edges.filter(edge =>
        edge.id !== helper.id &&
        scenario.componentIds.includes(edge.from) &&
        scenario.componentIds.includes(edge.to) &&
        indexed.components.some(item => item.id === edge.from) &&
        indexed.components.some(item => item.id === edge.to))
        .map(edge => "edge:" + scenario.id + ":" + edge.id);
      expect(indexed.causalLinks.filter(link =>
        link.scenarioId === scenario.id && link.intentEdgeKind !== undefined)
        .map(link => link.id)).toEqual(expected);
    }
    // Recompiled world-only runs reuse the same exact Intent proof receipts.
    expect(compile(intent).causalLinks.some(link =>
      link.fromComponentId === "mechanic:caller" &&
      link.toComponentId === "mechanic:helper")).toBe(false);
    // Missing or downgraded call evidence must NOT suppress any causal review.
    expect(compile({ ...intent, evidence: evidence.map(item =>
      item.id === callId ? { ...item, scope: "external-reference" as const } : item) },
      semanticIr).causalLinks.some(link =>
        link.fromComponentId === "mechanic:caller" &&
        link.toComponentId === "mechanic:helper")).toBe(true);
    // A deliberately authored dependency cannot be silently downgraded.
    expect(compile({ ...intent, edges: [{ ...helper,
      status: "authored" as const }, gameplay] }, semanticIr).causalLinks.some(link =>
        link.fromComponentId === "mechanic:caller" &&
        link.toComponentId === "mechanic:helper")).toBe(true);
    // Missing artifact identity also denies the optimization.
    const { artifactId: _selectedId, ...unboundIntent } = intent;
    expect(compile(unboundIntent, semanticIr).causalLinks.some(link =>
      link.fromComponentId === "mechanic:caller" &&
      link.toComponentId === "mechanic:helper")).toBe(true);
    // Extra gameplay evidence means this is no longer a call-only dependency.
    expect(compile({ ...intent, edges: [{ ...helper,
      evidenceIds: [...helper.evidenceIds, implementationId] }, gameplay] },
      semanticIr).causalLinks.some(link =>
        link.fromComponentId === "mechanic:caller" &&
        link.toComponentId === "mechanic:helper")).toBe(true);
  });

  it("requires selected-source causal edges and approved terminal authority across every multi-step path", () => {
    const selected = "selected";
    const source = (id: string, locator: string) => ({
      id, origin: "source-code" as const,
      scope: "selected-artifact" as const, locator,
      summary: "Exact authored source site",
    });
    const design = {
      id: "design:approved", origin: "game-design-spec" as const,
      scope: "selected-artifact" as const,
      designStatus: "approved" as const,
      locator: "design/game.json#/objective", summary: "Approved outcome",
    };
    const base: import("../../../gameplay-intent/src/index.js").GameplayIntentModel = {
      schemaVersion: 1, id: "intent:chain", artifactId: selected,
      evidence: [
        source("source:start", "scripts/game.ts:5:1"),
        source("source:finish", "scripts/game.ts:11:1"),
        source("source:alternate", "scripts/game.ts:9:1"),
        design,
      ],
      nodes: [{
        id: "mechanic:trigger", kind: "mechanic", label: "Trigger",
        status: "authored", evidenceIds: ["source:start"],
      }, {
        id: "state:armed", kind: "state", label: "Armed",
        status: "authored", evidenceIds: ["source:start"],
      }, {
        id: "outcome:aaa", kind: "outcome", label: "Unapproved response",
        status: "authored", evidenceIds: ["source:alternate"],
      }, {
        id: "outcome:result", kind: "outcome", label: "Approved result",
        status: "authored", evidenceIds: ["source:finish", design.id],
      }],
      edges: [{
        id: "relation:trigger-state", from: "mechanic:trigger",
        to: "state:armed", kind: "produces", status: "authored",
        evidenceIds: ["source:start"],
      }, {
        id: "relation:state-unapproved", from: "state:armed",
        to: "outcome:aaa", kind: "produces", status: "authored",
        evidenceIds: ["source:alternate"],
      }, {
        id: "relation:state-result", from: "state:armed",
        to: "outcome:result", kind: "produces", status: "authored",
        evidenceIds: ["source:finish"],
      }],
      invariants: [], unknowns: [],
    };
    const world = {
      arenas: { detected: false, cleanup: { resourceLedger: { resources: 0 } } },
      chunks: { tickingAreaAcquires: 0, tickingAreaReadinessStates: 0,
        capacityUncheckedLeases: 0 },
      entities: { definitions: 0 },
      combat: { hurtHandlers: 0, deathHandlers: 0, damageApplications: 0 },
      inventory: { regions: 0, grantRegions: 0 },
      structures: { loads: 0, runtimeLogicLoads: 0 },
      economy: { sourceKinds: [] },
      worldRules: { writes: 0, manualEntitySpawnPaths: 0 },
      playerCapabilities: { gamemodeWrites: 0, abilityWrites: 0,
        commandPermissionWrites: 0, privilegedGuardReferences: 0,
        protectionDefinitions: 0 },
      capabilityExposure: { exposed: 0, potentiallyExposed: 0, unresolved: 0 },
      clientReconciliation: { predictedMutationCancellations: 0 },
      spatial: { resolvedScriptEffects: 0, structurePlacements: 0,
        authority: { configured: false } },
    } as unknown as import("../../src/inspection/gameplay-world-model.js").GameplayWorldModel;
    const compile = (intent: import("../../../gameplay-intent/src/index.js").GameplayIntentModel) =>
      compileGameplayScenarioGraph({
        intent, world,
        preset: { scenarios: [] } as unknown as
          import("../../../diagnostic-reasoning/src/index.js").GameplayAuditScenarioPreset,
      });
    const firstLink = (intent: import("../../../gameplay-intent/src/index.js").GameplayIntentModel) =>
      compile(intent).causalLinks.find(link =>
        link.scenarioId === "scenario:mechanic:trigger" &&
        link.fromComponentId === "mechanic:trigger" &&
        link.toComponentId === "state:armed");
    const grounded = firstLink(base);
    expect(grounded?.impactPathComponentIds).toEqual([
      "mechanic:trigger", "state:armed", "outcome:result",
    ]);
    expect(grounded?.impactPathEvidenceIds).toEqual([
      "design:approved", "source:finish", "source:start",
    ]);

    // The alphabetically first terminal is not an independent rule.
    // A later valid branch must remain discoverable without borrowing it.
    const noApproval = firstLink({ ...base, evidence: [
      ...base.evidence.filter(item => item.id !== design.id),
    ] });
    expect(noApproval?.impactPathComponentIds).toEqual([]);
    const designOnlyHop = firstLink({ ...base, edges: base.edges.map(edge =>
      edge.id === "relation:state-result"
        ? { ...edge, evidenceIds: [design.id] } : edge),
    });
    expect(designOnlyHop?.impactPathComponentIds).toEqual([]);
    const inferredFirstHop = firstLink({ ...base, edges: base.edges.map(edge =>
      edge.id === "relation:trigger-state"
        ? { ...edge, status: "inferred" as const } : edge),
    });
    expect(inferredFirstHop?.impactPathComponentIds).toEqual([]);
    const structuralFirstHop = firstLink({ ...base, edges: base.edges.map(edge =>
      edge.id === "relation:trigger-state"
        ? { ...edge, kind: "owns" as const } : edge),
    });
    expect(structuralFirstHop?.impactPathComponentIds).toEqual([]);

    // Prepare once, query distinct links, and preserve the standalone result.
    const prepare = (intent: GameplayIntentModel, allowed = new Set(intent.nodes.map(node => node.id))) => {
      const selected = new Set(intent.evidence.map(item => item.id));
      const implementation = new Set(intent.evidence.filter(item =>
        item.origin === "source-code" || item.origin === "command").map(item => item.id));
      const byId = new Map(intent.evidence.map(item => [item.id, item]));
      return { find: prepareScopedImpactPathSearch(allowed, intent, selected, implementation, byId),
        selected, implementation, byId, allowed };
    };
    const prepared = prepare(base);
    const first = base.edges[0]!;
    // One preparation per Intent, independent scenario scopes in either order.
    const allScopes = prepareImpactPathSearch(
      base, prepared.selected, prepared.implementation, prepared.byId);
    const narrow = new Set(["mechanic:trigger", "state:armed"]);
    const withoutOrigin = new Set(["state:armed", "outcome:result"]);
    const reversed = new Set([...prepared.allowed].reverse());
    for (const allowed of [narrow, reversed, withoutOrigin, prepared.allowed]) {
      const scoped = allScopes(allowed);
      const standalone = prepare(base, allowed).find;
      expect(scoped(first.to, first)).toEqual(standalone(first.to, first));
      expect(scoped("state:armed")).toEqual(standalone("state:armed"));
    }
    expect(allScopes(narrow)(first.to, first).impactPathComponentIds).toEqual([]);
    expect(allScopes(withoutOrigin)(first.to, first).impactPathComponentIds).toEqual([]);
    expect(allScopes(withoutOrigin)("state:armed").impactPathComponentIds)
      .toEqual(["state:armed", "outcome:result"]);
    expect(allScopes(prepared.allowed)(first.to, first).impactPathComponentIds)
      .toEqual(["mechanic:trigger", "state:armed", "outcome:result"]);
    expect(prepared.find(first.to, first)).toEqual(provenImpactPathFrom(
      first.to, prepared.allowed, base, prepared.selected, first, prepared.implementation, prepared.byId));
    expect(prepared.find(first.to, first).impactPathComponentIds).toEqual([
      "mechanic:trigger", "state:armed", "outcome:result",
    ]);
    expect(prepared.find("outcome:aaa").impactPathComponentIds).toEqual([]);
    expect(prepared.find("state:armed").impactPathComponentIds).toEqual([
      "state:armed", "outcome:result",
    ]);
    expect(prepared.find(first.to, { ...first, evidenceIds: ["source:alternate"] }).impactPathComponentIds)
      .toEqual([]);
    expect(prepare(base, new Set(["mechanic:trigger", "state:armed"]))
      .find(first.to, first).impactPathComponentIds).toEqual([]);

    // An authored relation cannot promote a declaration-only node into a
    // scenario component or a source-to-goal path. Preserve the candidate in
    // Intent; independently grounded alternate routes must still be usable.
    const hypothetical: GameplayIntentModel = { ...base, nodes: base.nodes.map(node =>
      node.id === "state:armed" ? { ...node, status: "hypothesis" } : node) };
    const scoped = compile(hypothetical);
    const trigger = scoped.scenarios.find(item => item.id === "scenario:mechanic:trigger");
    expect(trigger?.componentIds).toEqual(["mechanic:trigger"]);
    expect(trigger?.causalLinkIds).toEqual([]);
    expect(scoped.components.some(item => item.id === "state:armed")).toBe(false);
    expect(scoped.scenarios.every(item =>
      item.componentIds.every(id => scoped.components.some(component => component.id === id)) &&
      item.causalLinkIds.every(id => scoped.causalLinks.some(link => link.id === id))))
      .toBe(true);
    expect(scoped.knowledgeRequirements.every(item =>
      !item.componentIds.includes("state:armed"))).toBe(true);
    expect(prepare(hypothetical).find(first.to, first).impactPathComponentIds).toEqual([]);
    expect(prepare(hypothetical).find("mechanic:trigger").impactPathEvidenceIds).toEqual([]);
    expect(hypothetical.nodes.find(node => node.id === "state:armed")?.status).toBe("hypothesis");

    const directEdge: GameplayIntentModel["edges"][number] = {
      ...first, id: "relation:trigger-result", to: "outcome:result",
      evidenceIds: ["source:finish"],
    };
    const alternative = { ...hypothetical, edges: [...hypothetical.edges, directEdge] };
    const alternativeGraph = compile(alternative);
    expect(alternativeGraph.causalLinks.find(link =>
      link.scenarioId === "scenario:mechanic:trigger" &&
      link.toComponentId === "outcome:result")?.impactPathComponentIds)
      .toEqual(["mechanic:trigger", "outcome:result"]);
    expect(prepare(alternative).find("mechanic:trigger").impactPathComponentIds)
      .toEqual(["mechanic:trigger", "outcome:result"]);
    const inferred: GameplayIntentModel = { ...base, nodes: base.nodes.map(node =>
      node.id === "state:armed" ? { ...node, status: "inferred" } : node) };
    expect(firstLink(inferred)?.impactPathComponentIds)
      .toEqual(["mechanic:trigger", "state:armed", "outcome:result"]);

    // Duplicate intermediate nodes, edges and evidence cannot supply
    // a source-to-goal witness even if one row looks valid.
    for (const ambiguous of [
      { ...base, nodes: [...base.nodes, { ...base.nodes[1]! }] },
      { ...base, edges: [...base.edges, { ...base.edges[2]! }] },
      { ...base, evidence: [...base.evidence, { ...base.evidence[1]! }] },
      { ...base, evidence: [...base.evidence, { ...design, scope: "external-reference" as const }] },
    ]) {
      expect(prepare(ambiguous).find(first.to, first).impactPathComponentIds).toEqual([]);
      expect(firstLink(ambiguous)?.impactPathComponentIds).toEqual([]);
    }
    expect(prepared.find(first.to, first).impactPathComponentIds).toEqual([
      "mechanic:trigger", "state:armed", "outcome:result",
    ]);
  });

  it("binds runtime links only to placed domains and in-scenario anchors", () => {
    const intent: GameplayIntentModel = {
      schemaVersion: 1, id: "intent:runtime-scope", artifactId: "selected",
      evidence: [
        { id: "source:ready", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/ready.ts:1", summary: "Selected lifecycle" },
        { id: "source:foreign", origin: "source-code", scope: "selected-artifact",
          locator: "scripts/other.ts:1", summary: "Separate state" },
      ],
      nodes: [
        { id: "state:foreign", kind: "state", status: "authored",
          label: "Other state", evidenceIds: ["source:foreign"] },
        { id: "lifecycle:ready", kind: "lifecycle", status: "authored",
          label: "Ready", evidenceIds: ["source:ready"] },
        { id: "actor:helper", kind: "actor", status: "authored",
          label: "Helper", evidenceIds: ["source:ready"] },
        { id: "spatial-region:room", kind: "spatial-region", status: "authored",
          label: "Room", evidenceIds: ["source:ready"] },
      ],
      edges: [
        { id: "edge:actor", from: "lifecycle:ready", to: "actor:helper",
          kind: "owns", status: "authored", evidenceIds: ["source:ready"] },
        { id: "edge:room", from: "lifecycle:ready", to: "spatial-region:room",
          kind: "owns", status: "authored", evidenceIds: ["source:ready"] },
      ],
      invariants: [], unknowns: [],
    };
    const world = {
      arenas: { detected: false, cleanup: { resourceLedger: { resources: 0 } } },
      chunks: { tickingAreaAcquires: 0, tickingAreaReadinessStates: 0,
        capacityUncheckedLeases: 1, readinessProbes: 0, entityResidencyObservability: "absent" },
      entities: { definitions: 0 },
      combat: { hurtHandlers: 0, deathHandlers: 0, damageApplications: 0 },
      inventory: { regions: 0, grantRegions: 0, dropRegions: 0 },
      structures: { definitions: 0, loads: 0, runtimeLogicLoads: 0 },
      economy: { sourceKinds: [] },
      worldRules: { writes: 1, manualEntitySpawnPaths: 0, conflicts: 1 },
      playerCapabilities: { gamemodeWrites: 0, abilityWrites: 0,
        commandPermissionWrites: 0, privilegedGuardReferences: 0,
        protectionDefinitions: 0 },
      capabilityExposure: { exposed: 0, potentiallyExposed: 0, unresolved: 0 },
      clientReconciliation: { predictedMutationCancellations: 0 },
      spatial: { resolvedScriptEffects: 0, structurePlacements: 0,
        authority: { configured: false } },
      platformKnowledge: { profileResolved: true, claims: [] },
      analysisExecution: { executedCapabilityIds: [] },
    } as unknown as import("../../src/inspection/gameplay-world-model.js").GameplayWorldModel;
    type Preset = import("../../../diagnostic-reasoning/src/index.js").GameplayAuditScenarioPreset;
    const simulation = { id: "simulation", kind: "simulation-distance",
      flowStage: "ACTIVE_GAMEPLAY", proofMode: "static-first",
      reason: "Simulation ownership", questions: [] } as const;
    const rules = { id: "rules", kind: "world-rule-authority", flowStage: "SETUP",
      proofMode: "static-first", reason: "World rules", questions: [] } as const;
    const compile = (scenarios: Preset["scenarios"]) => compileGameplayScenarioGraph({
      intent, world, preset: { schemaVersion: 1, policy: "selected-map-scenario-audit", scenarios },
    });
    const output = compile([simulation, rules]);
    const runtimeLinks = output.causalLinks.filter(link => link.fromComponentId.startsWith("runtime:"));
    expect(runtimeLinks.map(link => [link.scenarioId, link.fromComponentId, link.toComponentId]).sort())
      .toEqual([
        ["preset:rules", "runtime:world-rules", "lifecycle:ready"],
        ["preset:simulation", "runtime:chunks", "lifecycle:ready"],
      ]);
    // The globally preferred state is not part of the simulation scenario.
    const simulationLink = runtimeLinks.find(link => link.scenarioId === "preset:simulation");
    expect(simulationLink?.subjectIds).toEqual(["lifecycle:ready"]);
    expect(runtimeLinks.every(link => {
      const owner = output.scenarios.find(item => item.id === link.scenarioId);
      return owner !== undefined && owner.componentIds.includes(link.fromComponentId) &&
        owner.componentIds.includes(link.toComponentId) &&
        link.componentIds.every(id => owner.componentIds.includes(id));
    })).toBe(true);
    // A source scenario can demand the same Knowledge without gaining a
    // map-wide runtime link; retain the original demand and the orphan lead.
    expect(output.knowledgeRequirements.some(item => item.scenarioId === "scenario:lifecycle:ready" &&
      item.domain === "chunk-simulation")).toBe(true);
    expect(output.knowledgeRequirements.some(item => item.scenarioId === "scenario:lifecycle:ready" &&
      item.domain === "platform-constraints")).toBe(true);
    expect(output.components.find(item => item.id === "runtime:world-rules")?.usedByScenarioIds)
      .toEqual(["preset:rules"]);
    const withoutRules = compile([simulation]);
    expect(withoutRules.components.find(item => item.id === "runtime:world-rules"))
      .toMatchObject({ orphan: true, usedByScenarioIds: [] });
    expect(withoutRules.causalLinks.some(link => link.fromComponentId === "runtime:world-rules")).toBe(false);
  });

  it("keeps an orphan state mutation as source evidence without supporting a mechanic or journey", () => {
    const ir = sample();
    const intent = {
      schemaVersion: 1,
      id: "intent:orphan",
      artifactId: "selected",
      evidence: [{
        id: "op:unrelated", origin: "source-code",
        locator: "scripts/round.ts:1", scope: "selected-artifact",
        summary: "Authored state write in an uncalled script callback",
      }],
      nodes: [{
        id: "mechanic:uncalled", kind: "mechanic",
        label: "Uncalled party cleanup", status: "authored",
        description: "Resets all teams to continue gameplay.",
        evidenceIds: ["op:unrelated"],
      }],
      edges: [], invariants: [], unknowns: [],
    } as import("../../../gameplay-intent/src/index.js").GameplayIntentModel;
    const world = {
      arenas: { detected: false, cleanup: { resourceLedger: { resources: 0 } } },
      chunks: { tickingAreaAcquires: 0, tickingAreaReadinessStates: 0,
        capacityUncheckedLeases: 0 },
      entities: { definitions: 0 },
      combat: { hurtHandlers: 0, deathHandlers: 0, damageApplications: 0 },
      inventory: { regions: 0, grantRegions: 0 },
      structures: { loads: 0, runtimeLogicLoads: 0 },
      economy: { sourceKinds: [] },
      worldRules: { writes: 0, manualEntitySpawnPaths: 0 },
      playerCapabilities: { gamemodeWrites: 0, abilityWrites: 0,
        commandPermissionWrites: 0, privilegedGuardReferences: 0,
        protectionDefinitions: 0 },
      capabilityExposure: { exposed: 0, potentiallyExposed: 0, unresolved: 0 },
      clientReconciliation: { predictedMutationCancellations: 0 },
      spatial: { resolvedScriptEffects: 0, structurePlacements: 0,
        authority: { configured: false } },
    } as unknown as import("../../src/inspection/gameplay-world-model.js").GameplayWorldModel;
    const graph = compileGameplayScenarioGraph({
      intent, world,
      preset: { scenarios: [] } as unknown as
        import("../../../diagnostic-reasoning/src/index.js").GameplayAuditScenarioPreset,
      semanticIr: ir,
    });
    const mechanic = graph.mechanicReconstructions?.find(item =>
      item.featureId === "mechanic:uncalled");
    expect(graph.scenarios.find(item =>
      item.sourceSubjectIds.includes("mechanic:uncalled"))?.purpose)
      .toContain("Gameplay purpose UNKNOWN");
    expect(graph.components.find(item =>
      item.id === "mechanic:uncalled")?.gameplayPurpose)
      .toContain("Gameplay purpose UNKNOWN");
    expect(mechanic?.exactSourceFlowIds).toEqual([]);
    expect(mechanic?.disconnectedSourceFlowIds).toEqual([
      "source-flow:unrelated",
    ]);
    expect(mechanic?.exactSourceStepIds).toContain("op:unrelated");
    expect(mechanic?.sourceActivationCandidates).toEqual([]);
    expect(mechanic?.unresolvedDimensions).toContain("NO_EXACT_IR_LINK");
    expect(graph.sourceFlowCandidates?.find(flow =>
      flow.entryRegionId === "unrelated")?.runtimeStatus).toBe("NOT_OBSERVED");
  });

  it("abstains on cross-artifact and unresolvable source joins", () => {
    const cross = sourceFlowCandidates(sample(other))
      .find(flow => flow.entryRegionId === "entry");
    expect(cross?.sourceHandoffs ?? []).toHaveLength(0);
    const unresolvedOnly = sample();
    unresolvedOnly.execution.edges = unresolvedOnly.execution.edges
      .filter(edge => edge.resolution === "unresolved");
    const selected = sourceFlowCandidates(unresolvedOnly)
      .find(flow => flow.entryRegionId === "entry");
    expect(selected?.sourceHandoffs ?? []).toHaveLength(0);
  });

  it("preserves exact caller/target locations through event, delayed callback, same-bundle static call and state write", () => {
    const source = {
      artifactId: "composite:selected-sha",
      relativePath: "behavior_packs/BP/scripts/chunks/composite.js",
    };
    const code = [
      'import { world, system } from "@minecraft/server";',
      "var CompositeSessionService = class {",
      '  static persist(arenaId) { world.setDynamicProperty("arena:phase", "active"); }',
      "};",
      "world.afterEvents.playerSpawn.subscribe(() => {",
      "  system.runTimeout(() => {",
      '    if (!world.getDynamicProperty("arena:ready")) return;',
      '    CompositeSessionService.persist("arena_1");',
      "  }, 5);",
      "});",
    ].join("\n");
    const parsed = parseScriptFile("composite", code, source);
    const localCall = parsed.localFunctionCalls.find(call =>
      call.targetName === "CompositeSessionService.persist");
    expect(localCall?.source.range?.lineStart).toBe(8);
    expect(localCall?.targetSource?.range?.lineStart).toBe(3);

    const ir = buildInspectionSemanticIr({
      parsedFunctions: [],
      parsedScripts: [{ parsed }],
    });
    const callEdge = ir.execution.edges.find(edge =>
      edge.targetLabel === "CompositeSessionService.persist");
    expect(callEdge).toMatchObject({
      kind: "synchronous-call",
      resolution: "resolved",
      source: { artifactId: source.artifactId, range: { lineStart: 8 } },
    });
    const region = ir.execution.regions.find(item => item.id === callEdge?.to);
    expect(region?.source).toMatchObject({
      artifactId: source.artifactId,
      relativePath: source.relativePath,
      range: { lineStart: 3 },
    });
    const stateWrite = ir.state.operations.find(op =>
      op.executionRegionId === callEdge?.to &&
      op.operation === "write" &&
      op.source.relativePath === source.relativePath);
    expect(stateWrite?.source.range?.lineStart).toBe(3);
    expect(ir.execution.edges.some(edge =>
      edge.kind === "event-dispatch" && edge.resolution === "resolved")).toBe(true);
    expect(ir.execution.edges.some(edge =>
      edge.kind === "deferred" && edge.resolution === "resolved")).toBe(true);
    const flow = sourceFlowCandidates(ir).find(candidate =>
      candidate.sourceHandoffs?.some(handoff =>
        handoff.edgeId === callEdge?.id &&
        handoff.directTargetStateWriteIds.includes(stateWrite!.id) &&
        handoff.proof === "RESOLVED_SOURCE_EDGE_NOT_RUNTIME_EXECUTION"));
    expect(flow).toBeDefined();
    expect(flow?.runtimeStatus).toBe("NOT_OBSERVED");
  });


  it("prioritizes a late direct state write over earlier reads under the eight-step navigation limit", () => {
    const ir = sample();
    const located = (line: number) => ({
      ...target,
      range: { lineStart: line, lineEnd: line, columnStart: 1, columnEnd: 12 },
    });
    ir.state.operations = [
      ...ir.state.operations,
      ...Array.from({ length: 12 }, (_, index) => ({
        id: "op:read-" + index,
        executionRegionId: "callback",
        surfaceId: "state:round",
        operation: "read" as const,
        source: located(index + 1),
      })),
      {
        id: "op:late-write",
        executionRegionId: "callback",
        surfaceId: "state:round",
        operation: "write",
        source: located(90),
      },
    ];
    const entry = sourceFlowCandidates(ir).find(flow => flow.entryRegionId === "entry");
    const handoff = entry?.sourceHandoffs?.find(x => x.edgeId === "edge:deferred");
    expect(handoff?.directTargetStepIds).toHaveLength(8);
    expect(handoff?.directTargetStateWriteIds).toContain("op:late-write");
    expect(handoff?.directTargetStateWriteIds).toContain("op:round-write");
    expect(handoff?.directTargetWorldEffectIds).toContain("effect:teleport");
    expect(handoff?.directTargetReleaseIds).toContain("release:join-pad");
    expect(handoff?.omittedDirectTargetSteps).toBe(8);
    expect(handoff?.directTargetStepIds).not.toContain("op:unrelated");
    expect(entry?.runtimeStatus).toBe("NOT_OBSERVED");
  });

  it("does not hide world, release or terminal witnesses behind twelve earlier state writes", () => {
    const ir = sample();
    const source = (line: number) => ({
      ...target,
      range: { lineStart: line, lineEnd: line, columnStart: 1, columnEnd: 25 },
    });
    ir.state.operations = [
      ...Array.from({ length: 12 }, (_, i) => ({
        id: "op:write-many-" + i,
        executionRegionId: "callback",
        surfaceId: "state:round",
        operation: "write" as const,
        source: source(i + 1),
      })),
      ...ir.state.operations,
    ];
    ir.execution.outcomes = [{
      id: "out:terminal",
      executionRegionId: "callback",
      propertyName: "status", value: "closed",
      source: source(140),
    }];
    const flow = sourceFlowCandidates(ir)
      .find(flow => flow.entryRegionId === "entry");
    const handoff = flow?.sourceHandoffs?.find(x =>
      x.edgeId === "edge:deferred");
    expect(handoff?.directTargetStepIds).toHaveLength(8);
    expect(handoff?.directTargetWorldEffectIds).toEqual(["effect:teleport"]);
    expect(handoff?.directTargetReleaseIds).toEqual(["release:join-pad"]);
    expect(handoff?.directTargetStepIds).toContain("out:terminal");
    expect(handoff?.directTargetStateWriteIds.length).toBeGreaterThan(0);
    expect(handoff?.omittedDirectTargetSteps).toBe(8);
    expect(handoff?.directTargetStepIds).not.toContain("op:unrelated");
    expect(flow?.runtimeStatus).toBe("NOT_OBSERVED");
  });

  it("does not hide a distinct terminal target behind thirty calls to one session getter", () => {
    const ir = sample();
    ir.execution.regions = [...ir.execution.regions, {
      id: "terminal", kind: "script-function",
      ownerId: "composite", label: "end", source: target,
    }];
    const repeated = Array.from({ length: 30 }, (_, index) => ({
      id: "edge:hot-" + String(index).padStart(2, "0"),
      from: "entry", to: "callback",
      kind: "synchronous-call" as const,
      targetLabel: "CompositeSessionService.get",
      resolution: "resolved" as const, source: origin,
    }));
    ir.execution.edges = [
      ...ir.execution.edges,
      ...repeated,
      { id: "edge:zz-terminal", from: "entry", to: "terminal",
        kind: "synchronous-call", targetLabel: "endCompositeGame",
        resolution: "resolved", source: origin },
    ];
    ir.state.operations = [...ir.state.operations, {
      id: "op:terminal",
      executionRegionId: "terminal",
      surfaceId: "state:round", operation: "write", source: target,
    }];
    const flow = sourceFlowCandidates(ir)
      .find(candidate => candidate.entryRegionId === "entry");
    expect(flow?.sourceHandoffs).toHaveLength(24);
    expect(flow?.omittedSourceHandoffs).toBe(8);
    expect(flow?.sourceHandoffs?.find(handoff =>
      handoff.edgeId === "edge:zz-terminal")?.directTargetStateWriteIds)
      .toEqual(["op:terminal"]);
    expect(flow?.sourceHandoffs?.some(handoff =>
      handoff.edgeId === "edge:unknown")).toBe(false);
    expect(flow?.sourceHandoffs?.every(handoff =>
      handoff.proof === "RESOLVED_SOURCE_EDGE_NOT_RUNTIME_EXECUTION"))
      .toBe(true);
    expect(flow?.runtimeStatus).toBe("NOT_OBSERVED");
    // Source enumeration order must not change the bounded view.
    ir.execution.edges = [...ir.execution.edges].reverse();
    expect(sourceFlowCandidates(ir)
      .find(candidate => candidate.entryRegionId === "entry")
      ?.sourceHandoffs?.map(handoff => handoff.edgeId))
      .toEqual(flow?.sourceHandoffs?.map(handoff => handoff.edgeId));
  });

  it("retains a late material call among thirty exact target handoffs", () => {
    const ir = sample();
    const ordinary = Array.from({ length: 28 }, (_, index) => ({
      id: "target:read-" + index,
      edgeId: "edge:read-" + String(index).padStart(2, "0"),
    }));
    ir.execution.regions = [
      ...ir.execution.regions,
      ...ordinary.map(item => ({
        id: item.id,
        kind: "script-function" as const,
        ownerId: "composite",
        label: item.id,
        source: target,
      })),
      { id: "target:late-result", kind: "script-function",
        ownerId: "composite", label: "result", source: target },
    ];
    ir.execution.edges = [
      ...ir.execution.edges,
      ...ordinary.map(item => ({
        id: item.edgeId, from: "entry", to: item.id,
        kind: "synchronous-call" as const,
        targetLabel: "read-only-helper",
        resolution: "resolved" as const, source: origin,
      })),
      { id: "edge:zz-result-write", from: "entry",
        to: "target:late-result", kind: "synchronous-call",
        targetLabel: "persist-result", resolution: "resolved", source: origin },
    ];
    ir.state.operations = [
      ...ir.state.operations,
      ...ordinary.map(item => ({
        id: "op:" + item.id,
        executionRegionId: item.id,
        surfaceId: "state:round",
        operation: "read" as const, source: target,
      })),
      { id: "op:result-write", executionRegionId: "target:late-result",
        surfaceId: "state:round", operation: "write", source: target },
    ];
    const entry = sourceFlowCandidates(ir).find(flow => flow.entryRegionId === "entry");
    expect(entry?.sourceHandoffs).toHaveLength(24);
    expect(entry?.omittedSourceHandoffs).toBe(6);
    const result = entry?.sourceHandoffs?.find(item =>
      item.edgeId === "edge:zz-result-write");
    expect(result?.directTargetStateWriteIds).toEqual(["op:result-write"]);
    expect(entry?.sourceHandoffs?.some(item =>
      item.edgeId === "edge:unknown")).toBe(false);
    // A handoff is a static source topology witness only.
    expect(result?.proof).toBe("RESOLVED_SOURCE_EDGE_NOT_RUNTIME_EXECUTION");
    expect(entry?.runtimeStatus).toBe("NOT_OBSERVED");
  });

});
