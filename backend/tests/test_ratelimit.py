from app.core.ratelimit import RateLimiter


def test_rate_limiter_allows_up_to_limit():
    limiter = RateLimiter()
    assert limiter.allow("ip1", 3, 60)
    assert limiter.allow("ip1", 3, 60)
    assert limiter.allow("ip1", 3, 60)
    assert not limiter.allow("ip1", 3, 60)


def test_rate_limiter_keys_are_independent():
    limiter = RateLimiter()
    assert limiter.allow("ip1", 1, 60)
    assert not limiter.allow("ip1", 1, 60)
    assert limiter.allow("ip2", 1, 60)
