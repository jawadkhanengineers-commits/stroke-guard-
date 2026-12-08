"""
Gemini AI Service for Cardiovascular Risk Analysis.
Handles authenticated communication with the Google Gemini API,
constructs the system prompt, and parses structured risk assessments.
"""

from __future__ import annotations

import json
import logging
from datetime import datetime
from typing import Optional

from google import genai
from google.genai import types

from models import (
    EnvironmentData,
    InferencePayload,
    RiskAssessment,
    VitalSignsWindow,
)

logger = logging.getLogger(__name__)

# ──────────────────────────────────────────────
# System Prompt for Gemini
# ──────────────────────────────────────────────

SYSTEM_PROMPT = """You are a cardiovascular risk analysis engine. You will receive structured JSON data containing:
1. A 10-minute rolling window of physiological sensor data from a wearable device (heart rate, HRV, SpO2, blood pressure, ECG anomaly flags).
2. Current environmental conditions (temperature, barometric pressure, humidity, air quality).
3. Optional user medical profile (age, sex, known conditions, medications, family history).

YOUR TASK:
Analyze all provided data and estimate the probability that the user will experience a cerebrovascular event (stroke) within the next 2-12 hours.

ANALYSIS FACTORS (weighted by clinical significance):
- Sustained tachycardia (HR > 100 BPM) or bradycardia (HR < 50 BPM)
- Irregular R-R intervals suggesting atrial fibrillation (major stroke risk factor)
- Critically low SpO2 (< 90%) indicating hypoxemia
- Elevated blood pressure (systolic > 180 mmHg or diastolic > 120 mmHg = hypertensive crisis)
- Reduced HRV (< 20ms RMSSD) indicating autonomic dysfunction
- ECG anomaly flags from the wearable
- Extreme cold (< -10°C) causing vasoconstriction
- Rapid barometric pressure drops (> 10 hPa in 3 hours) correlating with hemorrhagic events
- Poor air quality (AQI > 150, elevated PM2.5) increasing inflammatory and thrombotic risk
- User risk factors: age > 65, smoking, prior stroke/TIA, atrial fibrillation, diabetes, hypertension

OUTPUT FORMAT (strict JSON only):
{
  "stroke_probability": <float 0.0-1.0>,
  "risk_level": "<LOW|MODERATE|HIGH|CRITICAL>",
  "reasoning": "<2-3 sentence clinical reasoning>",
  "contributing_factors": ["<factor1>", "<factor2>", ...],
  "recommended_actions": ["<action1>", "<action2>", ...],
  "prediction_horizon_hours": 12
}

CALIBRATION GUIDELINES:
- 0.00-0.20: LOW — Normal readings, no concern
- 0.20-0.50: MODERATE — Some abnormal readings, monitor closely
- 0.50-0.80: HIGH — Multiple risk factors active, seek medical attention
- 0.80-1.00: CRITICAL — Imminent risk indicators present, emergency response needed

IMPORTANT: You must respond ONLY with valid JSON. No markdown, no explanations outside the JSON. Be conservative but evidence-based in your probability estimates.

MEDICAL DISCLAIMER: This is an AI-assisted risk estimation tool and is NOT a medical device. It does not replace professional medical diagnosis. Always consult healthcare professionals for medical decisions."""


class GeminiService:
    """Manages authenticated inference calls to the Gemini API."""

    def __init__(self, api_key: str, model_name: str = "gemini-3.5-flash-lite"):
        self.client = genai.Client(api_key=api_key)
        self.model_name = model_name
        self.candidate_models = [
            model_name,
            "gemini-3.5-flash-lite",
            "gemini-3.5-flash",
            "gemini-flash-latest",
            "gemini-3.8-flash",
        ]
        # Remove duplicates preserving order
        seen = set()
        self.candidate_models = [m for m in self.candidate_models if not (m in seen or seen.add(m))]
        logger.info("GeminiService initialized with candidate models: %s", self.candidate_models)

    async def analyze_risk(self, payload: InferencePayload) -> RiskAssessment:
        """
        Send the aggregated vitals + environment payload to Gemini
        and return a structured RiskAssessment.
        """
        user_message = json.dumps(payload.model_dump(), default=str, indent=2)
        last_error = None

        for model in self.candidate_models:
            try:
                response = await self.client.aio.models.generate_content(
                    model=model,
                    contents=user_message,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_PROMPT,
                        temperature=0.1,        # Low temperature for deterministic medical analysis
                        max_output_tokens=1024,
                        response_mime_type="application/json",
                    ),
                )

                result_text = response.text.strip()
                result_json = json.loads(result_text)

                assessment = RiskAssessment(
                    stroke_probability=float(result_json.get("stroke_probability", 0.0)),
                    risk_level=result_json.get("risk_level", "LOW"),
                    reasoning=result_json.get("reasoning", "No reasoning provided"),
                    contributing_factors=result_json.get("contributing_factors", []),
                    recommended_actions=result_json.get("recommended_actions", []),
                    prediction_horizon_hours=result_json.get("prediction_horizon_hours", 12),
                    timestamp=datetime.utcnow(),
                )

                logger.info(
                    "Risk assessment via %s: probability=%.3f level=%s",
                    model,
                    assessment.stroke_probability,
                    assessment.risk_level,
                )
                return assessment

            except json.JSONDecodeError as e:
                logger.error("Failed to parse Gemini response as JSON from model %s: %s", model, e)
                last_error = e
                break  # Don't retry if JSON format error
            except Exception as e:
                logger.warning("Gemini model %s call failed: %s. Trying next candidate...", model, e)
                last_error = e
                continue

        logger.error("All Gemini candidate models failed: %s", last_error)
        return RiskAssessment(
            stroke_probability=0.0,
            risk_level="LOW",
            reasoning=f"AI service error: {last_error}",
            contributing_factors=["service_error"],
            recommended_actions=["Check API connectivity", "Verify API key"],
        )
