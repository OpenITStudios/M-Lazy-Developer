import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { readDocumentMetadata } from "./document-metadata.mjs";

const DOC_DOMAINS = ["product", "artifacts", "analysis", "repair", "validation", "system", "examples"];

function slug(value) {
  return value
    .replace(/\.md$/i, "")
    .replace(/\.json$/i, "")
    .replace(/\.schema$/i, "")
    .replace(/[^a-zA-Z0-9.-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function addResource(resources, seen, resource) {
  if (seen.has(resource.id)) throw new Error("Duplicate Resource Catalog id: " + resource.id);
  seen.add(resource.id);
  resources.push(resource);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function catalogDocuments(resources, seen) {
  const rootPath = "docs/README.md";
  const rootText = readFileSync(rootPath, "utf8");
  const rootMetadata = readDocumentMetadata(
    rootText,
    rootPath,
  );
  addResource(resources, seen, {
    ...rootMetadata,
    path: rootPath,
  });

  for (const domain of DOC_DOMAINS) {
    const dir = join("docs", domain);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
      const path = join(dir, entry.name).replaceAll("\\", "/");
      const text = readFileSync(path, "utf8");
      const metadata = readDocumentMetadata(
        text,
        path,
      );
      addResource(resources, seen, {
        ...metadata,
        path,
      });
    }
  }
}

// The imported package uses the same six-field metadata contract.
// Keep archived donor evidence out of the active catalog; its original
// package history reader remains available for explicit historical review.
function catalogDocumentPackage(resources, seen) {
  const root = "document/docs";
  const legacyHistory = new Set([
    "document/docs/knowledge/decisions/buildit-parity-reassessment.md",
    "document/docs/knowledge/decisions/operating-parity-gates.md",
    "document/docs/knowledge/reviews/astra-routing-pilot.md",
  ]);
  function visit(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name).replaceAll("\\", "/");
      if (path === root + "/knowledge/reviews/history" || legacyHistory.has(path)) continue;
      if (entry.isDirectory()) {
        visit(path);
      } else if (entry.isFile() && entry.name.endsWith(".md")) {
        const metadata = readDocumentMetadata(readFileSync(path, "utf8"), path);
        if (metadata.authority === "HISTORICAL" || metadata.lifecycle !== "ACTIVE") continue;
        addResource(resources, seen, { ...metadata, path });
      }
    }
  }
  visit(root);
}

// Production Markdown has its own established content contracts and Skill
// frontmatter. Derive SOURCE addresses from the bounded package layout.
export function isDocumentSource(resource) {
  return resource.class === "SOURCE" &&
    resource.id.startsWith("source.prd-") &&
    resource.path.startsWith("document/") && resource.path.endsWith(".md");
}

function catalogProductionSources(resources, seen) {
  const kit = "document/kits/prd-creator";
  const skills = "document/.agents/skills";
  function visit(directory, relativeRoot) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name).replaceAll("\\", "/");
      if (entry.isDirectory()) {
        visit(path, relativeRoot);
      } else if (entry.isFile() && entry.name.endsWith(".md")) {
        const rel = path.slice(relativeRoot.length + 1);
        const skill = relativeRoot === skills;
        const domain = skill ? "prd-design" :
          rel.startsWith("voice/") ? "prd-voice" :
          rel.startsWith("production-assets/sfx/") || rel === "production-assets/SOUND-EFFECTS.md"
            ? "prd-sfx" : "prd-design";
        const historical = rel === "voice/references/aftershock/README.md";
        const reference = historical || rel.includes("/references/") ||
          (skill && rel.startsWith("prd-toolkit-development/"));
        addResource(resources, seen, {
          id: "source." + domain + "." + (skill ? "skill." : "kit.") +
            rel.split("/").map(slug).join("."),
          class: "SOURCE",
          domain,
          authority: historical ? "HISTORICAL" : reference ? "REFERENCE" : "CANONICAL",
          lifecycle: "ACTIVE",
          path,
        });
      }
    }
  }
  visit(kit, kit);
  visit(skills, skills);
}

function modulesFromOwnership(path, field) {
  const data = readJson(path);
  const result = [];
  for (const config of Object.values(data.groups ?? {})) {
    for (const value of config[field] ?? []) result.push(value);
  }
  return result;
}


function catalogExamples(resources, seen) {
  const root = "docs/examples";
  if (!existsSync(root)) return;

  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (entry.name === "README.md") continue;
    if (entry.name.endsWith(".md")) continue;

    const path = join(root, entry.name).replaceAll("\\", "/");
    addResource(resources, seen, {
      id: "example.examples." + slug(entry.name.replace(/\.example(?=\.)/i, "")),
      class: "EXAMPLE",
      domain: "examples",
      authority: "REFERENCE",
      path,
      lifecycle: "ACTIVE",
    });
  }
}


function catalogStandaloneSources(resources, seen) {
  for (const resource of [
    {
      id: "source.rules.agent-policy",
      class: "SOURCE",
      domain: "rules",
      authority: "CANONICAL",
      path: "AGENTS.md",
      lifecycle: "ACTIVE",
    },
    {
      id: "source.rules.github-policy",
      class: "SOURCE",
      domain: "rules",
      authority: "CANONICAL",
      path: "GITHUB_RULES.md",
      lifecycle: "ACTIVE",
    },
    {
      id: "source.rules.improve-system-skill",
      class: "SOURCE",
      domain: "rules",
      authority: "CANONICAL",
      path: ".agents/skills/m-bedrock-system-improvement/SKILL.md",
      lifecycle: "ACTIVE",
    },
    {
      id: "source.rules.test-map-skill",
      class: "SOURCE",
      domain: "rules",
      authority: "CANONICAL",
      path: ".agents/skills/m-bedrock-map-testing/SKILL.md",
      lifecycle: "ACTIVE",
    },
    {
      id: "source.rules.capabilities",
      class: "SOURCE",
      domain: "rules",
      authority: "CANONICAL",
      path: "engine/rules/capabilities",
      lifecycle: "ACTIVE",
    },
    {
      id: "source.runtime.bedrock-reliability-harness",
      class: "SOURCE",
      domain: "runtime",
      authority: "CANONICAL",
      path: "engine/runtime/bedrock-reliability-harness",
      lifecycle: "ACTIVE",
    },
    {
      id: "source.runtime.lab",
      class: "SOURCE",
      domain: "runtime",
      authority: "CANONICAL",
      path: "engine/runtime/lab",
      lifecycle: "ACTIVE",
    },
    {
      id: "source.design.design-system",
      class: "SOURCE",
      domain: "design",
      authority: "CANONICAL",
      path: "engine/design",
      lifecycle: "ACTIVE",
    },
  ]) {
    if (!existsSync(resource.path)) continue;
    addResource(resources, seen, resource);
  }
}

function catalogSourceModules(resources, seen) {
  const groups = [
    ["package", "engine/packages", "engine/packages/ownership.json", "modules"],
    ["analyzer", "engine/analyzers", "engine/analyzers/ownership.json", "modules"],
    ["adapter", "engine/adapters", "engine/adapters/ownership.json", "modules"],
    ["app", "apps", "apps/ownership.json", "entries"],
    ["tooling", "tooling", "tooling/ownership.json", "entries"],
  ];

  for (const [domain, root, ownershipPath, field] of groups) {
    for (const name of modulesFromOwnership(ownershipPath, field)) {
      const path = join(root, name).replaceAll("\\", "/");
      if (!existsSync(path)) continue;
      addResource(resources, seen, {
        id: "source." + domain + "." + slug(name),
        class: "SOURCE",
        domain,
        authority: "CANONICAL",
        path,
        lifecycle: "ACTIVE",
      });
    }
  }
}

function registerFactCatalog(
  resources,
  seen,
  path,
  authority,
  knowledgeCache,
) {
  const catalog = readJson(path);
  knowledgeCache?.set(path, catalog);

  const entries = [
    ...(catalog.facts ?? []),
    ...(catalog.relations ?? []),
  ];

  for (const entry of entries) {
    if (
      typeof entry.id !== "string" ||
      !entry.id.trim() ||
      typeof entry.domain !== "string" ||
      !entry.domain.trim()
    ) {
      throw new Error(
        "Invalid knowledge fact/relation in " + path,
      );
    }

    addResource(resources, seen, {
      id: "knowledge." + entry.id,
      class: "KNOWLEDGE",
      domain: slug(entry.domain),
      authority,
      path,
      locator: entry.id,
      lifecycle: "ACTIVE",
    });
  }
}

function catalogKnowledge(resources, seen, knowledgeCache) {
  const ownership = readJson("engine/knowledge/ownership.json");

  for (const config of Object.values(ownership.groups ?? {})) {
    for (const file of config.files ?? []) {
      registerFactCatalog(
        resources,
        seen,
        join("engine/knowledge", file).replaceAll("\\", "/"),
        "REFERENCE",
        knowledgeCache,
      );
    }
  }

  const engineering = readJson(
    "engine/contracts/engineering/ownership.json",
  );

  for (const config of Object.values(engineering.groups ?? {})) {
    for (const file of config.files ?? []) {
      registerFactCatalog(
        resources,
        seen,
        join(
          "engine/contracts/engineering/catalogs",
          file,
        ).replaceAll("\\", "/"),
        "CANONICAL",
        knowledgeCache,
      );
    }
  }
}


function reliabilityFiles(root) {
  if (!existsSync(root)) return [];

  return readdirSync(root, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(root, entry.name);
      if (entry.isDirectory()) return reliabilityFiles(path);
      if (!entry.isFile()) return [];
      if (entry.name === "README.md") return [];
      if (!/\.(?:json|md)$/i.test(entry.name)) return [];
      return [path];
    })
    .sort();
}

function catalogReliability(resources, seen) {
  for (const [bucket, authority] of [
    ["catalogs", "REFERENCE"],
    ["corpus", "REFERENCE"],
    ["history", "HISTORICAL"],
  ]) {
    const root = "engine/reliability/" + bucket;

    for (const rawPath of reliabilityFiles(root)) {
      if (
        bucket === "history" &&
        !rawPath.endsWith(".json")
      ) {
        continue;
      }
      const path = rawPath.replaceAll("\\", "/");
      const rel = relative(root, rawPath).replaceAll("\\", "/");
      addResource(resources, seen, {
        id:
          "reliability." +
          bucket +
          "." +
          slug(rel),
        class: "RELIABILITY",
        domain: bucket,
        authority,
        path,
        lifecycle: "ACTIVE",
      });
    }
  }
}

function walkJson(root) {
  const result = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) result.push(...walkJson(path));
    else if (entry.isFile() && entry.name.endsWith(".json")) result.push(path);
  }
  return result;
}


function fixtureFiles(root) {
  if (!existsSync(root)) return [];

  return readdirSync(root, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(root, entry.name);
      if (entry.isDirectory()) return fixtureFiles(path);
      if (!entry.isFile()) return [];
      if (entry.name === "README.md") return [];
      return [path];
    })
    .sort();
}

function catalogFixtures(resources, seen) {
  const root = "engine/fixtures";

  for (const rawPath of fixtureFiles(root)) {
    const path = rawPath.replaceAll("\\", "/");
    const rel = relative(root, rawPath).replaceAll("\\", "/");
    addResource(resources, seen, {
      id: "reliability.fixtures." + slug(rel),
      class: "RELIABILITY",
      domain: "fixtures",
      authority: "REFERENCE",
      path,
      lifecycle: "ACTIVE",
    });
  }
}

function catalogSchemas(resources, seen) {
  const designSchema = "engine/design/schema/v1.schema.json";
  if (existsSync(designSchema)) {
    addResource(resources, seen, {
      id: "schema.design.v1",
      class: "SCHEMA",
      domain: "design",
      authority: "CANONICAL",
      path: designSchema,
      lifecycle: "ACTIVE",
    });
  }

  for (const rawPath of walkJson("engine/schemas")) {
    const path = rawPath.replaceAll("\\", "/");
    const rel = relative("engine/schemas", rawPath).replaceAll("\\", "/");
    const parts = rel.split("/");
    const domain = slug(parts.length > 1 ? parts[0] : "engine");
    const name = slug(parts.slice(1).join("-") || parts[0]);
    addResource(resources, seen, {
      id: "schema." + domain + "." + name,
      class: "SCHEMA",
      domain,
      authority: "CANONICAL",
      path,
      lifecycle: "ACTIVE",
    });
  }
}

// The Catalog owns physical resource identity; Graph reuses the same check
// for caller-supplied catalogs. Located facts can share their source file.
export function indexPhysicalResources(catalog) {
  const byPath = new Map();
  for (const resource of catalog.resources) {
    if (resource.lifecycle !== "ACTIVE" || resource.locator !== undefined) continue;
    const previous = byPath.get(resource.path);
    if (previous !== undefined && previous.id !== resource.id) {
      throw new Error("Multiple physical Catalog resources share one path: " + resource.path);
    }
    byPath.set(resource.path, resource);
  }
  return byPath;
}

// Optional caller-owned snapshot for a single retrieval; never a persisted store.
export function buildResourceCatalog(knowledgeCache) {
  const resources = [];
  const seen = new Set();

  catalogDocuments(resources, seen);
  catalogDocumentPackage(resources, seen);
  catalogProductionSources(resources, seen);
  catalogExamples(resources, seen);
  catalogSourceModules(resources, seen);
  catalogStandaloneSources(resources, seen);
  catalogKnowledge(resources, seen, knowledgeCache);
  catalogReliability(resources, seen);
  catalogFixtures(resources, seen);
  catalogSchemas(resources, seen);

  resources.sort((a, b) => a.id.localeCompare(b.id));
  const catalog = { schemaVersion: 1, resources };
  indexPhysicalResources(catalog);
  return catalog;
}

export function resourceIdForDocumentPath(path) {
  const normalized = path.replaceAll("\\", "/");
  return readDocumentMetadata(
    readFileSync(normalized, "utf8"),
    normalized,
  ).id;
}