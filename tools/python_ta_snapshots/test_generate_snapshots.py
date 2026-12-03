import json
import unittest
from pathlib import Path
from typing import Any

from generate_snapshots import SnapshotError, generate_question_data


REPOSITORY_ROOT = Path(__file__).resolve().parents[2]
PRACTICE_QUESTIONS = json.loads(
    (REPOSITORY_ROOT / "backend/src/database/practiceQuestions.json").read_text(
        encoding="utf-8"
    )
)


def load_practice_question(question_id: int) -> dict[str, Any]:
    return next(question for question in PRACTICE_QUESTIONS if question["id"] == question_id)


def find_object(model: list[dict[str, Any]], object_id: int) -> dict[str, Any]:
    return next(entry for entry in model if entry.get("id") == object_id)


class GenerateSnapshotsTests(unittest.TestCase):
    def test_practice_question_4_preserves_rebinding_after_aliasing(self) -> None:
        question = load_practice_question(4)
        generated = generate_question_data(
            "\n".join(question["code"]),
            question_id=question["id"],
            prompt=question["question"],
        )
        frame = generated["answer"][0]

        self.assertNotEqual(frame["value"]["x"], frame["value"]["y"])
        original_list = find_object(generated["answer"], frame["value"]["x"])
        rebound_list = find_object(generated["answer"], frame["value"]["y"])
        self.assertEqual(original_list["type"], "list")
        self.assertEqual(rebound_list["type"], "list")
        self.assertEqual(
            [find_object(generated["answer"], item)["value"] for item in original_list["value"]],
            [1, 2, 3],
        )
        self.assertEqual(
            [find_object(generated["answer"], item)["value"] for item in rebound_list["value"]],
            [1, 2, 3, 4],
        )
        self.assertIsNone(generated["steps"])

    def test_practice_question_14_preserves_aliasing_and_mutation(self) -> None:
        question = load_practice_question(14)
        generated = generate_question_data(
            "\n".join(question["code"]),
            question_id=question["id"],
            prompt=question["question"],
        )
        frame = generated["answer"][0]

        self.assertEqual(frame["value"]["lst"], frame["value"]["lst2"])
        final_list = find_object(generated["answer"], frame["value"]["lst"])
        self.assertEqual(final_list["type"], "list")
        self.assertEqual(
            [find_object(generated["answer"], item)["value"] for item in final_list["value"]],
            [3, 2, 7, 99],
        )

    def test_rejects_empty_or_invalid_code(self) -> None:
        with self.assertRaisesRegex(SnapshotError, "cannot be empty"):
            generate_question_data(" \n ")

        with self.assertRaisesRegex(SnapshotError, "Invalid Python code"):
            generate_question_data("if True\n    pass")


if __name__ == "__main__":
    unittest.main()
