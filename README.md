# TransitIQ // Exoplanet Detection & Astrophysical Vetting Platform

**TransitIQ** is an interactive deep-space mission control platform built for NASA Kepler astronomical telemetry. It pairs a **PyTorch Hybrid 1D CNN + MLP** transit detection model and a **Robovetter-Lite** astrophysical validation pipeline with a real-time **React + Vite** observatory dashboard.

---

## Core Architecture

* **Deep Learning Inference Engine (PyTorch + FastAPI):**
  * **Hybrid 1D CNN + MLP:** Processes phase-folded normalized stellar light-curve windows alongside scalar orbital features (orbital period, transit depth in ppm, transit duration) to compute exoplanet transit probabilities.
  * **Graceful Fallback Mode:** Supports live http://127.0.0.1:8000/predict API inference with seamless local telemetry fallback when offline.
* **Astrophysical Vetting (Robovetter-Lite):**
  * Performs automated sanity diagnostics—including **Odd/Even Transit Depth Consistency** and **Secondary Eclipse Exclusion** tests—to filter out eclipsing binaries and instrumental false positives.
* **Interactive Mission Control Frontend (React + Vite + Tailwind CSS):**
  * **Particle-Morphing Deep-Space UI:** Dynamic stardust field, interactive celestial sector map (KIC / KOI targets), and glassmorphic telemetry HUD.
  * **Phase-Folded Light Curve Visualization:** Interactive flux-over-time charts with real-time inspection and AI confidence scoring.
  * **Embedded Mission Control AI Assistant:** Conversational companion for exploring stellar targets, transit dips, and vetting verdicts.

---

## Quick Start

### 1. Backend (FastAPI + PyTorch)
\\\ash
# Activate your Python virtual environment
.venv\Scripts\activate

# Install dependencies and start the inference server
pip install -r requirements.txt
uvicorn backend.main:app --reload --port 8000
\\\

### 2. Frontend (React + Vite)
\\\ash
cd frontend
npm install
npm run dev
\\\
Open **http://localhost:5173** in your browser to launch TransitIQ Mission Control.

---

## Tech Stack
* **ML & Backend:** Python, PyTorch, FastAPI, NumPy, SciPy
* **Frontend & Visualization:** React, Vite, Tailwind CSS, Framer Motion, Recharts, HTML5 Canvas / Three.js
* **Data Pipeline:** NASA Kepler Light Curve Telemetry (Phase Folding, Detrending, Robovetter Vetting)

---

## License
Distributed under the MIT License. See \LICENSE\ for more information.
