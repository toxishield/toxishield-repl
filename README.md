# ToxiShield

Enhancing Developer Collaboration through Real-Time Toxicity Filtering

## Overview

ToxiShield is a comprehensive project aimed at enhancing developer collaboration by filtering out toxic comments in real-time. This repository serves as the replication package for an academic research paper, providing all necessary components to reproduce the results and extend the work.

## Repository Structure

The repository is organized into several key directories, each serving a specific purpose:

### Directory Details

#### `browser-extension/`

Contains source code and build outputs for the ToxiShield browser extension.

- **src/**: Source code for the browser extension UI and inference integration.
- **public/**: Extension assets and static scripts (manifest, content script, worker).
- **toxishield/**: Generated unpacked extension artifacts.
- **toxishield-build/**: Additional packaged build artifacts.
- **index.html**: Vite entry point for the extension UI.
- **package.json**: Dependencies and scripts.
- **tsconfig\*.json**: TypeScript configuration files.
- **vite.config.ts**: Vite build configuration.

#### `detoxifier-backend/`

Contains backend code for review logs and toxicity detection services.

- **src/**: Backend application source code.
- **docs/**: Backend API documentation.
- **docker-compose.yml**: Local service orchestration.
- **Dockerfile**: Container image definition.
- **Readme.md**: Backend-specific setup and usage notes.
- **.env.example**: Example environment variable file.

#### `communication-coach/`

Contains multi-class communication coaching datasets, scripts, and iterative evaluation artifacts.

- **data/**: Datasets and metrics files.
- **iterations/**: Iteration-by-iteration prompt and result artifacts. Iterations 1-5 represent Prompts 1-5 of the paper. Iterations 6-8 represent 2.1-2.3, 9-11 represent 3.1-3.3, 12-14 represent 4.1-4.3.
- **notebooks/**: Analysis notebooks.
- **scripts/**: Inference and evaluation scripts.

##### `communication-coach` Scripts and Notebooks

- **scripts/config.py**: Central configuration (iteration, model, dataset path, output path, labels). How to run: update this file, then run `python communication-coach/scripts/openai-inference.py`.
- **scripts/openai-inference.py**: Runs multiclass toxicity inference via OpenAI and saves results to `communication-coach/iterations/iter_<n>/results.csv`. How to run: `export OPENAI_API_KEY=<your_key>` then `python communication-coach/scripts/openai-inference.py`.
- **scripts/evaluate.py**: Computes macro/weighted precision-recall-F1, macro MCC, and exact match; writes `mcc_by_prompt.json` and `per_label_confusion_matrices.pdf` beside the selected results file. How to run: update `path` in the script, then run `cd communication-coach/scripts && python evaluate.py`.
- **notebooks/multiclass-evaluation.ipynb**: Notebook-based multi-label evaluation pipeline using a configurable `FILE_PATH`. How to run: `cd communication-coach && jupyter lab notebooks/multiclass-evaluation-new.ipynb`, set `FILE_PATH`, then Run All.

#### `toxicity-filter/`

Contains toxicity detection datasets, model training notebooks, and evaluation outputs.

- **data/**: Detection datasets for training and testing.
- **notebooks/train-classifier.ipynb**: Training and evaluation notebook. Run relevant sections of the code to perform training/evaluation.
- **results/**: Saved misclassification outputs.
- **comparison/openai-detection-inference/**: OpenAI detection inference scripts and outputs.

#### `reframer/`

Contains reframing-model data prep and fine-tuning assets.

- **detoxifier-fine-tuning/**: Detoxifier fine-tuning datasets and notebooks.
- **openai-fine-tuning/**: OpenAI fine-tuning scripts and batch outputs.
- **parallel-dataset/**: Parallel dataset generation data, scripts, and results.

#### `openai-fine-tuning/`

Contains root-level OpenAI fine-tuning inputs, preprocessing scripts, and batch outputs.

- **baseline-gpt35-comparison/**: GPT-3.5 baseline comparison artifacts.
- **ft-gpt-4o-mini-final/**: GPT-4o-mini fine-tuning batch outputs.
- **pre-process.js**: Data preprocessing script.

#### `explanation-module/`

Contains prompt-tuning experiments for explanation generation.

- **prompt-tuning/**: Node-based prompt-tuning workspace.
- **prompt-tuning/analysis/**: Iteration analysis artifacts.
- **prompt-tuning/package.json**: Prompt-tuning dependencies and scripts.

#### `proprietary-multi-class-detection/`

Contains proprietary multi-class detection datasets, prompts, and model-specific classification scripts.

- **iterations/**: Iterative prompt and model output files.
- **multiclass_openai_gpt4o.ipynb**: Notebook for multiclass evaluation and analysis.
- **classify-\*.js**: Model-specific classification runners.

#### `result-replication/`

Contains replication inputs and outputs for paper-reported results.

#### `manual-validation/`

Contains datasets and notebooks for inter-rater agreement (Kappa score) calculations.

- **data/**: Detoxification and multiclass classification ratings.
- **notebooks/**: Notebook for score calculation.

#### `survey/`

Contains survey files and responses.

- **survey.xlsx**: Survey response dataset.

### Additional Files

- **.env.docker**: Docker environment variable configuration.
- **.gitignore**: Git ignore rules for the repository.
- **LICENSE**: License information for the repository.
- **README.md**: This file.

## Installation

To set up the project locally, follow these steps:

1. Clone the repository:
   ```sh
   git clone https://github.com/your-username/toxishield.git
   ```

```sh
Navigate to the browser-extension directory and install dependencies:

Navigate to the detoxifier-backend directory and install dependencies:

Set up environment variables for both the browser extension and backend by creating .env files in their respective directories.

Running the Application
Browser Extension
Build the browser extension:

Load the extension in your browser (e.g., Chrome) by navigating to chrome://extensions/ and selecting "Load unpacked" to load the builds directory.

Backend
Start the backend server:

The server will run on http://localhost:3000.

cd toxishield/browser-extension
npm install

cd ../detoxifier-backend
npm install
```
