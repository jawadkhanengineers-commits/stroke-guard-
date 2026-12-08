"""
Pydantic data models for the Stroke Prediction System.
Defines the schema for physiological telemetry, environmental data,
Gemini AI inference payloads, and emergency alert structures.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


# ──────────────────────────────────────────────
# Wearable Physiological Data
# ──────────────────────────────────────────────

class VitalSigns(BaseModel):
    """Single snapshot of wearable sensor readings."""
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    heart_rate_bpm: Optional[int] = Field(None, ge=20, le=300, description="Heart rate in BPM")
    hrv_ms: Optional[float] = Field(None, ge=0, description="Heart rate variability in ms (RMSSD)")
    spo2_percent: Optional[float] = Field(None, ge=0, le=100, description="Blood oxygen saturation %")
    systolic_bp: Optional[int] = Field(None, ge=50, le=300, description="Systolic blood pressure mmHg")
    diastolic_bp: Optional[int] = Field(None, ge=30, le=200, description="Diastolic blood pressure mmHg")
    ecg_anomaly: Optional[bool] = Field(None, description="ECG anomaly flag from wearable")
    rr_interval_ms: Optional[float] = Field(None, ge=0, description="R-R interval in ms")


class VitalSignsWindow(BaseModel):
    """Rolling time-window of vital signs (e.g. 10-minute window)."""
    window_start: datetime
    window_end: datetime
    readings: list[VitalSigns] = []
    avg_heart_rate: Optional[float] = None
    avg_spo2: Optional[float] = None
    avg_hrv: Optional[float] = None
    min_heart_rate: Optional[int] = None
    max_heart_rate: Optional[int] = None
    ecg_anomaly_count: int = 0


# ──────────────────────────────────────────────
# Environmental / Weather Data
# ──────────────────────────────────────────────

class EnvironmentData(BaseModel):
    """Environmental conditions from weather API."""
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    temperature_celsius: Optional[float] = Field(None, description="Ambient temperature °C")
    barometric_pressure_hpa: Optional[float] = Field(None, description="Barometric pressure hPa")
    humidity_percent: Optional[float] = Field(None, ge=0, le=100)
    aqi: Optional[int] = Field(None, ge=0, description="Air Quality Index")
    pm25: Optional[float] = Field(None, ge=0, description="PM2.5 µg/m³")
    pm10: Optional[float] = Field(None, ge=0, description="PM10 µg/m³")
    weather_description: Optional[str] = None
    pressure_trend: Optional[str] = Field(None, description="rising | falling | stable")


# ──────────────────────────────────────────────
# Gemini AI Inference
# ──────────────────────────────────────────────

class InferencePayload(BaseModel):
    """Structured payload sent to Gemini for stroke risk analysis."""
    vitals_window: VitalSignsWindow
    environment: EnvironmentData
    user_profile: Optional[UserProfile] = None


class RiskAssessment(BaseModel):
    """Gemini API structured response."""
    stroke_probability: float = Field(..., ge=0.0, le=1.0, description="Calibrated stroke probability 0-1")
    risk_level: str = Field(..., description="LOW | MODERATE | HIGH | CRITICAL")
    reasoning: str = Field(..., description="Brief clinical reasoning summary")
    contributing_factors: list[str] = Field(default_factory=list)
    recommended_actions: list[str] = Field(default_factory=list)
    prediction_horizon_hours: int = Field(default=12, description="Prediction window in hours")
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class RiskLevel(str, Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


# ──────────────────────────────────────────────
# User Profile & Emergency Contacts
# ──────────────────────────────────────────────

class EmergencyContact(BaseModel):
    """Emergency contact for alert escalation."""
    name: str
    phone: str
    email: Optional[str] = None
    relationship: str = "Emergency Contact"


class UserProfile(BaseModel):
    """User medical profile for context-aware risk analysis."""
    age: Optional[int] = Field(None, ge=1, le=150)
    sex: Optional[str] = None
    known_conditions: list[str] = Field(default_factory=list)
    medications: list[str] = Field(default_factory=list)
    family_history_stroke: bool = False
    smoker: bool = False
    emergency_contacts: list[EmergencyContact] = Field(default_factory=list)


class LocationData(BaseModel):
    """GPS / IP-based location for emergency dispatch."""
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy_meters: Optional[float] = None
    source: str = Field(default="browser", description="browser | ip")


# ──────────────────────────────────────────────
# WebSocket Messages
# ──────────────────────────────────────────────

class WSMessageType(str, Enum):
    VITALS_UPDATE = "vitals_update"
    ENVIRONMENT_UPDATE = "environment_update"
    RISK_ASSESSMENT = "risk_assessment"
    ALERT_TRIGGER = "alert_trigger"
    ALERT_ACKNOWLEDGE = "alert_acknowledge"
    EMERGENCY_DISPATCH = "emergency_dispatch"
    CONNECTION_STATUS = "connection_status"
    ERROR = "error"


class WSMessage(BaseModel):
    """WebSocket message envelope."""
    type: WSMessageType
    payload: dict
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class AlertPayload(BaseModel):
    """High-priority alert sent when stroke risk exceeds threshold."""
    risk_assessment: RiskAssessment
    location: Optional[LocationData] = None
    alert_id: str
    escalation_deadline_seconds: int = 60
    acknowledged: bool = False
