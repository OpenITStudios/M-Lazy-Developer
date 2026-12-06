"""Seal independent PRD calibration artifacts without viewing or evaluating keys.

The PRD Design Quality Benchmark has one identity and accepts independently
labelled map scenarios. It seals identity claims and SHA-256 byte integrity.
Paired role review only checks two frozen notes used the same producer bytes.
Strict reference checking is available for the canonical synthetic map brief;
other authorized scenarios use exact sealed input bytes.
It cannot prove reviewer independence, gameplay quality, approval, or blindness.
Write receipts outside the tracked repository and keep the producer's model
and the initial independent review in different sessions.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import tempfile
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[1]
COMMIT = re.compile(r"^[0-9a-f]{40}$")
BENCHMARK_ID = "PRD-DESIGN-QUALITY"
LEGACY_CASE_IDS = frozenset({"SOLO-01", "ARENA-01", "ARENA-02", "ARENA-03", "UNIVERSAL-01"})
MAX_ARTIFACT_BYTES = 8 * 1024 * 1024
REFERENCE_BRIEF_PATH = REPO_ROOT / "tests" / "design-evaluation-cases" / "multi-system-map.md"
RECEIPT_NAME = "calibration-receipt.json"


class CalibrationError(ValueError):
    """Invalid, incomplete, changed, or unsafe calibration evidence."""


def _external(path: Path, label: str) -> Path:
    target = path.resolve()
    if target == REPO_ROOT or target.is_relative_to(REPO_ROOT):
        raise CalibrationError(f"{label} must be outside the tracked repository")
    return target


def _digest(path: Path, label: str) -> str:
    file = path.resolve()
    if not file.is_file():
        raise CalibrationError(f"{label} must be an existing regular file")
    if file.stat().st_size == 0 or file.stat().st_size > MAX_ARTIFACT_BYTES:
        raise CalibrationError(f"{label} must contain 1–{MAX_ARTIFACT_BYTES} bytes")
    h = hashlib.sha256()
    with file.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _save(path: Path, value: dict[str, Any]) -> None:
    # Atomically publish a receipt; never partially overwrite sealed evidence.
    data = (json.dumps(value, indent=2, ensure_ascii=False, sort_keys=True) + "\n").encode("utf-8")
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".calibration-", delete=False) as stream:
        temporary = Path(stream.name)
        stream.write(data)
    try:
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def _load(folder: Path) -> dict[str, Any]:
    receipt = folder / RECEIPT_NAME
    try:
        obj = json.loads(receipt.read_text(encoding="utf-8"))
    except (OSError, ValueError, UnicodeError) as exc:
        raise CalibrationError(f"cannot read an existing sealed receipt: {exc}") from exc
    if not isinstance(obj, dict) or obj.get("stage") not in {"producer_sealed", "review_sealed"}:
        raise CalibrationError("receipt has an unsupported stage")
    if obj.get("benchmark_id") is not None:
        if obj["benchmark_id"] != BENCHMARK_ID:
            raise CalibrationError("receipt has an unsupported benchmark ID")
        if not isinstance(obj.get("scenario_name"), str) or not obj["scenario_name"].strip():
            raise CalibrationError("receipt is missing its scenario name")
    elif not isinstance(obj.get("case"), str) or obj["case"] not in LEGACY_CASE_IDS:
        raise CalibrationError("receipt has unsupported historical case identity")
    return obj


def _verify_file(part: Any, label: str) -> None:
    if not isinstance(part, dict) or not isinstance(part.get("path"), str):
        raise CalibrationError(f"receipt is missing {label} identity")
    if not isinstance(part.get("sha256"), str):
        raise CalibrationError(f"receipt is missing {label} digest")
    actual = _digest(Path(part["path"]), label)
    if actual != part["sha256"]:
        raise CalibrationError(f"{label} changed since sealing; calibration is invalid")


def _require_distinct_files(*files: Path) -> None:
    """Reject different paths referring to the same underlying evidence file."""
    for index, first in enumerate(files):
        for second in files[index + 1:]:
            try:
                same_file = first.samefile(second)
            except OSError as exc:
                raise CalibrationError(f"cannot verify evidence file identity: {exc}") from exc
            if same_file:
                raise CalibrationError("benchmark evidence must use distinct physical files")


def seal_producer(
    directory: Path, *, scenario_name: str, repo_sha: str, input_path: Path,
    output_path: Path, producer: str, model: str,
    strict_reference_brief: bool = False,
) -> dict[str, Any]:
    if (
        not isinstance(scenario_name, str)
        or not scenario_name.strip()
        or len(scenario_name) > 120
        or any(ord(ch) < 32 for ch in scenario_name)
    ):
        raise CalibrationError("scenario_name must be a single non-empty descriptive line")
    if not COMMIT.fullmatch(repo_sha):
        raise CalibrationError("repo_sha must be a 40-character lowercase commit SHA")
    if not producer.strip() or not model.strip():
        raise CalibrationError("producer and model labels must be non-empty")
    folder = _external(directory, "receipt directory")
    given = _external(input_path, "released scenario brief")
    generated = _external(output_path, "unaltered producer output")
    if given == generated or given == folder / RECEIPT_NAME or generated == folder / RECEIPT_NAME:
        raise CalibrationError("input, output and receipt must be distinct")
    input_digest = _digest(given, "released scenario brief")
    if strict_reference_brief:
        canonical_digest = _digest(REFERENCE_BRIEF_PATH, "canonical reference brief")
        if input_digest != canonical_digest:
            raise CalibrationError(
                "released scenario differs from the canonical reference brief; "
                "possible wrong source or future-decision leakage"
            )
    output_digest = _digest(generated, "unaltered producer output")
    _require_distinct_files(given, generated)
    if folder.exists():
        raise CalibrationError("receipt directory already exists; never overwrite a sealed run")
    folder.mkdir(parents=True, exist_ok=False)
    receipt = {
        "stage": "producer_sealed", "benchmark_id": BENCHMARK_ID,
        "scenario_name": scenario_name.strip(), "repo_sha": repo_sha,
        "producer_label": producer, "model_label": model, "sealed_at_utc": _now(),
        "input": {"path": str(given), "sha256": input_digest},
        "output": {"path": str(generated), "sha256": output_digest},
        "review": None,
        "blind_review_authenticated": False,
        "semantic_quality_verified": False,
        "minecraft_runtime_verified": False,
        "key_examined_by_tool": False,
        "reference_brief_matched_at_seal": strict_reference_brief,
    }
    _save(folder / RECEIPT_NAME, receipt)
    return receipt



@contextmanager
def _exclusive_review_seal(folder: Path):
    """Prevent concurrent first-review writes to one receipt directory.

    Fail closed if an earlier writer crashed and left its lock behind;
    a human must inspect the receipt before removing a stale lock.
    """
    lock = folder / ".review-seal.lock"
    try:
        descriptor = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError as exc:
        raise CalibrationError("initial review sealing is already reserved") from exc
    except OSError as exc:
        raise CalibrationError(f"cannot reserve initial review sealing: {exc}") from exc
    try:
        os.close(descriptor)
        yield
    finally:
        lock.unlink(missing_ok=True)


def seal_review(directory: Path, *, reviewer: str, review_path: Path) -> dict[str, Any]:
    folder = _external(directory, "receipt directory")
    with _exclusive_review_seal(folder):
        obj = _load(folder)
        if obj["stage"] != "producer_sealed" or obj.get("review") is not None:
            raise CalibrationError("initial independent review can only be sealed once")
        if not reviewer.strip() or reviewer.casefold().strip() == str(obj["producer_label"]).casefold().strip():
            raise CalibrationError("reviewer label must differ from declared producer identity")
        _verify_file(obj["input"], "released scenario brief")
        _verify_file(obj["output"], "unaltered producer output")
        path = _external(review_path, "initial review")
        if path in {Path(obj["input"]["path"]), Path(obj["output"]["path"]), folder / RECEIPT_NAME}:
            raise CalibrationError("review notes, input, output and receipt must be distinct")
        digest = _digest(path, "initial review")
        _require_distinct_files(
            Path(obj["input"]["path"]), Path(obj["output"]["path"]), path
        )
        obj["stage"] = "review_sealed"
        obj["review"] = {"path": str(path), "sha256": digest,
                         "reviewer_label": reviewer, "sealed_at_utc": _now()}
        _save(folder / RECEIPT_NAME, obj)
        return obj


def inspect(directory: Path) -> dict[str, Any]:
    folder = _external(directory, "receipt directory")
    obj = _load(folder)
    _verify_file(obj["input"], "released scenario brief")
    _verify_file(obj["output"], "unaltered producer output")
    evidence_files = [Path(obj["input"]["path"]), Path(obj["output"]["path"])]
    if obj["stage"] == "review_sealed":
        _verify_file(obj["review"], "initial review")
        evidence_files.append(Path(obj["review"]["path"]))
    _require_distinct_files(*evidence_files)
    return {
        "benchmark_id": obj.get("benchmark_id", obj.get("case")),
        "scenario_name": obj.get("scenario_name"),
        "repo_sha": obj["repo_sha"], "stage": obj["stage"],
        "key_comparison_permitted_by_protocol": obj["stage"] == "review_sealed",
        "exact_files_match_receipt": True,
        "reference_brief_matched_at_seal": (
            obj.get("reference_brief_matched_at_seal") is True
        ),
        "historical_fixture_matched_at_seal": (
            obj.get("stage_input_matched_local_fixture_at_seal") is True
        ),
        "reference_brief_revision_authenticated": False,
        "independent_reviewer_identity_authenticated": False,
        "blind_conditions_authenticated": False,
        "semantic_quality_verified": False,
        "minecraft_runtime_verified": False,
        "next_action": (
            "Compare the sealed, source-specific initial review with the key only now; "
            "record matches, mismatches and reviewer false positives separately."
            if obj["stage"] == "review_sealed"
            else "Obtain an independent first-pass review without opening the reference key."
        ),
    }


def inspect_role_pair(builder_directory: Path, developer_directory: Path) -> dict[str, Any]:
    """Verify two role-labelled review receipts share exactly one producer snapshot."""
    builder = _external(builder_directory, "Builder receipt")
    developer = _external(developer_directory, "Developer receipt")
    if builder == developer:
        raise CalibrationError("Builder and Developer must use distinct receipt directories")
    first, second = _load(builder), _load(developer)
    for role, obj in (("Builder", first), ("Developer", second)):
        if obj["stage"] != "review_sealed":
            raise CalibrationError(f"{role} first-pass review is not sealed")
        for field in ("input", "output", "review"):
            _verify_file(obj.get(field), f"{role} {field}")
        _require_distinct_files(*(
            Path(obj[key]["path"]) for key in ("input", "output", "review")
        ))
    if any(first.get(k) != second.get(k) for k in (
        "benchmark_id", "case", "scenario_name", "repo_sha",
        "producer_label", "model_label",
    )):
        raise CalibrationError(
            "role receipts describe different benchmark/scenario/producer/model/revisions"
        )
    if any(first[k]["sha256"] != second[k]["sha256"] for k in ("input", "output")):
        raise CalibrationError("role receipts do not share exact input and producer output bytes")
    builder_label = first["review"].get("reviewer_label")
    developer_label = second["review"].get("reviewer_label")
    producer_label = first.get("producer_label")
    if not all(isinstance(v, str) and v.strip() for v in (
        builder_label, developer_label, producer_label,
    )):
        raise CalibrationError("receipt is missing a declared producer or reviewer label")
    labels = [v.strip().casefold() for v in (builder_label, developer_label, producer_label)]
    if len(set(labels)) != 3:
        raise CalibrationError("reviewer labels must be distinct from each other and producer")
    if Path(first["review"]["path"]).resolve() == Path(second["review"]["path"]).resolve():
        raise CalibrationError("Builder and Developer must use different review note files")
    _require_distinct_files(
        Path(first["review"]["path"]), Path(second["review"]["path"])
    )
    return {
        "status": "role_reviews_sealed_unverified",
        "benchmark_id": first.get("benchmark_id", first.get("case")),
        "scenario_name": first.get("scenario_name"),
        "repo_sha": first["repo_sha"],
        "same_input_and_output": True,
        "input_sha256": first["input"]["sha256"],
        "producer_output_sha256": first["output"]["sha256"],
        "builder_reviewer_label": builder_label,
        "developer_reviewer_label": developer_label,
        "identical_review_text": first["review"]["sha256"] == second["review"]["sha256"],
        "sealed_bytes_verified": True,
        "reviewer_identities_authenticated": False,
        "independence_authenticated": False,
        "blind_conditions_authenticated": False,
        "semantic_quality_verified": False,
        "minecraft_runtime_verified": False,
        "next_action": (
            "Review both sealed notes against the original brief and post-seal key. "
            "Deduplicate the same root omission across roles; separate missing PRD "
            "meaning from source-open policy, technical freedom and false blockers."
        ),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    producer = commands.add_parser("seal-producer")
    producer.add_argument("--receipt-dir", required=True, type=Path)
    producer.add_argument(
        "--scenario-name", required=True,
        help="descriptive name of this tested map scenario or approved revision",
    )
    producer.add_argument("--repo-sha", required=True)
    producer.add_argument("--input", required=True, type=Path)
    producer.add_argument("--output", required=True, type=Path)
    producer.add_argument("--producer", required=True)
    producer.add_argument("--model", required=True)
    producer.add_argument(
        "--strict-reference-brief", action="store_true",
        help=(
            "require exact canonical multi-system reference brief; "
            "omit for other scenarios/revisions"
        ),
    )
    review = commands.add_parser("seal-review")
    review.add_argument("--receipt-dir", required=True, type=Path)
    review.add_argument("--reviewer", required=True)
    review.add_argument("--review", required=True, type=Path)
    status = commands.add_parser("inspect")
    status.add_argument("--receipt-dir", required=True, type=Path)
    role_pair = commands.add_parser("inspect-role-pair")
    role_pair.add_argument("--builder-receipt-dir", type=Path, required=True)
    role_pair.add_argument("--developer-receipt-dir", type=Path, required=True)
    args = parser.parse_args()
    try:
        if args.command == "seal-producer":
            result = seal_producer(args.receipt_dir, scenario_name=args.scenario_name,
                                   repo_sha=args.repo_sha, input_path=args.input,
                                   output_path=args.output, producer=args.producer,
                                   model=args.model,
                                   strict_reference_brief=args.strict_reference_brief)
        elif args.command == "seal-review":
            result = seal_review(args.receipt_dir, reviewer=args.reviewer,
                                 review_path=args.review)
        elif args.command == "inspect-role-pair":
            result = inspect_role_pair(args.builder_receipt_dir, args.developer_receipt_dir)
        else:
            result = inspect(args.receipt_dir)
    except (CalibrationError, OSError, UnicodeError, ValueError) as exc:
        print(json.dumps({"status": "invalid_calibration", "error": str(exc)}))
        return 2
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
