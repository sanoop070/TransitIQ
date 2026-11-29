from pathlib import Path
import random
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.model_selection import GroupKFold
from sklearn.metrics import accuracy_score, roc_auc_score, average_precision_score, f1_score, confusion_matrix

SEED = 42
random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)

ROOT = Path(__file__).resolve().parents[1]
npz = np.load(ROOT / "data" / "processed" / "cnn_sequences.npz", allow_pickle=True)
X = npz["X"].astype(np.float32)  # (3687, 2, 49)
y = npz["y"].astype(np.int64)
splits = npz["split"]
kepid = npz["kepid"]

def preprocess_windows(X_arr):
    """Per-window wing-normalized channels: [z_flux, clipped_rel_flux, mask] -> zero leakage."""
    flux = X_arr[:, 0, :]
    mask = X_arr[:, 1, :]
    wings = np.concatenate([flux[:, :12], flux[:, -12:]], axis=1)
    med = np.median(wings, axis=1, keepdims=True)
    mad = np.median(np.abs(wings - med), axis=1, keepdims=True) * 1.4826 + 1e-5
    rel = flux - med
    z = np.clip(rel / mad, -15.0, 15.0)
    # Log-compressed relative depth preserves macroscopic EB drops (>5% dip) alongside micro transits
    log_rel = np.sign(rel) * np.log1p(np.abs(rel) * 1000.0)
    return np.stack([z, log_rel, mask], axis=1).astype(np.float32)

X_norm = preprocess_windows(X)
tr = splits == "train"
va = splits == "validation"
te = splits == "test"

class NormalizedTransitCNN(nn.Module):
    def __init__(self, in_ch=3, dropout=0.35):
        super().__init__()
        self.features = nn.Sequential(
            nn.Conv1d(in_ch, 32, kernel_size=5, padding=2),
            nn.BatchNorm1d(32),
            nn.GELU(),
            nn.MaxPool1d(2),
            nn.Conv1d(32, 64, kernel_size=5, padding=2),
            nn.BatchNorm1d(64),
            nn.GELU(),
            nn.MaxPool1d(2),
            nn.Conv1d(64, 128, kernel_size=3, padding=1),
            nn.BatchNorm1d(128),
            nn.GELU(),
            nn.AdaptiveAvgPool1d(1),
        )
        self.classifier = nn.Sequential(
            nn.Flatten(),
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(64, 1),  # Raw logits -> single sigmoid only at eval!
        )

    def forward(self, x):
        return self.classifier(self.features(x)).squeeze(-1)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

def train_and_eval_cnn(X_tr, y_tr, X_ev, y_ev, epochs=35, lr=1e-3):
    torch.manual_seed(SEED)
    model = NormalizedTransitCNN(in_ch=3, dropout=0.35).to(device)
    ds = TensorDataset(torch.from_numpy(X_tr), torch.from_numpy(y_tr.astype(np.float32)))
    dl = DataLoader(ds, batch_size=128, shuffle=True)
    # Balanced pos_weight=1.0 or slight weighting
    opt = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=1e-3)
    crit = nn.BCEWithLogitsLoss()
    for _ in range(epochs):
        model.train()
        for xb, yb in dl:
            xb, yb = xb.to(device), yb.to(device)
            opt.zero_grad()
            loss = crit(model(xb), yb)
            loss.backward()
            opt.step()
    model.eval()
    with torch.no_grad():
        probs = torch.sigmoid(model(torch.from_numpy(X_ev).to(device))).cpu().numpy()
    return probs

# 1. Fixed Held-Out Test Split (train=2871 -> test=378)
cnn_test_probs = train_and_eval_cnn(X_norm[tr], y[tr], X_norm[te], y[te], epochs=35)
print("=== HELD-OUT TEST (n=378, 7 stars) ===")
print(f"NormalizedTransitCNN (no double-sigmoid): Acc={accuracy_score(y[te], cnn_test_probs>=0.5):.4f} | ROC-AUC={roc_auc_score(y[te], cnn_test_probs):.4f} | PR-AUC={average_precision_score(y[te], cnn_test_probs):.4f} | CM={confusion_matrix(y[te], cnn_test_probs>=0.5).tolist()}")

# 2. Tabular morphological features for HistGB
def make_tab(X_raw):
    flux = X_raw[:, 0, :]
    mask = X_raw[:, 1, :]
    wings = np.concatenate([flux[:, :12], flux[:, -12:]], axis=1)
    med = np.median(wings, axis=1, keepdims=True)
    std = np.std(wings, axis=1, keepdims=True) + 1e-6
    rel = flux - med
    z = np.clip(rel / std, -15.0, 15.0)
    core = rel[:, 20:29]
    inner = rel[:, 22:27]
    core_mean = core.mean(axis=1)
    inner_min = inner.min(axis=1)
    v_vs_u = np.abs(inner.mean(axis=1) - core_mean) / (np.abs(core_mean) + 1e-6)
    asym = np.abs(rel[:, :18].mean(axis=1) - rel[:, -18:].mean(axis=1))
    snr = -core_mean / (wings.std(axis=1) + 1e-6)
    return np.hstack([rel, z, np.column_stack([core_mean, inner_min, v_vs_u, asym, snr, mask.mean(axis=1), std.squeeze(-1)])])

X_tab = make_tab(X)
gb = HistGradientBoostingClassifier(max_depth=4, learning_rate=0.05, max_iter=200, l2_regularization=1.0, random_state=SEED)
gb.fit(X_tab[tr], y[tr])
gb_te_probs = gb.predict_proba(X_tab[te])[:, 1]
print(f"HistGB (window-normalized features):      Acc={accuracy_score(y[te], gb_te_probs>=0.5):.4f} | ROC-AUC={roc_auc_score(y[te], gb_te_probs):.4f} | PR-AUC={average_precision_score(y[te], gb_te_probs):.4f} | CM={confusion_matrix(y[te], gb_te_probs>=0.5).tolist()}")

# 3. 5-Fold GroupKFold (by kepid) across all 53 stars (3687 windows)
gkf = GroupKFold(n_splits=5)
cnn_oof = np.zeros(len(y))
gb_oof = np.zeros(len(y))
for fold, (f_tr, f_va) in enumerate(gkf.split(X_norm, y, groups=kepid)):
    cnn_oof[f_va] = train_and_eval_cnn(X_norm[f_tr], y[f_tr], X_norm[f_va], y[f_va], epochs=35)
    gb_f = HistGradientBoostingClassifier(max_depth=4, learning_rate=0.05, max_iter=200, l2_regularization=1.0, random_state=SEED)
    gb_f.fit(X_tab[f_tr], y[f_tr])
    gb_oof[f_va] = gb_f.predict_proba(X_tab[f_va])[:, 1]

print("\n=== 5-FOLD GROUPKFOLD OOF ACROSS ALL 53 STARS (n=3687) ===")
print(f"NormalizedTransitCNN OOF: Acc={accuracy_score(y, cnn_oof>=0.5):.4f} | ROC-AUC={roc_auc_score(y, cnn_oof):.4f} | F1={f1_score(y, cnn_oof>=0.5):.4f}")
print(f"HistGB OOF:               Acc={accuracy_score(y, gb_oof>=0.5):.4f} | ROC-AUC={roc_auc_score(y, gb_oof):.4f} | F1={f1_score(y, gb_oof>=0.5):.4f}")

