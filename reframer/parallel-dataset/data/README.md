# Parallel Dataset — Input Data

## new-dataset-toxic.csv (required by scripts)

Several scripts (`claude.js`, `openai.js`, `mixtral.js`, `batch-inference.js`, `preProcess.js`, `classify-openai.js`) expect an input file at `./data/new-dataset-toxic.csv`.

This file is the **toxic-only subset** of the 38k detection dataset used to generate the parallel (toxic → detoxified) pairs. It was not committed to the repository as it is a derived artifact.

**To recreate it**, filter the detection dataset for toxic samples:

```python
import pandas as pd

df = pd.read_csv('../../toxicity-filter/data/38k-detection-dataset-full.csv')
toxic_df = df[df['label'] == 1][['id', 'text']].rename(columns={'text': 'Text', 'id': 'CommentID'})
toxic_df.to_csv('new-dataset-toxic.csv', index=False)
```

Run this from the `parallel-dataset/data/` directory. The resulting file contains ~10,120 rows with `CommentID` and `Text` columns, matching the format expected by the scripts.

## Existing outputs

The outputs of these scripts have already been generated and are committed under the relevant subdirectories:

| Script | Output location |
|---|---|
| `claude.js` | `data/claude/` |
| `openai.js` | `results/openai-gpt-4o-2024-05-13-RAG-out-500sample.csv` |
| `scripts/llama.js` | `data/llama3/` |
| Final cleaned dataset | `results/teacher-gpt-4o-05-13-10k-input-output-cleaned.csv` |

Replicators do **not** need to re-run these scripts to reproduce the paper results — the outputs are already available.
