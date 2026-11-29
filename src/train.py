import csv
import random
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
)

from model import TransitCNN


# Configuration
SEED = 42
BATCH_SIZE = 128
MAX_EPOCHS = 100
PATIENCE = 15
LEARNING_RATE = 0.001
WEIGHT_DECAY = 0.0001

ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "processed" / "cnn_sequences.npz"
CHECKPOINT_DIR = ROOT / "checkpoints"
RESULTS_DIR = ROOT / "results"

CHECKPOINT_DIR.mkdir(parents=True, exist_ok=True)
RESULTS_DIR.mkdir(parents=True, exist_ok=True)


# Reproducibility
random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)

if torch.cuda.is_available():
    torch.cuda.manual_seed_all(SEED)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

print("=" * 60)
print("EXOPLANET FINDER - CNN TRAINING")
print("=" * 60)
print("Device:", device)

if device.type == "cuda":
    print("GPU:", torch.cuda.get_device_name(0))


# Load data
data = np.load(DATA_PATH, allow_pickle=True)

X = data["X"].astype(np.float32)
y = data["y"].astype(np.int64)
splits = data["split"]

train_mask = splits == "train"
val_mask = splits == "validation"

X_train, y_train = X[train_mask], y[train_mask]
X_val, y_val = X[val_mask], y[val_mask]

print("\nDATASET")
print("Training windows:", len(y_train))
print("Validation windows:", len(y_val))
print("Training class 0:", int((y_train == 0).sum()))
print("Training class 1:", int((y_train == 1).sum()))
print("Validation class 0:", int((y_val == 0).sum()))
print("Validation class 1:", int((y_val == 1).sum()))


# PyTorch datasets
train_dataset = TensorDataset(
    torch.from_numpy(X_train),
    torch.from_numpy(y_train.astype(np.float32))
)

val_dataset = TensorDataset(
    torch.from_numpy(X_val),
    torch.from_numpy(y_val.astype(np.float32))
)

train_loader = DataLoader(
    train_dataset,
    batch_size=BATCH_SIZE,
    shuffle=True,
    num_workers=0,
    pin_memory=(device.type == "cuda")
)

val_loader = DataLoader(
    val_dataset,
    batch_size=BATCH_SIZE,
    shuffle=False,
    num_workers=0,
    pin_memory=(device.type == "cuda")
)


# Model and loss
model = TransitCNN(dropout=0.30).to(device)

n_negative = int((y_train == 0).sum())
n_positive = int((y_train == 1).sum())

pos_weight = torch.tensor(
    [n_negative / n_positive],
    dtype=torch.float32,
    device=device
)

criterion = nn.BCEWithLogitsLoss(pos_weight=pos_weight)

optimizer = torch.optim.AdamW(
    model.parameters(),
    lr=LEARNING_RATE,
    weight_decay=WEIGHT_DECAY
)

scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
    optimizer,
    mode="max",
    factor=0.5,
    patience=5
)

print("\nModel parameters:", sum(p.numel() for p in model.parameters()))
print("Positive class weight:", round(pos_weight.item(), 4))


# Training function
def train_one_epoch():
    model.train()
    total_loss = 0.0
    total_samples = 0

    for inputs, labels in train_loader:
        inputs = inputs.to(device, non_blocking=True)
        labels = labels.to(device, non_blocking=True)

        optimizer.zero_grad(set_to_none=True)

        logits = model(inputs)
        loss = criterion(logits, labels)

        loss.backward()

        torch.nn.utils.clip_grad_norm_(
            model.parameters(), max_norm=1.0
        )

        optimizer.step()

        batch_size = labels.size(0)
        total_loss += loss.item() * batch_size
        total_samples += batch_size

    return total_loss / total_samples


# Validation function
@torch.no_grad()
def validate():
    model.eval()

    total_loss = 0.0
    total_samples = 0
    all_labels = []
    all_probabilities = []

    for inputs, labels in val_loader:
        inputs = inputs.to(device, non_blocking=True)
        labels = labels.to(device, non_blocking=True)

        logits = model(inputs)
        loss = criterion(logits, labels)

        probabilities = torch.sigmoid(logits)

        total_loss += loss.item() * labels.size(0)
        total_samples += labels.size(0)

        all_labels.extend(labels.cpu().numpy())
        all_probabilities.extend(probabilities.cpu().numpy())

    labels = np.asarray(all_labels).astype(int)
    probabilities = np.asarray(all_probabilities)
    predictions = (probabilities >= 0.5).astype(int)

    return {
        "val_loss": total_loss / total_samples,
        "accuracy": accuracy_score(labels, predictions),
        "precision": precision_score(
            labels, predictions, zero_division=0
        ),
        "recall": recall_score(
            labels, predictions, zero_division=0
        ),
        "f1": f1_score(labels, predictions, zero_division=0),
        "pr_auc": average_precision_score(labels, probabilities),
        "roc_auc": roc_auc_score(labels, probabilities),
    }


# Training loop
best_pr_auc = -1.0
epochs_without_improvement = 0
history = []

best_checkpoint = CHECKPOINT_DIR / "best_model.pth"

print("\nSTARTING TRAINING")
print("-" * 60)

for epoch in range(1, MAX_EPOCHS + 1):

    train_loss = train_one_epoch()
    metrics = validate()

    scheduler.step(metrics["pr_auc"])
    current_lr = optimizer.param_groups[0]["lr"]

    row = {
        "epoch": epoch,
        "train_loss": train_loss,
        **metrics,
        "learning_rate": current_lr,
    }

    history.append(row)

    print(
        f"Epoch {epoch:03d}/{MAX_EPOCHS} | "
        f"Train Loss: {train_loss:.5f} | "
        f"Val Loss: {metrics['val_loss']:.5f} | "
        f"PR-AUC: {metrics['pr_auc']:.4f} | "
        f"ROC-AUC: {metrics['roc_auc']:.4f} | "
        f"F1: {metrics['f1']:.4f} | "
        f"LR: {current_lr:.6f}"
    )

    if metrics["pr_auc"] > best_pr_auc + 1e-5:
        best_pr_auc = metrics["pr_auc"]
        epochs_without_improvement = 0

        torch.save(
            {
                "epoch": epoch,
                "model_state_dict": model.state_dict(),
                "optimizer_state_dict": optimizer.state_dict(),
                "best_val_pr_auc": best_pr_auc,
                "model_config": {"dropout": 0.30},
                "seed": SEED,
            },
            best_checkpoint
        )

        print("  -> Best model checkpoint saved.")

    else:
        epochs_without_improvement += 1

    if epochs_without_improvement >= PATIENCE:
        print("\nEarly stopping triggered.")
        break


# Save training history
history_path = RESULTS_DIR / "training_history.csv"

with open(history_path, "w", newline="", encoding="utf-8") as file:
    writer = csv.DictWriter(
        file,
        fieldnames=history[0].keys()
    )
    writer.writeheader()
    writer.writerows(history)


# Final summary
print("\n" + "=" * 60)
print("TRAINING FINISHED")
print("=" * 60)
print("Epochs completed:", len(history))
print("Best validation PR-AUC:", round(best_pr_auc, 5))
print("Best checkpoint:", best_checkpoint)
print("Training history:", history_path)
print("\nThe held-out test set has NOT been evaluated.")
