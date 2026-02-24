#!/usr/bin/env python3
"""
Compute Macro F1, Macro MCC, and Exact Match for multiclass results.
"""

import json
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from sklearn.metrics import (
    precision_recall_fscore_support,
    precision_score,
    recall_score,
    f1_score,
    matthews_corrcoef,
    confusion_matrix,
)
from pathlib import Path

LABEL_MAP = {
    'None: Is not toxic': 'Non-Toxic',
    'Profanity: cursing, expletives, swearing': 'Profanity',
    'Trolling: posts or makes inflammatory, insincere, digressive, extraneous, or off-topic messages': 'Trolling',
    'Insult: Insulting another person, person\'s relatives, or their works': 'Insult',
    'Self deprecation: Self-deprecating humor, and jokes and puns with profanities': 'Self-Deprecation',
    'Others: Toxic but fits none of the above': 'Others-Toxic',
    'Entitlement: make demands of people or projects as if the author had an expectation due to a contractual relationship or payment': 'Entitlement',
    'Identity attack: Attacking a person\'s identity (e.g., race, religion, nationality, gender or sexual orientation)': 'Identity-Attack',
    'Threats: Aggressive behavior or threatening another person or a community': 'Threats',
    'Obscenity: Implicit or explicit reference to sexual activities': 'Obscenity',
    'Flirtation: Unwanted sexual attention or flirtation': 'Flirtation',
    'Arrogance: author imposes their view on others from a position of perceived authority or superiority': 'Arrogance',
}

ALL_CATEGORIES = [
    'Non-Toxic', 'Profanity', 'Trolling', 'Insult', 'Self-Deprecation',
    'Others-Toxic', 'Entitlement', 'Identity-Attack', 'Threats',
    'Obscenity', 'Flirtation', 'Arrogance'
]

PROMPT_COL_CANDIDATES = [
    "prompt",
    "prompt_name",
    "prompt_id",
    "prompt_version",
    "system_prompt",
    "prompt_label",
    "prompt_key",
]


def normalize_label(label_text: str) -> str:
    label_text = label_text.strip()
    if label_text in LABEL_MAP:
        return LABEL_MAP[label_text]
    for full, short in LABEL_MAP.items():
        if label_text.lower() in full.lower() or full.lower().startswith(label_text.lower()):
            return short
    return label_text


def parse_labels(label_str):
    if pd.isna(label_str):
        return []

    s = str(label_str).strip()

    if s.startswith('{') or s.startswith('['):
        try:
            obj = json.loads(s)
            if isinstance(obj, dict):
                labels = obj.get('choices', [])
            elif isinstance(obj, list):
                labels = obj
            else:
                labels = []
        except Exception:
            labels = []
    else:
        labels = [l.strip() for l in s.split(',') if l.strip()]

    return [normalize_label(l) for l in labels if l.strip()]


def labels_to_binary_vector(labels, all_categories):
    vec = np.zeros(len(all_categories), dtype=int)
    for label in labels:
        if label in all_categories:
            vec[all_categories.index(label)] = 1
    return vec


def find_prompt_column(df: pd.DataFrame) -> str:
    for col in PROMPT_COL_CANDIDATES:
        if col in df.columns:
            return col
    return ""


def main():
    import argparse
    parser = argparse.ArgumentParser(description="Evaluate multiclass classification results.")
    parser.add_argument(
        "--input", "-i",
        default=str(Path(__file__).parent.parent / "iterations" / "iter_14" / "results.csv"),
        help="Path to results CSV (default: iterations/iter_14/results.csv)",
    )
    args = parser.parse_args()
    path = args.input
    df = pd.read_csv(path, sep="|", engine="python")

    y_true_labels = df['label_original'].apply(parse_labels)
    y_pred_labels = df['classification'].apply(parse_labels)

    y_true = np.array([labels_to_binary_vector(l, ALL_CATEGORIES) for l in y_true_labels])
    y_pred = np.array([labels_to_binary_vector(l, ALL_CATEGORIES) for l in y_pred_labels])

    precision_macro, recall_macro, f1_macro, _ = precision_recall_fscore_support(
        y_true, y_pred, average='macro', zero_division=0
    )
    precision_per_label = precision_score(
        y_true, y_pred, average=None, zero_division=0
    )
    recall_per_label = recall_score(
        y_true, y_pred, average=None, zero_division=0
    )
    f1_per_label = f1_score(
        y_true, y_pred, average=None, zero_division=0
    )
    average_precision = precision_score(
        y_true, y_pred, average='weighted', zero_division=0
    )
    average_recall = recall_score(
        y_true, y_pred, average='weighted', zero_division=0
    )
    average_f1 = f1_score(
        y_true, y_pred, average='weighted', zero_division=0
    )

    # Macro/average MCC: mean of per-label (one-vs-rest) MCCs
    mcc_per_label = [
        matthews_corrcoef(y_true[:, i], y_pred[:, i])
        for i in range(len(ALL_CATEGORIES))
    ]

    macro_mcc = float(np.mean(mcc_per_label))
    exact_match = float(np.mean(np.all(y_true == y_pred, axis=1)))

    print(f"Macro Precision: {precision_macro}")
    print(f"Macro Recall: {recall_macro}")
    print(f"Macro F1: {f1_macro}")
    print(f"Average Precision (weighted): {average_precision}")
    print(f"Average Recall (weighted): {average_recall}")
    print(f"Average F1 (weighted): {average_f1}")
    print(f"Macro MCC (one-vs-rest mean): {macro_mcc}")
    print(f"Exact match: {exact_match}")

    prompt_col = find_prompt_column(df)
    if not prompt_col:
        df["_prompt_group"] = "all"
        prompt_col = "_prompt_group"
        print("No prompt column found; computing per-prompt metrics for single group: all")
    else:
        print(f"Using prompt column: {prompt_col}")

    macro_mcc_per_prompt = {}
    mcc_per_label_per_prompt = {}
    prompt_values = df[prompt_col].fillna("Unknown").astype(str)

    for prompt_value in sorted(prompt_values.unique()):
        mask = prompt_values == prompt_value
        y_true_group = y_true[mask]
        y_pred_group = y_pred[mask]
        group_mcc_per_label = [
            matthews_corrcoef(y_true_group[:, i], y_pred_group[:, i])
            for i in range(len(ALL_CATEGORIES))
        ]
        group_macro_mcc = float(np.mean(group_mcc_per_label))

        macro_mcc_per_prompt[str(prompt_value)] = group_macro_mcc
        mcc_per_label_per_prompt[str(prompt_value)] = {
            label: float(mcc_val)
            for label, mcc_val in zip(ALL_CATEGORIES, group_mcc_per_label)
        }

    metrics_output = {
        "source_file": str(path),
        "prompt_column": None if prompt_col == "_prompt_group" else prompt_col,
        "labels": ALL_CATEGORIES,
        "macro_mcc_per_prompt": macro_mcc_per_prompt,
        "mcc_per_label_per_prompt": mcc_per_label_per_prompt,
    }
    output_json_path = Path(path).with_name("mcc_by_prompt.json")
    with output_json_path.open("w", encoding="utf-8") as f:
        json.dump(metrics_output, f, indent=2, ensure_ascii=True)
    print(f"Saved per-prompt MCC metrics to: {output_json_path}")

    # Per-label confusion matrices (one-vs-rest)
    n_rows = 2
    n_cols = 6
    fig, axes = plt.subplots(n_rows, n_cols, figsize=(18, 6))
    axes = axes.flatten()

    for i, category in enumerate(ALL_CATEGORIES):
        y_true_cat = y_true[:, i]
        y_pred_cat = y_pred[:, i]
        cm = confusion_matrix(y_true_cat, y_pred_cat, labels=[0, 1])
        category_count = int(y_true_cat.sum())

        ax = axes[i]
        ax.imshow(cm, cmap="Blues")
        ax.set_title(f"{category}", fontsize=9)
        ax.set_xticks([0, 1], labels=["Absent", "Present"])
        ax.set_yticks([0, 1], labels=["Absent", "Present"])
        ax.tick_params(axis='both', which='both', length=0)

        # Annotate counts
        for r in range(2):
            for c in range(2):
                ax.text(c, r, str(cm[r, c]), ha="center", va="center", fontsize=9)

    # Hide any unused axes (in case categories change)
    for j in range(len(ALL_CATEGORIES), len(axes)):
        axes[j].axis("off")

    fig.suptitle("Per-Label Confusion Matrices (One-vs-Rest)", fontsize=12)
    fig.tight_layout(rect=[0, 0, 1, 0.95])

    output_path = Path(path).with_name("per_label_confusion_matrices.pdf")
    fig.savefig(output_path, dpi=300)
    print(f"\nSaved confusion matrices to: {output_path}")


if __name__ == "__main__":
    main()
