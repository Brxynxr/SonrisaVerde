# IMPORTACIONES #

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

# CONFIGURACION DEL ROUTER #

router = APIRouter()

# FUNCIONES AUXILIARES #

def _hydrate_campaign(
    conn: psycopg.Connection[dict[str, Any]],
    camp: dict[str, Any],
) -> dict[str, Any]:

    with conn.cursor() as cur:

        # CONSULTAR ORGANIZACION #

        cur.execute(
            """
            SELECT id, anon_id, name, municipality,
                   sello_status, sello_tx_hash
            FROM organizations
            WHERE id = %s
            """,
            (camp["org_id"],),
        )

        org = cur.fetchone()

        # CONSULTAR HITOS DE LA CAMPAÑA #

        cur.execute(
            """
            SELECT *
            FROM milestones
            WHERE campaign_id = %s
            ORDER BY order_index ASC
            """,
            (camp["id"],),
        )

        milestones = cur.fetchall()

        # CONSULTAR EVIDENCIAS DE CADA HITO #

        for m in milestones:

            cur.execute(
                """
                SELECT *
                FROM evidences
                WHERE milestone_id = %s
                ORDER BY created_at DESC
                """,
                (m["id"],),
            )

            m["evidences"] = cur.fetchall()

        # CONSULTAR DONACIONES #

        cur.execute(
            """
            SELECT *
            FROM donations
            WHERE campaign_id = %s
            ORDER BY created_at DESC
            """,
            (camp["id"],),
        )

        donations = cur.fetchall()

    # CALCULAR TOTAL DE DONACIONES #

    total_donated_cop = sum(
        d["amount_cop"] for d in donations
    )

    # CALCULAR TOTAL DE FONDOS LIBERADOS #

    total_released_cop = sum(
        m["amount_cop"]
        for m in milestones
        if m["status"] == "released"
    )

    # RETORNAR INFORMACION COMPLETA DE LA CAMPAÑA #

    return {
        **camp,
        "organization": org,
        "milestones": milestones,
        "donations": donations,
        "total_donated_cop": total_donated_cop,
        "total_released_cop": total_released_cop,
        "escrow_balance_cop": max(
            0,
            total_donated_cop - total_released_cop
        ),
    }


# ENDPOINT PARA LISTAR CAMPAÑAS #

@router.get("/campaigns")
def list_campaigns(
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> list[dict[str, Any]]:

    # CONSULTAR CAMPAÑAS REGISTRADAS #

    with conn.cursor() as cur:

        cur.execute(
            """
            SELECT *
            FROM campaigns
            ORDER BY id ASC
            """
        )

        rows = cur.fetchall()

    # RETORNAR CAMPAÑAS #

    return [
        _hydrate_campaign(conn, row)
        for row in rows
    ]

# ENDPOINT PARA CONSULTAR UNA CAMPAÑA #

@router.get("/campaigns/{campaign_id}")
def get_campaign(
    campaign_id: int,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:

    # BUSCAR CAMPAÑA POR ID #

    with conn.cursor() as cur:

        cur.execute(
            """
            SELECT *
            FROM campaigns
            WHERE id = %s
            """,
            (campaign_id,),
        )

        row = cur.fetchone()

    # VALIDAR EXISTENCIA DE LA CAMPAÑA #

    if not row:

        raise ProblemDetailError(
            status_code=404,
            title="Campaña no encontrada",
            detail=f"No existe una campaña con id={campaign_id}.",
        )

    # RETORNAR CAMPAÑA #

    return _hydrate_campaign(conn, row)


# ENDPOINT PARA CREAR UNA CAMPAÑA - HU-05 #

@router.post("/campaigns", status_code=201)
def create_campaign(
    payload: CampaignCreateRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:

    with conn.cursor() as cur:

        # CONSULTAR ORGANIZACION #

        cur.execute(
            """
            SELECT id, sello_status
            FROM organizations
            WHERE id = %s
            """,
            (payload.org_id,),
        )

        org = cur.fetchone()

        # VALIDAR EXISTENCIA DE LA ORGANIZACION #

        if not org:

            raise ProblemDetailError(
                status_code=404,
                title="Organización no encontrada",
                detail="La organización indicada no existe.",
            )

        # VALIDAR SELLO RENOVA ACTIVO #

        if org["sello_status"] != "active":

            raise ProblemDetailError(
                status_code=403,
                title="Sello Renova requerido",
                detail=(
                    "La organización debe tener "
                    "un Sello Renova activo."
                ),
            )

        # VALIDAR MONTO TOTAL DE LOS HITOS #
        # PENDIENTE DE IMPLEMENTACION #

        # VALIDAR DATOS PERSONALES #
        # PENDIENTE DE IMPLEMENTACION #

        # REGISTRAR CAMPAÑA #
        # PENDIENTE DE IMPLEMENTACION #

        # REGISTRAR HITOS #
        # PENDIENTE DE IMPLEMENTACION #

    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Falta completar el registro de la campaña.",
    )

# ENDPOINT PARA REGISTRAR DONACIONES - HU-05 #

@router.post("/campaigns/{campaign_id}/donations", status_code=201)
def create_donation(
    campaign_id: int,
    payload: DonationCreateRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:

    # RETORNAR DONACION REGISTRADA #

    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Falta implementar el registro de donaciones.",
    )

# ENDPOINT PARA REGISTRAR EVIDENCIAS - HU-05 #

@router.post("/milestones/{milestone_id}/evidence", status_code=201)
def submit_milestone_evidence(
    milestone_id: int,
    payload: EvidenceSubmitRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:

    # RETORNAR RESULTADO DE LA AUDITORIA #

    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Falta implementar el registro de evidencias.",
    )


# ENDPOINT PARA APROBAR HITOS - HU-05 #

@router.post("/milestones/{milestone_id}/approve")
def approve_milestone(
    milestone_id: int,
    payload: MilestoneApproveRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:

    # RETORNAR HITO ACTUALIZADO #

    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Falta implementar la aprobación de hitos.",
    )

# ENDPOINT PARA SOLICITAR CORRECCIONES - HU-05 #

@router.post("/milestones/{milestone_id}/request-changes")
def request_milestone_changes(
    milestone_id: int,
    payload: MilestoneRejectRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:

    # RETORNAR HITO ACTUALIZADO #

    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Falta implementar la solicitud de correcciones.",
    )

# ENDPOINT PARA CONSULTAR CERTIFICADOS - HU-05 #

@router.get("/donations/{donation_id}/certificate")
def get_donation_certificate(
    donation_id: int,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:

    # VALIDAR EXISTENCIA DE LA DONACION, CONSULTAR CERTIFICADO DE DONACION #
    # RETORNAR INFORMACION DEL CERTIFICADO #

    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-05)",
        detail="Falta implementar la consulta de certificados.",
    )