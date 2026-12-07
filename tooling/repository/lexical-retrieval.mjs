import { scoreTextDocuments } from "../../engine/packages/analysis-planner/src/retrieval.ts";
import { existsSync, readFileSync, statSync } from "node:fs";
import { isDocumentSource } from "./resource-catalog.mjs";

const TEXT_CLASSES = new Set([
  "DOCUMENT",
  "KNOWLEDGE",
  "RELIABILITY",
  "SCHEMA",
  "EXAMPLE",
]);

function readableFile(path) {
  if (!existsSync(path)) return false;
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function catalogForResource(resource, jsonCache) {
  let data = jsonCache.get(resource.path);
  if (data === undefined) {
    data = JSON.parse(readFileSync(resource.path, "utf8"));
    jsonCache.set(resource.path, data);
  }
  return data;
}

function knowledgeRecord(resource, jsonCache, lookupsByPath) {
  const data = catalogForResource(resource, jsonCache);
  // Index only within a lexical ranking call. Exact-ID hydration remains a
  // direct lookup; no persisted index or stale cross-request state.
  let fact, relation;
  let lookup = lookupsByPath?.get(resource.path);
  if (lookupsByPath !== undefined && lookup === null) {
    const firstById = (items) => {
      const byId = new Map();
      for (const item of items ?? []) {
        if (item != null && !byId.has(item.id)) byId.set(item.id, item);
      }
      return byId;
    };
    lookup = { facts: firstById(data.facts), relations: firstById(data.relations) };
    lookupsByPath.set(resource.path, lookup);
  } else if (lookupsByPath !== undefined && lookup === undefined) {
    // A single located resource needs no full-catalog index. Promote only
    // on a second lookup of the same catalog within this ranking call.
    lookupsByPath.set(resource.path, null);
  }
  if (lookup) {
    fact = lookup.facts.get(resource.locator);
    relation = lookup.relations.get(resource.locator);
  } else {
    fact = (data.facts ?? []).find((item) => item?.id === resource.locator);
    relation = (data.relations ?? []).find((item) => item?.id === resource.locator);
  }
  if (fact !== undefined && relation !== undefined) {
    throw new Error("Ambiguous Knowledge locator: " + resource.locator);
  }
  return {
    data,
    entry: fact ?? relation,
    kind: fact !== undefined ? "fact" : "relation",
  };
}

function resourceText(resource, jsonCache, lookupsByPath) {
  if (!readableFile(resource.path)) return undefined;

  if (
    resource.class === "KNOWLEDGE" &&
    resource.locator !== undefined &&
    resource.path.endsWith(".json")
  ) {
    const { entry } = knowledgeRecord(resource, jsonCache, lookupsByPath);
    if (entry === undefined) return undefined;

    return [
      entry.id,
      entry.domain,
      entry.subject,
      ...(typeof entry.statement === "string"
        ? [entry.statement]
        : [entry.kind, entry.object, entry.diagnosticHint]),
      ...(entry.capabilityTags ?? []),
      ...(entry.riskSurfaces ?? []),
      ...(entry.diagnosticHints ?? []),
      ...(entry.causalConsequences ?? []),
    ]
      .filter(Boolean)
      .join("\n");
  }

  return readFileSync(resource.path, "utf8");
}

// Read a selected Knowledge record only after retrieval has ranked resource IDs.
// The original catalog remains authoritative; no second knowledge store is made.
export function readKnowledgeResourceContext(resource, jsonCache = new Map()) {
  if (
    resource.class !== "KNOWLEDGE" ||
    typeof resource.locator !== "string" ||
    !resource.path.endsWith(".json")
  ) return undefined;
  if (!readableFile(resource.path)) {
    throw new Error("Selected Knowledge catalog is unavailable: " + resource.path);
  }

  const { data, entry, kind } = knowledgeRecord(resource, jsonCache);
  if (entry === undefined) {
    throw new Error("Selected Knowledge locator is missing: " + resource.id);
  }
  if (!Array.isArray(entry.sourceIds) || entry.sourceIds.length === 0) {
    throw new Error("Selected Knowledge has no provenance: " + resource.id);
  }
  const sourcesById = new Map(
    (data.sources ?? []).map((source) => [source.id, source]),
  );
  const sources = entry.sourceIds.map((id) => {
    const source = sourcesById.get(id);
    if (source === undefined) {
      throw new Error("Knowledge provenance is unresolved: " + resource.id + " -> " + id);
    }
    return { ...source };
  });

  return {
    kind,
    subject: entry.subject,
    summary: kind === "fact"
      ? entry.statement
      : entry.subject + " " + entry.kind + " " + entry.object,
    classification: entry.classification ?? "unspecified",
    applicability: entry.applicability,
    // Only the current map/profile may decide whether a fact applies.
    applicabilityStatus: "NOT_EVALUATED",
    sourceIds: [...entry.sourceIds],
    sources,
    ...(kind === "fact"
      ? {
          capabilityTags: [...(entry.capabilityTags ?? [])],
          riskSurfaces: [...(entry.riskSurfaces ?? [])],
          diagnosticHints: [...(entry.diagnosticHints ?? [])],
        }
      : {
          relation: {
            kind: entry.kind,
            object: entry.object,
            ...(entry.diagnosticHint === undefined
              ? {}
              : { diagnosticHint: entry.diagnosticHint }),
            ...(entry.causalConsequences === undefined
              ? {}
              : { causalConsequences: [...entry.causalConsequences] }),
          },
        }),
  };
}

export function scoreResourcesLexically(resources, query, jsonCache = new Map()) {
  const lookupsByPath = new Map();
  const documents = resources
    .filter((resource) => TEXT_CLASSES.has(resource.class) || isDocumentSource(resource))
    .filter((resource) => resource.lifecycle === "ACTIVE")
    .flatMap((resource) => {
      const text = resourceText(resource, jsonCache, lookupsByPath);
      return text === undefined
        ? []
        : [{ id: resource.id, text }];
    });

  lookupsByPath.clear();
  return scoreTextDocuments(documents, query);
}

export function scoreSectionsLexically(sections, query, byPath = new Map()) {
  for (const section of sections) {
    if (byPath.has(section.path) || !readableFile(section.path)) continue;

    const lines = readFileSync(section.path, "utf8")
      .replaceAll("\r\n", "\n")
      .split("\n");
    byPath.set(section.path, lines);
  }

  const documents = sections.flatMap((section) => {
    const lines = byPath.get(section.path);
    if (lines === undefined) return [];

    const start = Math.max(0, section.startLine - 1);
    const end = Math.min(lines.length, section.endLine);
    return [{
      id: section.id,
      text: [
        section.heading,
        ...lines.slice(start, end),
      ].join("\n"),
    }];
  });

  return scoreTextDocuments(documents, query);
}