# Manual Validation

Inter-annotator agreement study for two annotation tasks: multiclass toxicity subcategory labelling and detoxification quality rating. Two independent annotators rated random samples from each evaluation set.

**Results (Cohen's Kappa):**

| Task | Dimension | κ | Interpretation |
|---|---|---|---|
| Multiclass classification | Category assignment | 0.67 | Substantial agreement |
| Detoxification quality | Minimal change (M1) | 0.82 | Almost perfect |
| Detoxification quality | Context preservation (M2) | 0.72 | Substantial agreement |
| Detoxification quality | Communication style (M3) | 0.77 | Substantial agreement |

## Files

```
manual-validation/
├── data/
│   ├── multiclass_1.csv   # Rater 1: toxicity subcategory labels
│   ├── multiclass_2.csv   # Rater 2: toxicity subcategory labels
│   ├── detox_1.csv        # Rater 1: detoxification quality scores (M1, M2, M3)
│   └── detox_2.csv        # Rater 2: detoxification quality scores (M1, M2, M3)
└── notebooks/
    └── kappa.ipynb        # Computes all κ values (unweighted + quadratic-weighted)
```

## Replicate

```bash
cd manual-validation
pip install scikit-learn pandas jupyter
jupyter notebook notebooks/kappa.ipynb
```
