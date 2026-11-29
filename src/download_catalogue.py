from pathlib import Path
from io import StringIO
import requests
import pandas as pd

PROJECT_DIR = Path(__file__).resolve().parent.parent
OUTPUT_DIR = PROJECT_DIR / "data" / "catalogue"
OUTPUT_FILE = OUTPUT_DIR / "kepler_raw_catalogue.csv"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

if OUTPUT_FILE.exists():
    raise FileExistsError(
        f"Refusing to overwrite existing file: {OUTPUT_FILE}"
    )

query = """
SELECT
    kepid,
    kepoi_name,
    kepler_name,
    koi_disposition,
    koi_period,
    koi_time0bk,
    koi_duration,
    koi_depth,
    koi_score,
    koi_fpflag_nt,
    koi_fpflag_ss,
    koi_fpflag_co,
    koi_fpflag_ec
FROM cumulative
WHERE koi_disposition IN (
    'CONFIRMED',
    'CANDIDATE',
    'FALSE POSITIVE'
)
"""

url = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"

print("Connecting to NASA Exoplanet Archive...")

response = requests.get(
    url,
    params={"query": query, "format": "csv"},
    timeout=120
)
response.raise_for_status()

df = pd.read_csv(StringIO(response.text))

required = [
    "kepid", "kepoi_name", "koi_disposition",
    "koi_period", "koi_time0bk", "koi_duration", "koi_depth"
]

missing = [column for column in required if column not in df.columns]
if missing:
    raise ValueError(f"NASA response is missing columns: {missing}")

if df.empty:
    raise ValueError("NASA returned an empty catalogue.")

temp_file = OUTPUT_FILE.with_suffix(".tmp")
df.to_csv(temp_file, index=False)
temp_file.replace(OUTPUT_FILE)

print("\nNASA catalogue downloaded successfully.")
print("Records:", len(df))
print("Unique stars:", df["kepid"].nunique())
print("\nDisposition counts:")
print(df["koi_disposition"].value_counts(dropna=False))
print("\nSaved to:", OUTPUT_FILE)
print("File size (MB):", round(OUTPUT_FILE.stat().st_size / (1024 * 1024), 2))
