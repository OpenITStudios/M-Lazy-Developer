from __future__ import annotations

import importlib.util
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VALIDATOR = ROOT / "kits" / "prd-creator" / "validator" / "validate.py"


def load_validator_module():
    spec = importlib.util.spec_from_file_location("prd_validate_content_purity", VALIDATOR)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


class ProjectDocumentContentPurity(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.validator = load_validator_module()

    def test_shared_validator_primitives_preserve_legacy_behavior(self) -> None:
        from shared.acceptance import SHA256_RE
        from shared import intake, localization
        from validator import api, html_contract, prd_validation_engine, voice_validation

        # Preserve the old module names for existing consumers while keeping
        # one definition. Localized reads are not language/schema approval.
        for owner in (intake, html_contract, voice_validation):
            self.assertIs(owner.SHA256_RE, SHA256_RE)
        for owner in (html_contract, prd_validation_engine):
            self.assertIs(owner.text_en, localization.text_en)
        for value, expected in (
            ({"en": " English ", "id": "Fallback"}, " English "),
            ({"en": "", "id": " Fallback "}, " Fallback "),
            ({"en": 0, "id": "Other"}, "Other"),
            (None, ""),
            (False, ""),
            (123, "123"),
        ):
            self.assertEqual(localization.text_en(value), expected)
            self.assertEqual(api._localized_text(value), expected.strip())
        for digest, valid in (
            ("a" * 64, True),
            ("A" * 64, False),
            ("a" * 63, False),
            ("a" * 64 + "\n", False),
            ("sha256:" + "a" * 64, False),
        ):
            self.assertEqual(SHA256_RE.fullmatch(digest) is not None, valid)

    def test_rejects_observed_document_process_leakage(self) -> None:
        data = {
            "overview": {
                "main_systems": [
                    {"title": "Global Rule 1", "description": "Golden HTML structure remains unchanged."},
                ]
            },
            "global_development": [
                {
                    "overview": "Every stage uses the same three-page contract.",
                    "notes": [
                        "Every objective has one Gameplay Overview page and one Developer page.",
                    ],
                }
            ],
            "packages": [],
        }
        errors = self.validator.content_purity_errors(data)
        joined = "\n".join(errors)
        self.assertIn("Golden HTML/reference language", joined)
        self.assertIn("document-contract narration", joined)
        self.assertIn("visible page-role narration", joined)
        self.assertIn("generic", joined)
        self.assertIn("must use a semantic title + description", joined)

    def test_accepts_project_facing_content_and_semantic_note_titles(self) -> None:
        data = {
            "overview": {
                "main_systems": [
                    {
                        "title": "Always Recoverable",
                        "description": "Mistakes cost time or position but never create an unwinnable state.",
                    },
                ]
            },
            "global_development": [
                {
                    "overview": "Shared runtime owns session start, transitions, interruption, and reset.",
                    "notes": [
                        {
                            "title": "Lane Isolation",
                            "description": "Visual, audio, entity, and gameplay state stay inside the assigned lane.",
                        }
                    ],
                }
            ],
            "packages": [
                {
                    "level_design": {
                        "notes": [
                            {
                                "title": "Readable Trap Tells",
                                "description": "Every trap communicates warning, active, and safe states.",
                            }
                        ]
                    },
                    "developer": {
                        "notes": [
                            {
                                "title": "No State Carryover",
                                "description": "Temporary objective state is cleared before lane reuse.",
                            }
                        ]
                    },
                }
            ],
        }
        self.assertEqual(self.validator.content_purity_errors(data), [])


if __name__ == "__main__":
    unittest.main()
