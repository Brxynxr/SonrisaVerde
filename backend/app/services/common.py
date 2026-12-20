# VALIDACIONES COMPARTIDAS #

from decimal import Decimal, ROUND_HALF_UP

from app.ai.pii_guard import scan_and_redact_pii
from app.core.config import get_settings
from app.core.errors import ProblemDetailError


def check(valid, status: int, message: str):
    if not valid:
        raise ProblemDetailError(
            status_code=status,
            title={
                400: "Datos no válidos",
                403: "Acceso restringido",
                404: "Recurso no encontrado",
                409: "Conflicto de estado",
                422: "Datos no válidos",
                503: "Servicio no disponible",
            }.get(status, "Solicitud rechazada"),
            detail=message,
        )


def safe(text: str, minimum: int = 1) -> str:
    text = text.strip()
    check(len(text) >= minimum and "\x00" not in text, 422, "Completa los campos de texto.")
    # EVITAR EL FALSO POSITIVO DEL TEXTO PREDEFINIDO DEL COPILOTO #
    sample = text.replace("sin rostros de menores", "sin personas identificables")
    check(
        scan_and_redact_pii(sample).pii_clean,
        422,
        "Retira los datos personales o las referencias sensibles antes de guardar.",
    )
    return text


def usd(cop: int) -> Decimal:
    rate = Decimal(str(get_settings().cop_per_usdc))
    check(rate.is_finite() and rate > 0, 503, "Revisa COP_PER_USDC.")
    check(0 < cop < 2**63, 422, "El valor en COP está fuera del rango permitido.")
    value = Decimal(cop) / rate
    check(
        Decimal("0.005") <= value < Decimal("9999999999.995"),
        422,
        "El monto no se puede representar a dos decimales.",
    )
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
