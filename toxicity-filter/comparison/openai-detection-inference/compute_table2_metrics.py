"""
Compute Table 2 metrics for GPT-4o zero-shot baseline (binary toxicity detection).

This script parses the GPT-4o batch inference output JSONL, joins with
ground-truth labels from the test set, and reproduces the Table 2 row
for GPT-4o (prompted).

Usage:
    cd toxicity-filter/comparison/openai-detection-inference
    python compute_table2_metrics.py
"""

import json
import re
import pandas as pd
from pathlib import Path
from sklearn.metrics import precision_score, recall_score, f1_score, accuracy_score

INFERENCE_JSONL = Path(__file__).parent / "gpt-4o-detection-inference-batch_7xfpKXrcuzdQyu9ItL6Bcflf_output.jsonl"
TEST_CSV        = Path(__file__).parent.parent.parent / "data" / "38k-detection-dataset-test.csv"
INPUT_JSONL     = Path(__file__).parent / "detection-dataset-test-openai-json.jsonl"


def parse_prediction(content: str) -> int | None:
    """Extract is_toxic boolean from model response."""
    try:
        data = json.loads(content)
        val = data.get("is_toxic", data.get("Is_Toxic", data.get("toxic")))
        if isinstance(val, bool):
            return int(val)
        if isinstance(val, str):
            return 1 if val.lower() in ("true", "1", "yes", "toxic") else 0
        if isinstance(val, int):
            return int(bool(val))
    except (json.JSONDecodeError, TypeError):
        pass
    # Fallback: regex
    m = re.search(r'"is_toxic"\s*:\s*(true|false)', content, re.IGNORECASE)
    if m:
        return 1 if m.group(1).lower() == "true" else 0
    return None


def main():
    # Load ground-truth test labels, indexed by custom_id (row number in test CSV)
    test_df = pd.read_csv(TEST_CSV)

    # Build custom_id -> true_label map from input JSONL
    id_to_idx = {}
    with open(INPUT_JSONL) as f:
        for line in f:
            row = json.loads(line)
            cid = row["custom_id"]
            # custom_id format: "request-<row_number>"
            m = re.search(r"(\d+)$", cid)
            if m:
                id_to_idx[cid] = int(m.group(1))

    # Parse inference output
    records = []
    skipped = 0
    with open(INFERENCE_JSONL) as f:
        for line in f:
            row = json.loads(line)
            if row.get("error"):
                skipped += 1
                continue
            cid = row["custom_id"]
            content = row["response"]["body"]["choices"][0]["message"]["content"]
            pred = parse_prediction(content)
            if pred is None:
                skipped += 1
                continue
            idx = id_to_idx.get(cid)
            if idx is None or idx >= len(test_df):
                skipped += 1
                continue
            true_label = test_df.iloc[idx]["label"]
            records.append({"custom_id": cid, "true": int(true_label), "pred": pred})

    df = pd.DataFrame(records)
    print(f"Parsed {len(df)} predictions ({skipped} skipped)\n")

    y_true = df["true"]
    y_pred = df["pred"]

    for cls, name in [(0, "Non-toxic"), (1, "Toxic")]:
        p = precision_score(y_true, y_pred, pos_label=cls, zero_division=0)
        r = recall_score(y_true, y_pred, pos_label=cls, zero_division=0)
        f = f1_score(y_true, y_pred, pos_label=cls, zero_division=0)
        print(f"{name}:  P={p:.2f}  R={r:.2f}  F1={f:.2f}")

    acc = accuracy_score(y_true, y_pred)
    print(f"\nAccuracy: {acc:.2f}")
    print("\n(Compare against Table 2, row 'GPT-4o (prompted)')")


if __name__ == "__main__":
    main()
