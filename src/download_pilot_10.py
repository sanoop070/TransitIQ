from pathlib import Path
import pandas as pd
import lightkurve as lk
import time

ROOT = Path(__file__).resolve().parent.parent
SELECTION = ROOT / "data" / "catalogue" / "pilot_200_target_selection.csv"
RAW_DIR = ROOT / "data" / "raw" / "pilot_10_download"
LOG_FILE = ROOT / "results" / "pilot_10_download_log.csv"

RAW_DIR.mkdir(parents=True, exist_ok=True)
LOG_FILE.parent.mkdir(parents=True, exist_ok=True)

targets = pd.read_csv(SELECTION)

# Select one star per class from each of the five depth bins.
sample = (
    targets.sort_values(["koi_disposition", "depth_bin", "kepid"])
    .groupby(["koi_disposition", "depth_bin"], group_keys=False)
    .head(1)
    .copy()
    .sort_values(["depth_bin", "koi_disposition"])
)

if len(sample) != 10 or sample["kepid"].nunique() != 10:
    raise RuntimeError("Expected 10 unique targets; selection check failed.")

if LOG_FILE.exists():
    old_log = pd.read_csv(LOG_FILE)
    completed = set(
        old_log.loc[old_log["status"] == "SUCCESS", "kepid"]
        .astype(int)
    )
else:
    old_log = pd.DataFrame()
    completed = set()

records = []

print("=" * 65)
print("EXOPLANET FINDER - 10 TARGET DOWNLOAD PILOT")
print("=" * 65)

for _, row in sample.iterrows():
    kepid = int(row["kepid"])
    target_name = f"KIC {kepid}"
    folder = RAW_DIR / f"KIC_{kepid}"
    folder.mkdir(parents=True, exist_ok=True)

    existing_files = list(folder.glob("*.fits"))

    if kepid in completed and existing_files:
        print(f"\nSkipping completed target: {target_name}")
        continue

    print(f"\nProcessing {target_name} | {row['koi_disposition']} | "
          f"Depth: {row['koi_depth']} ppm")

    record = {
        "kepid": kepid,
        "kepoi_name": row["kepoi_name"],
        "disposition": row["koi_disposition"],
        "depth_bin": int(row["depth_bin"]),
        "koi_depth": float(row["koi_depth"]),
        "products_found": 0,
        "quarters_saved_this_run": 0,
        "quarters_present": 0,
        "status": "FAILED",
        "error": ""
    }

    try:
        search = lk.search_lightcurve(
            target_name,
            mission="Kepler",
            cadence="long"
        )

        record["products_found"] = len(search)

        if len(search) == 0:
            record["status"] = "NO_DATA"
            print("No long-cadence products found.")
            records.append(record)
            continue

        collection = search.download_all()

        if collection is None or len(collection) == 0:
            record["status"] = "NO_DOWNLOAD"
            print("No downloadable light curves returned.")
            records.append(record)
            continue

        for index, lc in enumerate(collection):
            quarter = lc.meta.get("QUARTER", index)
            output_file = folder / f"quarter_{int(quarter):02d}.fits"

            if output_file.exists():
                continue

            lc.to_fits(path=str(output_file), overwrite=False)
            record["quarters_saved_this_run"] += 1

        record["quarters_present"] = len(list(folder.glob("*.fits")))
        record["status"] = (
            "SUCCESS" if record["quarters_present"] > 0 else "NO_FILES"
        )

        print(
            f"Products: {record['products_found']} | "
            f"Saved now: {record['quarters_saved_this_run']} | "
            f"Files present: {record['quarters_present']} | "
            f"Status: {record['status']}"
        )

    except Exception as exc:
        record["error"] = str(exc)[:500]
        print("Download error:", record["error"])

    records.append(record)

    # Save progress after every target, so interruptions are recoverable.
    combined = pd.concat(
        [old_log, pd.DataFrame(records)],
        ignore_index=True
    ) if not old_log.empty else pd.DataFrame(records)

    combined = combined.drop_duplicates("kepid", keep="last")
    combined.to_csv(LOG_FILE, index=False)

    time.sleep(1)

print("\n" + "=" * 65)
print("10 TARGET PILOT SUMMARY")
print("=" * 65)

final_log = pd.read_csv(LOG_FILE)
print(final_log[[
    "kepid", "disposition", "depth_bin",
    "products_found", "quarters_present", "status"
]].to_string(index=False))

print("\nStatus counts:")
print(final_log["status"].value_counts().to_string())
print("\nDownload log:", LOG_FILE)
print("Raw data folder:", RAW_DIR)
print("\nExisting processed data and model checkpoints were not modified.")
