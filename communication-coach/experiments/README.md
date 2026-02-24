# Legacy Scripts

Early-stage JavaScript classification scripts that preceded the current Python-based iteration framework in `../scripts/`. Kept for historical reference and replication.

These scripts covered direct LLM API calls (Claude, OpenAI, LLaMA) for multiclass toxicity classification and were used during the initial exploration phase of Module 2. The `../scripts/` directory supersedes all of these with a cleaner, reproducible Python pipeline.

## Consolidated classifier

`classify.js` is a single parameterised entry point that replaces all ten per-model `classify-*.js` scripts. It supports three providers (Claude via Bedrock, OpenAI via REST, Llama via Bedrock) and contains presets for every model that was originally tested.

```bash
# List all available model presets
node classify.js --list

# Run with a preset (uses the same model ID, output path, etc. as the original file)
node classify.js --model claude-3-5-haiku
node classify.js --model gpt-4o-mini
node classify.js --model llama3-2-3b

# Override defaults
node classify.js --provider claude --model claude-3-5-haiku \
  --input ./custom-input.csv \
  --output ./custom-output.csv \
  --row-offset 1 \
  --sleep 2000
```

### Preset mapping

Each preset reproduces the exact behaviour of its original file:

| Preset key         | Original file              | Provider | Bedrock / API model ID                              |
| ------------------ | -------------------------- | -------- | --------------------------------------------------- |
| `claude-3-5-haiku` | `classify-claude.js`       | claude   | `us.anthropic.claude-3-5-haiku-20241022-v1:0`       |
| `claude-3-7-sonnet`| `classify-claude3.7.js`    | claude   | `us.anthropic.claude-3-7-sonnet-20250219-v1:0`      |
| `claude-3-opus`    | `classify-claude-opus.js`  | claude   | `us.anthropic.claude-3-opus-20240229-v1:0`           |
| `gpt-4o-mini`      | `classify-openai.js`       | openai   | `gpt-4o-mini`                                       |
| `llama3-3-70b`     | `classify-llama.js`        | llama    | `us.meta.llama3-3-70b-instruct-v1:0`                |
| `llama3-1-70b`     | `classify-llama3.1-70B.js` | llama    | `us.meta.llama3-1-70b-instruct-v1:0`                |
| `llama3-1-8b`      | `classify-llama3.1-8B.js`  | llama    | `us.meta.llama3-1-8b-instruct-v1:0`                 |
| `llama3-2-1b`      | `classify-llama3.2-1B.js`  | llama    | `us.meta.llama3-2-1b-instruct-v1:0`                 |
| `llama3-2-3b`      | `classify-llama3.2-3B.js`  | llama    | `us.meta.llama3-2-3b-instruct-v1:0`                 |
| `llama3-2-90b`     | `classify-llama3.2-90B.js` | llama    | `us.meta.llama3-2-90b-instruct-v1:0`                |

## Other scripts

| File                           | Purpose                                                      |
| ------------------------------ | ------------------------------------------------------------ |
| `llama.js`                     | Earlier detoxification (rephrasing) script using Llama 3 70B |
| `process-non-toxic.js`         | Converts non-toxic text file to labelled CSV format          |
| `prompt.py`                    | Python prompt definitions (binary + multiclass iterations)   |
| `multiclass_openai_gpt4o.ipynb`| Metric evaluation notebook for GPT-4o classification runs    |

## Original per-model scripts

The original `classify-claude.js`, `classify-openai.js`, `classify-llama*.js` files are retained alongside `classify.js` for reference. They can be safely removed once the consolidated script has been validated.
