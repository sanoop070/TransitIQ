from pathlib import Path
import lightkurve as lk

ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = ROOT / "data" / "raw" / "pilot_download_test" / "KIC_5653126"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

target = "KIC 5653126"

print(f"Searching observations for {target}...")
search = lk.search_lightcurve(
    target,
    mission="Kepler",
    cadence="long"
)

print("Products found:", len(search))

if len(search) == 0:
    raise RuntimeError("No Kepler long-cadence products found.")

print("\nDownloading available quarters...")
collection = search.download_all()

if collection is None or len(collection) == 0:
    raise RuntimeError("Download returned no light curves.")

saved = 0
failed = []

for index, lc in enumerate(collection):
    quarter = lc.meta.get("QUARTER", index)
    output_file = OUTPUT_DIR / f"quarter_{quarter:02d}.fits"

    if output_file.exists():
        print(f"Skipping existing file: {output_file.name}")
        continue

    try:
        lc.to_fits(path=str(output_file), overwrite=False)
        saved += 1
        print(f"Saved Quarter {quarter}: {len(lc)} cadences")
    except Exception as exc:
        failed.append((quarter, str(exc)))
        print(f"FAILED Quarter {quarter}: {exc}")

print("\n" + "=" * 55)
print("SINGLE-STAR DOWNLOAD TEST")
print("=" * 55)
print("Products found:", len(search))
print("Downloaded quarters:", len(collection))
print("New files saved:", saved)
print("Failed saves:", len(failed))
print("Output folder:", OUTPUT_DIR)

if failed:
    print("\nFailures:")
    for quarter, message in failed:
        print(f"Quarter {quarter}: {message}")
