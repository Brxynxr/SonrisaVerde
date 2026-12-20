"""Guardrail determinista Anti-PII (Ley 1581 / menores) y hashing SHA-256 real.

Regla de oro del reto: NINGÚN dato personal (PII) ni de donantes, ni de
beneficiarios, y mucho menos de menores, puede ir a la blockchain ni exponerse
en vistas públicas.
"""

from __future__ import annotations

import hashlib
import json
import re
from typing import Any

from pydantic import BaseModel, Field


class PiiScanResult(BaseModel):
    pii_clean: bool
    warnings: list[str] = Field(default_factory=list)
    redacted_text: str


_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_PHONE_CO_RE = re.compile(r"(?:\+?57[\s.-]?)?\b3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}\b")
_ID_LABELED_RE = re.compile(
    r"\b(?:c\.?\s*c\.?|c[eé]dula|t\.?\s*i\.?|tarjeta\s+de\s+identidad|documento|dni)"
    r"[\s:#.-]*\d{6,12}\b",
    re.IGNORECASE,
)
_ADDRESS_RE = re.compile(
    r"\b(?:cra\.?|carrera|cll\.?|calle|diag\.?|diagonal|transv\.?|transversal|av\.?|avenida)"
    r"\s+\d+[A-Za-z]?\s*(?:#|no\.?|n[úu]mero)?\s*\d+[A-Za-z]?\s*-\s*\d+\b",
    re.IGNORECASE,
)
# Detecta menciones de menores acompañadas de nombres propios capitalizados (ej. "niño Juan Pérez")
_MINOR_NAMED_RE = re.compile(
    r"\b(?:niñ[oa]s?|menor(?:es)?|hijo|hija|estudiante)\s+"
    r"(?:llamad[oa]\s+)?([A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,})?)"
)
# Detecta referencia explícita a fotos con rostros de menores (ignora frases preventivas como "sin rostros de menores")
_MINOR_PHOTO_RE = re.compile(
    r"(?<!\bsin\s)\b(?:foto|fotograf[ií]a|rostro|cara)s?\s+(?:de|con)\s+(?:los\s+|las\s+)?(?:niñ[oa]s?|menores)\b",
    re.IGNORECASE,
)


def scan_and_redact_pii(text: str) -> PiiScanResult:
    """Escanea texto en busca de PII o datos de menores y devuelve versión redactada."""
    if not text:
        return PiiScanResult(pii_clean=True, warnings=[], redacted_text="")

    redacted = text
    warnings: list[str] = []

    if _EMAIL_RE.search(redacted):
        warnings.append("Se detectó un correo electrónico personal y fue enmascarado (Ley 1581).")
        redacted = _EMAIL_RE.sub("[EMAIL-REDACTED]", redacted)

    if _ID_LABELED_RE.search(redacted):
        warnings.append("Se detectó un número de documento/cédula o tarjeta de identidad y fue enmascarado.")
        redacted = _ID_LABELED_RE.sub("[ID-REDACTED]", redacted)

    if _PHONE_CO_RE.search(redacted):
        warnings.append("Se detectó un número telefónico personal y fue enmascarado.")
        redacted = _PHONE_CO_RE.sub("[PHONE-REDACTED]", redacted)

    if _ADDRESS_RE.search(redacted):
        warnings.append("Se detectó una dirección exacta y fue enmascarada.")
        redacted = _ADDRESS_RE.sub("[ADDRESS-REDACTED]", redacted)

    if _MINOR_NAMED_RE.search(redacted):
        warnings.append(
            "Alerta crítica de menores: se detectó posible nombre propio junto a un menor y fue redactado."
        )
        redacted = _MINOR_NAMED_RE.sub("menor [MENOR-REDACTED]", redacted)

    if _MINOR_PHOTO_RE.search(redacted):
        warnings.append(
            "Alerta crítica de menores: no se permite subir fotos identificables de niños ni rostros de menores."
        )

    return PiiScanResult(
        pii_clean=len(warnings) == 0,
        warnings=warnings,
        redacted_text=redacted,
    )


def compute_sha256(data: bytes | str) -> str:
    """Calcula huella criptográfica SHA-256 real (64 caracteres hexadecimales)."""
    raw = data.encode("utf-8") if isinstance(data, str) else data
    return hashlib.sha256(raw).hexdigest()


def assert_onchain_safe(payload: dict[str, Any]) -> PiiScanResult:
    """Valida que un payload destinado a Stellar Testnet esté 100 % libre de PII."""
    serialized = json.dumps(payload, ensure_ascii=False, sort_keys=True)
    return scan_and_redact_pii(serialized)
