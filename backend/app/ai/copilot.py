"""Copiloto IA Seguro de Formulación de Campañas (Groq + Fallback determinista).

Convierte una necesidad comunitaria en lenguaje natural en un borrador estructurado
de campaña con hitos balanceados que suman exactamente la meta en COP.
Nunca publica automáticamente (requires_human_confirmation=True) y aplica
guardrail Anti-PII tanto en la entrada como en la salida.
"""

from __future__ import annotations

import json
import os
from typing import Literal

import httpx
from pydantic import BaseModel, Field, field_validator

from .pii_guard import scan_and_redact_pii

ALLOWED_THEMATIC_LINES = (
    "Economía Circular",
    "Conservación",
    "Turismo Sostenible",
    "Desarrollo Territorial",
)

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"


class CampaignDraftRequest(BaseModel):
    need_description: str = Field(..., min_length=15, max_length=2000)
    goal_cop: int = Field(..., ge=100_000, le=500_000_000)
    thematic_line: str | None = None
    municipality: str = Field(default="Atlántico", max_length=100)
    milestones_count: int = Field(default=3, ge=2, le=5)

    @field_validator("need_description")
    @classmethod
    def strip_need(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 15:
            raise ValueError("Describe la necesidad comunitaria con al menos 15 caracteres.")
        return cleaned


class MilestoneDraft(BaseModel):
    order_index: int = Field(..., ge=1)
    title: str = Field(..., min_length=5, max_length=160)
    deliverable: str = Field(..., min_length=10, max_length=500)
    amount_cop: int = Field(..., gt=0)
    amount_usdc: float = Field(..., gt=0)


class CampaignDraftResponse(BaseModel):
    title: str
    description: str
    thematic_line: str
    suggested_ods: list[str]
    goal_cop: int
    goal_usdc: float
    milestones: list[MilestoneDraft]
    pii_clean: bool
    pii_warnings: list[str]
    provider_used: Literal["groq", "fallback"]
    requires_human_confirmation: bool = True


def _cop_to_usdc(amount_cop: int, rate: float) -> float:
    return round(amount_cop / rate, 2)


def _infer_thematic_line(text: str, explicit: str | None) -> str:
    if explicit in ALLOWED_THEMATIC_LINES:
        return explicit
    lower = text.lower()
    if any(k in lower for k in ("manglar", "árbol", "arbol", "vivero", "biodiversidad", "bosque")):
        return "Conservación"
    if any(k in lower for k in ("turismo", "artesan", "totumo", "ruta", "patrimonio")):
        return "Turismo Sostenible"
    if any(k in lower for k in ("residuo", "recicl", "tambor", "plástico", "plastico", "compost")):
        return "Economía Circular"
    return "Desarrollo Territorial"


def _reconcile_milestone_amounts(raw_amounts: list[int], goal_cop: int) -> list[int]:
    """Garantiza determinísticamente que todos los hitos sean > 0 y sumen exactamente goal_cop."""
    count = len(raw_amounts)
    safe = [max(1, int(a)) for a in raw_amounts]
    total = sum(safe)
    if total == goal_cop:
        return safe

    scaled = [max(1, int(round((a / total) * goal_cop))) for a in safe]
    diff = goal_cop - sum(scaled)
    scaled[0] = max(1, scaled[0] + diff)

    # Si tras ajustar el primero aún queda residuo por redondeo extremo, se corrige en el último
    final_diff = goal_cop - sum(scaled)
    if final_diff != 0:
        scaled[-1] = max(1, scaled[-1] + final_diff)
    return scaled


def _build_fallback_draft(
    redacted_need: str,
    request: CampaignDraftRequest,
    cop_per_usdc: float,
    pii_warnings: list[str],
) -> CampaignDraftResponse:
    thematic_line = _infer_thematic_line(redacted_need, request.thematic_line)
    ods_map = {
        "Economía Circular": ["ODS 4", "ODS 11", "ODS 12", "ODS 17"],
        "Conservación": ["ODS 11", "ODS 13", "ODS 17"],
        "Turismo Sostenible": ["ODS 4", "ODS 12", "ODS 17"],
        "Desarrollo Territorial": ["ODS 4", "ODS 11", "ODS 17"],
    }

    weights_by_count = {
        2: [0.60, 0.40],
        3: [0.50, 0.25, 0.25],
        4: [0.40, 0.25, 0.20, 0.15],
        5: [0.30, 0.20, 0.20, 0.15, 0.15],
    }
    weights = weights_by_count[request.milestones_count]
    raw_amounts = [int(round(request.goal_cop * w)) for w in weights]
    exact_amounts = _reconcile_milestone_amounts(raw_amounts, request.goal_cop)

    templates = [
        (
            "Hito 1: Adquisición de insumos y dotación principal",
            "Factura electrónica o documento soporte DIAN de los insumos principales y registro fotográfico de los bienes sin rostros de menores.",
        ),
        (
            "Hito 2: Equipamiento complementario y adecuación operativa",
            "Comprobantes contables del equipamiento complementario y lista de verificación firmada por el equipo adulto responsable.",
        ),
        (
            "Hito 3: Ejecución de jornada comunitaria y cierre de impacto",
            "Acta de jornada comunitaria con indicadores ambientales (residuos recuperados o participantes totales sin datos personales).",
        ),
        (
            "Hito 4: Seguimiento territorial y reporte financiero",
            "Consolidado del tablero financiero RENOVA y balance final de ejecución presupuestal.",
        ),
        (
            "Hito 5: Sostenibilidad y réplica comunitaria",
            "Guía de continuidad comunitaria y evidencia de cierre entregada a Reciclando Sonrisas.",
        ),
    ]

    milestones = [
        MilestoneDraft(
            order_index=idx + 1,
            title=templates[idx][0],
            deliverable=templates[idx][1],
            amount_cop=amount,
            amount_usdc=_cop_to_usdc(amount, cop_per_usdc),
        )
        for idx, amount in enumerate(exact_amounts)
    ]

    short_summary = redacted_need[:95].rstrip(" .")
    title = f"Iniciativa {thematic_line}: {short_summary}"[:160]
    description = (
        f"Proyecto comunitario en {request.municipality} orientado a {thematic_line.lower()}. "
        f"Necesidad formulada: {redacted_need} "
        "Todos los fondos se administran mediante escrow por hitos en Stellar Testnet bajo validación de Reciclando Sonrisas."
    )

    return CampaignDraftResponse(
        title=title,
        description=description,
        thematic_line=thematic_line,
        suggested_ods=ods_map[thematic_line],
        goal_cop=request.goal_cop,
        goal_usdc=_cop_to_usdc(request.goal_cop, cop_per_usdc),
        milestones=milestones,
        pii_clean=len(pii_warnings) == 0,
        pii_warnings=pii_warnings,
        provider_used="fallback",
        requires_human_confirmation=True,
    )


def _call_groq_copilot(
    redacted_need: str,
    request: CampaignDraftRequest,
    api_key: str,
    model: str,
) -> dict:
    system_prompt = (
        "Eres el Copiloto de Formulación de Proyectos del programa RENOVA de la Fundación "
        "Reciclando Sonrisas (Atlántico, Colombia). Convierte la necesidad de una organización "
        "comunitaria en un borrador estructurado para escrow por hitos en Stellar.\n"
        "REGLAS ESTRICTAS:\n"
        "1. Responde EXCLUSIVAMENTE con un objeto JSON válido.\n"
        "2. CERO datos personales (nombres, cédulas, teléfonos, correos, direcciones o nombres de menores).\n"
        "3. thematic_line debe ser una de: 'Economía Circular', 'Conservación', 'Turismo Sostenible', 'Desarrollo Territorial'.\n"
        "4. Crea exactamente el número de hitos solicitado cuya suma en amount_cop sea igual a goal_cop.\n"
        "5. Cada deliverable debe mencionar factura electrónica/soporte DIAN o evidencia verificable sin rostros de menores.\n"
        "Formato JSON exacto:\n"
        "{\n"
        '  "title": "string",\n'
        '  "description": "string",\n'
        '  "thematic_line": "string",\n'
        '  "suggested_ods": ["ODS 11", "ODS 12"],\n'
        '  "milestones": [\n'
        '    {"title": "string", "deliverable": "string", "amount_cop": 500000}\n'
        "  ]\n"
        "}"
    )

    user_prompt = (
        f"Municipio: {request.municipality}\n"
        f"Línea temática sugerida: {request.thematic_line or 'inferir'}\n"
        f"Meta total (COP): {request.goal_cop}\n"
        f"Número exacto de hitos: {request.milestones_count}\n"
        f"Necesidad comunitaria: {redacted_need}"
    )

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "temperature": 0.2,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }

    with httpx.Client(timeout=10.0) as client:
        response = client.post(GROQ_CHAT_URL, headers=headers, json=payload)
        response.raise_for_status()
        data = response.json()
        content = data["choices"][0]["message"]["content"]
        return json.loads(content)


def formulate_campaign(
    request: CampaignDraftRequest,
    *,
    use_external_llm: bool = True,
) -> CampaignDraftResponse:
    """Genera un borrador de campaña validado y libre de PII (Groq con fallback local)."""
    cop_per_usdc = float(os.getenv("COP_PER_USDC", "4000"))

    # 1. Guardrail Anti-PII ANTES de enviar texto a cualquier modelo externo
    input_scan = scan_and_redact_pii(request.need_description)
    warnings = list(input_scan.warnings)
    redacted_need = input_scan.redacted_text

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip()
    provider_setting = os.getenv("AI_PROVIDER", "groq").strip().lower()

    if not use_external_llm or provider_setting == "fallback" or not api_key:
        return _build_fallback_draft(redacted_need, request, cop_per_usdc, warnings)

    try:
        raw = _call_groq_copilot(redacted_need, request, api_key, model)
        raw_milestones = raw.get("milestones", [])
        if not isinstance(raw_milestones, list) or len(raw_milestones) != request.milestones_count:
            raise ValueError("Cantidad de hitos devuelta por LLM no coincide.")

        raw_amounts = [int(m.get("amount_cop", 0)) for m in raw_milestones]
        exact_amounts = _reconcile_milestone_amounts(raw_amounts, request.goal_cop)

        # 2. Guardrail Anti-PII también sobre la salida del LLM (defensa en profundidad)
        title_scan = scan_and_redact_pii(str(raw.get("title", "")).strip())
        desc_scan = scan_and_redact_pii(str(raw.get("description", "")).strip())
        warnings.extend(title_scan.warnings)
        warnings.extend(desc_scan.warnings)

        milestones: list[MilestoneDraft] = []
        for idx, (m_raw, exact_cop) in enumerate(zip(raw_milestones, exact_amounts)):
            m_title_scan = scan_and_redact_pii(str(m_raw.get("title", f"Hito {idx + 1}")).strip())
            m_deliv_scan = scan_and_redact_pii(str(m_raw.get("deliverable", "")).strip())
            warnings.extend(m_title_scan.warnings)
            warnings.extend(m_deliv_scan.warnings)

            milestones.append(
                MilestoneDraft(
                    order_index=idx + 1,
                    title=m_title_scan.redacted_text[:160],
                    deliverable=m_deliv_scan.redacted_text[:500],
                    amount_cop=exact_cop,
                    amount_usdc=_cop_to_usdc(exact_cop, cop_per_usdc),
                )
            )

        thematic_line = _infer_thematic_line(
            redacted_need,
            raw.get("thematic_line") or request.thematic_line,
        )
        ods_raw = raw.get("suggested_ods", ["ODS 11", "ODS 12", "ODS 17"])
        suggested_ods = [str(x) for x in ods_raw if isinstance(x, str)][:5] or ["ODS 11", "ODS 17"]

        # Deduplicar warnings manteniendo orden
        unique_warnings = list(dict.fromkeys(warnings))

        return CampaignDraftResponse(
            title=title_scan.redacted_text[:180],
            description=desc_scan.redacted_text,
            thematic_line=thematic_line,
            suggested_ods=suggested_ods,
            goal_cop=request.goal_cop,
            goal_usdc=_cop_to_usdc(request.goal_cop, cop_per_usdc),
            milestones=milestones,
            pii_clean=len(unique_warnings) == 0,
            pii_warnings=unique_warnings,
            provider_used="groq",
            requires_human_confirmation=True,
        )
    except Exception:
        return _build_fallback_draft(redacted_need, request, cop_per_usdc, warnings)
