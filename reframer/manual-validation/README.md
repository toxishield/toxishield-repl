# Manual Validation — Detoxification

Inter-annotator agreement study for detoxification quality rating. Two independent annotators rated random samples from the detoxification evaluation set.

**Results (Cohen's Kappa):**

| Dimension | κ | Interpretation |
|---|---|---|
| Minimal change (M1) | 0.82 | Almost perfect |
| Context preservation (M2) | 0.72 | Substantial agreement |
| Communication style (M3) | 0.77 | Substantial agreement |

## Files

```
manual-validation/
├── data/
│   ├── detox_1.csv    # Rater 1: detoxification quality scores (M1, M2, M3)
│   └── detox_2.csv    # Rater 2: detoxification quality scores (M1, M2, M3)
└── notebooks/
    └── kappa.ipynb    # Computes κ values (quadratic-weighted)
```

## Replicate

```bash
cd reframer/manual-validation
pip install -r requirements.txt
jupyter notebook notebooks/kappa.ipynb
```
