"""
StrokeGuard AI — FastAPI Backend Server
=======================================
Real-time WebSocket server that:
  1. Receives BLE wearable vitals from the browser frontend
  2. Fetches environmental data from OpenWeatherMap
  3. Aggregates into 10-minute rolling windows
  4. Sends inference payloads to Gemini API
  5. Broadcasts risk assessments and emergency alerts back to the frontend
"""

from __future__ import annotations

import asyncio
import json
import logging
import os
from collections import deque
from datetime import datetime, timedelta
from typing import Optional

from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from alert_service import AlertService
from gemini_service import GeminiService
from models import (
    EmergencyContact,
    EnvironmentData,
    InferencePayload,
    LocationData,
    RiskAssessment,
    UserProfile,
    VitalSigns,
    VitalSignsWindow,
)
from weather_service import WeatherService

# ──────────────────────────────────────────────
# Configuration
# ──────────────────────────────────────────────

dotenv_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=dotenv_path)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
WEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY", "")
WEBHOOK_URL = os.getenv("EMERGENCY_WEBHOOK_URL", "")
RISK_THRESHOLD = float(os.getenv("RISK_THRESHOLD", "0.80"))
INFERENCE_INTERVAL_SECONDS = int(os.getenv("INFERENCE_INTERVAL", "30"))
WEATHER_INTERVAL_SECONDS = int(os.getenv("WEATHER_INTERVAL", "300"))
VITALS_WINDOW_MINUTES = int(os.getenv("VITALS_WINDOW_MINUTES", "10"))

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("strokeguard")

# ──────────────────────────────────────────────
# Application Setup
# ──────────────────────────────────────────────

app = FastAPI(
    title="StrokeGuard AI",
    description="Real-time stroke risk prediction using wearable IoT + Gemini AI",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ──────────────────────────────────────────────
# Global State
# ──────────────────────────────────────────────

gemini_service: Optional[GeminiService] = None
weather_service: Optional[WeatherService] = None
alert_service: Optional[AlertService] = None

# Rolling window of vitals
vitals_buffer: deque[VitalSigns] = deque(maxlen=600)  # ~10 min at 1Hz
latest_environment: Optional[EnvironmentData] = None
latest_assessment: Optional[RiskAssessment] = None
user_profile = UserProfile(
    emergency_contacts=[
        EmergencyContact(name="Emergency Services", phone="911", relationship="EMS"),
    ]
)
user_location: Optional[LocationData] = None

# Connected WebSocket clients
ws_clients: set[WebSocket] = set()


# ──────────────────────────────────────────────
# Lifecycle Events
# ──────────────────────────────────────────────

@app.on_event("startup")
async def startup():
    global gemini_service, weather_service, alert_service

    if GEMINI_API_KEY:
        gemini_service = GeminiService(api_key=GEMINI_API_KEY)
        logger.info("✅ Gemini service initialized")
    else:
        logger.warning("⚠️  GEMINI_API_KEY not set — AI inference disabled")

    if WEATHER_API_KEY:
        weather_service = WeatherService(api_key=WEATHER_API_KEY)
        logger.info("✅ Weather service initialized")
    else:
        logger.warning("⚠️  OPENWEATHER_API_KEY not set — weather data disabled")

    alert_service = AlertService(webhook_url=WEBHOOK_URL or None)
    logger.info("✅ Alert service initialized")


@app.on_event("shutdown")
async def shutdown():
    if weather_service:
        await weather_service.close()
    if alert_service:
        await alert_service.close()


# ──────────────────────────────────────────────
# Helper Functions
# ──────────────────────────────────────────────

def build_vitals_window() -> VitalSignsWindow:
    """Aggregate the rolling vitals buffer into a time-window summary."""
    from datetime import timezone
    now = datetime.now(timezone.utc)
    window_start = now - timedelta(minutes=VITALS_WINDOW_MINUTES)

    def is_in_window(ts: datetime) -> bool:
        if ts.tzinfo is None:
            ts = ts.replace(tzinfo=timezone.utc)
        return ts >= window_start

    readings = [v for v in vitals_buffer if is_in_window(v.timestamp)]
    if not readings and vitals_buffer:
        # Fallback to recent buffer items if timestamps have slight clock skew
        readings = list(vitals_buffer)[-20:]

    hr_values = [v.heart_rate_bpm for v in readings if v.heart_rate_bpm is not None]
    spo2_values = [v.spo2_percent for v in readings if v.spo2_percent is not None]
    hrv_values = [v.hrv_ms for v in readings if v.hrv_ms is not None]

    return VitalSignsWindow(
        window_start=window_start,
        window_end=now,
        readings=readings[-20:],  # Send last 20 individual readings for context
        avg_heart_rate=sum(hr_values) / len(hr_values) if hr_values else None,
        avg_spo2=sum(spo2_values) / len(spo2_values) if spo2_values else None,
        avg_hrv=sum(hrv_values) / len(hrv_values) if hrv_values else None,
        min_heart_rate=min(hr_values) if hr_values else None,
        max_heart_rate=max(hr_values) if hr_values else None,
        ecg_anomaly_count=sum(1 for v in readings if v.ecg_anomaly),
    )


async def broadcast(message: dict):
    """Broadcast a message to all connected WebSocket clients."""
    text = json.dumps(message, default=str)
    disconnected = set()
    for ws in ws_clients:
        try:
            await ws.send_text(text)
        except Exception:
            disconnected.add(ws)
    ws_clients.difference_update(disconnected)


async def run_inference():
    """Run a single Gemini inference cycle."""
    global latest_assessment

    if not gemini_service:
        return

    vitals_window = build_vitals_window()
    if not vitals_window.readings:
        return

    environment = latest_environment or EnvironmentData()

    payload = InferencePayload(
        vitals_window=vitals_window,
        environment=environment,
        user_profile=user_profile,
    )

    assessment = await gemini_service.analyze_risk(payload)
    latest_assessment = assessment

    # Broadcast the risk assessment
    await broadcast({
        "type": "risk_assessment",
        "payload": assessment.model_dump(),
    })

    # Check threshold for alert
    if assessment.stroke_probability >= RISK_THRESHOLD:
        alert = alert_service.create_alert(assessment, user_location)
        await broadcast({
            "type": "alert_trigger",
            "payload": {
                "alert_id": alert.alert_id,
                "risk_assessment": assessment.model_dump(),
                "escalation_deadline_seconds": alert.escalation_deadline_seconds,
            },
        })
        # Start escalation timer
        await alert_service.start_escalation_timer(
            alert.alert_id,
            user_profile.emergency_contacts,
            ws_broadcast_fn=broadcast,
        )


async def fetch_weather_loop():
    """Periodically fetch weather data."""
    global latest_environment
    while True:
        if weather_service and user_location and user_location.latitude:
            try:
                latest_environment = await weather_service.fetch(
                    user_location.latitude,
                    user_location.longitude,
                )
                await broadcast({
                    "type": "environment_update",
                    "payload": latest_environment.model_dump(),
                })
            except Exception as e:
                logger.error("Weather fetch error: %s", e)
        await asyncio.sleep(WEATHER_INTERVAL_SECONDS)


async def inference_loop():
    """Periodically run Gemini inference."""
    while True:
        await asyncio.sleep(INFERENCE_INTERVAL_SECONDS)
        try:
            await run_inference()
        except Exception as e:
            logger.error("Inference loop error: %s", e)


# ──────────────────────────────────────────────
# WebSocket Endpoint
# ──────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    ws_clients.add(websocket)
    logger.info("WebSocket client connected (%d total)", len(ws_clients))

    # Send current state on connect
    await websocket.send_text(json.dumps({
        "type": "connection_status",
        "payload": {
            "status": "connected",
            "gemini_available": gemini_service is not None,
            "weather_available": weather_service is not None,
            "risk_threshold": RISK_THRESHOLD,
            "inference_interval": INFERENCE_INTERVAL_SECONDS,
        },
    }, default=str))

    # Send latest assessment if available
    if latest_assessment:
        await websocket.send_text(json.dumps({
            "type": "risk_assessment",
            "payload": latest_assessment.model_dump(),
        }, default=str))

    # Start background loops if this is the first client
    if len(ws_clients) == 1:
        asyncio.create_task(fetch_weather_loop())
        asyncio.create_task(inference_loop())

    try:
        while True:
            raw = await websocket.receive_text()
            message = json.loads(raw)
            msg_type = message.get("type")
            payload = message.get("payload", {})

            if msg_type == "vitals_update":
                # Ingest vital signs from the frontend BLE connection
                try:
                    vitals = VitalSigns(**payload)
                    vitals_buffer.append(vitals)
                    # Trigger analysis immediately on new vitals
                    asyncio.create_task(run_inference())
                except ValidationError as e:
                    logger.warning("Invalid vitals data: %s", e)

            elif msg_type == "location_update":
                global user_location
                user_location = LocationData(**payload)
                logger.info(
                    "Location updated: %.4f, %.4f",
                    user_location.latitude or 0,
                    user_location.longitude or 0,
                )

            elif msg_type == "alert_acknowledge":
                alert_id = payload.get("alert_id")
                if alert_id and alert_service:
                    alert_service.acknowledge_alert(alert_id)
                    await broadcast({
                        "type": "alert_acknowledge",
                        "payload": {"alert_id": alert_id, "acknowledged": True},
                    })

            elif msg_type == "update_profile":
                global user_profile
                try:
                    user_profile = UserProfile(**payload)
                    logger.info("User profile updated")
                except ValidationError as e:
                    logger.warning("Invalid profile data: %s", e)

            elif msg_type == "force_inference":
                # Manual trigger for testing
                asyncio.create_task(run_inference())

    except WebSocketDisconnect:
        ws_clients.discard(websocket)
        logger.info("WebSocket client disconnected (%d remaining)", len(ws_clients))
    except Exception as e:
        ws_clients.discard(websocket)
        logger.error("WebSocket error: %s", e)


# ──────────────────────────────────────────────
# REST Endpoints
# ──────────────────────────────────────────────

@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "gemini_available": gemini_service is not None,
        "weather_available": weather_service is not None,
        "connected_clients": len(ws_clients),
        "vitals_buffer_size": len(vitals_buffer),
        "latest_risk": latest_assessment.model_dump() if latest_assessment else None,
    }


@app.get("/api/config")
async def config():
    return {
        "risk_threshold": RISK_THRESHOLD,
        "inference_interval": INFERENCE_INTERVAL_SECONDS,
        "weather_interval": WEATHER_INTERVAL_SECONDS,
        "vitals_window_minutes": VITALS_WINDOW_MINUTES,
    }


@app.post("/api/analyze")
async def analyze_endpoint(data: dict):
    """Direct REST endpoint to submit vitals and trigger instant Gemini AI risk analysis."""
    global user_profile, latest_assessment

    profile_data = data.get("profile")
    if profile_data:
        try:
            user_profile = UserProfile(**profile_data)
        except Exception as e:
            logger.warning("Profile error: %s", e)

    vitals_data = data.get("vitals")
    if vitals_data:
        try:
            v = VitalSigns(**vitals_data)
            vitals_buffer.append(v)
        except Exception as e:
            logger.warning("Vitals error: %s", e)

    await run_inference()
    if latest_assessment:
        return latest_assessment.model_dump()
    return {"status": "analyzed", "latest_assessment": None}
