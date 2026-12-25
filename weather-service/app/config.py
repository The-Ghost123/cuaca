import os


class Settings:
    SERVICE_NAME: str = "weather-service"
    PORT: int = int(os.getenv("PORT", "8001"))
    MONGO_URI: str = os.getenv("MONGO_URI", "mongodb://weather-db:27017")
    MONGO_DB_NAME: str = os.getenv("MONGO_DB_NAME", "weather_db")
    RABBITMQ_URL: str = os.getenv("RABBITMQ_URL", "amqp://guest:guest@rabbitmq:5672/")
    RABBITMQ_EXCHANGE: str = os.getenv("RABBITMQ_EXCHANGE", "weather.events")
    OPEN_METEO_FORECAST_URL: str = os.getenv(
        "OPEN_METEO_FORECAST_URL", "https://api.open-meteo.com/v1/forecast"
    )
    OPEN_METEO_GEOCODING_URL: str = os.getenv(
        "OPEN_METEO_GEOCODING_URL", "https://geocoding-api.open-meteo.com/v1/search"
    )
    HTTP_TIMEOUT_SECONDS: float = float(os.getenv("HTTP_TIMEOUT_SECONDS", "5.0"))
    RETRY_MAX_ATTEMPTS: int = int(os.getenv("RETRY_MAX_ATTEMPTS", "3"))
    RETRY_BASE_DELAY: float = float(os.getenv("RETRY_BASE_DELAY", "0.4"))
    CB_FAILURE_THRESHOLD: int = int(os.getenv("CB_FAILURE_THRESHOLD", "3"))
    CB_RECOVERY_TIMEOUT: int = int(os.getenv("CB_RECOVERY_TIMEOUT", "30"))
    DEFAULT_CITY: str = os.getenv("DEFAULT_CITY", "Padang")


settings = Settings()
