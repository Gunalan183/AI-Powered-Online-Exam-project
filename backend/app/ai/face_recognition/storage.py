"""Encrypted-at-rest storage for facial embeddings.

Embeddings are serialized to float32 bytes, then encrypted with Fernet
(key derived from SECRET_KEY). Raw biometric vectors never touch the DB.
"""

import base64
import hashlib
import io

import numpy as np
from cryptography.fernet import Fernet

from app.core.config import get_settings


def _fernet() -> Fernet:
    key = hashlib.sha256(get_settings().SECRET_KEY.encode()).digest()
    return Fernet(base64.urlsafe_b64encode(key))


def encrypt_embeddings(embeddings: list[np.ndarray]) -> bytes:
    buf = io.BytesIO()
    np.save(buf, np.stack(embeddings).astype(np.float32), allow_pickle=False)
    return _fernet().encrypt(buf.getvalue())


def decrypt_embeddings(blob: bytes) -> list[np.ndarray]:
    raw = _fernet().decrypt(blob)
    arr = np.load(io.BytesIO(raw), allow_pickle=False)
    return [arr[i] for i in range(arr.shape[0])]
