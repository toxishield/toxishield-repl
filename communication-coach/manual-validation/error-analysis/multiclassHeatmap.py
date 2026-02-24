import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
from sklearn.metrics import confusion_matrix
import matplotlib.colors as mcolors

## pick the dataset
df = pd.read_csv('data/claude-3.5-sonnet-error-analysis.csv')

# 2. Rename labels for making shorter
rename_map = {
    'Object-Directed Toxicity': 'OD toxicity',
    'Self-Deprecation': 'SD',
    'Identity-Attack': 'ID attack'
}


df['originaLabelToSingleMap'] = df['originaLabelToSingleMap'].replace(rename_map)
df['outputLabelToSingleMap'] = df['outputLabelToSingleMap'].replace(rename_map)

# 3. Define category order
ALL_CATEGORIES = [
    'Non-Toxic', 'Profanity', 'Trolling', 'Insult', 'SD',
    'OD toxicity', 'Entitlement', 'ID attack', 'Threats',
    'Obscenity', 'Flirtation', 'Arrogance'
]

# 4. Generate confusion matrix
y_true = df['originaLabelToSingleMap'].astype(str)
y_pred = df['outputLabelToSingleMap'].astype(str)
cm = confusion_matrix(y_true, y_pred, labels=ALL_CATEGORIES)
row_sums = cm.sum(axis=1)

# 5. Build RGB and Text color data
mask = ~np.eye(cm.shape[0], dtype=bool)
max_err = np.max(cm[mask]) if np.any(mask) else 1
reds_cmap = plt.cm.Reds

rgb_data = np.ones((len(ALL_CATEGORIES), len(ALL_CATEGORIES), 3))
text_colors = np.empty((len(ALL_CATEGORIES), len(ALL_CATEGORIES)), dtype=object)

dark_green = np.array([0.13, 0.54, 0.13]) # ForestGreen
light_green = np.array([0.56, 0.93, 0.56]) # LightGreen
not_detected_color = np.array([1.0, 0.0, 0.0]) # Pure Red

for i in range(len(ALL_CATEGORIES)):
    for j in range(len(ALL_CATEGORIES)):
        val = cm[i, j]
        if i == j: # Diagonal
            if row_sums[i] > 0:
                accuracy = val / row_sums[i]
                if accuracy > 0.5:
                    rgb_data[i, j] = dark_green
                    text_colors[i, j] = 'white'
                elif val > 0:
                    rgb_data[i, j] = light_green
                    text_colors[i, j] = 'black'
                else:
                    rgb_data[i, j] = not_detected_color
                    text_colors[i, j] = 'white'
            else:
                rgb_data[i, j] = [1, 1, 1]
                text_colors[i, j] = 'black'
        else: # Off-diagonal
            if val > 0:
                intensity = 0.1 + 0.8 * (val / max_err)
                color = reds_cmap(intensity)[:3]
                rgb_data[i, j] = color
                lum = 0.2126*color[0] + 0.7152*color[1] + 0.0722*color[2]
                text_colors[i, j] = 'white' if lum < 0.5 else 'black'
            else:
                rgb_data[i, j] = [1, 1, 1]
                text_colors[i, j] = 'black'

#plot
fig, ax = plt.subplots(figsize=(15, 5.2))
ax.imshow(rgb_data, aspect='auto')

# Grid lines
ax.set_xticks(np.arange(len(ALL_CATEGORIES) + 1) - 0.5, minor=True)
ax.set_yticks(np.arange(len(ALL_CATEGORIES) + 1) - 0.5, minor=True)
ax.grid(which="minor", color="black", linestyle='-', linewidth=0.5)
ax.tick_params(which="minor", bottom=False, left=False)

# Font size 11
ax.set_xticks(np.arange(len(ALL_CATEGORIES)))
ax.set_yticks(np.arange(len(ALL_CATEGORIES)))
ax.set_xticklabels(ALL_CATEGORIES, rotation=30, ha='right', fontsize=11, fontweight='bold', color='black')
ax.set_yticklabels(ALL_CATEGORIES, fontsize=11, fontweight='bold', color='black')

#  Font size 11, BOLD
for i in range(len(ALL_CATEGORIES)):
    for j in range(len(ALL_CATEGORIES)):
        ax.text(j, i, str(cm[i, j]), ha="center", va="center", 
                color=text_colors[i, j], fontweight='bold', fontsize=11)


axis_label_color = '#000080' # Dark Blue / Navy
ax.set_xlabel('Predicted Label', fontsize=11, fontweight='bold', labelpad=5, color=axis_label_color)
ax.set_ylabel('True Label', fontsize=11, fontweight='bold', labelpad=5, color=axis_label_color)

# Remove the title
ax.set_title(None)

plt.tight_layout()
plt.savefig('multiclassHeatmap.pdf')