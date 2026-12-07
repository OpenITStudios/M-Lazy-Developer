// Coherent Development test family, source-only consolidation.
// Original cases and assertions remain; executable equivalence not yet proven.
import { describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readKnowledgeResourceContext, scoreResourcesLexically } from "../../../../tooling/repository/lexical-retrieval.mjs";
import { BUILTIN_ANALYSIS_CAPABILITIES, createAnalysisCapabilityRegistry, planMinimumSufficientAnalysis, assertEngineeringTaskPreconditions, routeEngineeringTask } from "../src/index.js";
import { retrieveResources, explainResourcePath, explainSourceImpact, scoreTextDocuments, prepareTextDocumentScorer, type CatalogResource, type GraphEdge } from "../src/retrieval.js";
import { retrieveDocumentSections, type DocumentSection } from "../src/section-retrieval.js";

// Original suite: engine/packages/analysis-planner/test/domain-capabilities.test.ts (blob bebc6da2eacd0d50b96d93b5944dd1ddcef8c29d)
{


describe("domain analysis capabilities", () => {
  it("forms one valid builtin capability registry", () => {
    const registry =
      createAnalysisCapabilityRegistry(
        BUILTIN_ANALYSIS_CAPABILITIES,
      );

    expect(registry.capabilities.length)
      .toBe(
        BUILTIN_ANALYSIS_CAPABILITIES.length,
      );
  });

  it("selects inventory semantic analysis directly in remote GitHub context", () => {
    const plan =
      planMinimumSufficientAnalysis({
        goal: "semantic-consistency",
        relevantTags: [
          "inventory",
          "loadout",
        ],
        context: "REMOTE_GITHUB",
        capabilities:
          BUILTIN_ANALYSIS_CAPABILITIES,
      });

    expect(plan.disposition)
      .toBe("execute");
    expect(plan.steps[0]).toMatchObject({
      capabilityId:
        "inventory-lifecycle-integrity",
      evidenceLevel: "semantic",
      cost: "moderate",
    });
  });

  it("selects static navigation readiness before expensive runtime navigation", () => {
    const plan =
      planMinimumSufficientAnalysis({
        goal: "runtime-behavior",
        relevantTags: [
          "entity",
          "navigation",
        ],
        context: "LIVE_MINECRAFT",
        capabilities:
          BUILTIN_ANALYSIS_CAPABILITIES,
      });

    expect(plan.disposition)
      .toBe("execute");
    expect(plan.steps[0]?.capabilityId)
      .toBe(
        "entity-ai-navigation-readiness",
      );
  });

  it("advances to runtime navigation after semantic prerequisite is complete", () => {
    const plan =
      planMinimumSufficientAnalysis({
        goal: "runtime-behavior",
        relevantTags: [
          "entity",
          "navigation",
        ],
        context: "LIVE_MINECRAFT",
        completedCapabilityIds: [
          "entity-ai-navigation-readiness",
        ],
        availableEvidence: [{
          level: "semantic",
          evidenceIds: [
            "entity-ai-stack:demo:zombie",
          ],
          quality: "usable",
          traits: ["semantic-model"],
        }],
        capabilities:
          BUILTIN_ANALYSIS_CAPABILITIES,
      });

    expect(plan.disposition)
      .toBe("execute");
    expect(plan.steps[0]?.capabilityId)
      .toBe(
        "entity-ai-navigation-runtime",
      );
  });

  it("does not invent runtime economy capability where no controlled experiment exists", () => {
    const plan =
      planMinimumSufficientAnalysis({
        goal: "runtime-behavior",
        relevantTags: [
          "economy",
          "reward",
        ],
        context: "LIVE_MINECRAFT",
        completedCapabilityIds: [
          "economy-reward-integrity",
        ],
        availableEvidence: [{
          level: "semantic",
          evidenceIds: [
            "economy:semantic",
          ],
          quality: "usable",
          traits: ["semantic-model"],
        }],
        capabilities:
          BUILTIN_ANALYSIS_CAPABILITIES,
      });

    expect(plan.disposition)
      .toBe("capability-gap");
    expect(plan.steps).toEqual([]);
  });

  it("selects persistence semantic analysis before runtime recovery", () => {
    const plan =
      planMinimumSufficientAnalysis({
        goal: "runtime-behavior",
        relevantTags: [
          "persistence",
          "recovery",
        ],
        context: "LIVE_MINECRAFT",
        capabilities:
          BUILTIN_ANALYSIS_CAPABILITIES,
      });

    expect(plan.disposition).toBe("execute");
    expect(plan.steps[0]).toMatchObject({
      capabilityId:
        "persistence-lifecycle-integrity",
      evidenceLevel: "semantic",
      cost: "moderate",
    });
  });

  it("advances persistence analysis to controlled runtime recovery after semantic evidence", () => {
    const plan =
      planMinimumSufficientAnalysis({
        goal: "runtime-behavior",
        relevantTags: [
          "persistence",
          "recovery",
        ],
        context: "LIVE_MINECRAFT",
        completedCapabilityIds: [
          "persistence-lifecycle-integrity",
        ],
        availableEvidence: [{
          level: "semantic",
          evidenceIds: [
            "persistence:semantic",
          ],
          quality: "usable",
          traits: ["semantic-model"],
        }],
        capabilities:
          BUILTIN_ANALYSIS_CAPABILITIES,
      });

    expect(plan.disposition).toBe("execute");
    expect(plan.steps[0]).toMatchObject({
      capabilityId:
        "persistence-recovery-runtime",
      evidenceLevel: "runtime",
      cost: "expensive",
    });
  });

});
}

// Original suite: engine/packages/analysis-planner/test/retrieval.test.ts (blob e5c3cecbda1dcae017146c204db4fdcf17b8c571)
{


const resources: readonly CatalogResource[] = [
  {
    id: "document.analysis.inventory-runtime",
    class: "DOCUMENT",
    domain: "analysis",
    role: "DOMAIN",
    authority: "CANONICAL",
    path: "docs/analysis/inventory-runtime.md",
    lifecycle: "ACTIVE",
  },
  {
    id: "document.analysis.player-lifecycle",
    class: "DOCUMENT",
    domain: "analysis",
    role: "DOMAIN",
    authority: "CANONICAL",
    path: "docs/analysis/player-lifecycle.md",
    lifecycle: "ACTIVE",
  },
  {
    id: "knowledge.player-runtime.inventory",
    class: "KNOWLEDGE",
    domain: "player-runtime",
    authority: "REFERENCE",
    path: "engine/knowledge/player-runtime/inventory-bedrock.json",
    lifecycle: "ACTIVE",
  },
  {
    id: "reliability.system.history",
    class: "RELIABILITY",
    domain: "system",
    authority: "HISTORICAL",
    path: "engine/reliability/history",
    lifecycle: "ACTIVE",
  },
  {
    id: "document.system.retired-note",
    class: "DOCUMENT",
    domain: "system",
    role: "DOMAIN",
    authority: "CANONICAL",
    path: "docs/system/retired-note.md",
    lifecycle: "RETIRED",
  },
];

const edges: readonly GraphEdge[] = [
  {
    from: "document.analysis.player-lifecycle",
    type: "RELATES_TO",
    to: "document.analysis.inventory-runtime",
  },
  {
    from: "document.analysis.inventory-runtime",
    type: "USES",
    to: "knowledge.player-runtime.inventory",
  },
];

describe("retrieveResources", () => {
  it("ranks located Knowledge independently of the catalog filename", () => {
    const item: CatalogResource = {
      id: "knowledge.inventory.slot-validity",
      class: "KNOWLEDGE",
      domain: "inventory",
      authority: "REFERENCE",
      path: "engine/knowledge/player-runtime/legacy-special-filename.json",
      locator: "inventory.slot-validity",
      lifecycle: "ACTIVE",
    };
    const moved = { ...item, path: "engine/knowledge/player-runtime/catalog.json" };
    const query = { text: "inventory slot legacy special filename" };
    const before = retrieveResources([item], [], query);
    const after = retrieveResources([moved], [], query);
    expect(before).toHaveLength(1);
    expect(after).toHaveLength(1);
    expect(before[0]?.score).toEqual(after[0]?.score);
    expect(before[0]?.reasons).toEqual(after[0]?.reasons);
    expect(retrieveResources([item], [], { text: "legacy special filename" })).toEqual([]);
    expect(retrieveResources([moved], [], { text: "catalog" })).toEqual([]);
    expect(retrieveResources([resources[0]!], [], { text: "docs" })).toHaveLength(1);
  });

  it("preserves located catalog ranking and ambiguity with a per-query lookup", () => {
    const directory = mkdtempSync(join(tmpdir(), "knowledge-retrieval-"));
    try {
      const path = join(directory, "facts.json");
      const catalog = {
        facts: [
          { id: "fact", domain: "inventory", subject: "slot", statement: "Reset player equipment",
            sourceIds: ["source"], applicability: {}, capabilityTags: ["cleanup"] },
          { id: "fact", domain: "inventory", subject: "ignored", statement: "Duplicate later row" },
          { id: "hidden", domain: "inventory", subject: "hidden", statement: "Unselected resource" },
        ],
        relations: [{ id: "relation", domain: "inventory", subject: "arena",
          kind: "requires", object: "cleanup", diagnosticHint: "Reset player state", sourceIds: ["source"] }],
        sources: [{ id: "source", title: "Source fixture" }],
      };
      writeFileSync(path, JSON.stringify(catalog));
      const resource = (locator: string): CatalogResource => ({
        id: "knowledge." + locator, class: "KNOWLEDGE", domain: "inventory",
        authority: "REFERENCE", lifecycle: "ACTIVE", path, locator,
      });
      const selected = [resource("relation"), resource("fact"), resource("missing")];
      const expectedDocuments = [
        { id: "knowledge.relation", text: "relation\ninventory\narena\nrequires\ncleanup\nReset player state" },
        { id: "knowledge.fact", text: "fact\ninventory\nslot\nReset player equipment\ncleanup" },
      ];
      const cache = new Map<string, unknown>();
      for (const query of ["reset player cleanup", "duplicate", "unselected", "slot", ""]) {
        expect(scoreResourcesLexically(selected, query, cache)).toEqual(scoreTextDocuments(expectedDocuments, query));
      }
      expect(scoreResourcesLexically([selected[1]!], "slot", cache))
        .toEqual(scoreTextDocuments([expectedDocuments[1]!], "slot"));
      expect(readKnowledgeResourceContext(selected[1]!, cache)?.summary).toBe("Reset player equipment");
      const conflicting = { ...catalog, relations: [...catalog.relations, { ...catalog.relations[0]!, id: "fact" }] };
      writeFileSync(path, JSON.stringify(conflicting));
      expect(() => scoreResourcesLexically(selected, "reset")).toThrow("Ambiguous Knowledge locator: fact");
      expect(() => scoreResourcesLexically([selected[1]!], "reset")).toThrow("Ambiguous Knowledge locator: fact");
      expect(() => readKnowledgeResourceContext(selected[1]!)).toThrow("Ambiguous Knowledge locator: fact");
      // The caller-owned original parsed cache remains unchanged, but a
      // fresh ranking call without it must see the changed catalog.
      expect(scoreResourcesLexically(selected, "slot", cache)).toEqual(scoreTextDocuments(expectedDocuments, "slot"));
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("scores in-memory text with the same scorer used by repository and map audit context", () => {
    const scores = scoreTextDocuments([{
      id: "knowledge.inventory",
      text: "Arena cleanup resets player inventory and equipment slots.",
    }, {
      id: "knowledge.chunks",
      text: "Chunk simulation and ticking area loading.",
    }], "arena cleanup inventory equipment");
    expect(scores["knowledge.inventory"]).toBe(1);
    expect(scores["knowledge.chunks"]).toBeUndefined();
    expect(scoreTextDocuments([], "inventory")).toEqual({});
    expect(scoreTextDocuments([{
      id: "empty", text: "inventory",
    }], "")).toEqual({});
  });

  it("reuses BM25 document tokens across queries without changing ranking or duplicate-ID overwrite", () => {
    const docs = [
      { id: "same", text: "arena rescue ☃ player state" },
      { id: "other", text: "state ownership persistence 重大" },
      { id: "same", text: "arena return player slot" },
    ];
    const prepared = prepareTextDocumentScorer(docs);
    for (const query of [
      "arena player", "state ownership", "重大 persistence", "not-present", "",
    ]) {
      expect(prepared(query)).toEqual(scoreTextDocuments(docs, query));
    }
    expect(prepared("arena return").same).toBeGreaterThan(0);
  });

  it("preserves dense-reference BM25 scores with sparse postings, Unicode and duplicate IDs", () => {
    // Frozen from the pre-index, full-document-scan scorer; do not regenerate
    // expectations from the optimized scorer under test.
    const docs = [
      { id: "same", text: "arena reset arena player score" },
      { id: "other", text: "score world loading tick" },
      { id: "same", text: "state persistence 重大 inventory" },
      { id: "last", text: "minecraft ナビゲーション world state" },
      { id: "empty", text: "" },
      { id: "other", text: "player state arena" },
    ];
    const scorer = prepareTextDocumentScorer(docs);
    const cases: readonly [string, Readonly<Record<string, number>>][] = [
      ["arena player", { other: 1, same: 0.9782417292157339 }],
      ["world state", {
        last: 1, other: 0.4522917024736386, same: 0.4023453795010897,
      }],
      ["重大 persistence", { same: 1 }],
      ["minecraft ナビゲーション", { last: 1 }],
      ["unmatched", {}],
      ["", {}],
      ["arena arena score", { other: 0.5111211115486302, same: 1 }],
      ["player state arena world", {
        last: 0.5567977839099212, other: 1,
        same: 0.22402501567260294,
      }],
    ];
    for (const [query, expected] of cases) {
      expect(scorer(query)).toEqual(expected);
    }
  });

  it("keeps routing structural and authority signals explicit", () => {
    const results = retrieveResources(resources, edges, {
      text: "inventory reconnect lifecycle",
      domains: ["analysis"],
      limit: 10,
    });

    expect(results.map((item) => item.resource.id)).toEqual([
      "document.analysis.inventory-runtime",
      "document.analysis.player-lifecycle",
    ]);
    expect(results[0]?.score.routing).toBe(30);
    expect(results[0]?.reasons).toContain("authority:CANONICAL");
  });

  it("does not treat domain or authority alone as text relevance", () => {
    expect(retrieveResources(resources, edges, {
      text: "unmatched-concept",
      domains: ["analysis"],
    })).toEqual([]);
    expect(retrieveResources(resources, edges, {
      text: "inventory",
      domains: ["analysis"],
    }).map(item => item.resource.id)).toEqual([
      "document.analysis.inventory-runtime",
    ]);
    expect(retrieveResources(resources, edges, {
      text: "unmatched-concept",
      domains: ["analysis"],
      lexicalScores: { "document.analysis.player-lifecycle": 1 },
    }).map(item => item.resource.id)).toEqual([
      "document.analysis.player-lifecycle",
    ]);
    expect(retrieveResources(resources, edges, {
      text: "",
      domains: ["analysis"],
    })).toHaveLength(2);
    expect(retrieveResources(resources, edges, {
      text: "unmatched-concept",
      seedIds: ["document.analysis.player-lifecycle"],
    }).map(item => item.resource.id)).toEqual([
      "document.analysis.player-lifecycle",
      "document.analysis.inventory-runtime",
    ]);
    expect(retrieveResources(resources, edges, {
      text: "???",
      domains: ["analysis"],
    })).toEqual([]);
  });

  it("uses graph seeds to expand bounded candidates", () => {
    const results = retrieveResources(resources, edges, {
      text: "",
      seedIds: ["document.analysis.player-lifecycle"],
      limit: 10,
    });

    expect(results.map((item) => item.resource.id)).toEqual([
      "document.analysis.player-lifecycle",
      "document.analysis.inventory-runtime",
    ]);
    expect(results[1]?.reasons).toContain("graph-relation");
  });

  it("expands to a second graph hop only when requested", () => {
    const oneHop = retrieveResources(resources, edges, {
      text: "",
      seedIds: ["document.analysis.player-lifecycle"],
      limit: 10,
    });
    const twoHop = retrieveResources(resources, edges, {
      text: "",
      seedIds: ["document.analysis.player-lifecycle"],
      graphDepth: 2,
      limit: 10,
    });

    expect(
      oneHop.some(
        (item) =>
          item.resource.id === "knowledge.player-runtime.inventory",
      ),
    ).toBe(false);
    expect(
      twoHop.some(
        (item) =>
          item.resource.id === "knowledge.player-runtime.inventory",
      ),
    ).toBe(true);
  });

  it("does not surface unrelated historical data by default routed scope", () => {
    const results = retrieveResources(resources, edges, {
      text: "inventory",
      domains: ["analysis"],
    });

    expect(
      results.some((item) => item.resource.authority === "HISTORICAL"),
    ).toBe(false);
  });

  it("allows historical data only when explicitly requested", () => {
    const results = retrieveResources(resources, edges, {
      text: "",
      includeHistorical: true,
      limit: 50,
    });

    expect(
      results.some((item) => item.resource.authority === "HISTORICAL"),
    ).toBe(true);
  });

  it("recovers scored knowledge for an orphaned source seed without restoring administrative edges", () => {
    const orphan = {
      id: "source.package.orchestrator",
      class: "SOURCE" as const,
      domain: "package",
      authority: "CANONICAL" as const,
      path: "engine/packages/orchestrator",
      lifecycle: "ACTIVE" as const,
    };
    const corpus = [...resources, orphan];
    const query = {
      text: "equipment reset inventory",
      seedIds: [orphan.id],
      classes: ["KNOWLEDGE" as const],
      lexicalScores: { "knowledge.player-runtime.inventory": 0.9 },
      limit: 5,
    };
    const recovered = retrieveResources(corpus, [], query);
    expect(recovered.map((item) => item.resource.id)).toEqual([
      "knowledge.player-runtime.inventory",
    ]);
    expect(recovered[0]?.reasons).toContain("lexical-rank");
    expect(recovered[0]?.reasons).not.toContain("graph-relation");

    const domainScoped = retrieveResources(corpus, [], {
      ...query,
      domains: ["analysis"],
    });
    expect(domainScoped).toEqual([]);

    const graphOnly = retrieveResources(corpus, [], {
      ...query,
      text: "",
    });
    expect(graphOnly).toEqual([]);

    // A reachable but irrelevant document must not suppress knowledge recall.
    const unrelatedLink = retrieveResources(corpus, [{
      from: orphan.id,
      type: "RELATES_TO",
      to: "document.analysis.player-lifecycle",
    }], query);
    expect(unrelatedLink.map((item) => item.resource.id)).toEqual([
      "knowledge.player-runtime.inventory",
    ]);

    // A genuinely relevant graph neighbor remains available without fallback.
    const relevantLink = retrieveResources(corpus, [{
      from: orphan.id,
      type: "USES",
      to: "knowledge.player-runtime.inventory",
    }], query);
    expect(relevantLink.map((item) => item.resource.id)).toEqual([
      "knowledge.player-runtime.inventory",
    ]);
    expect(relevantLink[0]?.reasons).toContain("graph-relation");
  });

  it("does not let ineligible graph neighbors suppress eligible text fallback", () => {
    const seed: CatalogResource = {
      id: "source.seed", class: "SOURCE", domain: "source",
      authority: "CANONICAL", path: "engine/seed", lifecycle: "ACTIVE",
    };
    const match: CatalogResource = {
      id: "knowledge.current", class: "KNOWLEDGE", domain: "platform",
      authority: "REFERENCE", path: "current.json", lifecycle: "ACTIVE",
    };
    const neighbor: CatalogResource = { ...match, id: "knowledge.neighbor" };
    const query = {
      text: "synchronization", seedIds: [seed.id],
      classes: ["KNOWLEDGE" as const],
      lexicalScores: { [match.id]: 1, [neighbor.id]: 1 },
    };
    const link: GraphEdge = { from: seed.id, to: neighbor.id, type: "USES" };
    const ids = (items: readonly CatalogResource[], options = query) =>
      retrieveResources(items, [link], options).map(item => item.resource.id);

    expect(ids([seed, match, { ...neighbor, lifecycle: "RETIRED" }])).toEqual([match.id]);
    expect(ids([seed, match, { ...neighbor, authority: "HISTORICAL" }])).toEqual([match.id]);
    expect(retrieveResources([seed, match, { ...neighbor, authority: "CANONICAL" }], [link], {
      ...query, authorities: ["REFERENCE"],
    }).map(item => item.resource.id)).toEqual([match.id]);
    expect(ids([seed, match, neighbor])).toEqual([neighbor.id]);
    expect(retrieveResources([seed, match, { ...neighbor, authority: "HISTORICAL" }], [link], {
      ...query, includeHistorical: true,
    }).map(item => item.resource.id)).toEqual([neighbor.id]);
    expect(retrieveResources([seed, match, neighbor], [link], {
      ...query, lexicalScores: { [match.id]: 1, [neighbor.id]: 0.01 },
    }).map(item => item.resource.id)).toContain(match.id);
    expect(retrieveResources([seed, match, neighbor], [link], {
      ...query, lexicalScores: { [match.id]: 1, [neighbor.id]: 0.01 },
      domains: ["platform-only"],
    }).map(item => item.resource.id)).toEqual([neighbor.id]);
  });

  it("recovers Unicode-only lexical matches without widening empty graph queries", () => {
    const seed: CatalogResource = {
      id: "source.seed", class: "SOURCE", domain: "source",
      authority: "CANONICAL", path: "engine/seed", lifecycle: "ACTIVE",
    };
    const match: CatalogResource = {
      id: "knowledge.current", class: "KNOWLEDGE", domain: "platform",
      authority: "REFERENCE", path: "current.json", lifecycle: "ACTIVE",
    };
    const query = {
      text: "重大", seedIds: [seed.id], classes: ["KNOWLEDGE" as const],
      lexicalScores: scoreTextDocuments([{ id: match.id, text: "重大" }], "重大"),
    };
    expect(retrieveResources([seed, match], [], query).map(item => item.resource.id))
      .toEqual([match.id]);
    expect(retrieveResources([seed, match], [], { ...query, text: "" })).toEqual([]);
    expect(retrieveResources([seed, match], [], { ...query, domains: ["source"] })).toEqual([]);
  });

  it("never returns retired resources", () => {
    const results = retrieveResources(resources, edges, {
      text: "",
      limit: 50,
    });

    expect(
      results.some((item) => item.resource.lifecycle === "RETIRED"),
    ).toBe(false);
  });
});
}

// Original suite: engine/packages/analysis-planner/test/section-retrieval.test.ts (blob 386dfcc4eee09482174e45c9b4459160002c9932)
{


const sections: readonly DocumentSection[] = [
  {
    id: "document.analysis.mandatory-audit-procedure#prove",
    documentId: "document.analysis.mandatory-audit-procedure",
    path: "docs/analysis/mandatory-audit-procedure.md",
    heading: "PROVE",
    level: 2,
    anchor: "prove",
    startLine: 100,
    endLine: 180,
  },
  {
    id: "document.analysis.mandatory-audit-procedure#report",
    documentId: "document.analysis.mandatory-audit-procedure",
    path: "docs/analysis/mandatory-audit-procedure.md",
    heading: "REPORT",
    level: 2,
    anchor: "report",
    startLine: 181,
    endLine: 240,
  },
  {
    id: "document.analysis.player-lifecycle#reconnect",
    documentId: "document.analysis.player-lifecycle",
    path: "docs/analysis/player-lifecycle.md",
    heading: "Reconnect",
    level: 3,
    anchor: "reconnect",
    startLine: 80,
    endLine: 120,
  },
];

describe("retrieveDocumentSections", () => {
  it("restricts search to selected documents", () => {
    const results = retrieveDocumentSections(sections, {
      text: "prove",
      documentIds: [
        "document.analysis.mandatory-audit-procedure",
      ],
    });

    expect(results.map((item) => item.section.anchor)).toEqual([
      "prove",
    ]);
    expect(results[0]?.reasons).toContain("document-scope");
  });

  it("distinguishes absent section scope from an explicit empty selection", () => {
    expect(retrieveDocumentSections(sections, {
      text: "prove",
      documentIds: [],
    })).toEqual([]);
    expect(retrieveDocumentSections(sections, {
      text: "prove",
    }).map(item => item.section.anchor)).toEqual(["prove"]);
  });

  it("does not match every section through a shared parent ID", () => {
    const documentIds = ["document.analysis.mandatory-audit-procedure"];
    expect(retrieveDocumentSections(sections, {
      text: "mandatory audit procedure", documentIds,
    })).toEqual([]);
    expect(retrieveDocumentSections(sections, {
      text: "mandatory audit procedure", documentIds,
      lexicalScores: { "document.analysis.mandatory-audit-procedure#prove": 1 },
    }).map(item => item.section.anchor)).toEqual(["prove"]);
    expect(retrieveDocumentSections(sections, {
      text: "", documentIds,
    })).toHaveLength(2);
    expect(retrieveDocumentSections(sections, {
      text: "???", documentIds,
    })).toEqual([]);
  });

  it("can use optional semantic ranking without making it authority", () => {
    const results = retrieveDocumentSections(sections, {
      text: "session recovery",
      semanticScores: {
        "document.analysis.player-lifecycle#reconnect": 0.9,
      },
    });

    expect(results[0]?.section.anchor).toBe("reconnect");
    expect(results[0]?.reasons).toContain("semantic-rank");
  });
});
}

// Original suite: engine/packages/analysis-planner/test/task-routing.test.ts (blob eae8b16d65a45088f0b9c59a7c908e78e0ebe34a)
{


describe("engineering task routing", () => {
  it("starts bug diagnosis from intent instead of mutation", () => {
    const route =
      routeEngineeringTask({
        kind: "diagnose",
        context:
          "LOCAL_ARTIFACT",
      });

    expect(route.initialGoal)
      .toBe(
        "intent-classification",
      );
    expect(route.mutationAllowed)
      .toBe(false);
  });

  it("requires runtime behavior for runtime-sensitive bug verification", () => {
    const route =
      routeEngineeringTask({
        kind: "verify-bug",
        context:
          "LIVE_MINECRAFT",
        runtimeSensitive: true,
      });

    expect(route.initialGoal)
      .toBe(
        "runtime-behavior",
      );
    expect(
      route.requiredPreconditions,
    ).toContain(
      "candidate-bug",
    );
  });

  it("keeps lower-context bug verification below the runtime proof ceiling", () => {
    const route =
      routeEngineeringTask({
        kind: "verify-bug",
        context:
          "LOCAL_ARTIFACT",
        runtimeSensitive: true,
      });

    expect(route.initialGoal)
      .toBe(
        "contradiction-proof",
      );
    expect(route.runtimeMayBeRequired)
      .toBe(true);
  });

  it("keeps lower-context repair work below the runtime proof ceiling", () => {
    const route =
      routeEngineeringTask({
        kind: "repair",
        context:
          "LOCAL_ARTIFACT",
      });

    expect(route.initialGoal)
      .toBe(
        "semantic-consistency",
      );
    expect(route.runtimeMayBeRequired)
      .toBe(true);
    expect(route.requiredPreconditions)
      .toContain("approved-bug");
  });

  it("does not allow repair without Approved Bug and preservation preconditions", () => {
    const route =
      routeEngineeringTask({
        kind: "repair",
        context:
          "LOCAL_ARTIFACT",
      });

    expect(() =>
      assertEngineeringTaskPreconditions(
        route,
        {
          hasApprovedBug:
            true,
        },
      )
    ).toThrow(
      /repair-invariants/,
    );
  });

  it("keeps performance conclusions below runtime proof when runtime is unavailable", () => {
    const route =
      routeEngineeringTask({
        kind:
          "performance-audit",
        context:
          "LOCAL_ARTIFACT",
      });

    expect(route.initialGoal)
      .toBe(
        "semantic-consistency",
      );
    expect(
      route.runtimeMayBeRequired,
    ).toBe(true);
  });
});
}


describe("explainResourcePath architecture navigation", () => {
  const resources: CatalogResource[] = [
    { id: "document.docs.router", class: "DOCUMENT", domain: "docs", role: "ROUTER", authority: "CANONICAL", path: "docs/README.md", lifecycle: "ACTIVE" },
    { id: "document.system.router", class: "DOCUMENT", domain: "system", role: "ROUTER", authority: "CANONICAL", path: "docs/system/README.md", lifecycle: "ACTIVE" },
    { id: "source.rules.agent-policy", class: "SOURCE", domain: "rules", authority: "CANONICAL", path: "AGENTS.md", lifecycle: "ACTIVE" },
    { id: "reliability.history.sample", class: "RELIABILITY", domain: "history", authority: "HISTORICAL", path: "engine/reliability/history/sample.json", lifecycle: "ACTIVE" },
    { id: "source.rules.retired", class: "SOURCE", domain: "rules", authority: "CANONICAL", path: "retired.md", lifecycle: "RETIRED" },
  ];
  const edges: GraphEdge[] = [
    { from: "document.docs.router", to: "document.system.router", type: "ROUTES_TO", basis: "EXTRACTED", evidence: { path: "docs/README.md", line: 8, target: "./system/README.md" } },
    { from: "document.system.router", to: "source.rules.agent-policy", type: "ROUTES_TO", basis: "EXTRACTED", evidence: { path: "docs/system/README.md", line: 5, target: "../../AGENTS.md" } },
    { from: "document.system.router", to: "reliability.history.sample", type: "RELATES_TO" },
    { from: "document.system.router", to: "source.rules.retired", type: "RELATES_TO" },
  ];

  it("finds a deterministic forward path while retaining link witnesses and authority", () => {
    const trace = explainResourcePath(resources, edges, "document.docs.router", "source.rules.agent-policy");
    expect(trace.status).toBe("FOUND");
    expect(trace.nodes.map((node) => node.id)).toEqual([
      "document.docs.router", "document.system.router", "source.rules.agent-policy",
    ]);
    expect(trace.steps.map((step) => step.type)).toEqual(["ROUTES_TO", "ROUTES_TO"]);
    expect(trace.steps.every((step) => step.basis === "EXTRACTED")).toBe(true);
    expect(trace.steps[1]?.evidence).toEqual({
      path: "docs/system/README.md", line: 5, target: "../../AGENTS.md",
    });
    expect(trace.proofBoundary).toBe("REPOSITORY_NAVIGATION_ONLY_NOT_RUNTIME_OR_AUTHORITY_PROOF");
    expect(trace.scope).toEqual({ maxHops: 4, allowReverse: false, includeHistorical: false });
  });

  it("does not invent the reverse route unless backward navigation is selected", () => {
    const forward = explainResourcePath(resources, edges, "source.rules.agent-policy", "document.docs.router");
    expect(forward.status).toBe("NO_PATH");
    const backward = explainResourcePath(resources, edges, "source.rules.agent-policy", "document.docs.router", { allowReverse: true });
    expect(backward.status).toBe("FOUND");
    expect(backward.steps.map((step) => step.direction)).toEqual(["REVERSE", "REVERSE"]);
  });

  it("excludes historical, retired and unknown owners unless authorized for history", () => {
    expect(explainResourcePath(resources, edges, "document.docs.router", "reliability.history.sample").status).toBe("UNKNOWN_RESOURCE");
    const opted = explainResourcePath(resources, edges, "document.docs.router", "reliability.history.sample", { includeHistorical: true });
    expect(opted.status).toBe("FOUND");
    expect(opted.steps[1]?.basis).toBe("UNVERIFIED");
    expect(explainResourcePath(resources, edges, "document.system.router", "source.rules.retired").status).toBe("UNKNOWN_RESOURCE");
    expect(explainResourcePath(resources, edges, "document.docs.router", "unknown.node").status).toBe("UNKNOWN_RESOURCE");
    expect(explainResourcePath(resources, edges, "document.docs.router", "source.rules.agent-policy", { maxHops: 1 }).status).toBe("NO_PATH");
  });
});


describe("explainSourceImpact: conservative module dependency analysis", () => {
  const modules: CatalogResource[] = [
    { id: "source.package.alpha", class: "SOURCE", domain: "package", authority: "CANONICAL",
      path: "engine/packages/alpha", lifecycle: "ACTIVE" },
    { id: "source.package.beta", class: "SOURCE", domain: "package", authority: "CANONICAL",
      path: "engine/packages/beta", lifecycle: "ACTIVE" },
    { id: "source.package.gamma", class: "SOURCE", domain: "package", authority: "CANONICAL",
      path: "engine/packages/gamma", lifecycle: "ACTIVE" },
    { id: "source.package.legacy", class: "SOURCE", domain: "package", authority: "CANONICAL",
      path: "engine/packages/legacy", lifecycle: "RETIRED" },
  ];
  const edges: GraphEdge[] = [
    {
      from: "source.package.alpha", to: "source.package.beta", type: "DEPENDS_ON",
      basis: "EXTRACTED", evidence: { path: "engine/packages/alpha/src/index.ts", line: 1, target: "../../beta/src/index.js" },
      sourceSites: [{
        path: "engine/packages/alpha/src/index.ts", line: 1, column: 19,
        target: "../../beta/src/index.js", targetPath: "engine/packages/beta/src/index.ts",
        runtime: false, syntax: "STATIC_IMPORT",
      }],
    },
    {
      from: "source.package.gamma", to: "source.package.alpha", type: "DEPENDS_ON",
      basis: "EXTRACTED", evidence: { path: "engine/packages/gamma/src/index.ts", line: 2, target: "../../alpha/src/index.js" },
      sourceSites: [{
        path: "engine/packages/gamma/src/index.ts", line: 2, column: 20,
        target: "../../alpha/src/index.js", targetPath: "engine/packages/alpha/src/index.ts",
        runtime: true, syntax: "RE_EXPORT",
      }],
    },
    { from: "source.package.legacy", to: "source.package.beta", type: "DEPENDS_ON",
      basis: "EXTRACTED", evidence: { path: "retired.ts", line: 1, target: "beta" },
      sourceSites: [{ path: "retired.ts", line: 1, column: 1, target: "beta",
        targetPath: "beta.ts", runtime: true, syntax: "STATIC_IMPORT" }] },
    // A declared navigation edge without AST import sites cannot extend impact.
    { from: "source.package.gamma", to: "source.package.beta", type: "RELATES_TO" },
  ];

  it("explains the exact one- and two-hop importer chain with source evidence", () => {
    const impact = explainSourceImpact(modules, edges, "source.package.beta");
    expect(impact.status).toBe("FOUND");
    expect(impact.impacted.map(item => [item.resource.id, item.distance])).toEqual([
      ["source.package.alpha", 1],
      ["source.package.gamma", 2],
    ]);
    expect(impact.impacted[1]?.pathToChanged.map(edge => edge.from)).toEqual([
      "source.package.gamma", "source.package.alpha",
    ]);
    expect(impact.impacted[0]?.pathToChanged[0]?.sourceSites?.[0]?.runtime).toBe(false);
    expect(impact.scope.depthTruncated).toBe(false);
    expect(impact.proofBoundary).toBe("POSSIBLE_MODULE_LEVEL_STATIC_IMPACT_NOT_FILE_OR_RUNTIME_PROOF");
  });

  it("reports unknown owner, scope truncation and refuses navigation-only edges", () => {
    expect(explainSourceImpact(modules, edges, "unknown.module").status).toBe("UNKNOWN_OWNER");
    expect(explainSourceImpact(modules, edges, "source.package.legacy").status).toBe("UNKNOWN_OWNER");
    const narrow = explainSourceImpact(modules, edges, "source.package.beta", { maxHops: 1 });
    expect(narrow.impacted.map(item => item.resource.id)).toEqual(["source.package.alpha"]);
    expect(narrow.scope.depthTruncated).toBe(true);
    expect(explainSourceImpact(modules, [{ from: "source.package.alpha",
      to: "source.package.beta", type: "DEPENDS_ON" }], "source.package.beta").impacted).toEqual([]);
  });
});
