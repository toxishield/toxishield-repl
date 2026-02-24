#!/usr/bin/env python3
import csv
from collections import Counter
from pathlib import Path

FILE_A = Path("../data/multiclass_1.csv")
FILE_B = Path("../data/multiclass_2.csv")
LABELS = ("Yes", "No", "Alternate")
NORMALIZED = {label.lower(): label for label in LABELS}


def load_labels(path):
    labels = {}
    with path.open(newline="", encoding="utf-8-sig") as handle:
        reader = csv.DictReader(handle)
        fieldnames = {name.lower(): name for name in reader.fieldnames}
        id_column = fieldnames.get("id")
        label_column = fieldnames.get("correct") or fieldnames.get("rating")

        for row in reader:
            row_id = (row.get(id_column) or "").strip()
            label = NORMALIZED.get((row.get(label_column) or "").strip().lower())
            if row_id and label:
                labels[row_id] = label

    return labels


labels_a = load_labels(FILE_A)
labels_b = load_labels(FILE_B)

common_ids = [row_id for row_id in labels_a if row_id in labels_b]
scores_a = [labels_a[row_id] for row_id in common_ids]
scores_b = [labels_b[row_id] for row_id in common_ids]

total = len(scores_a)
observed_agreement = sum(a == b for a, b in zip(scores_a, scores_b)) / total

counts_a = Counter(scores_a)
counts_b = Counter(scores_b)
expected_agreement = sum(
    (counts_a[label] / total) * (counts_b[label] / total) for label in LABELS
)

if expected_agreement == 1:
    kappa = 1.0
else:
    kappa = (observed_agreement - expected_agreement) / (1 - expected_agreement)

print(f"Cohen's Kappa: {kappa:.6f}")
