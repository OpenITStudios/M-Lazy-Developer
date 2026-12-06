import { readFileSync } from "node:fs";
import { buildResourceCatalog, isDocumentSource } from "./resource-catalog.mjs";

const HEADING = /^(#{2,3})\s+(.+?)\s*$/;

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function uniqueAnchor(base, used) {
  const initial = base || "section";
  let count = used.get(initial) ?? 0;
  let anchor = count === 0 ? initial : initial + "-" + (count + 1);
  while (used.has(anchor)) {
    count += 1;
    anchor = initial + "-" + (count + 1);
  }
  used.set(initial, count + 1);
  used.set(anchor, anchor === initial ? count + 1 : 1);
  return anchor;
}

function contentStartLine(lines) {
  if (lines[0]?.trim() !== "---") return 1;

  for (let index = 1; index < lines.length; index += 1) {
    if (lines[index]?.trim() === "---") return index + 2;
  }

  return 1;
}

export function indexDocumentSections(resource, linesByPath) {
  if (resource.class !== "DOCUMENT" && !isDocumentSource(resource)) return [];

  let lines = linesByPath?.get(resource.path);
  if (lines === undefined) {
    lines = readFileSync(resource.path, "utf8").replaceAll("\r\n", "\n").split("\n");
    linesByPath?.set(resource.path, lines);
  }
  const start = contentStartLine(lines);
  const headings = [];
  const usedAnchors = new Map();
  let fence;

  for (let index = start - 1; index < lines.length; index += 1) {
    const line = lines[index];
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence !== undefined) {
      if (marker && marker[1][0] === fence[0] &&
          marker[1].length >= fence.length && marker[2].trim() === "") {
        fence = undefined;
      }
      continue;
    }
    if (marker) {
      fence = marker[1];
      continue;
    }
    const match = line.match(HEADING);
    if (!match) continue;

    const heading = match[2].trim();
    const anchor = uniqueAnchor(slug(heading), usedAnchors);

    headings.push({
      heading,
      level: match[1].length,
      line: index + 1,
      anchor,
    });
  }

  return headings.map((heading, index) => {
    const next = headings[index + 1];
    const endLine =
      next === undefined
        ? lines.length
        : Math.max(heading.line, next.line - 1);

    return {
      id: resource.id + "#" + heading.anchor,
      documentId: resource.id,
      path: resource.path,
      heading: heading.heading,
      level: heading.level,
      anchor: heading.anchor,
      startLine: heading.line,
      endLine,
    };
  });
}

// Optional caller-owned line snapshot for indexing and scoring one selection.
export function buildDocumentSectionIndex(catalog = buildResourceCatalog(), linesByPath) {
  const sections = catalog.resources
    .filter(
      (resource) =>
        (resource.class === "DOCUMENT" || isDocumentSource(resource)) &&
        resource.lifecycle === "ACTIVE",
    )
    .flatMap(resource => indexDocumentSections(resource, linesByPath))
    .sort((left, right) => left.id.localeCompare(right.id));

  return {
    schemaVersion: 1,
    sections,
  };
}