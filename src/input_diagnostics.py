import csv
from pathlib import Path

import numpy as np
import torch

from model import TransitCNN


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "processed" / "cnn_sequences.npz"
CHECKPOINT_PATH = ROOT / "checkpoints" / "best_model.pth"
OUTPUT_PATH = ROOT / "results" / "input_diagnostics.csv"

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

data = np.load(DATA_PATH, allow_pickle=True)

X = data["X"].astype(np.float32)
y = data["y"]
stars = data["kepid"]
splits = data["split"]

model = TransitCNN(dropout=0.30).to(device)

checkpoint = torch.load(
    CHECKPOINT_PATH,
    map_location=device,
    weights_only=True
)

model.load_state_dict(checkpoint["model_state_dict"])
model.eval()

rows = []

print("=" * 100)
print("STAR-LEVEL INPUT DIAGNOSTICS")
print("=" * 100)

for split in ["train", "validation", "test"]:

    print(f"\n{split.upper()} SPLIT")
    print("-" * 100)

    for star in np.unique(stars[splits == split]):

        mask = (stars == star) & (splits == split)

        star_X = X[mask]
        star_y = y[mask]

        flux = star_X[:, 0, :]
        validity = star_X[:, 1, :]

        valid_flux = np.where(validity == 1, flux, np.nan)

        row = {
            "split": split,
            "kepid": int(star),
            "windows": len(star_y),
            "label_0": int((star_y == 0).sum()),
            "label_1": int((star_y == 1).sum()),
            "flux_mean": float(np.nanmean(valid_flux)),
            "flux_std": float(np.nanstd(valid_flux)),
            "flux_min": float(np.nanmin(valid_flux)),
            "flux_max": float(np.nanmax(valid_flux)),
            "mean_valid_positions": float(validity.sum(axis=1).mean()),
            "fraction_below_0_9": float(
                np.sum((valid_flux < 0.9) & np.isfinite(valid_flux))
                / np.sum(np.isfinite(valid_flux))
            ),
            "fraction_below_0_8": float(
                np.sum((valid_flux < 0.8) & np.isfinite(valid_flux))
                / np.sum(np.isfinite(valid_flux))
            ),
            "mean_probability": "",
            "min_probability": "",
            "max_probability": "",
            "mean_logit": "",
            "min_logit": "",
            "max_logit": "",
        }

        if split == "validation":
            with torch.no_grad():
                tensor = torch.from_numpy(star_X).to(device)
                logits = model(tensor).cpu().numpy()
                probs = 1.0 / (1.0 + np.exp(-np.clip(logits, -80, 80)))

            row.update({
                "mean_probability": float(probs.mean()),
                "min_probability": float(probs.min()),
                "max_probability": float(probs.max()),
                "mean_logit": float(logits.mean()),
                "min_logit": float(logits.min()),
                "max_logit": float(logits.max()),
            })

        rows.append(row)

        print(
            f"Star {star} | "
            f"Windows {len(star_y):3d} | "
            f"Labels 0:{(star_y == 0).sum():3d} "
            f"1:{(star_y == 1).sum():3d} | "
            f"Flux mean {row['flux_mean']:.4f} | "
            f"Flux std {row['flux_std']:.4f} | "
            f"Flux min {row['flux_min']:.4f} | "
            f"Below 0.9 {row['fraction_below_0_9']:.3f}"
        )

        if split == "validation":
            print(
                f"    Probability: "
                f"mean={row['mean_probability']:.6f}, "
                f"min={row['min_probability']:.6f}, "
                f"max={row['max_probability']:.6f}"
            )
            print(
                f"    Logits: "
                f"mean={row['mean_logit']:.3f}, "
                f"min={row['min_logit']:.3f}, "
                f"max={row['max_logit']:.3f}"
            )


with open(OUTPUT_PATH, "w", newline="", encoding="utf-8") as file:
    writer = csv.DictWriter(file, fieldnames=rows[0].keys())
    writer.writeheader()
    writer.writerows(rows)

print("\nSaved diagnostics:", OUTPUT_PATH)
print("No dataset values were modified.")
print("The test set was inspected only for input statistics.")
print("No test predictions or performance metrics were calculated.")
