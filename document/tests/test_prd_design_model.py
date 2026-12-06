"""Focused contracts for opt-in, source-bound abstract game-design exploration."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
KIT_ROOT = ROOT / "kits" / "prd-creator"
if str(KIT_ROOT) not in sys.path:
    sys.path.insert(0, str(KIT_ROOT))

from prd_fixture import write_base_project

from shared.intake import sha256_file
from validator.design_model import ModelError, design_source_context, explore, load_model


class DesignModelContracts(unittest.TestCase):
    def make_project(self) -> Path:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        path = Path(temp.name) / "design"
        write_base_project(path)
        return path

    def model(self, project: Path) -> dict:
        return {
            "requirement_sha256": sha256_file(project / "state/requirement-register.yaml"),
            "domains": {"key": [False, True], "door": ["closed", "open"]},
            "initial": {"key": False, "door": "closed"},
            "transitions": [
                {"id": "collect", "requirement_ids": ["REQ-001"],
                 "when": {"key": False}, "set": {"key": True}},
                {"id": "unlock", "requirement_ids": ["REQ-001"],
                 "when": {"key": True}, "set": {"door": "open"}},
            ],
            "properties": [
                {"id": "exit_reachable", "kind": "reachable", "requirement_ids": ["REQ-001"],
                 "state": {"door": "open"}},
                {"id": "no_early_exit", "kind": "forbid", "requirement_ids": ["REQ-001"],
                 "state": {"door": "open", "key": False}},
            ],
        }

    @staticmethod
    def add_quoted_evidence(model: dict) -> dict:
        quote = {"REQ-001": "Preserve the approved fixture experience."}
        for item in [*model["transitions"], *model["properties"]]:
            item["requirement_quotes"] = dict(quote)
        return model

    def test_design_source_context_requires_no_finished_prd(self) -> None:
        project = self.make_project()
        (project / "work" / "content.md").unlink()
        context = design_source_context(project, ["REQ-001"])
        self.assertEqual(context["status"], "source_context_only")
        self.assertEqual(context["requirements"][0]["id"], "REQ-001")
        self.assertEqual(context["selected_requirement_ids"], ["REQ-001"])
        self.assertEqual(context["requirements"][0]["provenance"][0]["id"], "SRC-001")
        self.assertFalse(context["semantic_fidelity_verified"])

    def test_design_source_context_rejects_unknown_requirement(self) -> None:
        project = self.make_project()
        with self.assertRaisesRegex(ModelError, "unknown current requirement"):
            design_source_context(project, ["REQ-999"])

    def test_strict_evidence_requires_quotes_on_all_claims(self) -> None:
        project = self.make_project()
        with self.assertRaisesRegex(ModelError, "requirement_quotes"):
            explore(project, self.model(project), require_evidence=True)

    def test_strict_evidence_checks_literal_statement_quotes(self) -> None:
        project = self.make_project()
        model = self.add_quoted_evidence(self.model(project))
        model["transitions"][0]["requirement_quotes"] = {"REQ-001": "not from current source"}
        with self.assertRaisesRegex(ModelError, "not an exact substring"):
            explore(project, model, require_evidence=True)

    def test_strict_evidence_and_counterexample_traceable_to_events(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["transitions"] = model["transitions"][:1]
        self.add_quoted_evidence(model)
        outcome = explore(project, model, require_evidence=True)
        self.assertEqual(outcome["status"], "findings")
        self.assertEqual(
            outcome["requirement_quote_binding"],
            "every_claim_quoted_from_current_requirement_statements",
        )
        evidence = outcome["findings"][0]["evidence"]
        self.assertEqual(evidence["model_event_scope"], "all_supplied_events")
        self.assertEqual(evidence["events"][0]["id"], "collect")
        self.assertEqual(len(evidence["events"]), 1)
        self.assertEqual(evidence["requirements"][0]["id"], "REQ-001")
        self.assertFalse(outcome["semantic_fidelity_verified"])

    def test_counterexample_lists_events_in_witness_order(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["domains"]["alarm"] = [False, True]
        model["initial"]["alarm"] = False
        model["transitions"] = [
            {
                "id": "alarm",
                "requirement_ids": ["REQ-001"],
                "when": {"door": "open"},
                "set": {"alarm": True},
            },
            {
                "id": "unlock",
                "requirement_ids": ["REQ-001"],
                "when": {"key": True},
                "set": {"door": "open"},
            },
            {
                "id": "collect",
                "requirement_ids": ["REQ-001"],
                "when": {"key": False},
                "set": {"key": True},
            },
        ]
        model["properties"] = [
            {
                "id": "forbidden_alarm",
                "kind": "forbid",
                "requirement_ids": ["REQ-001"],
                "state": {"alarm": True},
            }
        ]
        outcome = explore(project, model)
        finding = outcome["findings"][0]
        self.assertEqual(finding["witness"]["events"], ["collect", "unlock", "alarm"])
        self.assertEqual(
            [event["id"] for event in finding["evidence"]["events"]],
            ["collect", "unlock", "alarm"],
        )

    def make_two_requirement_project(self) -> Path:
        project = self.make_project()
        path = project / "state" / "requirement-register.yaml"
        path.write_text(
            path.read_text(encoding="utf-8")
            + "  - id: REQ-002\n"
            + "    area: gameplay\n"
            + "    statement: Reset restores the puzzle gate and clears the attempt.\n"
            + "    provenance: [SRC-001]\n"
            + "    impact: high\n",
            encoding="utf-8",
        )
        digest = sha256_file(path)
        (project / "state" / "intake-state.yaml").write_text(
            "status: ready_for_prd\npreview_approved: true\n"
            f"approved_requirement_sha256: {digest}\n"
            f"approved_source_inventory_sha256: {sha256_file(project / 'state/source-inventory.yaml')}\n",
            encoding="utf-8",
        )
        return project

    def test_focus_exposes_a_selected_requirement_omitted_by_ai(self) -> None:
        project = self.make_two_requirement_project()
        outcome = explore(
            project,
            self.model(project),
            focus_requirement_ids=["REQ-001", "REQ-002"],
        )
        self.assertEqual(outcome["status"], "inconclusive")
        coverage = outcome["requirement_coverage"]
        self.assertEqual(coverage["status"], "missing_focused_references")
        self.assertEqual(coverage["unmodeled_requirement_ids"], ["REQ-002"])
        self.assertEqual(coverage["records"][1]["linkage"], "not_referenced")
        self.assertFalse(coverage["semantic_coverage_verified"])

    def test_event_only_link_is_not_claimed_as_semantic_coverage(self) -> None:
        project = self.make_two_requirement_project()
        model = self.model(project)
        model["transitions"][0]["requirement_ids"].append("REQ-002")
        coverage = explore(
            project, model, focus_requirement_ids=["REQ-001", "REQ-002"]
        )["requirement_coverage"]
        self.assertEqual(coverage["status"], "focused_ids_located_unverified")
        self.assertEqual(coverage["records"][1]["linkage"], "event_reference_only")
        self.assertFalse(coverage["semantic_coverage_verified"])

    def test_no_explicit_focus_is_not_global_completeness(self) -> None:
        project = self.make_two_requirement_project()
        coverage = explore(project, self.model(project))["requirement_coverage"]
        self.assertEqual(coverage["status"], "focus_not_selected")
        self.assertFalse(coverage["semantic_coverage_verified"])

    def test_invalid_focus_ids_are_controlled_errors(self) -> None:
        project = self.make_project()
        for focus in ([], ["REQ-999"], ["REQ-001", "REQ-001"], [{}]):
            with self.subTest(focus=focus), self.assertRaises(ModelError):
                explore(project, self.model(project), focus_requirement_ids=focus)

    def test_pending_source_proposal_keeps_model_result_inconclusive(self) -> None:
        project = self.make_project()
        source = project / "state" / "requirement-register.yaml"
        source.write_text(
            source.read_text(encoding="utf-8")
            + "    recovery_class: proposal\n"
            + "    approval_status: pending\n"
            + "    resolution: Outcome awaits an owner decision.\n",
            encoding="utf-8",
        )
        outcome = explore(
            project, self.model(project), focus_requirement_ids=["REQ-001"]
        )
        self.assertEqual(outcome["status"], "inconclusive")
        self.assertEqual(
            outcome["declared_open_model_claims"][0]["reason"],
            "proposal_pending_approval",
        )

    def test_bounded_search_never_reports_a_seventeenth_event(self) -> None:
        project = self.make_project()
        # 17 distinct transitions; the last event is enabled only at depth 16.
        # It must be treated as beyond the declared MAX_DEPTH of 16.
        model = {
            "requirement_sha256": sha256_file(project / "state/requirement-register.yaml"),
            "domains": {"step": list(range(8)), "lap": [0, 1, 2]},
            "initial": {"step": 0, "lap": 0},
            "transitions": [
                {
                    "id": f"move_{i}",
                    "requirement_ids": ["REQ-001"],
                    "when": {"step": i % 8, "lap": i // 8},
                    "set": {"step": (i + 1) % 8, "lap": (i + 1) // 8},
                }
                for i in range(17)
            ],
            "properties": [
                {
                    "id": "last_step_changes_stage",
                    "kind": "preserve",
                    "requirement_ids": ["REQ-001"],
                    "transition": "move_16",
                    "variables": ["step"],
                }
            ],
        }
        result = explore(project, model)
        self.assertTrue(result["truncated"])
        self.assertEqual(result["states_explored"], 17)
        self.assertEqual(result["enabled_event_steps"], 16)
        self.assertEqual(result["status"], "inconclusive")
        self.assertEqual(result["properties"][0]["status"], "event_not_exercised")
        self.assertEqual(result["findings"], [])

        # Depth 16 itself remains a legitimate boundary witness.
        model["properties"][0]["transition"] = "move_15"
        valid_boundary = explore(project, model)
        self.assertEqual(valid_boundary["findings"][0]["status"], "counterexample")
        self.assertEqual(len(valid_boundary["findings"][0]["witness"]["events"]), 16)

    def test_closed_reset_loop_at_depth_bound_is_not_false_truncation(self) -> None:
        project = self.make_project()
        # 16 steps reach the last modeled round state. An enabled reset at
        # depth 16 only returns to a state already visited by this search.
        model = {
            "requirement_sha256": sha256_file(project / "state/requirement-register.yaml"),
            "domains": {"step": list(range(8)), "lap": [0, 1, 2]},
            "initial": {"step": 0, "lap": 0},
            "transitions": [
                {
                    "id": f"advance_{i}",
                    "requirement_ids": ["REQ-001"],
                    "when": {"step": i % 8, "lap": i // 8},
                    "set": {"step": (i + 1) % 8, "lap": (i + 1) // 8},
                }
                for i in range(16)
            ] + [
                {
                    "id": "reset",
                    "requirement_ids": ["REQ-001"],
                    "when": {"step": 0, "lap": 2},
                    "set": {"step": 0, "lap": 0},
                }
            ],
            "properties": [
                {
                    "id": "unused_state_unreachable",
                    "kind": "reachable",
                    "requirement_ids": ["REQ-001"],
                    "state": {"step": 7, "lap": 2},
                },
                {
                    "id": "unused_state_forbidden",
                    "kind": "forbid",
                    "requirement_ids": ["REQ-001"],
                    "state": {"step": 7, "lap": 2},
                },
                {
                    "id": "unexecuted_reset_is_unverified",
                    "kind": "preserve",
                    "requirement_ids": ["REQ-001"],
                    "transition": "reset",
                    "variables": ["lap"],
                },
            ],
        }
        closed = explore(project, model)
        self.assertFalse(closed["truncated"])
        self.assertEqual(closed["states_explored"], 17)
        self.assertEqual(closed["enabled_event_steps"], 16)
        self.assertEqual(
            [item["status"] for item in closed["properties"]],
            [
                "unreachable_in_supplied_model",
                "no_counterexample_in_model",
                "event_not_exercised",
            ],
        )
        # State closure does not authorize a beyond-depth event witness;
        # the preserve property remains inconclusive even without truncation.
        self.assertEqual(closed["status"], "findings")
        self.assertFalse(closed["semantic_fidelity_verified"])
        self.assertFalse(closed["minecraft_runtime_verified"])

        # Changing only the reset destination now reaches an unseen state
        # after the depth boundary; the conservative bound must remain.
        model["transitions"][-1]["set"] = {"step": 1, "lap": 2}
        open_boundary = explore(project, model)
        self.assertTrue(open_boundary["truncated"])
        self.assertEqual(open_boundary["states_explored"], 17)
        self.assertEqual(
            [item["status"] for item in open_boundary["properties"]],
            [
                "not_reached_within_bounds",
                "no_counterexample_within_bounds",
                "event_not_exercised",
            ],
        )
        self.assertEqual(open_boundary["status"], "inconclusive")
        self.assertEqual(open_boundary["findings"], [])

    def test_puzzle_mutation_exposes_early_gate_counterexample(self) -> None:
        project = self.make_project()
        model = {
            "requirement_sha256": sha256_file(project / "state/requirement-register.yaml"),
            "domains": {
                "lever_a": [False, True],
                "lever_b": [False, True],
                "gate": [False, True],
            },
            "initial": {"lever_a": False, "lever_b": False, "gate": False},
            "transitions": [
                {
                    "id": "lever_a",
                    "requirement_ids": ["REQ-001"],
                    "when": {"lever_a": False},
                    "set": {"lever_a": True},
                },
                {
                    "id": "lever_b",
                    "requirement_ids": ["REQ-001"],
                    "when": {"lever_b": False},
                    "set": {"lever_b": True},
                },
                {
                    "id": "gate_open",
                    "requirement_ids": ["REQ-001"],
                    "when": {"lever_a": True, "lever_b": True},
                    "set": {"gate": True},
                },
            ],
            "properties": [
                {
                    "id": "gate_reachable",
                    "kind": "reachable",
                    "requirement_ids": ["REQ-001"],
                    "state": {"gate": True},
                },
                {
                    "id": "gate_requires_b",
                    "kind": "forbid",
                    "requirement_ids": ["REQ-001"],
                    "state": {"gate": True, "lever_b": False},
                },
            ],
        }
        control = explore(project, model, focus_requirement_ids=["REQ-001"])
        self.assertEqual(control["status"], "model_analyzed")
        self.assertEqual(control["properties"][0]["status"], "reached")
        self.assertEqual(control["properties"][1]["status"], "no_counterexample_in_model")
        self.assertFalse(control["semantic_fidelity_verified"])

        # Mutating a guard creates a model-only witness; it is not a
        # claim that any real Minecraft implementation behaves this way.
        model["transitions"][2]["when"] = {"lever_a": True}
        mutant = explore(project, model, focus_requirement_ids=["REQ-001"])
        self.assertEqual(mutant["status"], "findings")
        self.assertEqual(mutant["findings"][0]["id"], "gate_requires_b")
        self.assertEqual(
            mutant["findings"][0]["witness"]["events"],
            ["lever_a", "gate_open"],
        )
        self.assertFalse(mutant["minecraft_runtime_verified"])

    def test_arena_reset_mutation_detects_cross_arena_write(self) -> None:
        project = self.make_project()
        model = {
            "requirement_sha256": sha256_file(project / "state/requirement-register.yaml"),
            "domains": {
                "ruby_active": [False, True],
                "ruby_result": [False, True],
                "jade_active": [False, True],
                "jade_result": [False, True],
            },
            "initial": {
                "ruby_active": True,
                "ruby_result": False,
                "jade_active": True,
                "jade_result": False,
            },
            "transitions": [
                {
                    "id": "finish_ruby",
                    "requirement_ids": ["REQ-001"],
                    "when": {"ruby_active": True},
                    "set": {"ruby_active": False, "ruby_result": True},
                },
                {
                    "id": "reset_ruby",
                    "requirement_ids": ["REQ-001"],
                    "when": {"ruby_active": False, "ruby_result": True},
                    "set": {"ruby_active": True, "ruby_result": False},
                },
            ],
            "properties": [
                {
                    "id": "jade_unchanged_by_reset_ruby",
                    "kind": "preserve",
                    "requirement_ids": ["REQ-001"],
                    "transition": "reset_ruby",
                    "variables": ["jade_active", "jade_result"],
                },
            ],
        }
        control = explore(project, model)
        self.assertEqual(control["status"], "model_analyzed")
        self.assertEqual(control["properties"][0]["status"], "no_counterexample_in_model")
        model["transitions"][1]["set"]["jade_active"] = False
        mutant = explore(project, model)
        self.assertEqual(mutant["status"], "findings")
        self.assertEqual(
            mutant["findings"][0]["witness"]["events"],
            ["finish_ruby", "reset_ruby"],
        )
        self.assertEqual(mutant["findings"][0]["id"], "jade_unchanged_by_reset_ruby")

    def test_focused_pending_source_is_visible_even_if_unmodeled(self) -> None:
        project = self.make_two_requirement_project()
        path = project / "state" / "requirement-register.yaml"
        path.write_text(
            path.read_text(encoding="utf-8")
            + "    recovery_class: proposal\n"
            + "    approval_status: pending\n"
            + "    resolution: Reset policy still requires authorized choice.\n",
            encoding="utf-8",
        )
        model = self.model(project)
        result = explore(
            project,
            model,
            focus_requirement_ids=["REQ-001", "REQ-002"],
        )
        self.assertEqual(result["status"], "inconclusive")
        self.assertEqual(result["requirement_coverage"]["unmodeled_requirement_ids"], ["REQ-002"])
        self.assertEqual(
            result["declared_open_model_claims"][0]["id"],
            "REQ-002",
        )
        self.assertEqual(
            result["declared_open_model_claims"][0]["reason"],
            "proposal_pending_approval",
        )

    def test_maintenance_impact_traces_guard_and_result_dependencies(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["domains"]["complete"] = [False, True]
        model["initial"]["complete"] = False
        model["transitions"].extend([
            {
                "id": "finish",
                "requirement_ids": ["REQ-001"],
                "when": {"door": "open"},
                "set": {"complete": True},
            },
            {
                "id": "reset",
                "requirement_ids": ["REQ-001"],
                "when": {"key": True},
                "set": {"key": False, "door": "closed"},
            },
        ])
        model["properties"].append({
            "id": "completion",
            "kind": "reachable",
            "requirement_ids": ["REQ-001"],
            "state": {"complete": True},
        })
        report = explore(project, model, impact_event_id="collect")
        impact = report["maintenance_impact"]
        self.assertEqual(impact["event_id"], "collect")
        self.assertEqual(impact["guard_reads"], ["key"])
        self.assertEqual(impact["state_writes"], ["key"])
        self.assertEqual(
            [item["id"] for item in impact["direct_guard_dependents"]],
            ["unlock", "reset"],
        )
        self.assertEqual(
            impact["indirect_guard_dependents"][0]["path"],
            ["collect", "unlock", "finish"],
        )
        self.assertEqual(
            [item["id"] for item in impact["other_writers_of_same_state"]],
            ["reset"],
        )
        self.assertIn(
            "completion",
            [item["id"] for item in impact["potentially_affected_checks"]],
        )
        self.assertFalse(impact["implementation_dependencies_verified"])
        self.assertFalse(impact["semantic_fidelity_verified"])
        candidate = impact["implementation_candidate"]
        self.assertFalse(candidate["implementation_ready"])
        self.assertEqual(candidate["selected_event"]["guard"], {"key": False})
        self.assertEqual(candidate["selected_event"]["effects"], {"key": True})
        self.assertEqual(candidate["source_requirements"][0]["id"], "REQ-001")
        self.assertEqual(candidate["state_interfaces"][0]["name"], "key")
        self.assertEqual(candidate["state_interfaces"][0]["initial"], False)
        self.assertEqual(candidate["state_interfaces"][0]["allowed_values"], [False, True])
        interfaces = {item["name"]: item for item in candidate["state_interfaces"]}
        self.assertEqual(set(interfaces), {"key", "door", "complete"})
        self.assertEqual(interfaces["door"]["allowed_values"], ["closed", "open"])
        self.assertEqual(interfaces["complete"]["state_writers"], ["finish"])
        self.assertEqual(
            candidate["state_interfaces"][0]["scope_owner"],
            "not_derived_from_abstract_model",
        )
        self.assertEqual(
            [item["id"] for item in candidate["dependent_event_contracts"]],
            ["unlock", "reset", "finish"],
        )
        self.assertEqual(
            candidate["dependent_event_contracts"][0]["guard"], {"key": True}
        )
        self.assertIn(
            "completion", [item["id"] for item in candidate["model_check_contracts"]]
        )
        self.assertEqual(
            [item["id"] for item in candidate["other_writer_contracts"]], ["reset"]
        )
        self.assertEqual(
            candidate["other_writer_contracts"][0]["effects"],
            {"key": False, "door": "closed"},
        )
        self.assertEqual(
            candidate["source_requirements"][0]["review_role"], "selected_event"
        )
        self.assertEqual(
            candidate["dependent_event_contracts"][0]["requirement_quotes"], {}
        )

    def test_maintenance_impact_includes_other_writer_guard_without_unrelated_state(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["domains"].update({
            "round_locked": [False, True],
            "unrelated": [False, True],
        })
        model["initial"].update({"round_locked": False, "unrelated": True})
        model["transitions"].extend([
            {
                "id": "emergency_reset", "requirement_ids": ["REQ-001"],
                "when": {"round_locked": True}, "set": {"key": False},
            },
            {
                "id": "unrelated_action", "requirement_ids": ["REQ-001"],
                "when": {"unrelated": True}, "set": {"unrelated": False},
            },
        ])
        candidate = explore(project, model, impact_event_id="collect")[
            "maintenance_impact"
        ]["implementation_candidate"]
        interfaces = {item["name"]: item for item in candidate["state_interfaces"]}
        self.assertIn("round_locked", interfaces)
        self.assertNotIn("unrelated", interfaces)
        self.assertIn(
            "emergency_reset",
            interfaces["key"]["state_writers"],
        )

    def test_maintenance_impact_keeps_independent_arenas_out_of_review(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["domains"] = {"ruby": [False, True], "jade": [False, True]}
        model["initial"] = {"ruby": True, "jade": True}
        model["transitions"] = [
            {
                "id": "reset_ruby", "requirement_ids": ["REQ-001"],
                "when": {"ruby": True}, "set": {"ruby": False},
            },
            {
                "id": "restart_ruby", "requirement_ids": ["REQ-001"],
                "when": {"ruby": False}, "set": {"ruby": True},
            },
            {
                "id": "finish_jade", "requirement_ids": ["REQ-001"],
                "when": {"jade": True}, "set": {"jade": False},
            },
        ]
        model["properties"] = [
            {
                "id": "jade_unchanged_on_ruby_reset", "kind": "preserve",
                "requirement_ids": ["REQ-001"],
                "transition": "reset_ruby", "variables": ["jade"],
            },
        ]
        result = explore(project, model, impact_event_id="reset_ruby")
        impact = result["maintenance_impact"]
        self.assertEqual(
            [item["id"] for item in impact["direct_guard_dependents"]],
            ["restart_ruby"],
        )
        self.assertNotIn(
            "finish_jade",
            [item["id"] for item in (
                impact["direct_guard_dependents"]
                + impact["indirect_guard_dependents"]
            )],
        )
        self.assertIn(
            "jade_unchanged_on_ruby_reset",
            [item["id"] for item in impact["potentially_affected_checks"]],
        )
        self.assertEqual(impact["proof_scope"], "temporary_model_read_write_references_only")
        candidate = impact["implementation_candidate"]
        self.assertEqual(candidate["selected_event"]["guard"], {"ruby": True})
        self.assertEqual(candidate["selected_event"]["effects"], {"ruby": False})
        self.assertEqual(
            [item["id"] for item in candidate["dependent_event_contracts"]],
            ["restart_ruby"],
        )
        self.assertEqual([item["name"] for item in candidate["state_interfaces"]], ["ruby"])

    def test_maintenance_handoff_includes_dependent_requirement_context(self) -> None:
        project = self.make_two_requirement_project()
        model = self.model(project)
        reset_quote = "Reset restores the puzzle gate and clears the attempt."
        model["transitions"].append({
            "id": "reset", "requirement_ids": ["REQ-002"],
            "requirement_quotes": {"REQ-002": reset_quote},
            "when": {"key": True},
            "set": {"key": False, "door": "closed"},
        })
        model["properties"].append({
            "id": "reset_must_relock", "kind": "forbid",
            "requirement_ids": ["REQ-002"],
            "requirement_quotes": {"REQ-002": reset_quote},
            "state": {"key": False, "door": "open"},
        })
        result = explore(
            project, model, impact_event_id="collect",
            focus_requirement_ids=["REQ-001", "REQ-002"],
        )
        candidate = result["maintenance_impact"]["implementation_candidate"]
        self.assertEqual(
            [row["id"] for row in candidate["source_requirements"]],
            ["REQ-001", "REQ-002"],
        )
        self.assertEqual(
            candidate["source_requirements"][1]["review_role"],
            "dependent_or_shared_state_review",
        )
        self.assertIn(
            "Reset restores", candidate["source_requirements"][1]["statement"]
        )
        reset_event = next(
            event for event in candidate["dependent_event_contracts"]
            if event["id"] == "reset"
        )
        self.assertEqual(reset_event["requirement_quotes"], {"REQ-002": reset_quote})
        self.assertEqual(
            reset_event["effects"], {"key": False, "door": "closed"}
        )
        reset_check = next(
            item for item in candidate["model_check_contracts"]
            if item["id"] == "reset_must_relock"
        )
        self.assertEqual(reset_check["requirement_quotes"], {"REQ-002": reset_quote})
        self.assertFalse(candidate["implementation_ready"])

    def test_maintenance_handoff_excludes_unrelated_arena_source(self) -> None:
        project = self.make_two_requirement_project()
        model = self.model(project)
        model["domains"] = {"ruby": [False, True], "jade": [False, True]}
        model["initial"] = {"ruby": True, "jade": True}
        model["transitions"] = [
            {
                "id": "reset_ruby", "requirement_ids": ["REQ-001"],
                "when": {"ruby": True}, "set": {"ruby": False},
            },
            {
                "id": "restart_ruby", "requirement_ids": ["REQ-001"],
                "when": {"ruby": False}, "set": {"ruby": True},
            },
            {
                "id": "finish_jade", "requirement_ids": ["REQ-002"],
                "when": {"jade": True}, "set": {"jade": False},
            },
        ]
        model["properties"] = [
            {
                "id": "ruby_reset_isolated", "kind": "preserve",
                "requirement_ids": ["REQ-001"],
                "transition": "reset_ruby", "variables": ["jade"],
            }
        ]
        result = explore(project, model, impact_event_id="reset_ruby")
        candidate = result["maintenance_impact"]["implementation_candidate"]
        self.assertEqual(
            [item["id"] for item in candidate["source_requirements"]], ["REQ-001"]
        )
        self.assertEqual(
            [item["id"] for item in candidate["dependent_event_contracts"]],
            ["restart_ruby"],
        )
        self.assertNotIn(
            "finish_jade",
            [item["id"] for item in candidate["other_writer_contracts"]],
        )

    def test_maintenance_impact_rejects_unknown_event(self) -> None:
        project = self.make_project()
        with self.assertRaisesRegex(ModelError, "unknown modeled event ID"):
            explore(project, self.model(project), impact_event_id="missing")

    def test_maintenance_impact_does_not_change_default_result(self) -> None:
        project = self.make_project()
        report = explore(project, self.model(project))
        self.assertNotIn("maintenance_impact", report)

    def test_explores_goal_without_claiming_semantic_or_runtime_pass(self) -> None:
        project = self.make_project()
        outcome = explore(project, self.model(project))
        self.assertEqual(outcome["status"], "model_analyzed")
        self.assertEqual(outcome["states_explored"], 3)
        self.assertFalse(outcome["semantic_fidelity_verified"])
        self.assertFalse(outcome["minecraft_runtime_verified"])
        self.assertEqual(outcome["properties"][0]["status"], "reached")

    def test_unreachable_goal_has_model_only_finding(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["transitions"] = model["transitions"][:1]
        outcome = explore(project, model)
        self.assertEqual(outcome["status"], "findings")
        self.assertEqual(outcome["findings"][0]["status"], "unreachable_in_supplied_model")

    def test_other_arena_mutation_produces_event_witness(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["domains"] = {"ruby": [False, True], "jade": [False, True]}
        model["initial"] = {"ruby": True, "jade": True}
        model["transitions"] = [
            {"id": "ruby_reset", "requirement_ids": ["REQ-001"],
             "when": {"ruby": True}, "set": {"ruby": False, "jade": False}}
        ]
        model["properties"] = [
            {"id": "jade_isolation", "kind": "preserve", "requirement_ids": ["REQ-001"],
             "transition": "ruby_reset", "variables": ["jade"]}
        ]
        result = explore(project, model)
        self.assertEqual(result["findings"][0]["status"], "counterexample")
        self.assertEqual(result["findings"][0]["witness"]["events"], ["ruby_reset"])

    def test_stale_requirement_revision_is_not_accepted(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["requirement_sha256"] = "0" * 64
        with self.assertRaisesRegex(ModelError, "stale"):
            explore(project, model)

    def test_duplicate_json_keys_rejected(self) -> None:
        with self.assertRaisesRegex(ModelError, "duplicate JSON key"):
            load_model('{"domains": {}, "domains": {}}')

    def test_unhashable_property_kind_rejected_without_crash(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["properties"][0]["kind"] = {"unexpected": "value"}
        with self.assertRaisesRegex(ModelError, "kind must be"):
            explore(project, model)

    def test_unreferenced_event_not_considered_proven(self) -> None:
        project = self.make_project()
        model = self.model(project)
        model["properties"] = [
            {"id": "unused_guard", "kind": "preserve", "requirement_ids": ["REQ-001"],
             "transition": "unlock", "variables": ["door"]}
        ]
        outcome = explore(project, model)
        self.assertEqual(outcome["status"], "findings")
        self.assertEqual(outcome["findings"][0]["status"], "counterexample")


if __name__ == "__main__":
    unittest.main()
