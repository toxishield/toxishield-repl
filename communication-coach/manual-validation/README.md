# Manual Validation — Multiclass Classification

Inter-annotator agreement study for toxicity subcategory labelling. Two independent annotators rated random samples from the multiclass evaluation set.

**Results (Cohen's Kappa):**

| Dimension | κ | Interpretation |
|---|---|---|
| Category assignment | 0.67 | Substantial agreement |

## Files

```
manual-validation/
├── data/
│   ├── multiclass_1.csv    # Rater 1: toxicity subcategory labels
│   └── multiclass_2.csv    # Rater 2: toxicity subcategory labels
└── notebooks/
    └── kappa.ipynb         # Computes κ values (unweighted)
```

## Replicate

```bash
cd communication-coach/manual-validation
pip install -r requirements.txt
jupyter notebook notebooks/kappa.ipynb
```
