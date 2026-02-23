# ToxiShield — Replication Package

> Replication package for **"ToxiShield: Promoting Inclusive Developer Communication through Real-Time Toxicity Filtering"** (FSE 2026, under review).

ToxiShield is a Chrome extension for real-time toxicity detection and detoxification in GitHub pull request reviews. It is built around three ML modules, evaluated end-to-end through a user study with 10 professional developers.

---

## Quick Navigation

| Paper Section            | Folder                                         | What you can reproduce                                      |
| ------------------------ | ---------------------------------------------- | ----------------------------------------------------------- |
| §2 – Toxicity Filter     | [`toxicity-filter/`](toxicity-filter/)         | Train BERT binary classifier; verify 98% accuracy / F1=0.97 |
| §3 – Communication Coach | [`communication-coach/`](communication-coach/) | Verify Claude 3.5 Sonnet Macro F1=0.42, MCC=0.39            |
| §4 – The Reframer        | [`reframer/`](reframer/)                       | Fine-tune Llama 3.2 3B; evaluate J-Score=84%                |
| §5 – Browser Extension   | [`browser-extension/`](browser-extension/)     | Install and run the full system                             |
| §5.1 – User Study        | [`survey/`](survey/)                           | Inspect TAM survey responses                                |
| Validation               | [`manual-validation/`](manual-validation/)     | Reproduce Cohen's κ for both annotation tasks               |

---

## Architecture Overview

ToxiShield operates as a two-stage pipeline triggered when a developer types a GitHub PR comment:

```
Developer types PR comment
        │
        ▼
┌──────────────────────┐
│   Module 1           │  BERT-base-uncased (INT8 ONNX, runs in-browser)
│   Toxicity Filter    │  Binary: toxic / non-toxic
└──────┬───────────────┘
       │ if toxic
       ▼
┌──────────────────────┐
│   Module 2           │  Claude 3.5 Sonnet (LLM, zero-shot)
│   Communication      │  12-class subcategory + explanation
│   Coach              │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│   Module 3           │  Llama 3.2 3B (LoRA fine-tuned, served via Ollama)
│   The Reframer       │  Generates detoxified alternative + rationale
└──────────────────────┘
       │
       ▼
Inline suggestion shown to developer (accept / discard / rate)
```

---

## Key Results at a Glance

| Module              | Model                          | Primary Metric   | Result          |
| ------------------- | ------------------------------ | ---------------- | --------------- |
| Toxicity Filter     | BERT-base-uncased (fine-tuned) | F1 (toxic class) | **0.97**        |
| Communication Coach | Claude 3.5 Sonnet              | Macro F1 / MCC   | **0.42 / 0.39** |
| The Reframer        | Llama 3.2 3B (LoRA)            | J-Score          | **84.00%**      |

---

## Module 1: Toxicity Filter (§2)

**What it does:** Binary classification of PR comments (toxic vs non-toxic). Fine-tunes `bert-base-uncased` on a curated dataset of 38,761 labelled PR comments from 15M GitHub PRs. Best model exported to ONNX INT8 for in-browser inference.

**Dataset construction:** 10,120 toxic samples (stratified sampling across ToxiCR probability bins) + 28,641 non-toxic samples. Dataset available at `[ANONYMIZED-ORG]/38k-dataset-labelled`.

**To verify results:**

```bash
cd toxicity-filter
pip install -r requirements.txt
# Results already stored — check immediately:
cat results/kfold-metrics/cross_validation_results.csv
```

**To re-run training (requires GPU, ~10 GPU-hours):**

```bash
jupyter notebook notebooks/train-classifier.ipynb
# Run Section 2 only (cells 22–26): the 10-fold CV block
```

**Stored verification artifacts:**

- `results/kfold-metrics/cross_validation_results.csv` — per-fold TP/TN/FP/FN, accuracy, F1 (reconstructed from misclassification logs)
- `results/kfold-misclassifications/misclassification_{1-10}.csv` — all 701 misclassified instances with error type
- `comparison/openai-detection-inference/` — GPT-4o zero-shot baseline (Table 2, row 3)

---

## Module 2: Communication Coach (§3)

**What it does:** Classifies toxic PR comments into 12 subcategories (Profanity, Trolling, Insult, etc.) using prompt-engineered LLMs. No fine-tuning — uses in-context learning with iteratively refined prompts.

**Prompt engineering:** 14 evolutionary stages (iter_1 → iter_14). Best performing prompt: `iterations/iter_4/prompt.py` (Stage 4 in paper).

**To verify results (no GPU, no API key needed):**

```bash
cd communication-coach
pip install -r requirements.txt
# Stored results for Claude 3.5 Sonnet already in repo:
python scripts/evaluate.py
# Output: Macro F1=0.42, Macro MCC=0.39 — matches Table 4
```

**To re-run inference (requires API key):**

```bash
cp .env.example .env   # add OPENAI_API_KEY or ANTHROPIC_API_KEY
# For GPT-4o (Table 4, row 1):
python scripts/openai-inference.py
# Note: Claude 3.5 Sonnet results (Table 4, best row) use the Anthropic API.
# Stored results are in iterations/iter_4/results-claude-3.5-sonnet.csv
```

**Model comparison files** (`iterations/iter_4/`):
| File | Paper Table 4 row |
|---|---|
| `results.csv` | GPT-4o |
| `results-claude-3.5-sonnet.csv` | Claude 3.5 Sonnet (best) |
| `results-claude-3.7-sonnet.csv` | Claude 3.7 Sonnet |
| `results-llama-3.3-70b-instruct.csv` | Llama 3.3 70B |

---

## Module 3: The Reframer (§4)

**What it does:** Text style transfer — rewrites toxic PR comments into professional alternatives while preserving technical meaning. Uses teacher-student knowledge distillation: GPT-4o generates training pairs, Llama 3.2 3B learns from them.

**Parallel dataset:** 10,117 (toxic, detoxified) pairs generated by `gpt-4o-2024-05-13`, available at `[ANONYMIZED-ORG]/20k-dataset-parallel`.

**Evaluation metrics** (all run from `detoxifier-fine-tuning/`):

| Metric                  | Notebook                           | Models                            |
| ----------------------- | ---------------------------------- | --------------------------------- |
| DETOX (style accuracy)  | `metric-incivility-decrease.ipynb` | All 6 models in `toxicr-outputs/` |
| FL + PRESERVE + J-Score | `metric-style-acc-flu-sim.ipynb`   | All 6 models                      |

```bash
cd reframer/detoxifier-fine-tuning
pip install -r ../requirements.txt
jupyter notebook notebooks/metric-style-acc-flu-sim.ipynb
```

**To re-run fine-tuning (requires GPU ≥16 GB VRAM):**

```bash
jupyter notebook notebooks/fine-tune-huggingface.ipynb
# Uses unsloth/Llama-3.2-3B-Instruct-bnb-4bit
# Set num_train_epochs=10 for full replication (max_steps line is a demo shortcut)
```

**Result files** (`data/toxicr-outputs/`):
| File | Table 6 row |
|---|---|
| `toxicr-teacher-gpt-4o-05-13-llama-3.2-3b-input-output-cleaned.xlsx` | Llama 3.2 3B **(best)** |
| `toxicr-teacher-gpt-4o-05-13-llama-3.1-8b-input-output-cleaned.xlsx` | Llama 3.1 8B |
| `toxicr-phi-3.5-10k-test-teacher-gpt-4o-05-13-input-output.xlsx` | Phi 3.5 |
| `toxicr-gemma-2b-10k-test-teacher-gpt-4o-05-13-input-output.xlsx` | Gemma 2B |
| `toxicr-ft-gpt-4o-mini-toxishield-test-inference-10k-input-output.csv` | GPT-4o mini (FT) |
| `toxicr-ft-gpt-35-baseline-test-inference-10k-input-output.csv` | GPT-3.5 FT (baseline) |

> **Note:** Qwen 2.5 Instruct 7B output file is not available in this package.

---

## Module 4: Browser Extension + Backend (§5)

**What it does:** Chrome extension (Manifest V3, React/Vite) that integrates all three modules into a real-time developer workflow. Runs the BERT model locally via ONNX Runtime Web and calls the backend for detoxification.

```bash
# 1. Start the backend
cd browser-extension/detoxifier-backend
cp .env.example .env   # fill credentials
npm install && npm start

# 2. Load the extension
# Chrome → chrome://extensions → Developer mode → Load unpacked → browser-extension/toxishield/
```

See [`browser-extension/README.md`](browser-extension/README.md) for full setup.

> **ONNX model:** The `classifier_int8.onnx` file is not included (binary, 80MB+). Export it by running the ONNX section of `toxicity-filter/notebooks/train-classifier.ipynb`, then place at `browser-extension/public/bert-base/classifier_int8.onnx`.

---

## User Study (§5.1)

10 professional software developers used ToxiShield for two weeks on real GitHub repositories. Survey materials and anonymised responses are in [`survey/`](survey/).

| File                                        | Contents                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| `survey.xlsx`                               | Anonymised TAM responses (10 participants, 9 Likert items + open-ended) |
| `ToxiShield_Developer_Survey_Guide.pdf`     | Study protocol given to participants                                    |
| `ToxiShield _ Post-Study-Feedback-Form.pdf` | Post-study questionnaire                                                |

---

## Inter-Annotator Agreement (§3.3, §4.4)

```bash
cd manual-validation
pip install -r requirements.txt
jupyter notebook notebooks/kappa.ipynb
```

| Task                                 | κ    | Interpretation |
| ------------------------------------ | ---- | -------------- |
| Multiclass subcategory (100 samples) | 0.67 | Substantial    |
| Detox quality — minimal change       | 0.82 | Almost perfect |
| Detox quality — context preservation | 0.72 | Substantial    |
| Detox quality — communication style  | 0.77 | Substantial    |

---

## Environment Setup

Python modules require **Python 3.10+**. Each module has its own `requirements.txt`.

```bash
# Module 1
pip install -r toxicity-filter/requirements.txt

# Module 2
pip install -r communication-coach/requirements.txt

# Module 3
pip install -r reframer/requirements.txt

# Manual validation
pip install -r manual-validation/requirements.txt
```

The browser extension and backend require **Node.js 18+**.

**API keys** (set as environment variables or in module-level `.env`):

```
OPENAI_API_KEY=...        # Module 2 (GPT runs), Module 3 (teacher data generation)
ANTHROPIC_API_KEY=...     # Module 2 (Claude runs — best result)
HF_TOKEN=...              # Optional: only needed to push models to HuggingFace
```

---

## Reproducibility Notes

| Finding                   | Verification                                                        | Re-run                 |
| ------------------------- | ------------------------------------------------------------------- | ---------------------- |
| BERT F1=0.97 (Table 2)    | `toxicity-filter/results/kfold-metrics/`                            | ~10 GPU-hours, A100    |
| Claude MCC=0.39 (Table 4) | `communicate-coach/iterations/iter_4/results-claude-3.5-sonnet.csv` | Anthropic API required |
| Llama J=84% (Table 6)     | `reframer/detoxifier-fine-tuning/data/toxicr-outputs/`              | ~6 GPU-hours, A100     |

All LLM inference was run with `temperature=0` for determinism. Exact API model versions are recorded in the result CSVs (see `response_full` column).
