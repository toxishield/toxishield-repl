# Dataset of Multiclass Toxicity Classification

## Data Source

Toxic samples from:

> Sarker, Jaydeb, Asif Kamal Turzo, and Amiangshu Bosu. "The Landscape of Toxicity: An Empirical Investigation of Toxicity on GitHub." *Proceedings of the ACM on Software Engineering* 2, no. FSE (2025): 623–646.

## Category Distribution

| Category | Original Category Labelled | Single Category Labeled |
|---|---:|---:|
| Non-Toxic | 668 | 668 |
| Profanity | 311 | 245 |
| Insult | 92 | 88 |
| Trolling | 96 | 70 |
| Object-Directed Toxicity | 49 | 49 |
| Self-Deprecation | 67 | 22 |
| Entitlement | 17 | 17 |
| Identity-Attack | 17 | 17 |
| Threats | 12 | 12 |
| Obscenity | 6 | 6 |
| Flirtation | 5 | 4 |
| Arrogance | 5 | 2 |
| **Total** | **1345** | **1200** |

> **Note:** Samples with multiple original labels were mapped to a single dominant category for evaluation. See `error-analysis/data/claude-3.5-sonnet-error-analysis.csv` for the multilabel-to-single-label mapping with explanations.
