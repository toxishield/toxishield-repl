# ToxiShield

Replication package for **"ToxiShield: Promoting Inclusive Developer Communication through Real-Time Toxicity Filtering"** (FSE 2026).

ToxiShield is a Chrome extension that intercepts GitHub pull request comment forms, classifies toxicity locally using a fine-tuned BERT ONNX model, and generates detoxified rewrites via a backend API powered by a fine-tuned Llama 3.2 3B model.

## Repository Structure

| Paper Section | Folder | Description |
|---|---|---|
| §2 – Toxicity Filter | [`toxicity-filter/`](toxicity-filter/) | BERT binary classifier, training notebook, ONNX export |
| §3 – Communication Coach | [`communication-coach/`](communication-coach/) | LLM multiclass prompt engineering, 14 prompt iterations |
| §4 – The Reframer | [`reframer/`](reframer/) | Knowledge distillation, GPT-4o teacher, Llama 3.2 3B LoRA student |
| §5 – Browser Extension | [`browser-extension/`](browser-extension/) | Vite/React/MV3 Chrome extension + Node.js/Express backend API |
| §5.1 – Survey | [`survey/`](survey/) | TAM user study materials and anonymised responses |
| Validation | [`manual-validation/`](manual-validation/) | Inter-annotator agreement data and Cohen's Kappa notebooks |

## Quick Setup

```bash
git clone [REPO_URL]
cd ToxiShield
```

Each module has its own `README.md` with setup instructions. Python modules require **Python 3.10+**. The browser extension and backend require **Node.js 18+**.

**API keys needed:**
- `OPENAI_API_KEY` — used by the Reframer and Communication Coach
- `ANTHROPIC_API_KEY` — used by Communication Coach (Claude evaluation runs)
