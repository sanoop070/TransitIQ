import torch
import torch.nn as nn
import torch.nn.functional as F

class TransitCNN(nn.Module):
    """Legacy 1D CNN for backward compatibility with checkpoint loading."""
    def __init__(self, dropout=0.30):
        super(TransitCNN, self).__init__()
        self.conv1 = nn.Conv1d(2, 16, kernel_size=5, padding=2)
        self.pool1 = nn.MaxPool1d(2)
        self.conv2 = nn.Conv1d(16, 32, kernel_size=5, padding=2)
        self.pool2 = nn.MaxPool1d(2)
        self.conv3 = nn.Conv1d(32, 64, kernel_size=3, padding=1)
        self.pool3 = nn.MaxPool1d(2)
        
        # For 49 input points -> pooled dimensions calc
        # 49 -> 24 -> 12 -> 6 -> 6 * 64 = 384
        self.fc1 = nn.Linear(384, 64)
        self.dropout = nn.Dropout(dropout)
        self.fc2 = nn.Linear(64, 1)

    def forward(self, x):
        x = F.relu(self.conv1(x))
        x = self.pool1(x)
        x = F.relu(self.conv2(x))
        x = self.pool2(x)
        x = F.relu(self.conv3(x))
        x = self.pool3(x)
        x = x.view(x.size(0), -1)
        x = F.relu(self.fc1(x))
        x = self.dropout(x)
        x = torch.sigmoid(self.fc2(x))
        return x


class HybridTransitCNN(nn.Module):
    """
    Upgraded 9.5/10 Hybrid Architecture:
    Processes the 2-channel 49-point transit window through 1D convolutions,
    and fuses physical scalar features (Period, Duration, Depth) via fully connected layers.
    """
    def __init__(self, num_scalars=3, dropout=0.30):
        super(HybridTransitCNN, self).__init__()
        
        # CNN Branch for Flux + Mask window (2 channels, 49 points)
        self.conv1 = nn.Conv1d(2, 16, kernel_size=5, padding=2)
        self.pool1 = nn.MaxPool1d(2)
        self.conv2 = nn.Conv1d(16, 32, kernel_size=5, padding=2)
        self.pool2 = nn.MaxPool1d(2)
        self.conv3 = nn.Conv1d(32, 64, kernel_size=3, padding=1)
        self.pool3 = nn.MaxPool1d(2)
        
        # CNN Feature Extractor Output: 384 features
        self.cnn_fc = nn.Linear(384, 64)
        
        # Scalar Physics Branch
        self.scalar_fc = nn.Linear(num_scalars, 32)
        
        # Fusion Head (64 from CNN + 32 from scalars = 96)
        self.fusion_fc1 = nn.Linear(64 + 32, 48)
        self.dropout = nn.Dropout(dropout)
        self.fusion_fc2 = nn.Linear(48, 1)

    def forward(self, x_window, x_scalars):
        # Process CNN branch
        x = F.relu(self.conv1(x_window))
        x = self.pool1(x)
        x = F.relu(self.conv2(x))
        x = self.pool2(x)
        x = F.relu(self.conv3(x))
        x = self.pool3(x)
        x = x.view(x.size(0), -1)
        cnn_out = F.relu(self.cnn_fc(x))
        
        # Process Scalar branch
        scalar_out = F.relu(self.scalar_fc(x_scalars))
        
        # Concatenate both modalities
        combined = torch.cat([cnn_out, scalar_out], dim=1)
        
        # Fusion layers
        out = F.relu(self.fusion_fc1(combined))
        out = self.dropout(out)
        out = torch.sigmoid(self.fusion_fc2(out))
        return out
