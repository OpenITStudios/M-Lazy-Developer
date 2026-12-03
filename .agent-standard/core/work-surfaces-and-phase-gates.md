# Execution and verification

Use the same workflow in every agent and environment. Select tools by their observed capabilities, the target, user authorization and the repository profile.

- Confirm the workspace or repository, selected revision and tool destination when they matter to the action. A provider or host label alone proves no access.
- Follow the [SOP](execution-sop.md#verify) for when to run tests. Use an executor that can exercise the relevant behavior and that the profile permits. Match runtime, device, data and revision to the claim. CI, local and remote execution follow the same rule.
- Source reads establish source facts. Report an executed check only with an observed result tied to its target and revision. If checks are held or unavailable, report the limit and finish feasible authorized source work.
- When acceptance needs another environment, provide one handoff with the revision, outstanding checks and expected results. Follow any repository-specific transition or approval requirements.
