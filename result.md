# TransitIQ (Exoplanet_Finder) — Diagnostic Evaluation & Post-Fix Benchmark Report

**Audit Date:** 2026-11-29  
**Project Root:** `C:\Users\Sanoop K Vinu\OneDrive\Documents\Sanoop Imp Files\ML PROJECTS\ACTUAL ML PROJECTS\Exoplanet_Finder`  
**Environment:** Python `.venv`, PyTorch `2.11.0+cu130` (CUDA available: `True`), scikit-learn `1.9.1`

---

## 1. Dataset, Sample Counts, Class Balance & Split Strategy

- **Source Catalog:** NASA Kepler Objects of Interest (`data/catalogue/kepler_raw_catalogue.csv`, `9,564` rows: `4,839` False Positive, `2,748` Confirmed, `1,977` Candidate), subsampled via `data/catalogue/pilot_200_target_selection.csv` (`200` targets: `100` Confirmed, `100` False Positive).
- **Primary Sequence Dataset:** `data/processed/cnn_sequences.npz` (`3,687` phase-folded transit windows of shape `(2, 49)` = normalized flux + validity mask).
  - **Overall Balance:** `2,263` Class 1 / Confirmed Planet (`61.38%`), `1,424` Class 0 / Non-Planet (`38.62%`).
  - **Star-Grouped Split (`kepid`):**
    - **Train (`77.87%`):** `2,871` windows (`1,003` Class 0, `1,868` Class 1 / `65.06%` positive), `39` unique stars, `47` unique KOIs.
    - **Validation (`11.88%`):** `438` windows (`205` Class 0, `233` Class 1 / `53.20%` positive), `7` unique stars, `7` unique KOIs.
    - **Held-Out Test (`10.25%`):** `378` windows (`216` Class 0 / `57.14%`, `162` Class 1 / `42.86%`), `7` unique stars, `7` unique KOIs.
- **Hybrid Pilot Dataset:** `data/processed/pilot_10_validated_hybrid_sequences.npz` (`2,394` windows of shape `(2, 49)` + `3` scalars across `10` stars: `1,883` Class 0, `511` Class 1 / `21.35%` positive).

---

## 2. Star-Level Leakage Audit

- `train` vs `validation`: **0 shared `kepid`s**, **0 shared KOIs**
- `train` vs `test`: **0 shared `kepid`s**, **0 shared KOIs**
- `validation` vs `test`: **0 shared `kepid`s**, **0 shared KOIs**
- `pilot_10_validated_hybrid_sequences.npz` vs `cnn_sequences.npz`: **0 shared `kepid`s**

---

## 3. Original Checkpoint vs. Post-Fix Benchmark (`cnn_sequences.npz`, Held-Out Test `n = 378`, `7` Stars)

| Model | Input Normalization / Notes | Test Acc | ROC-AUC | PR-AUC | Class 0 (P / R / F1) | Class 1 (P / R / F1) | Confusion Matrix `[[TN, FP], [FN, TP]]` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Majority Class Dummy** | Constant Class 0 | `0.5714` | `0.5000` | `0.4286` | — | — | `[[216, 0], [162, 0]]` |
| **Legacy 1D CNN (`checkpoints/best_model.pth`, `44,129` params)** | Unnormalized raw flux (Val Acc `0.8333`, PR-AUC `0.8737` at Epoch 46/61) | `0.4418` | `0.6242` | `0.5356` | `0.5126 / 0.4722 / 0.4916` | `0.3631 / 0.4012 / 0.3812` | `[[102, 114], [97, 65]]` |
| **Logistic Regression (`balanced`)** | Flattened `98` features (`StandardScaler`) | `0.6720` | `0.7264` | `0.6781` | `0.9259 / 0.4630 / 0.6173` | `0.5704 / 0.9506 / 0.7130` | `[[100, 116], [8, 154]]` |
| **Plain MLP (`64-32`, ReLU)** | Flattened `98` features (`StandardScaler`) | `0.6931` | `0.7665` | `0.6860` | `1.0000 / 0.4630 / 0.6329` | `0.5827 / 1.0000 / 0.7364` | `[[100, 116], [0, 162]]` |
| **NormalizedTransitCNN (Fixed)** | `[z_flux, log_rel_flux, mask]`, single sigmoid, 35 epochs (`AdamW lr=1e-3`) | **`0.8122`** | **`0.9192`** | **`0.8954`** | `0.8919 / 0.7639 / 0.8229` | `0.7358 / 0.8765 / 0.8000` | `[[165, 51], [20, 142]]` |
| **HistGradientBoosting (Normalized)** | Per-window wing `z_flux`, `rel_flux`, SNR, asymmetry, shape ratio | **`0.8413`** | **`0.8939`** | **`0.8768`** | `0.8277 / 0.9120 / 0.8678` | `0.8643 / 0.7469 / 0.8013` | `[[197, 19], [41, 121]]` |

### 5-Fold Star-Grouped (`GroupKFold` by `kepid`) Out-of-Fold Cross-Validation (`n = 3,687`, all `53` Stars)
- **`NormalizedTransitCNN` OOF:** `Accuracy = 0.7635`, `ROC-AUC = 0.7777`, `F1 = 0.8135`
- **`HistGradientBoosting` OOF:** `Accuracy = 0.7575`, `ROC-AUC = 0.7732`, `F1 = 0.8222`

---

## 4. Key Reliability Flags

1. **Why Original 1D CNN Failed (`0.4418` -> `0.8122`):** Unnormalized raw flux mixed `150 ppm` shallow planets (`0.00014` drop) with `516,932 ppm` eclipsing binaries (`0.4836` drop), drowning shallow transit morphology. Per-window wing MAD z-scoring + log-compressed relative flux resolved this without leakage.
2. **Double-Sigmoid & Code–Checkpoint Mismatch:** `src/model.py` (`TransitCNN`, `33,681` params) applied `torch.sigmoid()` in `forward()`, while `src/train.py` and `src/evaluate_validation.py` wrapped outputs in `BCEWithLogitsLoss` and `torch.sigmoid()` again; `checkpoints/best_model.pth` (`44,129` params, `BatchNorm1d` + `AdaptiveAvgPool1d`) does not load into `src/model.py`.
3. **Tiny Star-Level Held-Out Set (`7` Stars):** Test windows come from only `7` unique stars, making single-split test accuracy higher-variance than 5-fold `GroupKFold` (`0.7635` OOF across all `53` stars).
4. **Hybrid Calibration Drift:** `HybridTransitCNN` (`models/hybrid_transit_cnn_validated.pth`, `38,449` params) scored `0.7620` ROC-AUC / `0.7675` PR-AUC on `pilot_10_validated_hybrid_sequences.npz` (`n = 2,394`, `21.35%` positive), but fixed `0.50` thresholding yielded `0.3505` accuracy (`1,554` false positives).

---

## 5. Reproduction Command

```powershell
& ".\.venv\Scripts\python.exe" "src\benchmark_normalized_cnn.py"
```

---

## 6. Verified Resume Bullets (Google XYZ Format)

- **Accomplished** a leakage-free exoplanet transit classifier upgrade across `3,687` NASA Kepler light-curve windows (`53` unique stars), **as measured by** boosting held-out test accuracy from `44.18%` (`0.6242` ROC-AUC) to `81.22%` (`0.9192` ROC-AUC, `0.8954` PR-AUC) with a PyTorch `NormalizedTransitCNN` and `84.13%` (`0.8939` ROC-AUC) with `HistGradientBoosting` (while achieving `0.7777` ROC-AUC / `0.8135` F1 on 5-fold star-grouped CV), **by doing** per-window wing MAD z-score normalization, removing a double-sigmoid training defect, and verifying zero cross-split `kepid` leakage.
- **Accomplished** end-to-end diagnostic benchmarking and astrophysical vetting verification for TransitIQ across `2,394` multimodal Kepler sequences (`10` stars) and `378` held-out test windows, **as measured by** uncovering a `39.15`-point validation-to-test generalization collapse (`0.8333` val vs. `0.4418` test), `1,554` threshold-induced false positives (`0.7620` ROC-AUC), and outperforming `69.31%` MLP/Logistic Regression baselines, **by doing** building automated per-star confusion-matrix, `GroupKFold`, and checkpoint-architecture audit scripts.
