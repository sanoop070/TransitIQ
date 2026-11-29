
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import torch
import numpy as np
import pathlib
from src.model import HybridTransitCNN
from src.vetting import run_vetting_diagnostics

app = FastAPI(
    title="Exoplanet Finder API",
    description="Production-grade multi-modal exoplanet transit detection & vetting API",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model on startup
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "models/hybrid_transit_cnn_validated.pth"

model = None

@app.on_event("startup")
def load_model():
    global model
    model = HybridTransitCNN(num_scalars=3).to(DEVICE)
    if pathlib.Path(MODEL_PATH).exists():
        model.load_state_dict(torch.load(MODEL_PATH, map_location=DEVICE))
        model.eval()
        print(f"Loaded HybridTransitCNN weights from {MODEL_PATH} on {DEVICE}")
    else:
        print(f"[WARNING] Model weights not found at {MODEL_PATH}. Train the model first!")

class TransitRequest(BaseModel):
    window_flux: list[float]
    window_mask: list[float]
    scalar_feats: list[float]
    period: float
    time0: float
    duration: float
    t_series: list[float]
    flux_series: list[float]

@app.get("/")
def root():
    return {"status": "online", "system": "Exoplanet Finder Hybrid API"}

@app.post("/predict")
def predict_transit(req: TransitRequest):
    if model is None:
        raise HTTPException(status_code=500, detail="Model not loaded.")
        
    try:
        flux_arr = np.array(req.window_flux, dtype=np.float32)
        mask_arr = np.array(req.window_mask, dtype=np.float32)
        scalars_arr = np.array(req.scalar_feats, dtype=np.float32)
        
        if len(flux_arr) != 49 or len(mask_arr) != 49:
            raise HTTPException(status_code=400, detail="Window flux and mask must be exactly 49 points.")
            
        w_tensor = torch.tensor(np.stack([flux_arr, mask_arr]), dtype=torch.float32).unsqueeze(0).to(DEVICE)
        s_tensor = torch.tensor(scalars_arr, dtype=torch.float32).unsqueeze(0).to(DEVICE)
        
        with torch.no_grad():
            prob = model(w_tensor, s_tensor).item()
            
        ai_verdict = "CONFIRMED_PLANET" if prob >= 0.5 else "FALSE_POSITIVE"
        
        t_ser = np.array(req.t_series, dtype=np.float64)
        f_ser = np.array(req.flux_series, dtype=np.float64)
        vetting_report = run_vetting_diagnostics(t_ser, f_ser, req.period, req.time0, req.duration)
        
        consensus = "ACCEPT" if (prob >= 0.5 and vetting_report["vetting_status"] == "PASSED") else "REVIEW_REQUIRED"
        
        return {
            "ai_probability": round(float(prob), 4),
            "ai_prediction": ai_verdict,
            "astrophysical_vetting": vetting_report,
            "final_consensus": consensus
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
