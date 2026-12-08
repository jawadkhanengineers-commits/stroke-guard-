"""
Alert Escalation Service.
Handles Level 1 (browser) and Level 2 (emergency dispatch) alerts.
Level 2 dispatches SMS/webhook to emergency contacts after timeout.
"""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import datetime
from typing import Optional

import httpx

from models import (
    AlertPayload,
    EmergencyContact,
    LocationData,
    RiskAssessment,
)

logger = logging.getLogger(__name__)


class AlertService:
    """Manages alert lifecycle and emergency escalation."""

    def __init__(self, webhook_url: Optional[str] = None):
        self.webhook_url = webhook_url
        self._active_alerts: dict[str, AlertPayload] = {}
        self._escalation_tasks: dict[str, asyncio.Task] = {}
        self._http = httpx.AsyncClient(timeout=10.0)

    def create_alert(
        self,
        assessment: RiskAssessment,
        location: Optional[LocationData] = None,
    ) -> AlertPayload:
        """Create a new high-priority alert from a risk assessment."""
        alert = AlertPayload(
            risk_assessment=assessment,
            location=location,
            alert_id=str(uuid.uuid4()),
            escalation_deadline_seconds=60,
            acknowledged=False,
        )
        self._active_alerts[alert.alert_id] = alert
        logger.warning(
            "🚨 ALERT CREATED id=%s probability=%.3f level=%s",
            alert.alert_id,
            assessment.stroke_probability,
            assessment.risk_level,
        )
        return alert

    async def start_escalation_timer(
        self,
        alert_id: str,
        contacts: list[EmergencyContact],
        ws_broadcast_fn=None,
    ):
        """
        Start a 60-second countdown. If the user does not acknowledge
        the alert within this window, dispatch to emergency contacts.
        """
        alert = self._active_alerts.get(alert_id)
        if not alert:
            return

        async def _escalation_countdown():
            await asyncio.sleep(alert.escalation_deadline_seconds)
            # Check if still unacknowledged
            current = self._active_alerts.get(alert_id)
            if current and not current.acknowledged:
                logger.critical(
                    "⚠️  ESCALATION: Alert %s not acknowledged! Dispatching to %d contacts",
                    alert_id,
                    len(contacts),
                )
                await self._dispatch_emergency(current, contacts)
                if ws_broadcast_fn:
                    await ws_broadcast_fn({
                        "type": "emergency_dispatch",
                        "payload": {
                            "alert_id": alert_id,
                            "contacts_notified": len(contacts),
                            "timestamp": datetime.utcnow().isoformat(),
                        },
                    })

        task = asyncio.create_task(_escalation_countdown())
        self._escalation_tasks[alert_id] = task

    def acknowledge_alert(self, alert_id: str) -> bool:
        """User acknowledges the alert, cancelling escalation."""
        alert = self._active_alerts.get(alert_id)
        if not alert:
            return False

        alert.acknowledged = True
        # Cancel the escalation timer
        task = self._escalation_tasks.pop(alert_id, None)
        if task and not task.done():
            task.cancel()
            logger.info("Alert %s acknowledged, escalation cancelled", alert_id)
        return True

    async def _dispatch_emergency(
        self,
        alert: AlertPayload,
        contacts: list[EmergencyContact],
    ):
        """Send emergency notification via webhook."""
        if not self.webhook_url:
            logger.warning("No webhook URL configured; logging emergency dispatch only")
            for c in contacts:
                logger.critical(
                    "📱 EMERGENCY → %s (%s): Stroke risk %.0f%% — Location: %s",
                    c.name,
                    c.phone,
                    alert.risk_assessment.stroke_probability * 100,
                    f"{alert.location.latitude},{alert.location.longitude}" if alert.location else "Unknown",
                )
            return

        payload = {
            "alert_id": alert.alert_id,
            "risk_probability": alert.risk_assessment.stroke_probability,
            "risk_level": alert.risk_assessment.risk_level,
            "reasoning": alert.risk_assessment.reasoning,
            "location": alert.location.model_dump() if alert.location else None,
            "contacts": [c.model_dump() for c in contacts],
            "timestamp": datetime.utcnow().isoformat(),
        }

        try:
            resp = await self._http.post(self.webhook_url, json=payload)
            logger.info("Webhook dispatched: status=%d", resp.status_code)
        except Exception as e:
            logger.error("Webhook dispatch failed: %s", e)

    @property
    def active_alerts(self):
        return self._active_alerts

    async def close(self):
        for task in self._escalation_tasks.values():
            task.cancel()
        await self._http.aclose()
