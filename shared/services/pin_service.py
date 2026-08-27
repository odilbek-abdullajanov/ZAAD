"""PIN generation and verification.

PIN — 4 digit numeric, bcrypt hash bilan saqlanadi.
Foydalanish:
- Bron tasdiqlanganda PIN generatsiya qilinadi va hash table_session.pin_hash da qoladi.
- Mijoz QR scan qilib PIN kiritganda verify_pin qaytaradi True/False.
"""
import secrets

import bcrypt


def generate_pin(length: int = 4) -> str:
    """4 raqamli random PIN (leading zero ham bo'lishi mumkin: '0042')."""
    return "".join(str(secrets.randbelow(10)) for _ in range(length))


def hash_pin(pin: str) -> str:
    return bcrypt.hashpw(pin.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_pin(plain: str, pin_hash: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), pin_hash.encode("utf-8"))
    except (ValueError, TypeError):
        return False
