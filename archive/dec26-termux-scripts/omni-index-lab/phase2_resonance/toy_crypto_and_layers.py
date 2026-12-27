"""Separate comparison of encoding, weak toy encryption, authentication, and error correction."""
import hashlib
import hmac
from typing import Tuple


# 1. Weak toy ciphers (deliberately breakable for educational offline analysis)
def caesar_encrypt(data: bytes, shift: int) -> bytes:
    return bytes((b + shift) % 256 for b in data)


def caesar_decrypt(data: bytes, shift: int) -> bytes:
    return bytes((b - shift) % 256 for b in data)


def crack_caesar_by_known_prefix(ciphertext: bytes, known_prefix: bytes) -> Tuple[int, bytes]:
    for shift in range(256):
        cand = caesar_decrypt(ciphertext, shift)
        if cand.startswith(known_prefix):
            return shift, cand
    return -1, b""


def xor_repeating_key(data: bytes, key: bytes) -> bytes:
    return bytes(b ^ key[i % len(key)] for i, b in enumerate(data))


def recover_repeating_xor_key(plaintext_prefix: bytes, ciphertext: bytes, key_len: int) -> bytes:
    return bytes((ciphertext[i] ^ plaintext_prefix[i]) for i in range(key_len))


# 2. Authentication (HMAC-SHA256)
def auth_tag(data: bytes, secret: bytes) -> bytes:
    return hmac.new(secret, data, hashlib.sha256).digest()[:16]


def verify_tag(data: bytes, tag: bytes, secret: bytes) -> bool:
    return hmac.compare_digest(auth_tag(data, secret), tag)


# 3. Error Correction (Triple-repetition code for clear single-bit recovery demo)
def ecc_encode_rep3(data: bytes) -> bytes:
    out = bytearray()
    for b in data:
        out.extend([b, b, b])
    return bytes(out)


def ecc_decode_rep3(encoded: bytes) -> bytes:
    out = bytearray()
    for i in range(0, len(encoded) - 2, 3):
        a, b, c = encoded[i], encoded[i + 1], encoded[i + 2]
        # Bitwise majority vote
        byte_val = 0
        for bit in range(8):
            ones = ((a >> bit) & 1) + ((b >> bit) & 1) + ((c >> bit) & 1)
            if ones >= 2:
                byte_val |= (1 << bit)
        out.append(byte_val)
    return bytes(out)
