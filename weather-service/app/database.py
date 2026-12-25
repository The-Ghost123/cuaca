from datetime import datetime, timezone
from typing import Any, Optional
from pymongo import MongoClient, ASCENDING
from pymongo.errors import PyMongoError

from app.config import settings
from app.logger import logger


class WeatherDatabase:
    def __init__(self) -> None:
        self._client: Optional[MongoClient] = None
        self._db = None
        self._collection = None

    def connect(self) -> None:
        if self._client is None:
            self._client = MongoClient(settings.MONGO_URI, serverSelectionTimeoutMS=3000)
            self._db = self._client[settings.MONGO_DB_NAME]
            self._collection = self._db["weather_snapshots"]
            try:
                self._collection.create_index([("location_key", ASCENDING)], unique=True)
                self._collection.create_index([("name_lower", ASCENDING)])
            except PyMongoError as exc:
                logger.error("Failed to create MongoDB indexes", extra={"error": str(exc)})

    def ping(self) -> bool:
        try:
            self.connect()
            self._client.admin.command("ping")
            return True
        except Exception:
            return False

    def save_snapshot(self, snapshot: dict[str, Any]) -> dict[str, Any]:
        self.connect()
        doc = {
            **snapshot,
            "name_lower": snapshot["name"].lower(),
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }
        self._collection.update_one(
            {"location_key": doc["location_key"]},
            {"$set": doc},
            upsert=True,
        )
        return doc

    def get_snapshot(self, location_key: str) -> Optional[dict[str, Any]]:
        self.connect()
        doc = self._collection.find_one({"location_key": location_key}, {"_id": 0})
        return doc

    def find_snapshot_by_name(self, query: str) -> Optional[dict[str, Any]]:
        self.connect()
        q = query.strip().lower()
        doc = self._collection.find_one(
            {"$or": [{"location_key": q}, {"name_lower": {"$regex": f"^{q}"}}]},
            {"_id": 0},
        )
        return doc

    def search_snapshots(self, query: str) -> list[dict[str, Any]]:
        self.connect()
        q = query.strip().lower()
        cursor = self._collection.find(
            {"name_lower": {"$regex": q}},
            {"_id": 0, "location_key": 1, "name": 1, "country": 1, "latitude": 1, "longitude": 1},
        ).limit(5)
        return list(cursor)


db = WeatherDatabase()
