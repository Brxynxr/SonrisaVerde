"""Router de Campañas, Escrow/Donaciones, Evidencias e Hitos (Base + guía HU-05 para Elian)."""

from __future__ import annotations

from typing import Any

import psycopg
from fastapi import APIRouter, Depends

from app.core.db import get_db
from app.core.errors import ProblemDetailError
from app.schemas.campaigns import (
    CampaignCreateRequest,
    DonationCreateRequest,
    EvidenceSubmitRequest,
    MilestoneApproveRequest,
    MilestoneRejectRequest,
)

router = APIRouter()


def _hydrate_campaign(conn: psycopg.Connection[dict[str, Any]], camp: dict[str, Any]) -> dict[str, Any]:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, anon_id, name, municipality, sello_status, sello_tx_hash FROM organizations WHERE id = %s",
            (camp["org_id"],),
        )
        org = cur.fetchone()
        cur.execute(
            "SELECT * FROM milestones WHERE campaign_id = %s ORDER BY order_index ASC",
            (camp["id"],),
        )
        milestones = cur.fetchall()
        for m in milestones:
            cur.execute(
                "SELECT * FROM evidences WHERE milestone_id = %s ORDER BY created_at DESC",
                (m["id"],),
            )
            m["evidences"] = cur.fetchall()
        cur.execute(
            "SELECT * FROM donations WHERE campaign_id = %s ORDER BY created_at DESC",
            (camp["id"],),
        )
        donations = cur.fetchall()

    total_donated_cop = sum(d["amount_cop"] for d in donations)
    total_released_cop = sum(m["amount_cop"] for m in milestones if m["status"] == "released")
    return {
        **camp,
        "organization": org,
        "milestones": milestones,
        "donations": donations,
        "total_donated_cop": total_donated_cop,
        "total_released_cop": total_released_cop,
        "escrow_balance_cop": max(0, total_donated_cop - total_released_cop),
    }


@router.get("/campaigns")
def list_campaigns(
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> list[dict[str, Any]]:
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM campaigns ORDER BY id ASC")
        rows = cur.fetchall()
    return [_hydrate_campaign(conn, row) for row in rows]


@router.get("/campaigns/{campaign_id}")
def get_campaign(
    campaign_id: int,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM campaigns WHERE id = %s", (campaign_id,))
        row = cur.fetchone()
    if not row:
        raise ProblemDetailError(
            status_code=404,
            title="Campaña no encontrada",
            detail=f"No existe una campaña con id={campaign_id}.",
        )
    return _hydrate_campaign(conn, row)


@router.post("/campaigns", status_code=201)
def create_campaign(
    payload: CampaignCreateRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-05 (Elian): validar sello_status=='active' (si no -> 403), sum(hitos)==goal_cop y pii_guard."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Elian: implementa POST /api/campaigns con bloqueo 403 sin Sello Renova activo.",
    )


@router.post("/campaigns/{campaign_id}/donations", status_code=201)
def create_donation(
    campaign_id: int,
    payload: DonationCreateRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-05 (Elian): registrar donación en Escrow y generar certificate_folio único."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Elian: implementa POST /api/campaigns/{campaign_id}/donations.",
    )


@router.post("/milestones/{milestone_id}/evidence", status_code=201)
def submit_milestone_evidence(
    milestone_id: int,
    payload: EvidenceSubmitRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-05 (Elian): invocar app.ai.auditor.audit_evidence, guardar evidencia y pasar hito a evidence_submitted."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Elian: implementa POST /api/milestones/{milestone_id}/evidence usando app.ai.auditor.",
    )


@router.post("/milestones/{milestone_id}/approve")
def approve_milestone(
    milestone_id: int,
    payload: MilestoneApproveRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-05 (Elian): guardar release_tx_hash y cambiar estado del hito a 'released'."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Elian: implementa POST /api/milestones/{milestone_id}/approve.",
    )


@router.post("/milestones/{milestone_id}/request-changes")
def request_milestone_changes(
    milestone_id: int,
    payload: MilestoneRejectRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-05 (Elian): guardar foundation_notes y pasar hito a 'changes_requested'."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Elian: implementa POST /api/milestones/{milestone_id}/request-changes.",
    )
