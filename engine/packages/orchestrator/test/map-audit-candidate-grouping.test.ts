// Source-only co-location: all original test statements retained in isolated lexical scopes.
import { describe, expect, it } from "vitest";
import { auditCandidateGroupCoverageIssues, groupReadyAuditIssuesForCandidateCoverage } from "../src/map-audit-candidate-grouping.js";
import type { GameplayScenarioGraph } from "../src/inspection/gameplay-scenario-model.js";
import type { ReadyAuditIssueProjection } from "../src/map-audit-issue-projection.js";
import { validateMapClassificationRoutingHint } from "../src/map-classification-routing.js";

// Original engine/packages/orchestrator/test/map-audit-candidate-grouping.test.ts 4352d1c251c9a2b2cc00984e4f87ba77d472be86
{
const graph: GameplayScenarioGraph = {
  schemaVersion: 1,
  policy: "scenario-driven-causal-audit",
  scenarios: [],
  components: [],
  causalLinks: [{
    id: "link:wave",
    scenarioId: "scenario:wave",
    fromComponentId: "runtime:chunks",
    toComponentId: "objective:wave",
    purpose: "Keep wave actors simulated until completion.",
    evidenceIds: ["e:chunk", "e:entity"],
    subjectIds: ["objective:wave"],
    componentIds: [
      "runtime:chunks",
      "runtime:entities",
    ],
    knowledgeRequirementIds: [],
    impactPathComponentIds: [],
    impactPathEvidenceIds: [],
    dimensionEvidence: {},
    status: "CONTRADICTED",
    reason: "Remote wave actors can stop simulating.",
  }],
  knowledgeRequirements: [],
  knowledgeReceipts: [],
  requiredInspectionGraph: {
    policy: "required-inspection-graph",
    nodes: [],
    receipts: [],
  },
};

const issue: ReadyAuditIssueProjection = {
  status: "PROVEN",
  informationMismatch: false,
  playerFacingEvidenceIds: ["e:entity"],
  issueType: "BUG",
  failureDomain:
    "progression-wave-objective",
  contributingDomains: [
    "chunk-simulation",
    "entity-ai-combat",
    "progression-wave-objective",
  ],
  gameplayFlow: "PROGRESSION",
  causalLinkId: "link:wave",
  scenarioId: "scenario:wave",
  gameplayStage: "PROGRESSION",
  scenarioLabel: "wave-progression",
  gameplayTrigger: "Run a remote wave.",
  gameplayConsequence:
    "The wave can never complete.",
  expectedOutcome:
    "All required wave actors remain simulated.",
  actualOutcome:
    "Remote actors can stop simulation.",
  affectedScope: "wave progression",
  subjectIds: ["objective:wave"],
  componentIds: [
    "runtime:chunks",
    "runtime:entities",
  ],
  evidenceIds: ["e:chunk", "e:entity"],
};

describe("map audit candidate grouping", () => {
  it("preserves gameplay flow and cross-system domain context", () => {
    const [group] =
      groupReadyAuditIssuesForCandidateCoverage(
        graph,
        [issue],
      );

    expect(group).toMatchObject({
      issueType: "BUG",
      gameplayFlows: ["PROGRESSION"],
      failureDomains: [
        "progression-wave-objective",
      ],
      contributingDomains: [
        "chunk-simulation",
        "entity-ai-combat",
        "progression-wave-objective",
      ],
    });
  });
  it("consolidates different symptoms when they share one structural root cause", () => {
    const graphWithSecondSymptom: GameplayScenarioGraph = {
      ...graph,
      causalLinks: [
        ...graph.causalLinks,
        {
          ...graph.causalLinks[0]!,
          id: "link:wave-second-symptom",
          scenarioId: "scenario:wave-second",
          reason: "The same chunk authority failure also causes entity-state drift.",
        },
      ],
    };

    const second: ReadyAuditIssueProjection = {
      ...issue,
      causalLinkId: "link:wave-second-symptom",
      scenarioId: "scenario:wave-second",
      failureDomain: "entity-ai-combat",
      gameplayConsequence:
        "Remote actors can become stale while the same simulation owner is missing.",
    };

    const groups =
      groupReadyAuditIssuesForCandidateCoverage(
        graphWithSecondSymptom,
        [issue, second],
      );

    expect(groups).toHaveLength(1);
    expect(groups[0]?.causalLinkIds).toEqual([
      "link:wave",
      "link:wave-second-symptom",
    ]);
    expect(groups[0]?.failureDomains).toEqual([
      "entity-ai-combat",
      "progression-wave-objective",
    ]);
  });
  it("groups only matching direct root witnesses and subject scope, not shared report context", () => {
    const first = {
      ...graph.causalLinks[0]!,
      dimensionEvidence: { owner: ["e:owner"], scope: ["e:scope"] },
    };
    const second = {
      ...first, id: "link:second", scenarioId: "scenario:second",
      evidenceIds: [...first.evidenceIds].reverse(),
    };
    const other: ReadyAuditIssueProjection = {
      ...issue, causalLinkId: second.id, scenarioId: second.scenarioId,
      failureDomain: "entity-ai-combat",
      // Expanded report evidence differs even for the same root.
      evidenceIds: [...issue.evidenceIds, "e:downstream"],
    };
    const group = (candidate: typeof second) =>
      groupReadyAuditIssuesForCandidateCoverage({
        ...graph, causalLinks: [first, candidate],
      }, [issue, other]);
    const matching = group(second);
    expect(matching).toHaveLength(1);
    expect(matching[0]?.causalLinkIds).toEqual(["link:second", "link:wave"]);
    expect(matching[0]?.evidenceIds).toContain("e:downstream");
    expect(groupReadyAuditIssuesForCandidateCoverage({
      ...graph, causalLinks: [second, first],
    }, [other, issue])).toEqual(matching);
    const combined = { route: "static" as const,
      scenarioCausalLinkIds: [first.id, second.id] };
    expect(auditCandidateGroupCoverageIssues(matching, [combined])).toEqual([]);

    for (const candidate of [
      { ...second, evidenceIds: ["e:other-site"] },
      { ...second, evidenceIds: [...second.evidenceIds, "e:other-site"] },
      { ...second, subjectIds: ["objective:other"] },
      { ...second, dimensionEvidence: { ...second.dimensionEvidence, owner: ["e:other-owner"] } },
      { ...second, dimensionEvidence: { ...second.dimensionEvidence, scope: ["e:other-scope"] } },
      { ...second, dimensionEvidence: { owner: ["e:scope"], scope: ["e:owner"] } },
    ]) {
      const separate = group(candidate);
      expect(separate).toHaveLength(2);
      expect(separate.flatMap(item => item.causalLinkIds).sort())
        .toEqual(["link:second", "link:wave"]);
      expect(auditCandidateGroupCoverageIssues(separate, [combined]).join(" "))
        .toMatch(/must match exactly one/);
      expect(auditCandidateGroupCoverageIssues(separate,
        [first.id, second.id].map(id => ({ route: "static", scenarioCausalLinkId: id }))))
        .toEqual([]);
    }
    // Missing direct witnesses cannot establish a common source root,
    // even if another link's evidence ID equals the unwitnessed link ID.
    for (const evidenceIds of [[], [first.id]]) {
      const unsited = { ...graph, causalLinks: [
        { ...first, evidenceIds: [] }, { ...second, evidenceIds },
      ] };
      expect(groupReadyAuditIssuesForCandidateCoverage(unsited, [issue, other]))
        .toHaveLength(2);
    }
  });

  it("keeps independent downstream dependencies separate despite a shared technical owner", () => {
    const secondLink = {
      ...graph.causalLinks[0]!,
      id: "link:arena-cleanup",
      scenarioId: "scenario:cleanup",
      // Same owner, component inventory and generic failure domain; a
      // separate target means this is a different causal dependency.
      toComponentId: "lifecycle:cleanup",
      reason: "Arena cleanup may fail independently of wave progression.",
    };
    const secondIssue = {
      ...issue,
      causalLinkId: secondLink.id,
      scenarioId: secondLink.scenarioId,
      gameplayConsequence: "Cleanup may remain incomplete.",
    };
    const groups = groupReadyAuditIssuesForCandidateCoverage({
      ...graph,
      causalLinks: [...graph.causalLinks, secondLink],
    }, [issue, secondIssue]);
    expect(groups).toHaveLength(2);
    expect(groups.map(group => group.dependencyTargetId).sort()).toEqual([
      "lifecycle:cleanup", "objective:wave",
    ]);
    expect(groups.every(group => group.causalLinkIds.length === 1)).toBe(true);
  });

  it("keeps target identity distinct when the same IDs exchange structural roles", () => {
    const firstLink = {
      ...graph.causalLinks[0]!,
      componentIds: ["runtime:chunks", "lifecycle:cleanup"],
    };
    const secondLink = {
      ...firstLink, id: "link:cleanup", scenarioId: "scenario:cleanup",
      toComponentId: "lifecycle:cleanup",
      componentIds: ["runtime:chunks", "objective:wave"],
    };
    const second = {
      ...issue, causalLinkId: secondLink.id, scenarioId: secondLink.scenarioId,
    };
    const selected = { ...graph, causalLinks: [firstLink, secondLink] };
    const groups = groupReadyAuditIssuesForCandidateCoverage(selected, [issue, second]);
    expect(groups).toHaveLength(2);
    expect(groups.map(group => group.dependencyTargetId).sort())
      .toEqual(["lifecycle:cleanup", "objective:wave"]);
    expect(groupReadyAuditIssuesForCandidateCoverage(selected, [second, issue]))
      .toEqual(groups);
    expect(() => groupReadyAuditIssuesForCandidateCoverage({
      ...selected, causalLinks: [...selected.causalLinks, firstLink],
    }, [issue])).toThrow(/unique causal-link/);
    expect(() => groupReadyAuditIssuesForCandidateCoverage(selected, [
      { ...issue, scenarioId: "scenario:foreign" },
    ])).toThrow(/scenario owner/);
  });

  it("does not borrow Knowledge domains from reused foreign-scenario IDs", () => {
    const enriched = {
      ...graph,
      causalLinks: [{
        ...graph.causalLinks[0]!,
        knowledgeRequirementIds: ["requirement:reused"],
      }],
      knowledgeRequirements: [{
        id: "requirement:reused",
        scenarioId: "scenario:foreign",
        domain: "combat-lifecycle" as const,
        reason: "A foreign scenario owns this requirement, not the wave.",
        capabilityIds: [], dependsOnRequirementIds: [],
        subjectIds: [], componentIds: [],
      }],
    } satisfies GameplayScenarioGraph;
    const [group] = groupReadyAuditIssuesForCandidateCoverage(enriched, [issue]);
    expect(group?.knowledgeDomain).toBeUndefined();
    expect(group?.dependencyTargetId).toBe("objective:wave");
  });

});
}

// Original engine/packages/orchestrator/test/map-classification-routing.test.ts de7ede3ae980ea2ddf3dd94e7c11c6cc018a6848
{
const fingerprint = "a".repeat(64);

const classification = {
  mapType: "COMBAT" as const,
  playerMode: "COOPERATIVE" as const,
  mechanicTags: [
    "MULTI_ARENA" as const,
  ],
  classificationStatus:
    "RESOLVED" as const,
  evidenceRefs: [
    "drive:selected#scripts/main.js",
  ],
};

describe(
  "Map Classification Routing Hint",
  () => {
    it("accepts a resolved classification bound to the selected artifact", () => {
      expect(
        validateMapClassificationRoutingHint(
          {
            artifactFingerprint:
              "sha256:" + fingerprint,
            classification,
          },
          fingerprint,
        ),
      ).toEqual([]);
    });

    it("rejects stale classification from another artifact", () => {
      expect(
        validateMapClassificationRoutingHint(
          {
            artifactFingerprint:
              "b".repeat(64),
            classification,
          },
          fingerprint,
        ).join(" "),
      ).toMatch(/does not match/);
    });

    it("rejects unresolved classification as audit routing input", () => {
      expect(
        validateMapClassificationRoutingHint(
          {
            artifactFingerprint:
              fingerprint,
            classification: {
              ...classification,
              mapType: null,
              playerMode: null,
              classificationStatus:
                "UNRESOLVED",
            },
          },
          fingerprint,
        ).join(" "),
      ).toMatch(/RESOLVED/);
    });
  },
);
}
