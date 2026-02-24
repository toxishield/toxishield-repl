# Toxicity Filter (§2)

Binary toxicity classifier (toxic / non-toxic) for GitHub pull request comments. Fine-tunes `bert-base-uncased` on 38,761 labelled PR comments and exports to ONNX INT8 for in-browser inference.

**Results:** 98% accuracy, F1 = 0.97 on the toxic class (10-fold cross-validation).

## HuggingFace Resources

| Resource | Handle |
|---|---|
| Model | `[ANONYMIZED-ORG]/toxic-classifier-38k` |
| Dataset | `[ANONYMIZED-ORG]/38k-dataset-labelled` |

## Key Files

```
toxicity-filter/
├── notebooks/train-classifier.ipynb      # Training pipeline + ONNX INT8 export
├── data/
│   ├── 38k-detection-dataset-full.csv    # Full labelled dataset (38,761 samples)
│   ├── 38k-detection-dataset-train.csv   # 80% train split
│   └── 38k-detection-dataset-test.csv    # 10% test split
├── results/kfold-misclassifications/     # Per-fold misclassification analysis (10 files)
└── comparison/openai-detection-inference/ # GPT-4o zero-shot baseline comparison
```

## Replicate

```bash
cd toxicity-filter
pip install -r requirements.txt
jupyter notebook notebooks/train-classifier.ipynb
```

The notebook:
1. Fine-tunes `bert-base-uncased` with 10-fold stratified CV
2. Exports the best checkpoint to ONNX and quantises to INT8 (`classifier_int8.onnx`)
3. Pushes the model to HuggingFace Hub

To load the published model directly:

```python
from transformers import AutoModelForSequenceClassification, AutoTokenizer

tokenizer = AutoTokenizer.from_pretrained("[ANONYMIZED-ORG]/toxic-classifier-38k")
model = AutoModelForSequenceClassification.from_pretrained("[ANONYMIZED-ORG]/toxic-classifier-38k")
```
