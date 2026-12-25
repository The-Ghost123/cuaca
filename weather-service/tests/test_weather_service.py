import asyncio
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.main import app, circuit_breaker, simulation_state
from app.resilience import CircuitBreaker, CircuitBreakerOpenError, CircuitState


def test_circuit_breaker_opens_and_recovers():
    cb = CircuitBreaker(name="test-cb", failure_threshold=2, recovery_timeout=0)

    async def failing():
        raise RuntimeError("boom")

    async def succeeding():
        return "ok"

    # Two failures -> OPEN
    with pytest.raises(RuntimeError):
        asyncio.run(cb.call(failing))
    assert cb.state == CircuitState.CLOSED

    with pytest.raises(RuntimeError):
        asyncio.run(cb.call(failing))
    assert cb.state == CircuitState.OPEN

    # recovery_timeout=0 -> transitions to HALF_OPEN then CLOSED on success
    res = asyncio.run(cb.call(succeeding))
    assert res == "ok"
    assert cb.state == CircuitState.CLOSED


def test_weather_fallback_to_mongodb_when_external_fails():
    client = TestClient(app)
    circuit_breaker.record_success()
    simulation_state["force_external_failure"] = False

    cached_snapshot = {
        "location_key": "padang-indonesia",
        "name": "Padang",
        "country": "Indonesia",
        "latitude": -0.9492,
        "longitude": 100.3543,
        "timezone": "Asia/Jakarta",
        "current": {
            "temperature": 29.0,
            "apparent_temperature": 31.0,
            "humidity": 78,
            "wind_speed": 12.0,
            "precipitation_probability": 40,
            "weather_code": 2,
            "condition": "Berawan sebagian",
            "icon": "partly-cloudy",
        },
        "forecast": [],
        "source": "open-meteo",
        "updated_at": "2026-12-25T07:00:00+00:00",
    }

    with patch("app.main.db.get_snapshot", return_value=cached_snapshot):
        resp = client.get("/weather/current?simulate_failure=true")

    assert resp.status_code == 200
    body = resp.json()
    assert body["is_stale"] is True
    assert body["name"] == "Padang"
    assert body["updated_at"] == "2026-12-25T07:00:00+00:00"
    assert "fallback_reason" in body
