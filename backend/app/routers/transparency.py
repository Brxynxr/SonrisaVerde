"""Router del Tablero Público de Transparencia (lectura abierta sin PII)."""

from __future__ import annotations

from typing import Any

import psycopg
from fastapi import APIRouter, Depends

from app.core.db import get_db
from app.services import escrow

router = APIRouter()


@router.get("/transparency")
def get_public_transparency(
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """Retorna métricas públicas del entorno seleccionado."""
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) AS total FROM organizations")
        total_orgs = cur.fetchone()["total"]
        # MOSTRAR SOLO LOS APORTES DEL MODO SELECCIONADO #
        local = escrow.mode() == "local"
        cur.execute(
            """
            SELECT COUNT(*) AS total FROM organizations WHERE sello_status='active'
            AND (left(sello_tx_hash,5)='demo_')=%s
        """,
            (local,),
        )
        active_sellos = cur.fetchone()["total"]
        cur.execute("SELECT id, escrow_contract_id FROM campaigns")
        ids = [r["id"] for r in cur.fetchall() if escrow.matches_mode(r["escrow_contract_id"])]
        cur.execute(
            "SELECT COALESCE(SUM(amount_cop),0) AS total FROM donations WHERE campaign_id=ANY(%s)",
            (ids,),
        )
        total_donated_cop = int(cur.fetchone()["total"])
        cur.execute(
            """
            SELECT
                m.id AS milestone_id,
                m.title AS milestone_title,
                m.amount_cop,
                m.amount_usdc,
                m.status,
                m.evidence_sha256,
                m.release_tx_hash,
                c.title AS campaign_title,
                o.anon_id,
                o.name AS org_name,
                o.municipality
            FROM milestones m
            JOIN campaigns c ON c.id = m.campaign_id
            JOIN organizations o ON o.id = c.org_id
            WHERE c.id=ANY(%s)
            ORDER BY m.id ASC
            """,
            (ids,),
        )
        milestones = cur.fetchall()
        total_released_cop = sum(row["amount_cop"] for row in milestones if row["status"] == "released")

    return {
        "mode": escrow.mode(),
        "total_organizations": total_orgs,
        "active_sellos_renova": active_sellos,
        "total_donated_cop": total_donated_cop,
        "total_released_cop": total_released_cop,
        "escrow_protected_cop": max(0, total_donated_cop - total_released_cop),
        "milestones_audit": milestones,
    }
