from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]

INPUT = ROOT / "results" / "catalogue_depth_audit.csv"
OUTPUT = ROOT / "results" / "catalogue_depth_distribution.png"

df = pd.read_csv(INPUT)

colors = {
    (0, "train"): "tab:orange",
    (1, "train"): "tab:blue",
    (0, "validation"): "tab:red",
    (1, "validation"): "tab:green",
}

labels = {
    (0, "train"): "False positive - train",
    (1, "train"): "Confirmed - train",
    (0, "validation"): "False positive - validation",
    (1, "validation"): "Confirmed - validation",
}

fig, ax = plt.subplots(figsize=(12, 7))

positions = {
    (0, "train"): 1,
    (1, "train"): 2,
    (0, "validation"): 3,
    (1, "validation"): 4,
}

rng = np.random.default_rng(42)

for key, position in positions.items():

    label, split = key

    group = df[
        (df["label"] == label) &
        (df["split"] == split)
    ]

    depths = group["depth_ppm"].dropna().values
    depths = depths[depths > 0]

    jitter = rng.uniform(-0.10, 0.10, size=len(depths))

    ax.scatter(
        position + jitter,
        depths,
        color=colors[key],
        label=labels[key],
        alpha=0.8,
        s=65,
        edgecolors="black",
        linewidths=0.4
    )

    if len(depths):
        ax.hlines(
            np.median(depths),
            position - 0.25,
            position + 0.25,
            color="black",
            linewidth=2
        )

# Highlight the confirmed validation KOI that failed classification
target = df[
    (df["kepid"] == 9595827) &
    (df["split"] == "validation")
]

if not target.empty:
    depth = float(target.iloc[0]["depth_ppm"])

    ax.annotate(
        "K00217.01\nFailed validation star",
        xy=(4, depth),
        xytext=(3.35, depth * 2.0),
        arrowprops={"arrowstyle": "->"},
        fontsize=9
    )

ax.set_yscale("log")
ax.set_xticks([1, 2, 3, 4])
ax.set_xticklabels([
    "FP\nTraining",
    "Confirmed\nTraining",
    "FP\nValidation",
    "Confirmed\nValidation"
])

ax.set_ylabel("Catalogue transit depth (ppm, logarithmic scale)")
ax.set_title("KOI Catalogue Depth Distribution by Class and Split")
ax.grid(axis="y", alpha=0.25, which="both")

ax.legend(
    loc="upper left",
    bbox_to_anchor=(1.02, 1)
)

plt.tight_layout()

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
plt.savefig(OUTPUT, dpi=180, bbox_inches="tight")
plt.close()

print("Plot saved:", OUTPUT)
print("Unique KOI records plotted:", len(df))
print("Original dataset unchanged.")
print("Test labels were not used for analysis.")
