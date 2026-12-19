import asyncio

from app.websocket.manager import MonitoringHub


def test_hub_broadcast_reaches_room_subscribers():
    async def run():
        hub = MonitoringHub()
        loop = asyncio.get_running_loop()
        hub.bind_loop(loop)
        q1 = await hub.connect("exam1")
        q2 = await hub.connect("exam1")
        q_other = await hub.connect("exam2")

        hub.broadcast("exam1", {"type": "suspicious_event", "n": 1})
        await asyncio.sleep(0.05)

        assert q1.get_nowait()["n"] == 1
        assert q2.get_nowait()["n"] == 1
        assert q_other.empty()

        await hub.disconnect("exam1", q1)
        hub.broadcast("exam1", {"type": "suspicious_event", "n": 2})
        await asyncio.sleep(0.05)
        assert q1.qsize() == 0
        assert q2.get_nowait()["n"] == 2

    asyncio.run(run())


def test_broadcast_without_bound_loop_is_safe():
    hub = MonitoringHub()
    hub.broadcast("exam1", {"type": "x"})  # must not raise
