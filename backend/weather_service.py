"""
Weather / Environmental Data Service.
Fetches current conditions and air quality from OpenWeatherMap API.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Optional

import httpx

from models import EnvironmentData

logger = logging.getLogger(__name__)


class WeatherService:
    """Fetches environmental data from OpenWeatherMap."""

    BASE_URL = "https://api.openweathermap.org/data/2.5"
    AQI_URL = "https://api.openweathermap.org/data/2.5/air_pollution"

    def __init__(self, api_key: str):
        self.api_key = api_key
        self._last_pressure: Optional[float] = None
        self._http = httpx.AsyncClient(timeout=10.0)

    async def fetch(self, lat: float, lon: float) -> EnvironmentData:
        """Fetch weather + air quality and return an EnvironmentData object."""
        weather = await self._fetch_weather(lat, lon)
        aqi_data = await self._fetch_air_quality(lat, lon)

        # Determine pressure trend
        current_pressure = weather.get("main", {}).get("pressure")
        pressure_trend = "stable"
        if current_pressure and self._last_pressure:
            delta = current_pressure - self._last_pressure
            if delta > 2:
                pressure_trend = "rising"
            elif delta < -2:
                pressure_trend = "falling"
        self._last_pressure = current_pressure

        return EnvironmentData(
            timestamp=datetime.utcnow(),
            temperature_celsius=weather.get("main", {}).get("temp"),
            barometric_pressure_hpa=current_pressure,
            humidity_percent=weather.get("main", {}).get("humidity"),
            aqi=aqi_data.get("aqi"),
            pm25=aqi_data.get("pm25"),
            pm10=aqi_data.get("pm10"),
            weather_description=weather.get("weather", [{}])[0].get("description", ""),
            pressure_trend=pressure_trend,
        )

    async def _fetch_weather(self, lat: float, lon: float) -> dict:
        try:
            resp = await self._http.get(
                f"{self.BASE_URL}/weather",
                params={
                    "lat": lat,
                    "lon": lon,
                    "appid": self.api_key,
                    "units": "metric",
                },
            )
            resp.raise_for_status()
            return resp.json()
        except Exception as e:
            logger.error("Weather API error: %s", e)
            return {}

    async def _fetch_air_quality(self, lat: float, lon: float) -> dict:
        try:
            resp = await self._http.get(
                self.AQI_URL,
                params={
                    "lat": lat,
                    "lon": lon,
                    "appid": self.api_key,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            air_list = data.get("list", [{}])
            if air_list:
                components = air_list[0].get("components", {})
                main_aqi = air_list[0].get("main", {}).get("aqi")
                return {
                    "aqi": main_aqi,
                    "pm25": components.get("pm2_5"),
                    "pm10": components.get("pm10"),
                }
            return {}
        except Exception as e:
            logger.error("Air Quality API error: %s", e)
            return {}

    async def close(self):
        await self._http.aclose()
