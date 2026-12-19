"""Pruebas unitarias y de integración para HU-03 (RAG Normativo y Auditor IA)."""

from __future__ import annotations

import os
from pathlib import Path

from app.ai.auditor import EvidenceAuditRequest, audit_evidence
from app.ai.rag import (
    RagQueryRequest,
    RegulationDocument,
    load_base_documents,
    query_regulations,
)


def _load_groq_env() -> bool:
    env_file = Path(__file__).resolve().parents[2] / ".env"
    if not os.getenv("GROQ_API_KEY") and env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith("GROQ_"):
                k, v = line.split("=", 1)
                os.environ[k] = v.strip()
    return bool(os.getenv("GROQ_API_KEY"))


def test_rag_loads_all_five_base_regulations() -> None:
    docs = load_base_documents()
    slugs = {d.slug for d in docs}
    assert len(docs) == 5
    assert "dian-donaciones-esal" in slugs
    assert "habeas-data-menores-ley-1581" in slugs
    assert "soportes-contables-hitos" in slugs


def test_rag_query_cites_habeas_data_for_minors_question() -> None:
    req = RagQueryRequest(
        question="¿Puedo subir fotos de los niños con sus nombres en la evidencia del hito?",
        role="organization",
        top_k=2,
    )
    resp = query_regulations(req, use_external_llm=False)
    assert resp.provider_used == "fallback"
    assert len(resp.citations) >= 1
    assert resp.citations[0].slug == "habeas-data-menores-ley-1581"
    assert "no reemplaza concepto jurídico" in resp.disclaimer


def test_rag_supports_dynamic_foundation_documents() -> None:
    extra = RegulationDocument(
        slug="circular-atlantico-2026",
        title="Circular Gobernación del Atlántico sobre Viveros Comunitarios",
        category="Gobernación",
        source_label="Circular 014 de 2026 — Gobernación del Atlántico",
        content=(
            "Los viveros comunitarios de mangle rojo financiados mediante alianzas "
            "deben reportar el número total de plántulas sembradas y georreferenciación del lote."
        ),
    )
    req = RagQueryRequest(
        question="¿Qué exige la circular de la Gobernación para viveros de mangle?",
        role="foundation",
        top_k=2,
    )
    resp = query_regulations(req, extra_documents=[extra], use_external_llm=False)
    assert any(c.slug == "circular-atlantico-2026" for c in resp.citations)


def test_auditor_approves_clean_matching_invoice_human_in_the_loop() -> None:
    req = EvidenceAuditRequest(
        milestone_title="Hito 2: Compra de equipo de sonido portátil",
        milestone_deliverable="Factura de cabina activa recargable con micrófono inalámbrico.",
        milestone_amount_cop=250_000,
        reported_amount_cop=250_000,
        evidence_description="Factura electrónica FE-9034 por cabina portátil recargable de 12 pulgadas.",
        file_name="factura_fe9034_sonido.pdf",
    )
    res = audit_evidence(req, use_external_llm=False)
    assert res.recommendation == "approve"
    assert res.pii_clean is True
    assert res.amount_matches is True
    assert res.can_auto_release is False
    assert res.requires_foundation_approval is True
    assert len(res.file_sha256) == 64
    assert len(res.applied_rules) >= 1


def test_auditor_blocks_pii_and_amount_mismatch() -> None:
    req = EvidenceAuditRequest(
        milestone_title="Hito 1: Compra de tambores ecológicos",
        milestone_deliverable="Factura electrónica de 6 tambores sin rostros de menores.",
        milestone_amount_cop=500_000,
        reported_amount_cop=350_000,
        evidence_description=(
            "Factura del niño Carlos Gómez con fotos de los niños y tel 3157189059."
        ),
        file_name="soporte_hito1.pdf",
    )
    res = audit_evidence(req, use_external_llm=False)
    assert res.recommendation == "request_changes"
    assert res.pii_clean is False
    assert res.amount_matches is False
    assert res.can_auto_release is False
    assert len(res.pii_warnings) >= 2


def test_rag_and_auditor_live_groq_if_key_present() -> None:
    if not _load_groq_env():
        return

    rag_resp = query_regulations(
        RagQueryRequest(
            question="¿Qué datos debe incluir el Certificado de Donación ante la DIAN?",
            role="foundation",
            top_k=2,
        ),
        use_external_llm=True,
    )
    assert rag_resp.provider_used == "groq"
    assert len(rag_resp.answer) > 30
    assert any(c.slug == "dian-donaciones-esal" for c in rag_resp.citations)

    audit_resp = audit_evidence(
        EvidenceAuditRequest(
            milestone_title="Hito 2: Compra de equipo de sonido portátil",
            milestone_deliverable="Factura electrónica de cabina portátil sin fotos de menores.",
            milestone_amount_cop=250_000,
            reported_amount_cop=250_000,
            evidence_description="Factura electrónica FE-9034 de proveedor local por cabina portátil 12 pulgadas.",
            file_name="factura_fe9034_sonido.pdf",
        ),
        use_external_llm=True,
    )
    assert audit_resp.provider_used == "groq"
    assert audit_resp.recommendation == "approve"
    assert audit_resp.can_auto_release is False
    assert audit_resp.requires_foundation_approval is True
