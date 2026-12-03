#!/usr/bin/env python3
"""Generate a final-state MemoryLab question JSON using PythonTA SnapshotTracer."""

from __future__ import annotations

import argparse
import json
import runpy
import tempfile
from pathlib import Path
from textwrap import indent
from typing import Any


class SnapshotError(Exception):
    """Raised when a traced snapshot cannot be represented as a MemoryLab answer."""


def trace_final_memory(source: str) -> list[dict[str, Any]]:
    try:
        from python_ta.debug import SnapshotTracer
    except ImportError as error:
        raise RuntimeError(
            "PythonTA SnapshotTracer is unavailable. Install the pinned requirements "
            "with: python3 -m pip install -r tools/python_ta_snapshots/requirements.txt"
        ) from error

    if not source.strip():
        raise SnapshotError("Python code cannot be empty.")

    trace_frame = "__memorylab_custom_question__"
    wrapped_source = (
        "from python_ta.debug import SnapshotTracer\n\n"
        f"def {trace_frame}():\n"
        f"    with SnapshotTracer(include_frames=(r\"^{trace_frame}$\",), "
        "exclude_vars=(r\"^tracer$\",)) as tracer:\n"
        f"{indent(source, '        ')}\n"
        "        pass\n"
        f"    return tracer.snapshots[-1][\"memoryVizInput\"]\n\n"
        f"final_snapshot = {trace_frame}()\n"
    )

    with tempfile.TemporaryDirectory(prefix="memorylab-snapshot-") as directory:
        source_path = Path(directory) / "custom_question.py"
        source_path.write_text(wrapped_source, encoding="utf-8")
        namespace = runpy.run_path(str(source_path), run_name="__main__")

    snapshot = namespace["final_snapshot"]
    if not isinstance(snapshot, list):
        raise SnapshotError("PythonTA returned an invalid memory snapshot.")
    return snapshot


def convert_snapshot(memory_viz_input: list[dict[str, Any]]) -> list[dict[str, Any]]:
    frames: list[dict[str, Any]] = []
    objects: list[dict[str, Any]] = []

    for entry in memory_viz_input:
        entry_type = entry.get("type")
        if entry_type == ".frame":
            frames.append(
                {
                    "id": None,
                    "name": (
                        "__main__"
                        if entry.get("name") == "__memorylab_custom_question__"
                        else entry.get("name", "__main__")
                    ),
                    "type": ".frame",
                    "order": len(frames) + 1,
                    "value": entry.get("value", {}),
                    "inactive": False,
                }
            )
            continue

        if not isinstance(entry.get("id"), int):
            raise SnapshotError(f"Snapshot entry has an invalid object ID: {entry!r}")

        if entry_type == ".class":
            name = entry.get("name")
            if name == "function":
                raise SnapshotError(
                    "Function objects are not supported in this initial snapshot "
                    "prototype."
                )
            object_entry = {
                "id": entry["id"],
                "type": "object",
                "name": name or "object",
                "value": entry.get("value", {}),
            }
        else:
            object_entry = {
                "id": entry["id"],
                "type": entry_type,
                "value": entry.get("value"),
            }
        objects.append(object_entry)

    if not frames:
        raise SnapshotError("PythonTA did not capture a memory frame.")

    return frames + objects


def generate_question_data(
    source: str,
    question_id: int = 1,
    prompt: str = "Draw the memory model after all the code has executed.",
    topics: list[str] | None = None,
) -> dict[str, Any]:
    try:
        compile(source, "<custom-question>", "exec")
    except SyntaxError as error:
        raise SnapshotError(f"Invalid Python code: {error}") from error

    snapshot = trace_final_memory(source)
    return {
        "id": question_id,
        "question": prompt,
        "code": source.splitlines(),
        "answer": convert_snapshot(snapshot),
        "steps": None,
        "description": None,
        "topics": topics or [],
        "canvasConfig": {"elements": [], "ids": [], "classes": []},
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Run a trusted local Python snippet under PythonTA SnapshotTracer "
            "and export its final memory model."
        )
    )
    parser.add_argument("source", type=Path, help="path to a trusted local Python file")
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("custom-question.json"),
        help="output question JSON path (default: custom-question.json)",
    )
    parser.add_argument("--id", type=int, default=1, help="question ID (default: 1)")
    parser.add_argument(
        "--prompt",
        default="Draw the memory model after all the code has executed.",
        help="question prompt text",
    )
    parser.add_argument(
        "--topic",
        action="append",
        default=[],
        help="optional topic label (can be supplied multiple times)",
    )
    args = parser.parse_args()

    source_path = args.source.resolve()
    if not source_path.is_file():
        parser.error(f"Python source file not found: {source_path}")

    try:
        source = source_path.read_text(encoding="utf-8")
        question = generate_question_data(
            source,
            question_id=args.id,
            prompt=args.prompt,
            topics=args.topic,
        )
        args.output.write_text(
            json.dumps(question, indent=2, ensure_ascii=False) + "\n",
            encoding="utf-8",
        )
    except (OSError, RuntimeError, SnapshotError, SyntaxError, IndexError, KeyError) as error:
        parser.exit(1, f"Snapshot generation failed: {error}\n")

    print(f"Wrote MemoryLab final-state question JSON to {args.output.resolve()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
