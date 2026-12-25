import json
from typing import Any
import pika

from app.config import settings
from app.logger import logger


class RabbitMQPublisher:
    def __init__(self) -> None:
        self._connection: pika.BlockingConnection | None = None
        self._channel: pika.channel.Channel | None = None

    def _ensure_channel(self) -> pika.channel.Channel:
        if self._connection is None or self._connection.is_closed:
            params = pika.URLParameters(settings.RABBITMQ_URL)
            params.socket_timeout = 3
            params.blocked_connection_timeout = 3
            self._connection = pika.BlockingConnection(params)
            self._channel = self._connection.channel()
            self._channel.exchange_declare(
                exchange=settings.RABBITMQ_EXCHANGE,
                exchange_type="topic",
                durable=True,
            )
        elif self._channel is None or self._channel.is_closed:
            self._channel = self._connection.channel()
            self._channel.exchange_declare(
                exchange=settings.RABBITMQ_EXCHANGE,
                exchange_type="topic",
                durable=True,
            )
        return self._channel

    def ping(self) -> bool:
        try:
            self._ensure_channel()
            return True
        except Exception:
            return False

    def publish_weather_updated(self, payload: dict[str, Any], request_id: str = "-") -> bool:
        try:
            channel = self._ensure_channel()
            body = json.dumps(payload, ensure_ascii=False)
            channel.basic_publish(
                exchange=settings.RABBITMQ_EXCHANGE,
                routing_key="weather.updated",
                body=body,
                properties=pika.BasicProperties(
                    content_type="application/json",
                    delivery_mode=2,
                ),
            )
            logger.info(
                f"Published event weather.updated for {payload.get('location_key')}",
                extra={"request_id": request_id, "event": "weather.updated"},
            )
            return True
        except Exception as exc:
            self._connection = None
            self._channel = None
            logger.error(
                "Failed to publish weather.updated event to RabbitMQ",
                extra={"request_id": request_id, "event": "weather.updated", "error": str(exc)},
            )
            return False


publisher = RabbitMQPublisher()
