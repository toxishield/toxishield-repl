# Setting Up Evaluation Metrics

The `metric-style-acc-flu-sim.ipynb` notebook computes DETOX, FL (Fluency), PRESERVE, and J-Score.
FL and PRESERVE depend on external model checkpoints from the [s-nlp/detox](https://github.com/s-nlp/detox) repository.

## Required External Setup

### 1. Clone the s-nlp/detox repository

```bash
git clone https://github.com/s-nlp/detox.git /tmp/detox
```

### 2. Download the CoLA fluency model

The CoLA model is distributed with the detox repo as a zip file (`emnlp2021.zip`).
Download from the [s-nlp/detox releases](https://github.com/s-nlp/detox/releases) or follow their README.

After downloading, unzip it into the notebook's working directory:

```bash
cd reframer/detoxifier-fine-tuning/notebooks
cp /path/to/emnlp2021.zip .
unzip emnlp2021.zip       # produces models/cola/ with checkpoint_best.pt
```

### 3. Copy the wieting_similarity module

```bash
cp -r /tmp/detox/emnlp2021/wieting_similarity ./wieting_similarity
```

### 4. Install additional dependencies

```bash
pip install fairseq==0.10.0 flair==0.11 sentencepiece
```

> Note: `fairseq==0.10.0` may have build issues with Python 3.11+. Python 3.9 or 3.10 is recommended for this notebook.

## Alternative: Use Stored Results

All model output files with ToxiCR-scored inputs and outputs are available in `data/toxicr-outputs/`.
The DETOX metric can be computed from these files using `metric-incivility-decrease.ipynb`
without any external dependencies.

The FL and PRESERVE sub-scores for each model (as reported in Table 6 of the paper) are
available in the paper itself and in the stored output files for verification.
