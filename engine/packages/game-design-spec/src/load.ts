import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { assertGameDesignSpec } from "./validate.js";
import type { GameDesignIntentRule, GameDesignSpec } from "./types.js";

export async function loadGameDesignSpec(path: string): Promise<GameDesignSpec> {
  return assertGameDesignSpec(JSON.parse(await readFile(path, "utf8")) as unknown);
}

/** Operator-attested approval of exact JSON bytes and explicitly selected rules.
 * The operator must actually obtain chat approval; this is not external authentication. */
export interface ApprovedGameDesignInput {
  readonly designJson: string;
  readonly approval: {
    readonly confirmed: true;
    readonly mapFingerprint: string;
    readonly designFingerprint: string;
    readonly ruleIds: readonly string[];
  };
}

/** Expected-behavior input, never a selected-map implementation witness. */
export interface BoundApprovedGameDesign {
  readonly mapFingerprint: string;
  readonly designFingerprint: string;
  readonly designId: string;
  readonly sourceReference: string;
  readonly scope?: GameDesignSpec["scope"];
  readonly rules: readonly {
    readonly locator: string;
    readonly rule: GameDesignIntentRule;
  }[];
  readonly coverage: "NOT_EVALUATED";
}

/** Only explicitly approved intentRules are in this bounded intake contract.
 * Mechanics prose, invariants and behaviorConstraints are not executable. */
export function bindApprovedGameDesign(
  input: ApprovedGameDesignInput,
  selectedMapFingerprint: string,
): BoundApprovedGameDesign {
  const sha = /^[a-f0-9]{64}$/;
  const approval = input?.approval;
  if (typeof selectedMapFingerprint !== "string" || !sha.test(selectedMapFingerprint) ||
      approval?.confirmed !== true ||
      approval.mapFingerprint !== selectedMapFingerprint ||
      typeof input.designJson !== "string" ||
      typeof approval.designFingerprint !== "string" ||
      !sha.test(approval.designFingerprint) ||
      createHash("sha256").update(input.designJson, "utf8").digest("hex") !==
        approval.designFingerprint ||
      !Array.isArray(approval.ruleIds) || approval.ruleIds.length === 0 ||
      approval.ruleIds.some(id => typeof id !== "string" || !id.trim()) ||
      new Set(approval.ruleIds).size !== approval.ruleIds.length) {
    throw new Error("Approved Game Design requires matching map/design SHA-256 and explicit rule approval.");
  }
  const design = assertGameDesignSpec(JSON.parse(input.designJson));
  if (design.status !== "approved" ||
      (design.source.kind !== "authored-spec" && design.source.kind !== "client-brief")) {
    throw new Error("Only independently authored or client-approved Game Design is accepted.");
  }
  if (design.scope !== undefined &&
      (!design.scope || typeof design.scope !== "object" ||
        Array.isArray(design.scope) ||
        Object.keys(design.scope).some(key => key !== "mapId" && key !== "modeId") ||
        Object.values(design.scope).some(value => typeof value !== "string" || !value.trim()))) {
    throw new Error("Invalid Game Design scope.");
  }
  const approvedIds = new Set(approval.ruleIds);
  const rules = (design.intentRules ?? []).flatMap((rule, index) => {
    if (!approvedIds.has(rule.id)) return [];
    // Unknown rule fields/conditions must never be silently ignored.
    if (!["required", "forbidden", "allowed", "unspecified"].includes(rule.outcome) ||
        rule.appliesWhen?.actorTypes?.some(actor => !["player", "entity", "system"].includes(actor)) ||
        Object.keys(rule).some(key => ![
      "id", "statement", "subjectIds", "outcome", "appliesWhen",
      "exceptions", "determinism",
    ].includes(key)) ||
        (rule.appliesWhen !== undefined &&
          (!rule.appliesWhen || typeof rule.appliesWhen !== "object" ||
            Array.isArray(rule.appliesWhen) ||
            Object.keys(rule.appliesWhen).some(key => ![
              "modes", "phases", "actorTypes", "stateTags",
            ].includes(key)))) ||
        (rule.exceptions !== undefined &&
          (!Array.isArray(rule.exceptions) || rule.exceptions.some(exception =>
            !exception || typeof exception !== "object" || Array.isArray(exception) ||
            Object.keys(exception).some(key => !["id", "statement", "stateTags"].includes(key)))))) {
      throw new Error("Unsupported approved Game Design rule scope: " + rule.id);
    }
    return [{ locator: "/intentRules/" + index, rule }];
  });
  if (rules.length !== approvedIds.size) {
    throw new Error("Approved Game Design rule IDs do not match the exact design.");
  }
  return {
    mapFingerprint: selectedMapFingerprint,
    designFingerprint: approval.designFingerprint,
    designId: design.id,
    sourceReference: design.source.reference,
    ...(design.scope === undefined ? {} : { scope: design.scope }),
    rules,
    coverage: "NOT_EVALUATED",
  };
}
