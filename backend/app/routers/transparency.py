"""Router del Tablero Público de Transparencia (lectura abierta sin PII)."""

from __future__ import annotations

from typing import Any

import psycopg
from fastapi import APIRouter, Depends

from app.core.db import get_db

router = APIRouter()


@router.get("/transparency")
def get_public_transparency(
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """Retorna métricas agregadas y movimientos públicos verificables en Stellar Testnet (cero PII)."""
    with conn.cursor() as cur:
        cur.execute("SELECT COUNT(*) AS total FROM organizations")
        total_orgs = cur.fetchone()["total"]
        cur.execute("SELECT COUNT(*) AS total FROM organizations WHERE sello_status = 'active'")
        active_sellos = cur.fetchone()["total"]
        cur.execute("SELECT COALESCE(SUM(amount_cop), 0)::BIGINT AS total FROM donations")
        total_donated_cop = int(cur.fetchone()["total"])
        cur.execute(
            "SELECT COALESCE(SUM(amount_cop), 0)::BIGINT AS total FROM milestones WHERE status = 'released'"
        )
        total_released_cop = int(cur.fetchone()["total"])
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
            ORDER BY m.id ASC
            """
        )
        milestones = cur.fetchall()

    return {
        "total_organizations": total_orgs,
        "active_sellos_renova": active_sellos,
        "total_donated_cop": total_donated_cop,
        "total_released_cop": total_released_cop,
        "escrow_protected_cop": max(0, total_donated_cop - total_released_cop),
        "milestones_audit": milestones,
    }
