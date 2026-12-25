import time
import uuid
from typing import Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.config import settings
from app.database import db
from app.logger import logger
from app.rabbitmq import publisher
from app.resilience import CircuitBreaker, CircuitBreakerOpenError, retry_async
from app.weather_client import fetch_forecast_open_meteo, make_location_key, search_locations_open_meteo

app = FastAPI(
    title="WeatherWatch — Weather Service",
    description="Microservice untuk mengambil data cuaca dari Open-Meteo, caching di MongoDB, dan mem-publish event weather.updated.",
    version="1.0.0",
)

circuit_breaker = CircuitBreaker(
    name="open-meteo-api",
    failure_threshold=settings.CB_FAILURE_THRESHOLD,
    recovery_timeout=settings.CB_RECOVERY_TIMEOUT,
)

# Runtime toggle for failure simulation during testing/live demo
simulation_state = {"force_external_failure": False}

DEFAULT_LOCATION = {
    "location_key": "padang-indonesia",
    "name": "Padang",
    "country": "Indonesia",
    "latitude": -0.9492,
    "longitude": 100.3543,
}


class RefreshRequest(BaseModel):
    location_key: Optional[str] = None
    name: str
    country: str = ""
    latitude: float
    longitude: float
    simulate_failure: bool = False


class SimulationToggleRequest(BaseModel):
    force_external_failure: bool


@app.middleware("http")
async def structured_logging_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    request.state.request_id = request_id
    start = time.perf_counter()
    try:
        response = await call_next(request)
        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        response.headers["X-Request-ID"] = request_id
        logger.info(
            f"{request.method} {request.url.path} -> {response.status_code}",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status_code": response.status_code,
                "duration_ms": duration_ms,
            },
        )
        return response
    except Exception as exc:
        duration_ms = round((time.perf_counter() - start) * 1000, 2)
        logger.error(
            f"Unhandled error on {request.method} {request.url.path}: {exc}",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status_code": 500,
                "duration_ms": duration_ms,
                "error": str(exc),
            },
        )
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error", "request_id": request_id},
            headers={"X-Request-ID": request_id},
        )


async def _fetch_with_resilience(
    name: str,
    country: str,
    lat: float,
    lon: float,
    location_key: str,
    request_id: str,
    simulate_failure: bool = False,
) -> dict:
    async def _call():
        if simulate_failure or simulation_state["force_external_failure"]:
            raise RuntimeError("Simulated external Open-Meteo API failure")
        return await retry_async(
            lambda: fetch_forecast_open_meteo(name, country, lat, lon, location_key),
            max_attempts=settings.RETRY_MAX_ATTEMPTS,
            base_delay=settings.RETRY_BASE_DELAY,
            request_id=request_id,
            operation="open-meteo-forecast",
        )

    return await circuit_breaker.call(_call)


@app.get("/health")
def health_check():
    mongo_ok = db.ping()
    rabbit_ok = publisher.ping()
    return {
        "service": settings.SERVICE_NAME,
        "status": "ok" if mongo_ok else "degraded",
        "dependencies": {
            "mongodb": "connected" if mongo_ok else "disconnected",
            "rabbitmq": "connected" if rabbit_ok else "disconnected",
        },
        "circuit_breaker": circuit_breaker.status(),
        "simulation": simulation_state,
    }


@app.get("/weather/resilience")
def get_resilience_status():
    return {
        "circuit_breaker": circuit_breaker.status(),
        "simulation": simulation_state,
    }


@app.post("/weather/resilience/simulate")
def set_failure_simulation(body: SimulationToggleRequest, request: Request):
    simulation_state["force_external_failure"] = body.force_external_failure
    logger.warning(
        f"External failure simulation set to {body.force_external_failure}",
        extra={"request_id": request.state.request_id},
    )
    return {"simulation": simulation_state, "circuit_breaker": circuit_breaker.status()}


@app.get("/weather/search")
async def search_locations(
    request: Request,
    q: str = Query(..., min_length=2, description="Nama kota atau lokasi"),
    simulate_failure: bool = Query(False),
):
    request_id = request.state.request_id
    try:
        async def _search():
            if simulate_failure or simulation_state["force_external_failure"]:
                raise RuntimeError("Simulated external Geocoding API failure")
            return await retry_async(
                lambda: search_locations_open_meteo(q),
                max_attempts=2,
                base_delay=0.3,
                request_id=request_id,
                operation="open-meteo-geocoding",
            )

        results = await circuit_breaker.call(_search)
        return {"query": q, "results": results, "is_stale": False}
    except (Exception, CircuitBreakerOpenError) as exc:
        logger.warning(
            f"Geocoding failed, falling back to cached MongoDB locations: {exc}",
            extra={"request_id": request_id, "error": str(exc)},
        )
        cached = db.search_snapshots(q)
        return {
            "query": q,
            "results": cached,
            "is_stale": True,
            "fallback_reason": str(exc),
        }


@app.get("/weather/current")
async def get_current_weather(
    request: Request,
    city: Optional[str] = Query(None),
    name: Optional[str] = Query(None),
    country: Optional[str] = Query(""),
    lat: Optional[float] = Query(None),
    lon: Optional[float] = Query(None),
    location_key: Optional[str] = Query(None),
    simulate_failure: bool = Query(False),
):
    request_id = request.state.request_id

    target_name = name or city
    target_country = country or ""
    target_lat = lat
    target_lon = lon

    # Default landing page location: Padang, Indonesia
    if not target_name and (target_lat is None or target_lon is None):
        target_name = DEFAULT_LOCATION["name"]
        target_country = DEFAULT_LOCATION["country"]
        target_lat = DEFAULT_LOCATION["latitude"]
        target_lon = DEFAULT_LOCATION["longitude"]
        location_key = DEFAULT_LOCATION["location_key"]

    # Resolve coordinates via geocoding if only city name was provided
    if target_lat is None or target_lon is None:
        assert target_name is not None
        try:
            async def _geo():
                if simulate_failure or simulation_state["force_external_failure"]:
                    raise RuntimeError("Simulated external Geocoding API failure")
                return await search_locations_open_meteo(target_name)

            matches = await circuit_breaker.call(_geo)
            if not matches:
                raise HTTPException(status_code=404, detail=f"Lokasi '{target_name}' tidak ditemukan")
            best = matches[0]
            target_name = best["name"]
            target_country = best["country"]
            target_lat = best["latitude"]
            target_lon = best["longitude"]
            location_key = best["location_key"]
        except HTTPException:
            raise
        except Exception as exc:
            cached = db.find_snapshot_by_name(target_name)
            if cached:
                return {**cached, "is_stale": True, "fallback_reason": str(exc)}
            raise HTTPException(
                status_code=503,
                detail=f"External weather API gagal dan data cache untuk '{target_name}' belum tersedia.",
            )

    key = location_key or make_location_key(target_name or "Lokasi", target_country, target_lat, target_lon)

    try:
        fresh = await _fetch_with_resilience(
            target_name or "Lokasi",
            target_country,
            target_lat,
            target_lon,
            key,
            request_id,
            simulate_failure=simulate_failure,
        )
        saved = db.save_snapshot(fresh)
        return {**saved, "is_stale": False, "circuit_state": circuit_breaker.state.value}
    except (Exception, CircuitBreakerOpenError) as exc:
        logger.warning(
            f"External weather fetch failed for {key}, attempting MongoDB fallback",
            extra={"request_id": request_id, "error": str(exc)},
        )
        cached = db.get_snapshot(key) or (db.find_snapshot_by_name(target_name) if target_name else None)
        if cached:
            return {
                **cached,
                "is_stale": True,
                "fallback_reason": str(exc),
                "circuit_state": circuit_breaker.state.value,
            }
        raise HTTPException(
            status_code=503,
            detail=f"External weather API tidak tersedia dan belum ada data tersimpan untuk {target_name}.",
        )


@app.post("/weather/refresh")
async def refresh_weather(body: RefreshRequest, request: Request):
    request_id = request.state.request_id
    key = body.location_key or make_location_key(body.name, body.country, body.latitude, body.longitude)

    try:
        fresh = await _fetch_with_resilience(
            body.name,
            body.country,
            body.latitude,
            body.longitude,
            key,
            request_id,
            simulate_failure=body.simulate_failure,
        )
        saved = db.save_snapshot(fresh)

        event_payload = {
            "event": "weather.updated",
            "location_key": saved["location_key"],
            "location_name": saved["name"],
            "country": saved.get("country", ""),
            "temperature": saved["current"]["temperature"],
            "humidity": saved["current"]["humidity"],
            "condition": saved["current"]["condition"],
            "wind_speed": saved["current"]["wind_speed"],
            "precipitation_probability": saved["current"]["precipitation_probability"],
            "updated_at": saved["updated_at"],
            "request_id": request_id,
        }
        event_published = publisher.publish_weather_updated(event_payload, request_id=request_id)

        return {
            **saved,
            "is_stale": False,
            "event_published": event_published,
            "circuit_state": circuit_breaker.state.value,
        }
    except (Exception, CircuitBreakerOpenError) as exc:
        logger.error(
            f"Manual refresh failed for {key}: {exc}",
            extra={"request_id": request_id, "error": str(exc)},
        )
        cached = db.get_snapshot(key)
        if cached:
            return {
                **cached,
                "is_stale": True,
                "event_published": False,
                "fallback_reason": str(exc),
                "circuit_state": circuit_breaker.state.value,
            }
        raise HTTPException(
            status_code=503,
            detail="Gagal memperbarui data cuaca dari external API dan tidak ada data cache.",
        )
