"""In-memory pub/sub hub for live monitoring WebSocket rooms.

Rooms are keyed by exam id. Broadcasts are thread-safe: synchronous endpoint
handlers call ``broadcast`` from worker threads, which schedules the fan-out on
the event loop captured by the first WebSocket connection.
"""

import asyncio
from typing import Any


class MonitoringHub:
    def __init__(self) -> None:
        self._rooms: dict[str, set[asyncio.Queue]] = {}
        self._loop: asyncio.AbstractEventLoop | None = None

    def bind_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    async def connect(self, exam_id: str) -> asyncio.Queue:
        queue: asyncio.Queue = asyncio.Queue(maxsize=200)
        self._rooms.setdefault(exam_id, set()).add(queue)
        return queue

    async def disconnect(self, exam_id: str, queue: asyncio.Queue) -> None:
        room = self._rooms.get(exam_id)
        if room:
            room.discard(queue)
            if not room:
                self._rooms.pop(exam_id, None)

    def broadcast(self, exam_id: str, payload: dict[str, Any]) -> None:
        """Thread-safe broadcast; safe to call from sync endpoint handlers."""
        loop = self._loop
        if loop is None or loop.is_closed():
            return
        try:
            asyncio.run_coroutine_threadsafe(self._broadcast(exam_id, payload), loop)
        except RuntimeError:
            pass

    async def _broadcast(self, exam_id: str, payload: dict[str, Any]) -> None:
        for queue in list(self._rooms.get(exam_id, set())):
            try:
                queue.put_nowait(payload)
            except asyncio.QueueFull:
                pass


hub = MonitoringHub()
