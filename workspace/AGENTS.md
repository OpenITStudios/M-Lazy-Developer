# Workspace Agent Rules

Use `workspace/README.md` as the canonical workspace layout contract. Do not duplicate that tree here.

## Invariants

- Preserve existing report, audit, Drive, approval, and publication semantics while reorganizing physical storage.
- Discover projects from `workspace/projects/**/project.json`; do not create a second global project registry.
- Keep canonical report state inside its project or level `report/` scope.
- Keep generated HTML/JSON inside the matching current `output/` scope.
- Keep intentionally retained older-version material under the matching `archive/vX.Y.Z/`; never mix old versions into current report/output.
- For multi-level projects, version/archive ownership is level-scoped.
- Never read generated output back as canonical report state.
- Original/current artifact identity must remain bound to the exact Drive file/version/fingerprint.
- Do not create empty optional folders or speculative lifecycle trees.
- Do not flatten a real multi-level game into unrelated top-level projects.
- Private user artifacts remain ignored and must not be committed. Document uses the [same project identity and scoped package layout](README.md#document-package); no project data in the imported source tree. Use the scoped Document preflight and verify actual user authorization, project identity, private storage and resolved containment before any project write. Never write an original artifact or change an existing project binding through Document.
- Planning/todo intent belongs in `planning/`, not `workspace/`.
