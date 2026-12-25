import asyncio
import time
from enum import Enum
from typing import Awaitable, Callable, TypeVar

from app.logger import logger

T = TypeVar("T")


class CircuitState(str, Enum):
    CLOSED = "CLOSED"
    OPEN = "OPEN"
    HALF_OPEN = "HALF_OPEN"


class CircuitBreakerOpenError(Exception):
    """Raised when circuit breaker is open and blocking external calls."""


class CircuitBreaker:
    def __init__(self, name: str, failure_threshold: int = 3, recovery_timeout: int = 30) -> None:
        self.name = name
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.state = CircuitState.CLOSED
        self.failure_count = 0
        self.last_failure_time: float = 0.0

    def _check_state(self) -> None:
        if self.state == CircuitState.OPEN:
            elapsed = time.monotonic() - self.last_failure_time
            if elapsed >= self.recovery_timeout:
                self.state = CircuitState.HALF_OPEN
                logger.info(
                    f"Circuit breaker '{self.name}' transitioned to HALF_OPEN",
                    extra={"extra": {"circuit_state": self.state.value}},
                )
            else:
                raise CircuitBreakerOpenError(
                    f"Circuit breaker '{self.name}' is OPEN. Retry after {int(self.recovery_timeout - elapsed)}s."
                )

    def record_success(self) -> None:
        if self.state != CircuitState.CLOSED:
            logger.info(
                f"Circuit breaker '{self.name}' recovered -> CLOSED",
                extra={"extra": {"circuit_state": CircuitState.CLOSED.value}},
            )
        self.state = CircuitState.CLOSED
        self.failure_count = 0

    def record_failure(self, error: Exception) -> None:
        self.failure_count += 1
        self.last_failure_time = time.monotonic()
        if self.state == CircuitState.HALF_OPEN or self.failure_count >= self.failure_threshold:
            self.state = CircuitState.OPEN
            logger.warning(
                f"Circuit breaker '{self.name}' opened after {self.failure_count} failures",
                extra={"error": str(error), "extra": {"circuit_state": self.state.value}},
            )

    async def call(self, func: Callable[[], Awaitable[T]]) -> T:
        self._check_state()
        try:
            result = await func()
            self.record_success()
            return result
        except Exception as exc:
            self.record_failure(exc)
            raise

    def status(self) -> dict:
        return {
            "name": self.name,
            "state": self.state.value,
            "failure_count": self.failure_count,
            "failure_threshold": self.failure_threshold,
            "recovery_timeout_seconds": self.recovery_timeout,
        }


async def retry_async(
    func: Callable[[], Awaitable[T]],
    max_attempts: int = 3,
    base_delay: float = 0.4,
    request_id: str = "-",
    operation: str = "external_call",
) -> T:
    last_exc: Exception | None = None
    for attempt in range(1, max_attempts + 1):
        try:
            return await func()
        except Exception as exc:
            last_exc = exc
            if attempt < max_attempts:
                delay = base_delay * (2 ** (attempt - 1))
                logger.warning(
                    f"Retry {attempt}/{max_attempts} for {operation} after error: {exc}",
                    extra={"request_id": request_id, "extra": {"attempt": attempt, "delay_s": delay}},
                )
                await asyncio.sleep(delay)
    assert last_exc is not None
    raise last_exc
