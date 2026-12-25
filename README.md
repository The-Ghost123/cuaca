# WeatherWatch — Weather Monitoring & Subscription System (Group C)

Implementasi **Microservices Architecture** untuk studi kasus **Group C: Weather Monitoring & Subscription System** (UAS Microservices Architecture RPL-MSA01).

## Studi Kasus & Fitur Fungsional

1. **Landing Page Tanpa Login (FR1)**: Pengunjung langsung melihat informasi cuaca lokasi default (**Padang, Indonesia**) tanpa perlu autentikasi.
2. **Pencarian Lokasi (FR2)**: Pencarian kota/lokasi menggunakan Open-Meteo Geocoding API, menampilkan suhu, kelembapan, kecepatan angin, peluang hujan, kondisi cuaca, dan prakiraan cuaca 5 hari.
3. **Lokasi Favorit & Langganan Notifikasi (FR3)**: Pengguna terautentikasi (JWT) dapat menyimpan lokasi favorit serta mengaktifkan/menonaktifkan langganan notifikasi cuaca.
4. **Notifikasi Dalam Aplikasi / In-App (FR4)**: Setiap pembaruan cuaca pada lokasi yang di-subscribe memicu event asynchronous `weather.updated` melalui RabbitMQ yang menghasilkan notifikasi in-app untuk subscriber.
5. **Fallback Data Tersimpan (FR5)**: Jika Open-Meteo External API gagal atau Circuit Breaker dalam keadaan `OPEN`, sistem menampilkan snapshot cuaca terakhir dari MongoDB beserta waktu pembaruannya (`updated_at`).
6. **Manual Refresh (FR6)**: Pengguna dapat memicu pembaruan data cuaca secara manual untuk mengambil data terbaru dan mem-publish event `weather.updated`.

---

## Technology Stack & Alasan Pemilihan

| Komponen | Teknologi | Alasan Pemilihan |
|---|---|---|
| **Frontend** | React + TypeScript + Tailwind CSS (Nginx) | Komponen modular, type-safe, seluruh request `/api/*` di-proxy ke API Gateway. |
| **API Gateway** | Node.js + Express + `jsonwebtoken` | Single entry point, validasi JWT terpusat, injeksi `X-Request-ID` & `X-User-Id`, serta timeout/retry ke downstream. |
| **Weather Service** | Python + FastAPI + `httpx` | Sangat kuat untuk integrasi external API (Open-Meteo), async I/O, dan dokumentasi OpenAPI otomatis (`/docs`). |
| **Subscription Service** | Node.js + Express + `amqplib` | Ringan untuk operasi CRUD relasional (auth, favorites, subscriptions, notifications) dan event consumer RabbitMQ. |
| **Weather DB** | MongoDB | Fleksibel menyimpan dokumen JSON prakiraan cuaca harian dan snapshot cache per `location_key`. |
| **Subscription DB** | PostgreSQL | Menjaga integritas relasional (`users`, `favorites`, `subscriptions`, `notifications`) dengan foreign key & unique constraints. |
| **Message Broker** | RabbitMQ (Topic Exchange) | Mendukung publish/subscribe event `weather.updated` secara asynchronous dengan delivery guarantee. |

---

## System Architecture Diagram

```mermaid
flowchart LR
    User["Browser (Pengunjung / User)"] --> FE["Frontend (React + Nginx :3000)"]
    FE -->|"/api/* (Single Entry Point)"| GW["API Gateway (Node.js/Express :8000)"]

    GW -->|"REST + X-Request-ID"| WS["Weather Service (Python/FastAPI :8001)"]
    GW -->|"REST + JWT + X-User-Id"| SS["Subscription Service (Node.js/Express :8002)"]

    WS -->|"Timeout + Retry + Circuit Breaker"| OM["Open-Meteo External API"]
    WS -->|"Read/Write Snapshot"| MDB[("MongoDB :27017\n(weather_db)")]
    SS -->|"Read/Write Relational"| PG[("PostgreSQL :5432\n(subscription_db)")]

    WS -->|"Publish: weather.updated"| RMQ["RabbitMQ\n(weather.events)"]
    RMQ -->|"Consume: weather.updated"| SS
```

---

## Ketentuan Teknis yang Dipenuhi

- **2+ Independent Microservices, 2 Bahasa, 2 DBMS**: Python/FastAPI + MongoDB (`weather-service`) dan Node.js/Express + PostgreSQL (`subscription-service`), masing-masing mengelola databasenya sendiri.
- **Single Entry Point & JWT**: Seluruh akses frontend melalui `api-gateway` (`:8000`) dengan autentikasi & otorisasi berbasis JWT.
- **Synchronous & Asynchronous**: REST API untuk request-response dan RabbitMQ (`weather.updated`) untuk notifikasi in-app.
- **Resilience Patterns**:
  1. **Timeout**: HTTP timeout `5.0s` ke Open-Meteo API dan `10s` di API Gateway.
  2. **Retry (Exponential Backoff)**: Retry otomatis hingga 3x pada transient error di `weather-service` dan GET retry di `api-gateway`.
  3. **Circuit Breaker**: State `CLOSED` -> `OPEN` -> `HALF_OPEN` pada pemanggilan Open-Meteo API dengan fallback otomatis ke MongoDB.
- **Structured Logging**: Seluruh service mengeluarkan log JSON ke stdout dengan `timestamp`, `level`, `service`, `request_id` (`X-Request-ID`), `method`, `path`, `status_code`, dan `duration_ms`.

---

## Konfigurasi & Cara Menjalankan

1. Salin file environment contoh:
   ```bash
   cp .env.example .env
   ```
   *(Di PowerShell: `Copy-Item .env.example .env`)*

2. Jalankan seluruh layanan menggunakan Docker Compose:
   ```bash
   docker compose up --build -d
   ```

3. Akses aplikasi:
   - **Frontend**: `http://localhost:3001`
   - **API Gateway**: `http://localhost:8000/api/health`
   - **Weather Service Swagger Docs**: `http://localhost:8001/docs`
   - **RabbitMQ Management UI**: `http://localhost:15672` (`guest` / `guest`)

---

## Pengujian & Simulasi Kegagalan

- **Unit Test Weather Service**:
  ```bash
  docker compose exec weather-service pytest -v
  ```
- **End-to-End Test (melalui API Gateway)**:
  ```bash
  python tests/e2e_test.py
  ```
- Detail skenario pengujian dan simulasi kegagalan service terdokumentasi di [docs/TESTING.md](docs/TESTING.md) dan spesifikasi endpoint di [docs/API.md](docs/API.md).
