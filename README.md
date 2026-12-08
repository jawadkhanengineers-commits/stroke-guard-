# StrokeGuard AI — Real-Time Cerebrovascular Risk Monitor

StrokeGuard AI is a full-stack real-time stroke risk estimation system that combines wearable Bluetooth Low Energy (BLE) biometrics or clinical input telemetry with local environmental conditions (temperature, barometric pressure, air quality) using **Google Gemini AI** over a **FastAPI** backend and **React + Vite** frontend.

> **Medical Disclaimer:** StrokeGuard AI is an AI-assisted risk estimation tool and is **NOT** a certified medical device. It does not replace professional medical diagnosis. Always consult healthcare professionals for medical decisions.

---

## Key Features

- **Introduction & Authentication Flow:**
  - Landing overview at `/` introducing the cerebrovascular telemetry pipeline.
  - Sign-In / Sign-Up screen at `/signin` (and `/login`) protecting the main monitoring dashboard at `/dashboard`.
- **Optional BLE Smartwatch Telemetry (Web Bluetooth API):**
  - Connects in Google Chrome or Microsoft Edge to Fire-Boltt and standard BLE smartwatches supporting Heart Rate (`0x180D`), Blood Pressure (`0x1810`), Pulse Oximetry (`0x1822`), Battery (`0x180F`), and vendor GATT telemetry profiles.
  - Automatically computes RMSSD Heart Rate Variability (HRV) from R-R intervals.
- **Interactive Clinical Telemetry & Scenario Inputs (No Watch Required):**
  - Adjust Heart Rate, Systolic/Diastolic BP, SpO₂, HRV, Cardiac Rhythm (Normal Sinus vs. AFib Anomaly), and patient medical history (age, hypertension, diabetes, prior stroke/TIA, atrial fibrillation, smoking) directly from the dashboard.
  - One-click clinical presets (**Normal**, **Moderate Risk**, **Critical Crisis**) and an on-demand vitals entry modal.
- **Gemini AI 10-Minute Rolling Window Inference:**
  - Aggregates incoming readings into a configurable rolling time window (`VITALS_WINDOW_MINUTES`, default 10 minutes) and sends structured payloads to Gemini (`gemini-3.5-flash-lite` with automatic fallback models) to estimate stroke probability (`0.0–1.0`) over a 2–12 hour horizon.
- **Environmental Telemetry & Emergency Alert Escalation:**
  - Fetches local temperature, barometric pressure trends, humidity, AQI, PM2.5, and PM10 from OpenWeatherMap using browser geolocation.
  - Triggers browser/audio alerts when risk meets `RISK_THRESHOLD` (`0.80` default) and escalates to configured emergency webhook/contacts after the countdown if unacknowledged.

---

## Project Structure

```text
stroke/
├── backend/
│   ├── .env.example         # Environment variable template
│   ├── main.py              # FastAPI server, WebSocket (/ws), and REST endpoints
│   ├── models.py            # Pydantic schemas for vitals, environment, alerts, and AI payloads
│   ├── gemini_service.py    # Google Gemini risk inference client & clinical prompt
│   ├── weather_service.py   # OpenWeatherMap weather & air quality client
│   └── alert_service.py     # Level 1/Level 2 alert & webhook escalation manager
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js       # Vite dev server & /api, /ws proxy to localhost:8000
    └── src/
        ├── App.jsx          # Client-side routing & session guard (/, /signin, /dashboard)
        ├── index.css        # Clinical cyan & white design system
        ├── components/
        │   ├── LandingPage.jsx
        │   ├── AuthPage.jsx
        │   ├── Dashboard.jsx
        │   ├── RiskGauge.jsx
        │   ├── VitalsInputPanel.jsx
        │   ├── VitalSigns.jsx
        │   ├── BluetoothConnect.jsx
        │   ├── ManualVitalsModal.jsx
        │   ├── EnvironmentPanel.jsx
        │   ├── EmergencyContacts.jsx
        │   ├── Timeline.jsx
        │   └── AlertOverlay.jsx
        └── services/
            ├── bluetooth.js # Web Bluetooth GATT discovery & parsers
            ├── websocket.js # Reconnecting WebSocket client
            └── audio.js     # Web Audio emergency alarm & browser notifications
```

---

## Prerequisites

- **Python** 3.11+ (with `.venv` configured in the repository root)
- **Node.js** 18+ and **npm**
- **Google Gemini API Key** (`GEMINI_API_KEY`)
- **OpenWeatherMap API Key** (`OPENWEATHER_API_KEY`, optional for weather/AQI telemetry)
- **Google Chrome** or **Microsoft Edge** (if pairing a physical smartwatch via Web Bluetooth)

---

## Environment Configuration

Copy `backend/.env.example` to `backend/.env` and configure your keys:

```env
GEMINI_API_KEY=your_gemini_api_key_here
OPENWEATHER_API_KEY=your_openweathermap_api_key_here
EMERGENCY_WEBHOOK_URL=
RISK_THRESHOLD=0.80
INFERENCE_INTERVAL=30
WEATHER_INTERVAL=300
VITALS_WINDOW_MINUTES=10
```

---

## Running Locally (Windows PowerShell)

Open **two** PowerShell terminals:

### 1. Start the Backend Server (Port 8000)
```powershell
cd c:\Users\usar\Desktop\stroke\backend
..\.venv\Scripts\uvicorn.exe main:app --reload --port 8000
```

### 2. Start the Frontend Dev Server (Port 5173)
```powershell
cd c:\Users\usar\Desktop\stroke\frontend
npm install   # first time only
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## API & WebSocket Endpoints

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Server health, Gemini/Weather availability, buffer size, and latest assessment |
| `/api/config` | `GET` | Active risk threshold, inference interval, weather interval, and window size |
| `/api/analyze` | `POST` | Submit `{ vitals, profile }` for immediate Gemini AI risk analysis |
| `/ws` | `WS` | Real-time bidirectional channel (`vitals_update`, `location_update`, `update_profile`, `force_inference`, `alert_acknowledge`) |

Interactive OpenAPI documentation is available at **[http://localhost:8000/docs](http://localhost:8000/docs)** when the backend is running.
