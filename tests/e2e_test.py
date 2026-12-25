"""
End-to-End Test & Failure Simulation Suite untuk WeatherWatch (Group C)
Menjalankan skenario pengujian lengkap melalui API Gateway (http://localhost:8000).
"""

import time
import uuid
import urllib.request
import urllib.error
import json

GATEWAY_URL = "http://localhost:8000"


def request(method: str, path: str, body: dict | None = None, token: str | None = None):
    url = f"{GATEWAY_URL}{path}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        return err.code, json.loads(err.read().decode("utf-8"))


def run_e2e():
    print("=== 1. Health Check API Gateway & Services ===")
    status, data = request("GET", "/api/health")
    assert status in (200, 207), f"Health check failed: {status} {data}"
    print(f"OK: Gateway status = {data['status']}")

    print("\n=== 2. FR1: Landing Page Weather (Tanpa Login) ===")
    status, weather = request("GET", "/api/weather/current")
    assert status == 200, f"Expected 200, got {status}: {weather}"
    assert weather["name"] == "Padang"
    print(f"OK: Default weather Padang = {weather['current']['temperature']}°C ({weather['current']['condition']})")

    print("\n=== 3. FR2: Pencarian Lokasi (Tanpa Login) ===")
    status, search = request("GET", "/api/weather/search?q=Jakarta")
    assert status == 200 and len(search["results"]) > 0
    jakarta = search["results"][0]
    print(f"OK: Found {jakarta['name']}, {jakarta['country']} ({jakarta['latitude']}, {jakarta['longitude']})")

    print("\n=== 4. Auth Guard (Protected Route Tanpa JWT Harus 401) ===")
    status, _ = request("GET", "/api/favorites")
    assert status == 401, f"Expected 401, got {status}"
    print("OK: Protected endpoint /api/favorites menolak akses tanpa JWT (401)")

    print("\n=== 5. Register & Login User ===")
    unique_email = f"uji.{uuid.uuid4().hex[:8]}@example.com"
    status, reg = request("POST", "/api/auth/register", {
        "name": "Mahasiswa Penguji",
        "email": unique_email,
        "password": "password123",
    })
    assert status == 201, f"Register failed: {status} {reg}"
    token = reg["token"]
    print(f"OK: Registered {unique_email}")

    print("\n=== 6. FR3: Simpan Lokasi Favorit & Subscribe Notifikasi ===")
    status, fav = request("POST", "/api/favorites", {
        "location_key": jakarta["location_key"],
        "name": jakarta["name"],
        "country": jakarta["country"],
        "latitude": jakarta["latitude"],
        "longitude": jakarta["longitude"],
    }, token=token)
    assert status == 201
    print(f"OK: Favorite added -> {fav['favorite']['name']}")

    status, sub = request("POST", "/api/subscriptions", {
        "location_key": jakarta["location_key"],
        "location_name": jakarta["name"],
        "country": jakarta["country"],
        "latitude": jakarta["latitude"],
        "longitude": jakarta["longitude"],
    }, token=token)
    assert status == 201
    print(f"OK: Subscribed -> {sub['subscription']['location_name']}")

    print("\n=== 7. FR6 & FR4: Manual Refresh -> Event weather.updated -> In-App Notification ===")
    status, refreshed = request("POST", "/api/weather/refresh", {
        "location_key": jakarta["location_key"],
        "name": jakarta["name"],
        "country": jakarta["country"],
        "latitude": jakarta["latitude"],
        "longitude": jakarta["longitude"],
    })
    assert status == 200
    assert refreshed.get("event_published") is True
    print("OK: Manual refresh berhasil & event weather.updated terkirim ke RabbitMQ")

    # Tunggu consumer memproses pesan RabbitMQ
    time.sleep(1.5)
    status, notif_res = request("GET", "/api/notifications", token=token)
    assert status == 200
    assert len(notif_res["notifications"]) >= 1, "Notifikasi in-app tidak muncul!"
    print(f"OK: Notifikasi in-app diterima ({notif_res['unread_count']} belum dibaca): {notif_res['notifications'][0]['title']}")

    print("\n=== 8. FR5 & Resilience: Simulasi Kegagalan External API & Circuit Breaker ===")
    request("POST", "/api/weather/resilience/simulate", {"force_external_failure": True})
    try:
        for i in range(3):
            status, fallback = request("GET", f"/api/weather/current?location_key={jakarta['location_key']}&name={jakarta['name']}&country={jakarta['country']}&lat={jakarta['latitude']}&lon={jakarta['longitude']}")
            assert status == 200
            assert fallback["is_stale"] is True
            print(f"  Attempt {i+1}: Fallback data tampil (is_stale=True, circuit={fallback.get('circuit_state')})")
    finally:
        request("POST", "/api/weather/resilience/simulate", {"force_external_failure": False})

    print("\nSEMUA PENGUJIAN E2E BERHASIL!")


if __name__ == "__main__":
    run_e2e()
