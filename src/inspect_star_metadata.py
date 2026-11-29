from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]

CSV_PATH = ROOT / "data" / "processed" / "identified_sampled_transit_windows.csv"
NPZ_PATH = ROOT / "data" / "processed" / "cnn_sequences.npz"

TARGET_STARS = [8757824, 9595827]

df = pd.read_csv(CSV_PATH)
data = np.load(NPZ_PATH, allow_pickle=True)

X = data["X"]
stars = data["kepid"]
splits = data["split"]

print("=" * 85)
print("KOI CATALOGUE AND LIGHT-CURVE COMPARISON")
print("=" * 85)

for star in TARGET_STARS:

    print(f"\nSTAR: {star}")
    print("-" * 85)

    star_df = df[df["kepid"] == star].copy()

    if star_df.empty:
        print("No matching catalogue rows found.")
        continue

    columns = [
        "kepoi_name",
        "period",
        "duration_hours",
        "depth_ppm",
        "quarter",
        "event_number",
        "event_center",
        "observations",
    ]

    available = [c for c in columns if c in star_df.columns]

    print("CATALOGUE METADATA:")
    print(star_df[available].drop_duplicates().to_string(index=False))

    print("\nWINDOW FLUX STATISTICS:")

    mask = (stars == star) & (splits == "validation")
    star_X = X[mask]

    if len(star_X) == 0:
        print("No validation sequences found.")
        continue

    flux = star_X[:, 0, :]
    valid = star_X[:, 1, :] == 1

    for i in range(len(flux)):
        values = flux[i][valid[i]]

        print(
            f"Window {i + 1:02d} | "
            f"Valid points: {len(values)} | "
            f"Minimum: {values.min():.6f} | "
            f"Median: {np.median(values):.6f} | "
            f"Maximum: {values.max():.6f} | "
            f"Range: {values.max() - values.min():.6f}"
        )

    print("\nSUMMARY:")
    print("Validation windows:", len(star_X))
    print("Mean flux:", float(np.mean(flux)))
    print("Mean flux standard deviation:", float(np.std(flux)))
    print("Mean minimum flux:", float(np.mean(np.min(flux, axis=1))))

print("\nMetadata inspection complete.")
print("No data or model files were modified.")
print("Only validation stars were examined.")
