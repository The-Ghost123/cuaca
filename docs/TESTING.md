# Dokumentasi Pengujian & Simulasi Kegagalan

## 1. Unit Testing (`weather-service`)
Menguji logika **Circuit Breaker** (`CLOSED` -> `OPEN` -> `HALF_OPEN` -> `CLOSED`) dan mekanisme **Fallback ke MongoDB** saat external API gagal.

Perintah:
```bash
docker compose exec weather-service pytest -v
```
Atau secara lokal di folder `weather-service`:
```bash
pytest -v
```

---

## 2. End-to-End Testing (`tests/e2e_test.py`)
Menguji alur lengkap melalui API Gateway (`http://localhost:8000`):
1. Health check API Gateway dan seluruh service.
2. Pengambilan cuaca default (`Padang`) tanpa autentikasi (FR1).
3. Pencarian lokasi (`Jakarta`) tanpa autentikasi (FR2).
4. Validasi JWT guard pada endpoint `/api/favorites` tanpa token -> `401 Unauthorized`.
5. Registrasi user baru & memperoleh JWT token.
6. Menambahkan lokasi favorit & berlangganan notifikasi (FR3).
7. Melakukan **Manual Refresh** (`POST /api/weather/refresh`) -> event `weather.updated` ter-publish ke RabbitMQ -> `subscription-service` membuat notifikasi in-app (FR4 & FR6).
8. Simulasi kegagalan external API -> verifikasi `is_stale: true` dan Circuit Breaker (FR5).

Perintah:
```bash
python tests/e2e_test.py
```

---

## 3. Skenario Simulasi Kegagalan Service (Live Demo)

### Skenario A: Kegagalan External API (Open-Meteo Down)
1. Pastikan lokasi (misal `Padang`) sudah pernah dimuat sehingga tersimpan di MongoDB.
2. Aktifkan simulasi kegagalan:
   ```bash
   curl -X POST http://localhost:8000/api/weather/resilience/simulate \
     -H "Content-Type: application/json" \
     -d '{"force_external_failure": true}'
   ```
3. Muat ulang halaman frontend (`http://localhost:3001`) atau panggil `GET http://localhost:8000/api/weather/current` sebanyak 3 kali.
4. **Hasil yang diamati**:
   - Setelah 3 kegagalan, Circuit Breaker berpindah ke state `OPEN`.
   - Aplikasi tetap menampilkan data cuaca terakhir dari MongoDB beserta banner peringatan dan waktu pembaruan terakhir (`is_stale: true`).
5. Pulihkan kembali:
   ```bash
   curl -X POST http://localhost:8000/api/weather/resilience/simulate \
     -H "Content-Type: application/json" \
     -d '{"force_external_failure": false}'
   ```

### Skenario B: Kegagalan Microservice (`subscription-service` Mati)
1. Matikan container `subscription-service`:
   ```bash
   docker compose stop subscription-service
   ```
2. Akses halaman cuaca di frontend (`http://localhost:3000`). **Hasil**: Cuaca landing page & pencarian lokasi tetap berjalan normal karena `weather-service` independen.
3. Akses endpoint favorit/notifikasi melalui API Gateway (`GET http://localhost:8000/api/favorites` dengan JWT). **Hasil**: API Gateway tidak crash dan mengembalikan `503 Service Unavailable` dengan pesan error terstruktur + `request_id`.
4. Nyalakan kembali:
   ```bash
   docker compose start subscription-service
   ```

### Skenario C: Pelacakan Structured Logging Antar-Service
```bash
docker compose logs -f api-gateway weather-service subscription-service
```
Setiap request memiliki `request_id` (`X-Request-ID`) yang sama di log `api-gateway`, `weather-service`, dan `subscription-service` dalam format JSON.
