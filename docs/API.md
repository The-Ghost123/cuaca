# API Documentation — WeatherWatch

Seluruh endpoint diakses melalui **API Gateway** (`http://localhost:8000`).  
Setiap response menyertakan header `X-Request-ID` untuk pelacakan structured logging antar-service.

---

## 1. Health Check

### `GET /api/health` (Public)
Mengecek status `api-gateway`, `weather-service` (MongoDB, RabbitMQ, Circuit Breaker), dan `subscription-service` (PostgreSQL, RabbitMQ).

---

## 2. Weather Endpoints (Public)

### `GET /api/weather/current`
Mengambil cuaca terkini dan prakiraan 5 hari. Jika tanpa parameter, mengembalikan cuaca **Padang, Indonesia**.
- **Query Params (opsional)**: `city`, `name`, `country`, `lat`, `lon`, `location_key`, `simulate_failure` (`true`/`false`)
- **Response `200 OK`**:
  ```json
  {
    "location_key": "padang-indonesia",
    "name": "Padang",
    "country": "Indonesia",
    "latitude": -0.9492,
    "longitude": 100.3543,
    "current": {
      "temperature": 29.0,
      "humidity": 78,
      "wind_speed": 12.0,
      "precipitation_probability": 40,
      "condition": "Berawan sebagian",
      "icon": "partly-cloudy"
    },
    "forecast": [...],
    "updated_at": "2026-12-25T07:00:00+00:00",
    "is_stale": false,
    "circuit_state": "CLOSED"
  }
  ```

### `GET /api/weather/search?q=<kota>`
Mencari daftar lokasi melalui Open-Meteo Geocoding API (fallback ke MongoDB jika external API gagal).

### `POST /api/weather/refresh`
Memicu pembaruan data cuaca manual, menyimpan ke MongoDB, dan mem-publish event `weather.updated` ke RabbitMQ.
- **Request Body**:
  ```json
  {
    "location_key": "padang-indonesia",
    "name": "Padang",
    "country": "Indonesia",
    "latitude": -0.9492,
    "longitude": 100.3543
  }
  ```

### `POST /api/weather/resilience/simulate`
Mengaktifkan/menonaktifkan simulasi kegagalan external API untuk pengujian Circuit Breaker & fallback.
- **Request Body**: `{ "force_external_failure": true }`

---

## 3. Auth Endpoints

### `POST /api/auth/register` (Public)
- **Body**: `{ "name": "...", "email": "...", "password": "..." }`
- **Response `201 Created`**: `{ "token": "<jwt>", "user": { "id": 1, "name": "...", "email": "..." } }`

### `POST /api/auth/login` (Public)
- **Body**: `{ "email": "...", "password": "..." }`
- **Response `200 OK`**: `{ "token": "<jwt>", "user": { ... } }`

### `GET /api/auth/me` (Protected — JWT)
Mengembalikan profil pengguna yang sedang login.

---

## 4. Favorites, Subscriptions & Notifications (Protected — JWT)
Wajib menyertakan header `Authorization: Bearer <token>`.

- `GET /api/favorites` — Daftar lokasi favorit user.
- `POST /api/favorites` — Tambah lokasi favorit (`location_key`, `name`, `country`, `latitude`, `longitude`).
- `DELETE /api/favorites/:locationKey` — Hapus lokasi favorit.
- `GET /api/subscriptions` — Daftar langganan notifikasi user.
- `POST /api/subscriptions` — Berlangganan notifikasi (`location_key`, `location_name`, `country`, `latitude`, `longitude`).
- `PATCH /api/subscriptions/:locationKey` — Aktif/nonaktifkan langganan (`{ "is_active": false }`).
- `DELETE /api/subscriptions/:locationKey` — Hapus langganan.
- `GET /api/notifications` — Daftar notifikasi in-app beserta `unread_count`.
- `PATCH /api/notifications/:id/read` — Tandai satu notifikasi sudah dibaca.
- `PATCH /api/notifications/read-all` — Tandai semua notifikasi sudah dibaca.
