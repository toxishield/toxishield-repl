# The Reframer (§4)

Text detoxification via teacher-student knowledge distillation. GPT-4o-2024-05-13 generates parallel (toxic → detoxified) pairs; Llama 3.2 3B is fine-tuned with LoRA on this data and serves as the production detoxification model.

**Best model:** Llama 3.2 3B LoRA — J-Score = 84.00% (DETOX 95.27%, Fluency 97.03%, PRESERVE 67.07%).

## Evaluation Metrics

| Metric | Description |
|---|---|
| DETOX | % reduction in ToxiCR toxicity score after rewriting |
| FL | Fluency — grammatical acceptability via CoLA classifier |
| PRESERVE | Semantic similarity via sentence-transformers (`all-mpnet-base-v2`) |
| J-Score | Harmonic mean of DETOX × FL × PRESERVE |

## HuggingFace Resources

| Resource | Handle |
|---|---|
| Parallel dataset | `[ANONYMIZED-ORG]/20k-dataset-parallel` |

## Sub-directories

```
reframer/
├── parallel-dataset/          # Teacher model data generation
│   ├── scripts/               # Node.js scripts: GPT-4o, Claude, Llama teacher runs
│   ├── data/                  # Per-model generated outputs (openai/, claude/, llama3/)
│   └── results/               # Final cleaned parallel dataset (GPT-4o teacher)
│       └── teacher-gpt-4o-05-13-10k-input-output-cleaned.csv  # 10,117 pairs (after cleaning)
├── openai-fine-tuning/        # GPT-4o-mini and GPT-3.5 fine-tuning (comparison baselines)
│   ├── ft-gpt-4o-mini-final/  # Fine-tuned GPT-4o-mini inference results
│   └── baseline-gpt35-comparison/ # GPT-3.5 baseline fine-tuning results
├── detoxifier-fine-tuning/    # Llama 3.2 3B LoRA fine-tuning (primary model)
│   ├── notebooks/
│   │   ├── fine-tune-huggingface.ipynb   # LoRA training via Unsloth
│   │   ├── metric-style-acc-flu-sim.ipynb # DETOX / FL / PRESERVE / J-Score evaluation
│   │   └── semantic_similarity.ipynb      # Semantic similarity analysis
│   └── data/
│       ├── misclassifications/            # Failure case analysis per model
│       └── toxicr-outputs/                # ToxiCR scoring outputs for all evaluated models
└── baseline-comparison/       # Prior-work baseline dataset and replication results
```

## Run Fine-tuning (Llama 3.2 3B)

Requires a GPU with ≥16 GB VRAM (tested on NVIDIA RTX 4090 / A100).

```bash
cd reframer/detoxifier-fine-tuning
pip install -r ../requirements.txt
jupyter notebook notebooks/fine-tune-huggingface.ipynb
```

The notebook loads `[ANONYMIZED-ORG]/20k-dataset-parallel`, fine-tunes `meta-llama/Llama-3.2-3B-Instruct` using LoRA (rank 16, 10 epochs), and pushes the merged model to HuggingFace Hub.

## Evaluate Detoxification Quality

```bash
jupyter notebook notebooks/metric-style-acc-flu-sim.ipynb
```

## Dataset Generation (Optional)

The parallel dataset is published on HuggingFace. To regenerate using the GPT-4o teacher:

```bash
cd reframer/parallel-dataset
npm install
# Set OPENAI_API_KEY in environment
node scripts/openai.js
```
