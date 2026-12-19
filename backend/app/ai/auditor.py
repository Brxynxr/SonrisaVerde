"""Auditor IA de Evidencias por Hito (Human-in-the-Loop + Anti-PII + RAG DIAN).

Asiste a la Fundación Reciclando Sonrisas revisando si la evidencia cargada por
la organización coincide en monto y concepto con el hito, si cumple las reglas
de soportes contables y si está libre de datos personales / menores (Ley 1581).

REGLA INNEGOCIABLE: El Auditor IA NUNCA libera fondos automáticamente
(`can_auto_release=False`, `requires_foundation_approval=True`).
"""

from __future__ import annotations

import json
import os
from typing import Literal

import httpx
from pydantic import BaseModel, Field

from .pii_guard import compute_sha256, scan_and_redact_pii
from .rag import RagCitation, RegulationDocument, retrieve_relevant_chunks

GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
MAX_AMOUNT_TOLERANCE_PCT = 0.05  # 5 % máximo según manual contable RENOVA


class EvidenceAuditRequest(BaseModel):
    milestone_title: str = Field(..., min_length=3, max_length=180)
    milestone_deliverable: str = Field(..., min_length=5, max_length=600)
    milestone_amount_cop: int = Field(..., gt=0)
    reported_amount_cop: int = Field(..., gt=0)
    evidence_description: str = Field(..., min_length=10, max_length=2000)
    file_name: str = Field(..., min_length=3, max_length=200)
    file_sha256: str | None = None


class EvidenceAuditResponse(BaseModel):
    recommendation: Literal["approve", "request_changes", "review"]
    pii_clean: bool
    pii_warnings: list[str]
    amount_matches: bool
    amount_difference_cop: int
    file_sha256: str
    audit_notes: str
    applied_rules: list[RagCitation]
    provider_used: Literal["groq", "fallback"]
    can_auto_release: bool = False
    requires_foundation_approval: bool = True


def _call_groq_auditor(
    redacted_desc: str,
    request: EvidenceAuditRequest,
    rules: list[RagCitation],
    baseline_rec: str,
    api_key: str,
    model: str,
) -> dict:
    rules_text = "\n".join(f"- {r.title}: {r.excerpt}" for r in rules)
    system_prompt = (
        "Eres el Auditor IA de Evidencias de la Fundación Reciclando Sonrisas (programa RENOVA). "
        "Evalúa la evidencia de un hito contra las reglas contables DIAN y Ley 1581. "
        "Responde EXCLUSIVAMENTE en JSON con las claves: "
        '{"recommendation": "approve" | "request_changes" | "review", "audit_notes": "string breve y claro en español"}.'
    )
    user_prompt = (
        f"Hito esperado: {request.milestone_title}\n"
        f"Entregable esperado: {request.milestone_deliverable}\n"
        f"Monto del hito (COP): {request.milestone_amount_cop}\n"
        f"Monto reportado en evidencia (COP): {request.reported_amount_cop}\n"
        f"Archivo: {request.file_name}\n"
        f"Descripción de la evidencia (redactada): {redacted_desc}\n"
        f"Chequeo determinista previo: {baseline_rec}\n"
        f"Reglas aplicables:\n{rules_text}"
    )

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "temperature": 0.1,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }
    with httpx.Client(timeout=10.0) as client:
        response = client.post(GROQ_CHAT_URL, headers=headers, json=payload)
        response.raise_for_status()
        return json.loads(response.json()["choices"][0]["message"]["content"])


def audit_evidence(
    request: EvidenceAuditRequest,
    *,
    extra_documents: list[RegulationDocument] | None = None,
    use_external_llm: bool = True,
) -> EvidenceAuditResponse:
    """Evalúa una evidencia por hito aplicando reglas deterministas + RAG + Groq opcional."""
    desc_scan = scan_and_redact_pii(request.evidence_description)
    file_scan = scan_and_redact_pii(request.file_name)
    pii_warnings = list(dict.fromkeys(desc_scan.warnings + file_scan.warnings))
    pii_clean = len(pii_warnings) == 0

    diff_cop = request.reported_amount_cop - request.milestone_amount_cop
    tolerance = max(1, int(request.milestone_amount_cop * MAX_AMOUNT_TOLERANCE_PCT))
    amount_matches = abs(diff_cop) <= tolerance

    has_invoice_cue = any(
        kw in request.evidence_description.lower() or kw in request.file_name.lower()
        for kw in ("factura", "soporte", "recibo", "comprobante", "acta", "fe-", "nit", "pdf")
    )

    sha256_hex = request.file_sha256 or compute_sha256(
        f"{request.file_name}|{request.reported_amount_cop}|{desc_scan.redacted_text}"
    )

    # Recuperar reglas relevantes del RAG normativo (soportes DIAN + Ley 1581)
    applied_rules = retrieve_relevant_chunks(
        f"factura soporte contable hito menores ley 1581 {request.milestone_title}",
        extra_documents=extra_documents,
        top_k=2,
    )

    # Reglas duras deterministas (el LLM jamás puede sobrescribir un bloqueo PII o descuadre)
    hard_block_reasons: list[str] = []
    if not pii_clean:
        hard_block_reasons.append(
            "Se detectaron datos personales o referencias sensibles a menores (Ley 1581); corregir antes de aprobar."
        )
    if not amount_matches:
        hard_block_reasons.append(
            f"El monto reportado (${request.reported_amount_cop:,} COP) difiere en "
            f"${abs(diff_cop):,} COP frente al hito aprobado (${request.milestone_amount_cop:,} COP)."
        )

    if hard_block_reasons:
        baseline_rec: Literal["approve", "request_changes", "review"] = "request_changes"
        fallback_notes = " ".join(hard_block_reasons)
    elif not has_invoice_cue:
        baseline_rec = "review"
        fallback_notes = (
            "Monto y filtro Anti-PII correctos, pero no se menciona factura electrónica ni documento soporte DIAN. "
            "Se recomienda revisión manual de la Fundación."
        )
    else:
        baseline_rec = "approve"
        fallback_notes = (
            f"Monto (${request.reported_amount_cop:,} COP) coherente con el hito, soporte contable referenciado "
            "y filtro Anti-PII limpio. Listo para validación y firma humana de Reciclando Sonrisas."
        )

    api_key = os.getenv("GROQ_API_KEY", "").strip()
    model = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b").strip()
    provider_setting = os.getenv("AI_PROVIDER", "groq").strip().lower()

    if use_external_llm and provider_setting != "fallback" and api_key:
        try:
            raw = _call_groq_auditor(
                desc_scan.redacted_text,
                request,
                applied_rules,
                baseline_rec,
                api_key,
                model,
            )
            llm_rec = raw.get("recommendation", baseline_rec)
            if llm_rec not in ("approve", "request_changes", "review"):
                llm_rec = baseline_rec
            # Defensa en profundidad: si hay bloqueo duro determinista, siempre prevalece request_changes
            final_rec: Literal["approve", "request_changes", "review"] = (
                "request_changes" if hard_block_reasons else llm_rec
            )
            llm_notes = scan_and_redact_pii(str(raw.get("audit_notes", fallback_notes)).strip()).redacted_text
            return EvidenceAuditResponse(
                recommendation=final_rec,
                pii_clean=pii_clean,
                pii_warnings=pii_warnings,
                amount_matches=amount_matches,
                amount_difference_cop=diff_cop,
                file_sha256=sha256_hex,
                audit_notes=llm_notes or fallback_notes,
                applied_rules=applied_rules,
                provider_used="groq",
                can_auto_release=False,
                requires_foundation_approval=True,
            )
        except Exception:
            pass

    return EvidenceAuditResponse(
        recommendation=baseline_rec,
        pii_clean=pii_clean,
        pii_warnings=pii_warnings,
        amount_matches=amount_matches,
        amount_difference_cop=diff_cop,
        file_sha256=sha256_hex,
        audit_notes=fallback_notes,
        applied_rules=applied_rules,
        provider_used="fallback",
        can_auto_release=False,
        requires_foundation_approval=True,
    )
