# Browser Extension (§5)

Chrome extension (Manifest V3, Vite + React + TypeScript) that provides real-time toxicity detection and detoxification suggestions inside GitHub pull request comment forms.

The backend API (`detoxifier-backend/`) is co-located here and must be running for detoxification to work.

## Architecture

**Stage 1 — Local detection:** A content script intercepts PR comment form submissions on `github.com` and forwards the text to the side panel, which runs:
- `bert-base/classifier_int8.onnx` — the fine-tuned BERT model (INT8 ONNX) loaded via `onnxruntime-web` (`src/util/inference.js`)

If the combined toxicity score exceeds 0.5, the comment is flagged.

**Stage 2 — Remote detoxification:** Flagged comments are sent to the backend (`POST /inference/llm`), which calls the fine-tuned Llama 3.2 3B model via Ollama and returns a `rephrased_comment` and `rationale`. The suggestion is displayed inline in the GitHub PR form.

## ONNX Model

The classifier ONNX file must be placed at:

```
browser-extension/public/bert-base/classifier_int8.onnx
```

This is the INT8-quantised export of `[ANONYMIZED-ORG]/toxic-classifier-38k` produced by the training notebook in `../toxicity-filter/`. The vocabulary file (`vocab.json`) is already bundled at `public/static/vocab.json`.

## Quick Start

### 1. Start the Backend

```bash
cd browser-extension/detoxifier-backend
cp .env.example .env        # fill in OPENAI_API_KEY, DB credentials, OLLAMA_BASE_URL, OPENROUTER_API_KEY
npm install
npm start                   # runs on http://localhost:3000
```

The backend requires:
- **PostgreSQL** for logging (or use the included `docker-compose.yml`: `docker-compose up -d`)
- **Ollama** with the fine-tuned Llama model loaded: `ollama run hf.co/showvikdbz/llama-3.2-3b-teacher-4o-05-13-gguf:Q8_0`

The defaults in this repository assumes Ollama running on the local machine as a service. If you choose to run a separate Ollama contained in this project, you may uncomment the Ollama service in `docker-compose.yml` and update the `OLLAMA_BASE_URL` environment variable to `http://ollama:11434`, assuming that docker compose can resolve DNS by service names.

### 2. Load the Extension

A pre-built distribution is in `toxishield/`. To load it:

1. Open Chrome → `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select `browser-extension/toxishield/`

### 3. Use ToxiShield

1. Navigate to any GitHub pull request
2. Open the ToxiShield side panel
3. Click **Start Toxicity Scan**
4. Using the drop down model selector, select a model for detoxification. The drop down will portray all models present in the local Ollama, GPT 4o, and GPT 4o mini. If you want to run these models, you must provide your OpenAI API key in the `.env`.
5. Submit a PR comment — ToxiShield will classify the toxicity using Claude 3.5 Sonnet, the best performing classifier, and flag toxic text and suggest a detoxified alternative.

## Development Build

```bash
cd browser-extension
cp .env.example .env        # set VITE_HOST_API=http://localhost:3000
npm install
npm run build               # outputs to dist/
```

Load `dist/` as an unpacked extension.

## Key Source Files

| File | Purpose |
|---|---|
| `public/content.js` | GitHub DOM injection, form interception, detoxification UI |
| `src/App.tsx` | Side panel UI, dual-model orchestration, message passing |
| `src/util/inference.js` | ONNX inference: tokenise → run BERT → sigmoid score |
| `public/manifest.json` | MV3 manifest — side panel, content scripts, WASM CSP |
| `public/service_worker.js` | Background worker for tab and panel management |
| `detoxifier-backend/src/app.js` | Express app entry point |
| `detoxifier-backend/src/utils/inference.js` | LLM inference: Ollama (local) or fine-tuned GPT-4o-mini (API) |
| `detoxifier-backend/src/prompts/detect-rephrase.js` | System prompt for detoxification |
