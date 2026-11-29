from pathlib import Path

import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "processed" / "cnn_sequences.npz"
OUTPUT_PATH = ROOT / "results" / "star_window_comparison.png"

data = np.load(DATA_PATH, allow_pickle=True)

X = data["X"]
y = data["y"]
stars = data["kepid"]
splits = data["split"]

# Validation stars only
star_ids = [8757824, 9595827]
windows_per_star = 6

fig, axes = plt.subplots(
    len(star_ids),
    windows_per_star,
    figsize=(18, 7),
    sharex=True
)

fig.suptitle(
    "Validation Light-Curve Comparison: Correctly and Incorrectly Classified Stars",
    fontsize=14
)

for row, star_id in enumerate(star_ids):

    mask = (stars == star_id) & (splits == "validation")
    indices = np.where(mask)[0][:windows_per_star]

    if len(indices) == 0:
        print("No validation windows found for:", star_id)
        continue

    for col in range(windows_per_star):

        ax = axes[row, col]

        if col >= len(indices):
            ax.axis("off")
            continue

        idx = indices[col]

        flux = X[idx, 0, :]
        validity = X[idx, 1, :]
        label = int(y[idx])

        positions = np.arange(len(flux))
        valid = validity == 1

        ax.plot(
            positions[valid],
            flux[valid],
            marker="o",
            markersize=2.5,
            linewidth=1.2
        )

        ax.axvline(24, linestyle="--", linewidth=0.8)

        ax.set_title(
            f"Window {col + 1}\nLabel: {label}",
            fontsize=9
        )

        ax.grid(alpha=0.25)

        if col == 0:
            ax.set_ylabel(
                f"Star {star_id}\nNormalized flux",
                fontsize=9
            )

        if row == len(star_ids) - 1:
            ax.set_xlabel("Cadence position")

plt.tight_layout(rect=[0, 0, 1, 0.93])

OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
plt.savefig(OUTPUT_PATH, dpi=180, bbox_inches="tight")
plt.close()

print("Comparison plot saved:", OUTPUT_PATH)
print("Only validation windows were plotted.")
