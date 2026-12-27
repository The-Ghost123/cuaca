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


INDONESIA_LOCATIONS: list[dict[str, Any]] = [
    {"name": "Banda Aceh", "admin1": "Aceh", "country": "Indonesia", "latitude": 5.5483, "longitude": 95.3238, "aliases": ["aceh", "nad", "nanggroe aceh darussalam"]},
    {"name": "Lhokseumawe", "admin1": "Aceh", "country": "Indonesia", "latitude": 5.1801, "longitude": 97.1507, "aliases": ["aceh"]},
    {"name": "Sabang", "admin1": "Aceh", "country": "Indonesia", "latitude": 5.8942, "longitude": 95.3193, "aliases": ["aceh", "weh"]},
    {"name": "Meulaboh", "admin1": "Aceh", "country": "Indonesia", "latitude": 4.1364, "longitude": 96.1264, "aliases": ["aceh", "aceh barat"]},
    {"name": "Langsa", "admin1": "Aceh", "country": "Indonesia", "latitude": 4.4683, "longitude": 97.9683, "aliases": ["aceh"]},
    {"name": "Medan", "admin1": "Sumatera Utara", "country": "Indonesia", "latitude": 3.5952, "longitude": 98.6722, "aliases": ["sumut", "sumatera utara"]},
    {"name": "Padang", "admin1": "Sumatera Barat", "country": "Indonesia", "latitude": -0.9492, "longitude": 100.3543, "aliases": ["sumbar", "sumatera barat"]},
    {"name": "Bukittinggi", "admin1": "Sumatera Barat", "country": "Indonesia", "latitude": -0.3056, "longitude": 100.3692, "aliases": ["sumbar", "sumatera barat"]},
    {"name": "Pekanbaru", "admin1": "Riau", "country": "Indonesia", "latitude": 0.5071, "longitude": 101.4478, "aliases": ["riau"]},
    {"name": "Batam", "admin1": "Kepulauan Riau", "country": "Indonesia", "latitude": 1.0456, "longitude": 104.0305, "aliases": ["kepri", "kepulauan riau"]},
    {"name": "Jambi", "admin1": "Jambi", "country": "Indonesia", "latitude": -1.6101, "longitude": 103.6131, "aliases": ["jambi"]},
    {"name": "Palembang", "admin1": "Sumatera Selatan", "country": "Indonesia", "latitude": -2.9761, "longitude": 104.7754, "aliases": ["sumsel", "sumatera selatan"]},
    {"name": "Bengkulu", "admin1": "Bengkulu", "country": "Indonesia", "latitude": -3.7928, "longitude": 102.2608, "aliases": ["bengkulu"]},
    {"name": "Bandar Lampung", "admin1": "Lampung", "country": "Indonesia", "latitude": -5.4292, "longitude": 105.261, "aliases": ["lampung"]},
    {"name": "Jakarta", "admin1": "DKI Jakarta", "country": "Indonesia", "latitude": -6.2088, "longitude": 106.8456, "aliases": ["dki", "dkijakarta", "jabodetabek"]},
    {"name": "Bandung", "admin1": "Jawa Barat", "country": "Indonesia", "latitude": -6.9175, "longitude": 107.6191, "aliases": ["jabar", "jawa barat"]},
    {"name": "Bogor", "admin1": "Jawa Barat", "country": "Indonesia", "latitude": -6.5971, "longitude": 106.806, "aliases": ["jabar", "jawa barat"]},
    {"name": "Semarang", "admin1": "Jawa Tengah", "country": "Indonesia", "latitude": -6.9667, "longitude": 110.4167, "aliases": ["jateng", "jawa tengah"]},
    {"name": "Yogyakarta", "admin1": "DI Yogyakarta", "country": "Indonesia", "latitude": -7.7956, "longitude": 110.3695, "aliases": ["jogja", "diy", "yogyakarta"]},
    {"name": "Surabaya", "admin1": "Jawa Timur", "country": "Indonesia", "latitude": -7.2575, "longitude": 112.7521, "aliases": ["jatim", "jawa timur"]},
    {"name": "Malang", "admin1": "Jawa Timur", "country": "Indonesia", "latitude": -7.9666, "longitude": 112.6326, "aliases": ["jatim", "jawa timur"]},
    {"name": "Denpasar", "admin1": "Bali", "country": "Indonesia", "latitude": -8.6705, "longitude": 115.2126, "aliases": ["bali"]},
    {"name": "Mataram", "admin1": "Nusa Tenggara Barat", "country": "Indonesia", "latitude": -8.5833, "longitude": 116.1167, "aliases": ["ntb", "lombok", "nusa tenggara barat"]},
    {"name": "Kupang", "admin1": "Nusa Tenggara Timur", "country": "Indonesia", "latitude": -10.1772, "longitude": 123.607, "aliases": ["ntt", "nusa tenggara timur"]},
    {"name": "Pontianak", "admin1": "Kalimantan Barat", "country": "Indonesia", "latitude": -0.0263, "longitude": 109.3425, "aliases": ["kalbar", "kalimantan barat"]},
    {"name": "Balikpapan", "admin1": "Kalimantan Timur", "country": "Indonesia", "latitude": -1.2379, "longitude": 116.8529, "aliases": ["kaltim", "kalimantan timur"]},
    {"name": "Samarinda", "admin1": "Kalimantan Timur", "country": "Indonesia", "latitude": -0.5022, "longitude": 117.1536, "aliases": ["kaltim", "kalimantan timur"]},
    {"name": "Banjarmasin", "admin1": "Kalimantan Selatan", "country": "Indonesia", "latitude": -3.3194, "longitude": 114.5908, "aliases": ["kalsel", "kalimantan selatan"]},
    {"name": "Makassar", "admin1": "Sulawesi Selatan", "country": "Indonesia", "latitude": -5.1477, "longitude": 119.4327, "aliases": ["sulsel", "sulawesi selatan"]},
    {"name": "Manado", "admin1": "Sulawesi Utara", "country": "Indonesia", "latitude": 1.4748, "longitude": 124.8421, "aliases": ["sulut", "sulawesi utara"]},
    {"name": "Palu", "admin1": "Sulawesi Tengah", "country": "Indonesia", "latitude": -0.8917, "longitude": 119.8707, "aliases": ["sulteng", "sulawesi tengah"]},
    {"name": "Kendari", "admin1": "Sulawesi Tenggara", "country": "Indonesia", "latitude": -3.9985, "longitude": 122.5129, "aliases": ["sultra", "sulawesi tenggara"]},
    {"name": "Ambon", "admin1": "Maluku", "country": "Indonesia", "latitude": -3.6954, "longitude": 128.1814, "aliases": ["maluku"]},
    {"name": "Ternate", "admin1": "Maluku Utara", "country": "Indonesia", "latitude": 0.7893, "longitude": 127.387, "aliases": ["malut", "maluku utara"]},
    {"name": "Jayapura", "admin1": "Papua", "country": "Indonesia", "latitude": -2.5916, "longitude": 140.669, "aliases": ["papua"]},
    {"name": "Sorong", "admin1": "Papua Barat Daya", "country": "Indonesia", "latitude": -0.8762, "longitude": 131.2558, "aliases": ["papua", "papua barat"]},
]


def _match_indonesia_presets(query: str) -> list[dict[str, Any]]:
    q = query.strip().lower()
    matched = []
    for item in INDONESIA_LOCATIONS:
        haystack = [item["name"].lower(), item["admin1"].lower(), *item.get("aliases", [])]
        if any(q in text or text.startswith(q) for text in haystack):
            matched.append(
                {
                    "location_key": make_location_key(item["name"], item["country"], item["latitude"], item["longitude"]),
                    "name": item["name"],
                    "admin1": item["admin1"],
                    "country": item["country"],
                    "latitude": item["latitude"],
                    "longitude": item["longitude"],
                }
            )
    return matched


async def search_locations_open_meteo(query: str) -> list[dict[str, Any]]:
    results = _match_indonesia_presets(query)
    seen_keys = {r["location_key"] for r in results}

    async with httpx.AsyncClient(timeout=settings.HTTP_TIMEOUT_SECONDS) as client:
        resp = await client.get(
            settings.OPEN_METEO_GEOCODING_URL,
            params={"name": query, "count": 10, "language": "id", "format": "json"},
        )
        resp.raise_for_status()
        data = resp.json()

        for item in data.get("results", []):
            name = item.get("name", "")
            country = item.get("country", "")
            admin1 = item.get("admin1", "")
            lat = item.get("latitude")
            lon = item.get("longitude")
            key = make_location_key(name, country, lat, lon)
            if key not in seen_keys:
                seen_keys.add(key)
                results.append(
                    {
                        "location_key": key,
                        "name": name,
                        "admin1": admin1,
                        "country": country,
                        "latitude": lat,
                        "longitude": lon,
                    }
                )

        # Fallback/augment with OpenStreetMap Nominatim if Open-Meteo returns few matches
        if len(results) < 3:
            try:
                nom_resp = await client.get(
                    "https://nominatim.openstreetmap.org/search",
                    params={"q": query, "format": "json", "addressdetails": 1, "limit": 5},
                    headers={"User-Agent": "WeatherWatch-UAS/1.0"},
                )
                if nom_resp.status_code == 200:
                    for item in nom_resp.json():
                        addr = item.get("address", {})
                        name = (
                            addr.get("city")
                            or addr.get("town")
                            or addr.get("county")
                            or addr.get("state")
                            or item.get("display_name", "").split(",")[0]
                        )
                        admin1 = addr.get("state", "")
                        country = addr.get("country", "")
                        lat = float(item["lat"])
                        lon = float(item["lon"])
                        key = make_location_key(name, country, lat, lon)
                        if key not in seen_keys:
                            seen_keys.add(key)
                            results.append(
                                {
                                    "location_key": key,
                                    "name": name,
                                    "admin1": admin1,
                                    "country": country,
                                    "latitude": lat,
                                    "longitude": lon,
                                }
                            )
            except Exception:
                pass

    return results[:10]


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
