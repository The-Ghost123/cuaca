import re
from typing import Any
import httpx

from app.config import settings


WMO_CODE_MAP: dict[int, tuple[str, str]] = {
    0: ("Cerah", "clear"),
    1: ("Cerah berawan", "partly-cloudy"),
    2: ("Berawan sebagian", "partly-cloudy"),
    3: ("Berawan tebal", "cloudy"),
    45: ("Berkabut", "fog"),
    48: ("Kabut tebal", "fog"),
    51: ("Gerimis ringan", "drizzle"),
    53: ("Gerimis sedang", "drizzle"),
    55: ("Gerimis lebat", "drizzle"),
    61: ("Hujan ringan", "rain"),
    63: ("Hujan sedang", "rain"),
    65: ("Hujan lebat", "rain"),
    71: ("Salju ringan", "snow"),
    73: ("Salju sedang", "snow"),
    75: ("Salju lebat", "snow"),
    80: ("Hujan lokal ringan", "rain"),
    81: ("Hujan lokal sedang", "rain"),
    82: ("Hujan lokal deras", "storm"),
    95: ("Badai petir", "storm"),
    96: ("Badai petir & hujan es", "storm"),
    99: ("Badai petir ekstrem", "storm"),
}


def decode_wmo(code: int) -> tuple[str, str]:
    return WMO_CODE_MAP.get(code, ("Berawan", "cloudy"))


def make_location_key(name: str, country: str = "", lat: float | None = None, lon: float | None = None) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", f"{name}-{country}".lower()).strip("-")
    if not slug and lat is not None and lon is not None:
        return f"coord-{lat:.2f}-{lon:.2f}"
    return slug or "unknown"


async def search_locations_open_meteo(query: str) -> list[dict[str, Any]]:
    async with httpx.AsyncClient(timeout=settings.HTTP_TIMEOUT_SECONDS) as client:
        resp = await client.get(
            settings.OPEN_METEO_GEOCODING_URL,
            params={"name": query, "count": 6, "language": "id", "format": "json"},
        )
        resp.raise_for_status()
        data = resp.json()

    results = []
    for item in data.get("results", []):
        name = item.get("name", "")
        country = item.get("country", "")
        admin1 = item.get("admin1", "")
        lat = item.get("latitude")
        lon = item.get("longitude")
        results.append(
            {
                "location_key": make_location_key(name, country, lat, lon),
                "name": name,
                "admin1": admin1,
                "country": country,
                "latitude": lat,
                "longitude": lon,
            }
        )
    return results


async def fetch_forecast_open_meteo(
    name: str,
    country: str,
    latitude: float,
    longitude: float,
    location_key: str | None = None,
) -> dict[str, Any]:
    async with httpx.AsyncClient(timeout=settings.HTTP_TIMEOUT_SECONDS) as client:
        resp = await client.get(
            settings.OPEN_METEO_FORECAST_URL,
            params={
                "latitude": latitude,
                "longitude": longitude,
                "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                "timezone": "auto",
                "forecast_days": 5,
            },
        )
        resp.raise_for_status()
        raw = resp.json()

    current = raw.get("current", {})
    daily = raw.get("daily", {})

    w_code = int(current.get("weather_code", 2))
    condition_text, icon = decode_wmo(w_code)

    forecast_days = []
    dates = daily.get("time", [])
    max_temps = daily.get("temperature_2m_max", [])
    min_temps = daily.get("temperature_2m_min", [])
    daily_codes = daily.get("weather_code", [])
    precip_probs = daily.get("precipitation_probability_max", [])

    for idx, d_str in enumerate(dates):
        d_code = int(daily_codes[idx]) if idx < len(daily_codes) else 2
        d_cond, d_icon = decode_wmo(d_code)
        forecast_days.append(
            {
                "date": d_str,
                "temp_max": max_temps[idx] if idx < len(max_temps) else None,
                "temp_min": min_temps[idx] if idx < len(min_temps) else None,
                "condition": d_cond,
                "icon": d_icon,
                "precipitation_probability": precip_probs[idx] if idx < len(precip_probs) else 0,
            }
        )

    key = location_key or make_location_key(name, country, latitude, longitude)
    return {
        "location_key": key,
        "name": name,
        "country": country,
        "latitude": latitude,
        "longitude": longitude,
        "timezone": raw.get("timezone", "Asia/Jakarta"),
        "current": {
            "temperature": current.get("temperature_2m"),
            "apparent_temperature": current.get("apparent_temperature"),
            "humidity": current.get("relative_humidity_2m"),
            "wind_speed": current.get("wind_speed_10m"),
            "precipitation_probability": current.get("precipitation_probability") or 0,
            "weather_code": w_code,
            "condition": condition_text,
            "icon": icon,
        },
        "forecast": forecast_days,
        "source": "open-meteo",
    }
