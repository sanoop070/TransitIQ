from pathlib import Path

import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]

DATA_PATH = ROOT / "data" / "processed" / "cnn_sequences.npz"
OUTPUT_CSV = ROOT / "results" / "training_signal_statistics.csv"
OUTPUT_PLOT = ROOT / "results" / "training_class_comparison.png"

data = np.load(DATA_PATH, allow_pickle=True)

X = data["X"]
y = data["y"]
splits = data["split"]
stars = data["kepid"]

# Strictly training data only
mask = splits == "train"

X = X[mask]
y = y[mask]
stars = stars[mask]

rows = []

for i in range(len(X)):

    flux = X[i, 0]
    valid = X[i, 1] == 1

    values = flux[valid]

    rows.append({
        "kepid": int(stars[i]),
        "label": int(y[i]),
        "valid_points": int(valid.sum()),
        "minimum_flux": float(values.min()),
        "maximum_flux": float(values.max()),
        "median_flux": float(np.median(values)),
        "flux_std": float(np.std(values)),
        "flux_range": float(values.max() - values.min()),
        "dip_from_unity": float(1.0 - values.min()),
    })

df = pd.DataFrame(rows)

df.to_csv(OUTPUT_CSV, index=False)

print("=" * 85)
print("TRAINING CLASS SIGNAL ANALYSIS")
print("=" * 85)

for label, name in [(0, "FALSE POSITIVE"), (1, "CONFIRMED")]:

    group = df[df["label"] == label]

    print(f"\n{name}")
    print("-" * 85)
    print("Windows:", len(group))
    print("Unique stars:", group["kepid"].nunique())

    for column in [
        "minimum_flux",
        "flux_std",
        "flux_range",
        "dip_from_unity",
    ]:
        print(
            f"{column:20s} "
            f"median={group[column].median():.6f} "
            f"mean={group[column].mean():.6f} "
            f"90th percentile={group[column].quantile(0.90):.6f}"
        )

    for threshold in [0.99, 0.95, 0.90, 0.80]:
        count = int((group["minimum_flux"] < threshold).sum())
        print(
            f"Windows with minimum flux below {threshold}: "
            f"{count} ({count / len(group) * 100:.1f}%)"
        )

# Plot class distributions
fig, axes = plt.subplots(1, 2, figsize=(13, 5))

for label, name in [(0, "False positive"), (1, "Confirmed")]:
    group = df[df["label"] == label]

    axes[0].hist(
        group["minimum_flux"],
        bins=40,
        alpha=0.55,
        label=name
    )

    axes[1].hist(
        group["flux_range"],
        bins=40,
        alpha=0.55,
        label=name
    )

axes[0].set_title("Minimum flux distribution")
axes[0].set_xlabel("Minimum normalized flux")
axes[0].set_ylabel("Number of windows")
axes[0].legend()
axes[0].grid(alpha=0.2)

axes[1].set_title("Flux range distribution")
axes[1].set_xlabel("Maximum minus minimum flux")
axes[1].set_ylabel("Number of windows")
axes[1].legend()
axes[1].grid(alpha=0.2)

fig.suptitle("Training Data: False Positive vs Confirmed")
plt.tight_layout()

OUTPUT_PLOT.parent.mkdir(parents=True, exist_ok=True)
plt.savefig(OUTPUT_PLOT, dpi=180, bbox_inches="tight")
plt.close()

print("\nSaved CSV:", OUTPUT_CSV)
print("Saved plot:", OUTPUT_PLOT)
print("\nOnly training windows were analysed.")
print("Validation and test data were not used.")
