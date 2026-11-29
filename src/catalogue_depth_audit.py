from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]

INPUT = ROOT / "data" / "processed" / "identified_sampled_transit_windows.csv"
OUTPUT = ROOT / "results" / "catalogue_depth_audit.csv"

df = pd.read_csv(INPUT)

# Keep training and validation only.
# The held-out test set remains untouched.
df = df[df["split"].isin(["train", "validation"])].copy()

required = [
    "kepid",
    "kepoi_name",
    "label",
    "split",
    "depth_ppm",
    "duration_hours",
    "period",
]

missing = [column for column in required if column not in df.columns]

if missing:
    raise ValueError(f"Missing required columns: {missing}")

# One record per unique star / KOI / split / class.
kois = (
    df.groupby(
        ["split", "label", "kepid", "kepoi_name"],
        as_index=False
    )
    .agg(
        depth_ppm=("depth_ppm", "median"),
        duration_hours=("duration_hours", "median"),
        period=("period", "median"),
        sampled_windows=("kepid", "size"),
    )
)

kois.to_csv(OUTPUT, index=False)

print("=" * 90)
print("UNIQUE KOI CATALOGUE DEPTH AUDIT")
print("=" * 90)

for split in ["train", "validation"]:

    for label, name in [(0, "FALSE POSITIVE"), (1, "CONFIRMED")]:

        group = kois[
            (kois["split"] == split) &
            (kois["label"] == label)
        ]

        if group.empty:
            continue

        print(f"\n{split.upper()} - {name}")
        print("-" * 90)

        print("Unique KOIs:", len(group))
        print("Unique stars:", group["kepid"].nunique())

        for column in ["depth_ppm", "duration_hours", "period"]:

            values = group[column]

            print(
                f"{column:20s} "
                f"min={values.min():.4f} | "
                f"median={values.median():.4f} | "
                f"mean={values.mean():.4f} | "
                f"max={values.max():.4f}"
            )

        print("\nKOIs ordered by catalogue depth:")

        display = group.sort_values(
            "depth_ppm",
            ascending=False
        )

        print(
            display[
                [
                    "kepid",
                    "kepoi_name",
                    "depth_ppm",
                    "duration_hours",
                    "period",
                    "sampled_windows",
                ]
            ].to_string(index=False)
        )

print("\nSaved:", OUTPUT)
print("Test split was excluded.")
print("No training, validation, or test data was modified.")
