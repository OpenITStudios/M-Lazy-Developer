/** Compatibility import surface. The single issue projection owner now
 * evaluates both statuses; this path does not run a separate analysis.
 */
export {
  projectNeedValidationAuditIssues,
  projectNeedValidationAuditIssues as projectAllNeedValidationAuditIssues,
  projectAllAuditIssues,
} from "./map-audit-issue-projection.js";
