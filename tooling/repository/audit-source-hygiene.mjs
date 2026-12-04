import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, relative, resolve } from "node:path";
import { importSpecifiers, pureReExportSpecifier, resolveRelativeSourceImport } from "./source-import-specifiers.mjs";

const ROOT = process.cwd();
const SOURCE_ROOTS = ["apps", "engine/packages", "engine/analyzers", "engine/adapters"];
const SOURCE_EXTENSIONS = [".ts", ".tsx", ".mts", ".cts", ".js", ".mjs", ".cjs"];
const SKIP_DIRS = new Set(["node_modules", "dist", "coverage", "test", "tests", "fixtures", "__tests__"]);

function walk(dir, skipTests = true) {
  const output = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) {
      if (skipTests && SKIP_DIRS.has(entry.name)) continue;
      if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "coverage") continue;
      output.push(...walk(full, skipTests));
    } else if (entry.isFile() && SOURCE_EXTENSIONS.includes(extname(entry.name))) {
      output.push(full);
    }
  }
  return output;
}

function resolveRelativeImport(fromFile, specifier) {
  const result = resolveRelativeSourceImport(fromFile, specifier, ROOT);
  return result.status === "RESOLVED" ? result.path : undefined;
}

function packageName(specifier) {
  if (specifier.startsWith("@")) return specifier.split("/").slice(0, 2).join("/");
  return specifier.split("/")[0];
}

const aliasesJsonOnly = process.argv.includes("--aliases-json");
const productionFiles = aliasesJsonOnly ? [] : SOURCE_ROOTS.flatMap((rootName) => {
  const root = resolve(ROOT, rootName);
  return existsSync(root) ? walk(root, true) : [];
});

const inbound = new Map(productionFiles.map((file) => [file, 0]));
const externalUsage = new Map();
const externalUsageFiles = new Map();

for (const file of productionFiles) {
  const text = readFileSync(file, "utf8");
  for (const { specifier } of importSpecifiers(file, text)) {
    if (!specifier) continue;

    if (specifier.startsWith(".")) {
      const target = resolveRelativeImport(file, specifier);
      if (target && inbound.has(target)) inbound.set(target, (inbound.get(target) ?? 0) + 1);
      continue;
    }

    if (specifier.startsWith("node:")) continue;
    const pkg = packageName(specifier);
    externalUsage.set(pkg, (externalUsage.get(pkg) ?? 0) + 1);
    if (!externalUsageFiles.has(pkg)) externalUsageFiles.set(pkg, new Set());
    externalUsageFiles.get(pkg).add(relative(ROOT, file).replaceAll("\\", "/"));
  }
}

function isEntrypoint(file) {
  const rel = relative(ROOT, file).replaceAll("\\", "/");
  return /\/src\/index\.(?:ts|tsx|mts|cts|js|mjs|cjs)$/.test(rel) ||
    /^apps\/[^/]+\/src\/main\.(?:ts|tsx|mts|cts|js|mjs|cjs)$/.test(rel) ||
    rel === "apps/cli/src/audit.ts";
}

const orphanCandidates = [...inbound.entries()]
  .filter(([file, count]) => count === 0 && !isEntrypoint(file))
  .map(([file]) => relative(ROOT, file).replaceAll("\\", "/"))
  .sort();

// Legacy Orchestrator export aliases are not independent implementations.
// Include in-repository tests when identifying direct consumers; this remains
// informational because third-party deep imports cannot be enumerated here.
const orchestratorSource = resolve(ROOT, "engine/packages/orchestrator/src");
// Include root-to-root named compatibility exports as well as family aliases.
const aliasTargets = new Map();
if (existsSync(orchestratorSource)) {
  for (const entry of readdirSync(orchestratorSource, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".ts") || entry.name === "index.ts") continue;
    const file = resolve(orchestratorSource, entry.name);
    const specifier = pureReExportSpecifier(file, readFileSync(file, "utf8"));
    const match = specifier?.match(/^\.\/(?:(arena|core|inspection|diagnosis|repair|reliability|reporting|workflow|release)\/)?[^/]+\.js$/);
    if (!match) continue;
    aliasTargets.set(file, { specifier, family: match[1] ?? "root" });
  }
}
const flatAliasFiles = [...aliasTargets.keys()];
const aliasSet = new Set(flatAliasFiles);
const aliasConsumers = new Map(flatAliasFiles.map((file) => [file, new Set()]));
const inspectRoots = ["apps", "engine", "tooling", ".agents", "experiments"];
let scannedConsumerSourceFiles = 0;
for (const root of inspectRoots) {
  const full = resolve(ROOT, root);
  if (!existsSync(full)) continue;
  for (const file of walk(full, false)) {
    // Re-export chains are consumers too. Do not hide an upstream alias
    // when estimating whether its target path can be retired.
    scannedConsumerSourceFiles += 1;
    const sourceText = readFileSync(file, "utf8");
    for (const { specifier } of importSpecifiers(file, sourceText)) {
      if (!specifier.startsWith(".")) continue;
      const result = resolveRelativeSourceImport(file, specifier, ROOT);
      // An ambiguous import is a potential consumer, never deletion proof.
      for (const target of result.candidates) {
        if (aliasSet.has(target)) {
          aliasConsumers.get(target).add(relative(ROOT, file).replaceAll("\\", "/"));
        }
      }
    }
    // Keep literal CommonJS require mentions as conservative alias candidates.
    // They are not verified runtime bindings or dependency-graph edges.
    for (const match of sourceText.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g)) {
      if (!match[1].startsWith(".")) continue;
      const result = resolveRelativeSourceImport(file, match[1], ROOT);
      for (const target of result.candidates) {
        if (aliasSet.has(target)) {
          aliasConsumers.get(target).add(relative(ROOT, file).replaceAll("\\", "/"));
        }
      }
    }
  }
}
const noInRepoConsumer = flatAliasFiles.filter(
  (file) => aliasConsumers.get(file).size === 0,
);

// Machine-readable projection of the same alias/consumer evidence; no second registry.
if (aliasesJsonOnly) {
  const aliases = flatAliasFiles.map((file) => {
    const { specifier, family } = aliasTargets.get(file);
    const resolvedTarget = resolveRelativeImport(file, specifier);
    const targetIsReExport = resolvedTarget !== undefined &&
      pureReExportSpecifier(resolvedTarget, readFileSync(resolvedTarget, "utf8")) !== undefined;
    return {
      alias: relative(ROOT, file).replaceAll("\\", "/"),
      canonicalTarget: resolvedTarget
        ? relative(ROOT, resolvedTarget).replaceAll("\\", "/")
        : null,
      canonicalTargetResolved: Boolean(resolvedTarget),
      // canonicalTarget is the resolved direct target, not proof of a
      // final implementation when it is itself a re-export.
      targetIsReExport,
      family,
      internalConsumers: [...aliasConsumers.get(file)].sort(),
      externalConsumersVerified: false,
    };
  }).sort((a, b) => a.alias.localeCompare(b.alias));
  console.log(JSON.stringify({
    scope: "static-in-repository-source-and-test-imports",
    scannedConsumerSourceFiles,
    scannedConsumerRoots: inspectRoots,
    completeExternalCompatibilityProof: false,
    totalAliases: aliases.length,
    aliasesWithInternalConsumers: aliases.filter((item) => item.internalConsumers.length > 0).length,
    aliasesWithoutResolvedInternalConsumers: aliases.filter((item) => item.internalConsumers.length === 0).length,
    aliasesWithMissingCanonicalTargets: aliases.filter((item) => !item.canonicalTargetResolved).length,
    aliases,
  }, null, 2));
  process.exit(0);
}

const pkg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
const declaredRuntime = Object.keys({
  ...(pkg.dependencies ?? {}),
  ...(pkg.optionalDependencies ?? {}),
}).sort();
const declaredOptional = Object.keys(pkg.optionalDependencies ?? {}).sort();
const declaredDev = Object.keys(pkg.devDependencies ?? {}).sort();

console.log("Source hygiene audit (report-only)");
console.log("  production source files:", productionFiles.length);
console.log("  orphan candidates:", orphanCandidates.length);
console.log("");
console.log("Orphan production-file candidates:");
if (orphanCandidates.length === 0) {
  console.log("  none");
} else {
  for (const file of orphanCandidates.slice(0, 40)) console.log("  " + file);
  if (orphanCandidates.length > 40) console.log(`  ... and ${orphanCandidates.length - 40} more`);
}

console.log("");
console.log("Legacy Orchestrator alias consumers (source and tests; report-only):");
console.log("  flat re-export aliases:", flatAliasFiles.length);
console.log("  aliases with in-repository consumers:", flatAliasFiles.length - noInRepoConsumer.length);
console.log("  aliases without resolved in-repository consumers:", noInRepoConsumer.length);
console.log("  zero-consumer candidates are NOT safe-delete proof: external deep imports may exist.");
const aliasFamilies = new Map();
for (const alias of flatAliasFiles) {
  const { family } = aliasTargets.get(alias);
  const current = aliasFamilies.get(family) ?? { aliases: 0, referenced: 0, unreferenced: [] };
  current.aliases += 1;
  if ((aliasConsumers.get(alias)?.size ?? 0) > 0) current.referenced += 1;
  else current.unreferenced.push(relative(ROOT, alias).replaceAll("\\", "/"));
  aliasFamilies.set(family, current);
}
console.log("  Breakdown by canonical family (report-only):");
for (const [family, entry] of [...aliasFamilies].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`    ${family}: ${entry.aliases} aliases, ${entry.referenced} referenced, ${entry.unreferenced.length} with no resolved in-repository consumer`);
}
console.log("  Alias candidates without resolved in-repository consumers (not deletion authorization):");
for (const alias of noInRepoConsumer.sort()) {
  console.log("    " + relative(ROOT, alias).replaceAll("\\", "/"));
}
for (const alias of flatAliasFiles.sort()) {
  const consumers = [...aliasConsumers.get(alias)].sort();
  if (consumers.length === 0) continue;
  console.log("  " + relative(ROOT, alias).replaceAll("\\", "/") + " <- " + consumers.join(", "));
}
console.log("");
console.log("External package imports from production source:");
if (externalUsage.size === 0) {
  console.log("  none");
} else {
  for (const [name, count] of [...externalUsage.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const files = [...(externalUsageFiles.get(name) ?? [])].sort();
    console.log(`  ${name}: ${count}`);
    for (const file of files) console.log(`    - ${file}`);
  }
}

console.log("");
console.log("Declared runtime dependencies with no production import:");
for (const name of declaredRuntime.filter((name) => !externalUsage.has(name))) {
  console.log("  " + name);
}

console.log("");
console.log("Declared optional runtime dependencies:");
for (const name of declaredOptional) console.log("  " + name);

console.log("");
console.log("Declared dev dependencies:");
for (const name of declaredDev) console.log("  " + name);

console.log("");
console.log("This audit is informational. Review candidates before deleting code or dependencies.");
