# Communication Coach (§3)

Multiclass toxicity subcategory classifier over 12 categories. Uses prompt-engineered LLMs without fine-tuning. The prompt was refined through 14 iterative stages using a 1,200-sample labelled dataset (532 toxic, 668 non-toxic).

**Best model:** Claude 3.5 Sonnet — Macro F1 = 0.42, Macro MCC = 0.39.

## 12 Toxicity Categories

Non-Toxic, Profanity, Trolling, Insult, Self-Deprecation, OD-Toxicity, Entitlement, Identity-Attack, Threats, Obscenity, Flirtation, Arrogance.

## Key Files

```
communication-coach/
├── scripts/
│   ├── config.py               # Model, dataset, iteration, output configuration
│   ├── openai-inference.py     # Run inference for the configured iteration + model
│   └── evaluate.py             # Compute Macro F1, MCC, confusion matrices
├── iterations/
│   ├── iter_1/ … iter_14/      # prompt.py + results.csv per iteration per model
│   └── iter_4/                 # Best prompt (used for final cross-model comparison)
│       ├── results-claude-3.5-sonnet.csv   # Claude 3.5 Sonnet results
│       ├── results-claude-3.7-sonnet.csv
│       ├── results-llama-3.3-70b-instruct.csv
│       └── mcc_by_prompt.json              # MCC scores across all iterations
├── data/
│   └── multiclass-dataset-full.csv         # Full 1,200-sample labelled dataset
├── notebooks/evaluate.ipynb
└── legacy-scripts/             # Earlier JavaScript-based classification scripts
```

**Iteration mapping to paper (Table 3):**
`iter_1` = Stage 1 (zero-shot baseline) … `iter_5` = Stage 5 (final best prompt).
Iterations 6–14 are additional sub-stage refinements.

## Setup

```bash
cd communication-coach
pip install -r requirements.txt
```

Set API keys:

```bash
export OPENAI_API_KEY=your-key
export ANTHROPIC_API_KEY=your-key   # for Claude runs
```

## Run Inference

Edit `scripts/config.py` to select `current_iteration` and `model.name`, then:

```bash
python scripts/openai-inference.py
```

Results are saved to `iterations/iter_<N>/results.csv`.

## Evaluate

```bash
python scripts/evaluate.py
```

Outputs Macro F1, Macro MCC, per-label confusion matrices (`per_label_confusion_matrices.pdf`), and `mcc_by_prompt.json`.

The best general-purpose prompt is `iterations/iter_4/prompt.py` — all cross-model comparison results in the paper use this prompt.
