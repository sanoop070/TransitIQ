import csv
from pathlib import Path

import numpy as np
import torch
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
)

from model import TransitCNN


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "processed" / "cnn_sequences.npz"
CHECKPOINT_PATH = ROOT / "checkpoints" / "best_model.pth"
RESULTS_DIR = ROOT / "results"

RESULTS_DIR.mkdir(parents=True, exist_ok=True)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

print("=" * 60)
print("EXOPLANET FINDER - VALIDATION DIAGNOSTICS")
print("=" * 60)
print("Device:", device)


# Load data
data = np.load(DATA_PATH, allow_pickle=True)

X = data["X"].astype(np.float32)
y = data["y"].astype(np.int64)
splits = data["split"]
kepid = data["kepid"]
kepoi_name = data["kepoi_name"]
event_center = data["event_center"]

val_mask = splits == "validation"

X_val = torch.from_numpy(X[val_mask]).to(device)
y_val = y[val_mask]
val_kepid = kepid[val_mask]
val_kepoi = kepoi_name[val_mask]
val_event_center = event_center[val_mask]


# Load best checkpoint
model = TransitCNN(dropout=0.30).to(device)

checkpoint = torch.load(
    CHECKPOINT_PATH,
    map_location=device,
    weights_only=True
)

model.load_state_dict(checkpoint["model_state_dict"])
model.eval()

print("Checkpoint epoch:", checkpoint["epoch"])
print("Checkpoint validation PR-AUC:", checkpoint["best_val_pr_auc"])


# Generate predictions
with torch.no_grad():
    logits = model(X_val)
    probabilities = torch.sigmoid(logits).cpu().numpy()

predictions = (probabilities >= 0.5).astype(int)


# Overall validation metrics
print("\nOVERALL VALIDATION RESULTS")
print("-" * 60)

print("Windows:", len(y_val))
print("Actual class 0:", int((y_val == 0).sum()))
print("Actual class 1:", int((y_val == 1).sum()))

print("Accuracy:", round(accuracy_score(y_val, predictions), 4))
print("Precision:", round(
    precision_score(y_val, predictions, zero_division=0), 4
))
print("Recall:", round(
    recall_score(y_val, predictions, zero_division=0), 4
))
print("F1:", round(
    f1_score(y_val, predictions, zero_division=0), 4
))
print("PR-AUC:", round(
    average_precision_score(y_val, probabilities), 4
))
print("ROC-AUC:", round(
    roc_auc_score(y_val, probabilities), 4
))

print("\nCONFUSION MATRIX")
print("Rows = actual [0, 1]")
print("Columns = predicted [0, 1]")
print(confusion_matrix(y_val, predictions))


# Probability distribution
print("\nPREDICTION PROBABILITY DISTRIBUTION")
print("-" * 60)

for label in [0, 1]:
    values = probabilities[y_val == label]

    print(
        f"Actual class {label}: "
        f"min={values.min():.4f}, "
        f"median={np.median(values):.4f}, "
        f"mean={values.mean():.4f}, "
        f"max={values.max():.4f}"
    )


# Threshold diagnostic
print("\nTHRESHOLD ANALYSIS")
print("-" * 60)
print("Threshold | Precision | Recall | F1")

for threshold in [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]:
    threshold_predictions = (probabilities >= threshold).astype(int)

    precision = precision_score(
        y_val, threshold_predictions, zero_division=0
    )
    recall = recall_score(
        y_val, threshold_predictions, zero_division=0
    )
    f1 = f1_score(
        y_val, threshold_predictions, zero_division=0
    )

    print(
        f"{threshold:9.2f} | "
        f"{precision:9.4f} | "
        f"{recall:6.4f} | "
        f"{f1:.4f}"
    )


# Per-star diagnostics
print("\nPER-STAR VALIDATION RESULTS")
print("-" * 60)

unique_stars = np.unique(val_kepid)

for star in unique_stars:
    mask = val_kepid == star

    star_labels = y_val[mask]
    star_probabilities = probabilities[mask]
    star_predictions = (star_probabilities >= 0.5).astype(int)

    print(
        f"Star {star} | "
        f"Windows: {len(star_labels)} | "
        f"Class 0: {(star_labels == 0).sum()} | "
        f"Class 1: {(star_labels == 1).sum()} | "
        f"F1: {f1_score(star_labels, star_predictions, zero_division=0):.4f}"
    )


# Save validation predictions
output_path = RESULTS_DIR / "validation_predictions.csv"

with open(output_path, "w", newline="", encoding="utf-8") as file:
    writer = csv.writer(file)

    writer.writerow([
        "kepid",
        "kepoi_name",
        "event_center",
        "actual_label",
        "predicted_probability",
        "predicted_label",
    ])

    for i in range(len(y_val)):
        writer.writerow([
            int(val_kepid[i]),
            val_kepoi[i],
            float(val_event_center[i]),
            int(y_val[i]),
            float(probabilities[i]),
            int(predictions[i]),
        ])


print("\nSaved predictions:", output_path)
print("\nValidation diagnostics completed.")
print("The held-out test set remains untouched.")
