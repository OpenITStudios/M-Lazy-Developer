import type { CatalogResource } from "../../engine/packages/analysis-planner/src/retrieval.js";
import type { DocumentSection } from "../../engine/packages/analysis-planner/src/section-retrieval.js";

/** Source metadata consumed by the canonical document-section indexer. */
export function indexDocumentSections(
  resource: CatalogResource,
  linesByPath?: Map<string, readonly string[]>,
): DocumentSection[];
export function buildDocumentSectionIndex(
  catalog?: { resources: readonly CatalogResource[] },
  linesByPath?: Map<string, readonly string[]>,
): {
  schemaVersion: 1;
  sections: DocumentSection[];
};
