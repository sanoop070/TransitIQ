from pathlib import Path
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
CATALOGUE = ROOT / "data" / "catalogue" / "kepler_raw_catalogue.csv"
WINDOWS = ROOT / "data" / "processed" / "identified_sampled_transit_windows.csv"
OUT = ROOT / "data" / "catalogue" / "pilot_200_target_selection.csv"
SUMMARY = ROOT / "data" / "catalogue" / "pilot_200_selection_summary.csv"

SEED = 42
PER_CLASS = 100
BINS = 5
PER_BIN = PER_CLASS // BINS

catalogue = pd.read_csv(CATALOGUE)
windows = pd.read_csv(WINDOWS)

existing_stars = set(
    pd.to_numeric(windows["kepid"], errors="coerce")
    .dropna().astype(int).unique()
)

df = catalogue.copy()
for col in ["kepid", "koi_period", "koi_time0bk", "koi_duration", "koi_depth"]:
    df[col] = pd.to_numeric(df[col], errors="coerce")

df = df.dropna(subset=[
    "kepid", "kepoi_name", "koi_disposition",
    "koi_period", "koi_time0bk", "koi_duration", "koi_depth"
]).copy()

df["kepid"] = df["kepid"].astype(int)
df = df[
    (df["koi_period"] > 0) &
    (df["koi_duration"] > 0) &
    (df["koi_depth"] > 0) &
    (~df["kepid"].isin(existing_stars)) &
    (df["koi_disposition"].isin(["CONFIRMED", "FALSE POSITIVE"]))
].copy()

# Exclude any star that has conflicting binary dispositions.
disposition_counts = df.groupby("kepid")["koi_disposition"].nunique()
consistent_stars = set(disposition_counts[disposition_counts == 1].index)
df = df[df["kepid"].isin(consistent_stars)].copy()

# One representative KOI per star: choose the record closest to
# that star's median log10 transit depth.
df["log_depth"] = np.log10(df["koi_depth"])
median_log_depth = df.groupby("kepid")["log_depth"].transform("median")
df["distance_from_star_median"] = (df["log_depth"] - median_log_depth).abs()

representatives = (
    df.sort_values(["kepid", "distance_from_star_median", "kepoi_name"])
      .drop_duplicates("kepid", keep="first")
      .copy()
)

rng = np.random.default_rng(SEED)
selected_parts = []

for disposition in ["CONFIRMED", "FALSE POSITIVE"]:
    group = representatives[
        representatives["koi_disposition"] == disposition
    ].copy()

    if len(group) < PER_CLASS:
        raise RuntimeError(
            f"Only {len(group)} eligible {disposition} stars; "
            f"need {PER_CLASS}."
        )

    # Quantile bins spread the sample across the available depth range.
    group["depth_bin"] = pd.qcut(
        group["log_depth"].rank(method="first"),
        q=BINS,
        labels=False
    )

    for bin_number in range(BINS):
        bin_group = group[group["depth_bin"] == bin_number]
        if len(bin_group) < PER_BIN:
            raise RuntimeError(
                f"Insufficient {disposition} stars in depth bin "
                f"{bin_number}: found {len(bin_group)}, need {PER_BIN}."
            )

        chosen_indices = rng.choice(
            bin_group.index.to_numpy(),
            size=PER_BIN,
            replace=False
        )
        selected_parts.append(group.loc[chosen_indices].copy())

selected = pd.concat(selected_parts, ignore_index=True)
selected = selected.sample(frac=1, random_state=SEED).reset_index(drop=True)

selected["label"] = (
    selected["koi_disposition"] == "CONFIRMED"
).astype(int)
selected["split"] = "train"
selected["selection_seed"] = SEED

output_columns = [
    "kepid", "kepoi_name", "koi_disposition", "label", "split",
    "koi_period", "koi_time0bk", "koi_duration", "koi_depth",
    "depth_bin", "selection_seed"
]
selected = selected[output_columns]

if len(selected) != 200:
    raise RuntimeError(f"Expected 200 targets, got {len(selected)}.")
if selected["kepid"].nunique() != 200:
    raise RuntimeError("Duplicate stars found in selection.")
if set(selected["kepid"]) & existing_stars:
    raise RuntimeError("An existing dataset star was selected.")

selected.to_csv(OUT, index=False)

summary = (
    selected.groupby(["koi_disposition", "depth_bin"])
    .agg(
        stars=("kepid", "nunique"),
        min_depth_ppm=("koi_depth", "min"),
        median_depth_ppm=("koi_depth", "median"),
        max_depth_ppm=("koi_depth", "max")
    )
    .reset_index()
)
summary.to_csv(SUMMARY, index=False)

print("=" * 60)
print("PILOT TARGET SELECTION COMPLETE")
print("=" * 60)
print("Selected stars:", selected["kepid"].nunique())
print("\nClass counts:")
print(selected["koi_disposition"].value_counts().to_string())
print("\nDepth-bin counts:")
print(
    selected.groupby(["koi_disposition", "depth_bin"])
    .size().to_string()
)
print("\nDepth summary (ppm):")
print(summary.round(2).to_string(index=False))
print("\nSelection file:", OUT)
print("Audit summary:", SUMMARY)
print("\nExisting stars excluded:", len(existing_stars))
print("Duplicate stars:", selected["kepid"].duplicated().sum())
print("Existing-star overlap:", len(set(selected["kepid"]) & existing_stars))
print("\nOriginal processed data and model checkpoints were not modified.")
