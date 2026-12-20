"""Router REST para Copiloto IA, Auditor IA y RAG Normativo Compartido."""

from __future__ import annotations

from typing import Any

import psycopg
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.ai.auditor import EvidenceAuditRequest, EvidenceAuditResponse, audit_evidence
from app.ai.copilot import CampaignDraftRequest, CampaignDraftResponse, formulate_campaign
from app.ai.rag import (
    RagQueryRequest,
    RagQueryResponse,
    RegulationDocument,
    load_base_documents,
    query_regulations,
)
from app.core.db import get_db
from app.core.access import only_foundation
from app.services.common import safe
from app.core.errors import ProblemDetailError

router = APIRouter()


class RegulationCreateRequest(BaseModel):
    slug: str = Field(..., min_length=3, max_length=80)
    title: str = Field(..., min_length=5, max_length=180)
    category: str = Field(..., min_length=3, max_length=60)
    content: str = Field(..., min_length=20, max_length=8000)
    source_label: str = Field(..., min_length=3, max_length=140)
    uploaded_by: str = Field(default="Fundación Reciclando Sonrisas", max_length=80)


def _fetch_db_regulations(conn: psycopg.Connection[dict[str, Any]]) -> list[RegulationDocument]:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT slug, title, category, source_label, content FROM regulations ORDER BY id ASC"
        )
        rows = cur.fetchall()
    return [RegulationDocument(**row) for row in rows]


@router.post("/ai/formulate-campaign", response_model=CampaignDraftResponse)
def api_formulate_campaign(payload: CampaignDraftRequest) -> CampaignDraftResponse:
    """Genera borrador estructurado de campaña con hitos exactos y filtro Anti-PII."""
    return formulate_campaign(payload)


@router.post("/ai/audit-evidence", response_model=EvidenceAuditResponse)
def api_audit_evidence(
    payload: EvidenceAuditRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> EvidenceAuditResponse:
    """Evalúa evidencia contra monto, Anti-PII y RAG DIAN/RENOVA (nunca libera fondos solo)."""
    extra_docs = _fetch_db_regulations(conn)
    return audit_evidence(payload, extra_documents=extra_docs)


@router.get("/rag/documents", response_model=list[RegulationDocument])
def api_list_regulations(
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> list[RegulationDocument]:
    """Lista todos los reglamentos compartidos (base Markdown + cargados por la Fundación)."""
    by_slug = {doc.slug: doc for doc in load_base_documents()}
    for doc in _fetch_db_regulations(conn):
        by_slug[doc.slug] = doc
    return list(by_slug.values())


@router.post(
    "/rag/documents",
    response_model=RegulationDocument,
    status_code=201,
    dependencies=[Depends(only_foundation)],
)
def api_upload_regulation(
    payload: RegulationCreateRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> RegulationDocument:
    """Permite a la Fundación cargar un nuevo reglamento al RAG compartido."""
    for text in payload.model_dump().values():
        safe(text)
    try:
        with conn.cursor() as cur:
            cur.execute(
                """
                INSERT INTO regulations (slug, title, category, content, source_label, uploaded_by)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON CONFLICT (slug) DO UPDATE SET
                    title = EXCLUDED.title,
                    category = EXCLUDED.category,
                    content = EXCLUDED.content,
                    source_label = EXCLUDED.source_label
                RETURNING slug, title, category, source_label, content
                """,
                (
                    payload.slug.strip().lower().replace(" ", "-"),
                    payload.title.strip(),
                    payload.category.strip(),
                    payload.content.strip(),
                    payload.source_label.strip(),
                    payload.uploaded_by.strip(),
                ),
            )
            row = cur.fetchone()
        conn.commit()
    except Exception as exc:
        conn.rollback()
        raise ProblemDetailError(
            status_code=400,
            title="Error al guardar reglamento",
            detail="No se pudo registrar el documento normativo.",
        ) from exc
    return RegulationDocument(**row)


@router.post("/rag/query", response_model=RagQueryResponse)
def api_query_regulations(
    payload: RagQueryRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> RagQueryResponse:
    """Responde preguntas normativas DIAN/ESAL/Ley 1581/RENOVA citando fuentes exactas."""
    extra_docs = _fetch_db_regulations(conn)
    return query_regulations(payload, extra_documents=extra_docs)
