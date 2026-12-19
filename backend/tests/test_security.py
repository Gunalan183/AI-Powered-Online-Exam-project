from app.core.security import (
    create_access_token,
    create_reset_token,
    decode_token,
    hash_password,
    verify_password,
)


def test_password_hash_roundtrip():
    hashed = hash_password("Str0ng!Pass")
    assert hashed != "Str0ng!Pass"
    assert verify_password("Str0ng!Pass", hashed)
    assert not verify_password("wrong", hashed)


def test_access_token_roundtrip():
    token = create_access_token("507f1f77bcf86cd799439011", "student")
    payload = decode_token(token)
    assert payload is not None
    assert payload["sub"] == "507f1f77bcf86cd799439011"
    assert payload["role"] == "student"
    assert payload["type"] == "access"


def test_tampered_token_rejected():
    token = create_access_token("507f1f77bcf86cd799439011", "student")
    tampered = token[:-2] + ("AA" if not token.endswith("AA") else "BB")
    assert decode_token(tampered) is None


def test_reset_token_has_reset_type():
    token = create_reset_token("507f1f77bcf86cd799439011")
    payload = decode_token(token)
    assert payload is not None
    assert payload["type"] == "password_reset"
