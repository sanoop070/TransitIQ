from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent

catalogue_path = ROOT / "data" / "catalogue" / "kepler_raw_catalogue.csv"
windows_path = ROOT / "data" / "processed" / "identified_sampled_transit_windows.csv"

catalogue = pd.read_csv(catalogue_path)
windows = pd.read_csv(windows_path)

required_catalogue = [
    "kepid", "kepoi_name", "koi_disposition",
    "koi_period", "koi_time0bk", "koi_duration", "koi_depth"
]

missing = [c for c in required_catalogue if c not in catalogue.columns]
if missing:
    raise ValueError(f"Missing catalogue columns: {missing}")

required_windows = ["kepid"]
missing = [c for c in required_windows if c not in windows.columns]
if missing:
    raise ValueError(f"Missing window columns: {missing}")

existing_stars = set(windows["kepid"].dropna().astype(int).unique())

df = catalogue.copy()
df["kepid"] = pd.to_numeric(df["kepid"], errors="coerce")
for col in ["koi_period", "koi_time0bk", "koi_duration", "koi_depth"]:
    df[col] = pd.to_numeric(df[col], errors="coerce")

df = df.dropna(subset=required_catalogue).copy()
df["kepid"] = df["kepid"].astype(int)

df = df[
    (df["koi_period"] > 0) &
    (df["koi_duration"] > 0) &
    (df["koi_depth"] > 0)
].copy()

print("=" * 65)
print("EXOPLANET FINDER - NEW TARGET CATALOGUE AUDIT")
print("=" * 65)

print("Existing dataset stars:", len(existing_stars))
print("Catalogue records with valid required values:", len(df))

new_df = df[~df["kepid"].isin(existing_stars)].copy()

print("New catalogue records:", len(new_df))
print("New unique stars:", new_df["kepid"].nunique())

print("\nNew records by disposition:")
print(new_df["koi_disposition"].value_counts())

# Keep only stars with one consistent binary disposition.
binary = new_df[
    new_df["koi_disposition"].isin(["CONFIRMED", "FALSE POSITIVE"])
].copy()

star_dispositions = binary.groupby("kepid")["koi_disposition"].nunique()
consistent_ids = set(star_dispositions[star_dispositions == 1].index)

eligible = binary[binary["kepid"].isin(consistent_ids)].copy()

# One row per star/KOI record; multiple KOIs for one star remain visible.
print("\nConsistent binary-label stars:", len(consistent_ids))
print("Eligible KOI records:", len(eligible))
print("\nEligible unique stars by disposition:")
print(
    eligible.groupby("koi_disposition")["kepid"]
    .nunique()
    .to_string()
)

print("\nDepth distribution by disposition (ppm):")
print(
    eligible.groupby("koi_disposition")["koi_depth"]
    .agg(["count", "min", "median", "max"])
    .round(2)
    .to_string()
)

print("\nExample eligible targets:")
columns = [
    "kepid", "kepoi_name", "koi_disposition",
    "koi_period", "koi_duration", "koi_depth"
]
print(
    eligible[columns]
    .sort_values("koi_depth")
    .groupby("koi_disposition", group_keys=False)
    .head(8)
    .to_string(index=False)
)

print("\nNo original data or model files were modified.")
