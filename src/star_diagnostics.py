import csv
from pathlib import Path

import numpy as np
import torch

from model import TransitCNN


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "processed" / "cnn_sequences.npz"
CHECKPOINT_PATH = ROOT / "checkpoints" / "best_model.pth"
OUTPUT_PATH = ROOT / "results" / "per_star_diagnostics.csv"

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

data = np.load(DATA_PATH, allow_pickle=True)

X = data["X"].astype(np.float32)
y = data["y"].astype(int)
splits = data["split"]
kepid = data["kepid"]

mask = splits == "validation"

X_val = torch.from_numpy(X[mask]).to(device)
y_val = y[mask]
stars = kepid[mask]

model = TransitCNN(dropout=0.30).to(device)

checkpoint = torch.load(
    CHECKPOINT_PATH,
    map_location=device,
    weights_only=True
)

model.load_state_dict(checkpoint["model_state_dict"])
model.eval()

with torch.no_grad():
    probabilities = torch.sigmoid(model(X_val)).cpu().numpy()

thresholds = [0.4, 0.5]

rows = []

print("=" * 85)
print("PER-STAR VALIDATION DIAGNOSTICS")
print("=" * 85)

for star in np.unique(stars):

    star_mask = stars == star

    labels = y_val[star_mask]
    probs = probabilities[star_mask]

    predictions = {}

    for threshold in thresholds:
        predictions[threshold] = (probs >= threshold).astype(int)

    tn = int(np.sum((labels == 0) & (predictions[0.5] == 0)))
    fp = int(np.sum((labels == 0) & (predictions[0.5] == 1)))
    fn = int(np.sum((labels == 1) & (predictions[0.5] == 0)))
    tp = int(np.sum((labels == 1) & (predictions[0.5] == 1)))

    if np.all(labels == 0):
        class_type = "False positive"
        primary_metric = tn / len(labels)
        metric_name = "Specificity"
    elif np.all(labels == 1):
        class_type = "Confirmed"
        primary_metric = tp / len(labels)
        metric_name = "Recall"
    else:
        class_type = "Mixed"
        primary_metric = np.nan
        metric_name = "N/A"

    errors_05 = int(np.sum(predictions[0.5] != labels))
    errors_04 = int(np.sum(predictions[0.4] != labels))

    row = {
        "kepid": int(star),
        "class": class_type,
        "windows": len(labels),
        "mean_probability": float(np.mean(probs)),
        "median_probability": float(np.median(probs)),
        "metric_name": metric_name,
        "primary_metric": float(primary_metric),
        "tn_at_05": tn,
        "fp_at_05": fp,
        "fn_at_05": fn,
        "tp_at_05": tp,
        "errors_at_05": errors_05,
        "errors_at_04": errors_04,
    }

    rows.append(row)

    print(
        f"Star: {star} | "
        f"Class: {class_type:14s} | "
        f"Windows: {len(labels):3d} | "
        f"Mean probability: {np.mean(probs):.4f} | "
        f"{metric_name}: {primary_metric:.4f} | "
        f"Errors @0.5: {errors_05} | "
        f"Errors @0.4: {errors_04}"
    )


with open(OUTPUT_PATH, "w", newline="", encoding="utf-8") as file:
    writer = csv.DictWriter(file, fieldnames=rows[0].keys())
    writer.writeheader()
    writer.writerows(rows)

print("\nSaved:", OUTPUT_PATH)
print("\nInterpretation:")
print("- Specificity measures correct rejection of false positives.")
print("- Recall measures detection of confirmed examples.")
print("- Per-star results are more informative than F1 for these single-class stars.")
print("- Threshold 0.4 is diagnostic only, not a finalized operating threshold.")
