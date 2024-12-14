# ToxiShield

Enhancing Developer Collaboration through Real-Time Toxicity Filtering

## Overview

ToxiShield is a comprehensive project aimed at enhancing developer collaboration by filtering out toxic comments in real-time. This repository serves as the replication package for an academic research paper, providing all necessary components to reproduce the results and extend the work.

## Repository Structure

The repository is organized into several key directories, each serving a specific purpose:

### Directory Details

#### `browser-extension/`

Contains the source code and configuration files for the ToxiShield browser extension.

- **src/**: Source code for the browser extension.
- **public/**: Public assets for the browser extension.
- **builds/**: Build artifacts for the browser extension.
- **index.html**: Entry point for the browser extension.
- **package.json**: Dependencies and scripts for the browser extension.
- **tsconfig\*.json**: TypeScript configuration files.
- **vite.config.ts**: Vite configuration file for building the extension.

#### `detoxifier-backend/`

Contains the backend code for managing review logs and handling toxicity detection.

- **src/**: Source code for the backend.
- **docs/**: Documentation for the backend.
- **docker-compose.yml**: Docker Compose configuration for the backend.
- **Dockerfile**: Dockerfile for containerizing the backend.
- **README.md**: Detailed documentation for the backend.

#### `detoxifier-fine-tuning/`

Contains scripts and configurations for fine-tuning the detoxifier models.

#### `openai-detection-inference/`

Contains scripts and configurations for running inference using OpenAI models.

#### `openai-fine-tuning/`

Contains scripts and configurations for fine-tuning OpenAI models.

#### `parallel-dataset/`

Contains datasets and scripts for preparing parallel datasets used in the research.

- **data/**: Raw and processed data files.
- **README.md**: Documentation for the dataset preparation.

#### `result-replication/`

Contains scripts and configurations for replicating the results presented in the research paper.

#### `toxicity-detection/`

Contains scripts and configurations for detecting toxicity in comments.

### Additional Files

- **Diagrams.tldr**: Contains diagrams related to the project.
- **LICENSE**: License information for the repository.
- **README.md**: This file.

## Installation

To set up the project locally, follow these steps:

1. Clone the repository:
   ```sh
   git clone https://github.com/your-username/toxishield.git
   ```

Workspace
(rerun without)
ToxiShield/ ├── browser-extension/ │ ├── .vscode/ │ ├── builds/ │ ├── public/ │ ├── src/ │ ├── .env │ ├── .eslintrc.cjs │ ├── index.html │ ├── package.json │ ├── README.md │ ├── tsconfig.app.json │ ├── tsconfig.json │ ├── tsconfig.node.json │ └── vite.config.ts ├── detoxifier-backend/ │ ├── .vscode/ │ ├── docs/ │ ├── src/ │ ├── .env │ ├── docker-compose.yml │ ├── Dockerfile │ └── README.md ├── detoxifier-fine-tuning/ ├── openai-detection-inference/ ├── openai-fine-tuning/ ├── parallel-dataset/ │ ├── data/ │ └── README.md ├── result-replication/ ├── toxicity-detection/ ├── Diagrams.tldr ├── LICENSE ├── README.md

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
