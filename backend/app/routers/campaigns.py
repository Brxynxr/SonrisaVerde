# IMPORTACIONES #

from __future__ import annotations

import base64
import binascii
from datetime import date
from typing import Any

import psycopg
from fastapi import APIRouter, Depends, Response
from psycopg.types.json import Jsonb

from app.ai.auditor import EvidenceAuditRequest, audit_evidence
from app.ai.pii_guard import compute_sha256
from app.core.access import Actor, User
from app.core.db import get_db
from app.routers.ai_rag import _fetch_db_regulations
from app.routers.orgs import get_org
from app.schemas.campaigns import (
    CampaignCreateRequest,
    DonationCreateRequest,
    EvidenceSubmitRequest,
    MilestoneApproveRequest,
    MilestoneRejectRequest,
)
from app.services import escrow
from app.services.common import check, safe, usd

# CONFIGURACION DEL ROUTER #

router = APIRouter()
DB = psycopg.Connection[dict[str, Any]]


# CONSULTAS Y REGLAS COMPARTIDAS #


def _campaign(conn, cid, lock=False):
    query = "SELECT * FROM campaigns WHERE id=%s"
    row = conn.execute(query + (" FOR UPDATE" if lock else ""), (cid,)).fetchone()
    check(row, 404, "La campaña no existe.")
    return row


def _active(org):
    check(org["sello_status"] == "active", 403, "Se requiere un Sello Renova activo.")
    ref = org.get("sello_tx_hash") or ""
    check(
        bool(ref) and ref.startswith("demo_") == (escrow.mode() == "local"),
        409,
        "Usa una organización certificada en el modo actual.",
    )


def _lock_milestone(conn, mid):
    row = conn.execute("SELECT campaign_id FROM milestones WHERE id=%s", (mid,)).fetchone()
    check(row, 404, "El hito no existe.")
    camp = _campaign(conn, row["campaign_id"], True)
    _active(get_org(conn, camp["org_id"], True))
    escrow.check_campaign(camp)
    m = conn.execute("SELECT * FROM milestones WHERE id=%s FOR UPDATE", (mid,)).fetchone()
    check(m, 404, "El hito no existe.")
    return camp, m


def _hydrate_campaign(conn: DB, camp: dict, user: Actor):
    org = conn.execute(
        """
        SELECT id, anon_id, name, municipality, sello_status, sello_tx_hash
        FROM organizations WHERE id=%s
    """,
        (camp["org_id"],),
    ).fetchone()
    milestones = conn.execute(
        """
        SELECT * FROM milestones WHERE campaign_id=%s ORDER BY order_index
    """,
        (camp["id"],),
    ).fetchall()
    # LAS VISTAS PUBLICAS NO INCLUYEN SOPORTES, ALIAS NI NOTAS INTERNAS #
    private = user.foundation or user.org_id == camp["org_id"]
    for m in milestones:
        m["evidences"] = (
            conn.execute(
                """
            SELECT e.*, (f.evidence_id IS NOT NULL) AS has_file
            FROM evidences e LEFT JOIN renova_files f ON e.id=f.evidence_id
            WHERE e.milestone_id=%s ORDER BY e.id DESC
        """,
                (m["id"],),
            ).fetchall()
            if private
            else []
        )
    donations = conn.execute(
        """
        SELECT id,campaign_id,amount_cop,amount_usdc,tx_hash,certificate_folio,created_at
        FROM donations WHERE campaign_id=%s ORDER BY id DESC
    """,
        (camp["id"],),
    ).fetchall()
    received = sum(d["amount_cop"] for d in donations)
    released = sum(m["amount_cop"] for m in milestones if m["status"] == "released")
    return {
        **camp,
        "organization": org,
        "milestones": milestones,
        "donations": donations,
        "total_donated_cop": received,
        "total_released_cop": released,
        "escrow_balance_cop": received - released,
    }


@router.get("/campaigns")
def list_campaigns(user: User, conn: DB = Depends(get_db)):
    return [
        _hydrate_campaign(conn, r, user)
        for r in conn.execute("SELECT * FROM campaigns ORDER BY id").fetchall()
        if escrow.matches_mode(r["escrow_contract_id"])
    ]


@router.get("/campaigns/{campaign_id}")
def get_campaign(campaign_id: int, user: User, conn: DB = Depends(get_db)):
    camp = _campaign(conn, campaign_id)
    escrow.check_campaign(camp)
    return _hydrate_campaign(conn, camp, user)


# REGISTRAR CAMPAÑA Y COMPROBAR EL PRESUPUESTO #


@router.post("/campaigns", status_code=201)
def create_campaign(payload: CampaignCreateRequest, user: User, conn: DB = Depends(get_db)):
    user.require_org(payload.org_id)
    with conn.transaction():
        _active(get_org(conn, payload.org_id, True))
        items = sorted(payload.milestones, key=lambda m: m.order_index)
        check(
            [m.order_index for m in items] == list(range(1, len(items) + 1)),
            400,
            "Numera los hitos desde 1, sin saltos ni duplicados.",
        )
        check(
            sum(m.amount_cop for m in items) == payload.goal_cop,
            400,
            "La suma de los hitos debe coincidir con la meta en COP.",
        )
        camp = conn.execute(
            """
            INSERT INTO campaigns (org_id,title,description,thematic_line,goal_cop,goal_usdc,escrow_contract_id)
            VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING *
        """,
            (
                payload.org_id,
                safe(payload.title, 5),
                safe(payload.description, 15),
                safe(payload.thematic_line, 3),
                payload.goal_cop,
                usd(payload.goal_cop),
                escrow.contract_id(),
            ),
        ).fetchone()
        for m in items:
            conn.execute(
                """
                INSERT INTO milestones (campaign_id,order_index,title,deliverable,amount_cop,amount_usdc)
                VALUES (%s,%s,%s,%s,%s,%s)
            """,
                (
                    camp["id"],
                    m.order_index,
                    safe(m.title, 5),
                    safe(m.deliverable, 10),
                    m.amount_cop,
                    usd(m.amount_cop),
                ),
            )
        tx = escrow.open_budget(conn, camp, [m.amount_cop for m in items])
        return {**_hydrate_campaign(conn, camp, user), "opening_reference": tx}


# REGISTRAR APORTES DE PRUEBA Y GENERAR EL FOLIO #


@router.post("/campaigns/{campaign_id}/donations", status_code=201)
def create_donation(
    campaign_id: int, payload: DonationCreateRequest, user: User, conn: DB = Depends(get_db)
):
    if payload.donor_type == "foundation":
        user.require_foundation()
    check(
        payload.aml_verified,
        403,
        "Falta la verificación previa de la fundación en el escenario de prueba.",
    )
    alias = safe(payload.donor_alias, 3)
    amount = payload.amount_cop
    converted = usd(amount)
    with conn.transaction():
        camp = _campaign(conn, campaign_id, True)
        _active(get_org(conn, camp["org_id"], True))
        escrow.check_campaign(camp)
        # RESERVAR EL IDENTIFICADOR ANTES DE LLAMAR A LA RED #
        row = conn.execute(
            """
            INSERT INTO renova_requests (request_id,campaign_id) VALUES (%s,%s)
            ON CONFLICT DO NOTHING RETURNING request_id
        """,
            (payload.request_id, campaign_id),
        ).fetchone()
        if row is None:
            prior = conn.execute(
                """
                SELECT d.* FROM donations d JOIN renova_requests r ON r.donation_id=d.id
                WHERE r.request_id=%s
            """,
                (payload.request_id,),
            ).fetchone()
            check(
                prior
                and prior["campaign_id"] == campaign_id
                and prior["amount_cop"] == amount
                and prior["donor_type"] == payload.donor_type
                and prior["donor_alias"] == alias,
                409,
                "Esa solicitud ya se utilizó con datos distintos.",
            )
            return prior
        check(camp["status"] == "active", 409, "La campaña ya no admite aportes.")
        total = conn.execute(
            "SELECT COALESCE(SUM(amount_cop),0) AS n FROM donations WHERE campaign_id=%s", (campaign_id,)
        ).fetchone()["n"]
        check(
            total + amount <= camp["goal_cop"],
            409,
            f"El saldo por recaudar es de {camp['goal_cop'] - total} COP.",
        )
        did = conn.execute("SELECT nextval(pg_get_serial_sequence('donations','id')) AS n").fetchone()[
            "n"
        ]
        folio = f"CERT-RS-{date.today().year}-{did:04d}"
        tx = escrow.fund(conn, camp, amount, payload.donor_type, payload.request_id)
        donation = conn.execute(
            """
            INSERT INTO donations (id,campaign_id,donor_alias,donor_type,amount_cop,amount_usdc,
                                   aml_verified,tx_hash,certificate_folio)
            VALUES (%s,%s,%s,%s,%s,%s,TRUE,%s,%s) RETURNING *
        """,
            (did, campaign_id, alias, payload.donor_type, amount, converted, tx, folio),
        ).fetchone()
        conn.execute(
            "UPDATE renova_requests SET donation_id=%s WHERE request_id=%s", (did, payload.request_id)
        )
        if total + amount == camp["goal_cop"]:
            conn.execute("UPDATE campaigns SET status='funded' WHERE id=%s", (campaign_id,))
        return donation


# CONSERVAR SOPORTES DE PRUEBA FUERA DE LA CADENA #


def _read_file(payload):
    if not payload.file_base64:
        check(escrow.mode() == "local", 400, "Adjunta un soporte ficticio antes de enviar a Testnet.")
        return None
    try:
        data = base64.b64decode(payload.file_base64, validate=True)
    except (binascii.Error, ValueError):
        check(False, 422, "No se pudo leer el soporte.")
    check(0 < len(data) <= 2 * 1024**2, 422, "El archivo debe tener entre 1 byte y 2 MiB.")
    check(
        data.startswith((b"%PDF-", b"\x89PNG\r\n\x1a\n", b"\xff\xd8\xff")),
        422,
        "Adjunta un archivo PDF, PNG o JPG de prueba.",
    )
    return data


@router.post("/milestones/{milestone_id}/evidence", status_code=201)
def submit_milestone_evidence(
    milestone_id: int, payload: EvidenceSubmitRequest, user: User, conn: DB = Depends(get_db)
):
    with conn.transaction():
        camp, m = _lock_milestone(conn, milestone_id)
        user.require_org(camp["org_id"])
        check(
            m["status"] in {"locked", "changes_requested"},
            409,
            "El hito ya está en revisión o fue liberado.",
        )
        name, desc = safe(payload.file_name, 3), safe(payload.description, 10)
        check("/" not in name and "\\" not in name, 422, "Usa solo el nombre del archivo.")
        check(payload.reported_amount_cop < 2**63, 422, "Monto fuera de rango.")
        data = _read_file(payload)
        req = EvidenceAuditRequest(
            milestone_title=m["title"],
            milestone_deliverable=m["deliverable"],
            milestone_amount_cop=m["amount_cop"],
            reported_amount_cop=payload.reported_amount_cop,
            evidence_description=desc,
            file_name=name,
            file_sha256=compute_sha256(data) if data else None,
        )
        # EL AUDITOR REVISA LOS METADATOS CON GROQ (Y FALLBACK LOCAL SI NO HAY RED/KEY) #
        report = audit_evidence(req, extra_documents=_fetch_db_regulations(conn), use_external_llm=True)
        check(
            report.pii_clean,
            422,
            "El auditor detectó información sensible. Revisa la descripción y el nombre.",
        )
        row = conn.execute(
            """
            INSERT INTO evidences (milestone_id,description,reported_amount_cop,file_name,file_sha256,
                                   pii_clean,pii_warnings,ai_recommendation,ai_notes)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *
        """,
            (
                milestone_id,
                desc,
                payload.reported_amount_cop,
                name,
                report.file_sha256,
                report.pii_clean,
                Jsonb(report.pii_warnings),
                report.recommendation,
                report.audit_notes,
            ),
        ).fetchone()
        if data:
            conn.execute(
                "INSERT INTO renova_files(evidence_id,content) VALUES (%s,%s)", (row["id"], data)
            )
        conn.execute(
            "UPDATE milestones SET status='evidence_submitted', evidence_sha256=%s WHERE id=%s",
            (report.file_sha256, milestone_id),
        )
        return {**row, "has_file": bool(data), "audit": report.model_dump()}


@router.get("/evidences/{evidence_id}/file")
def download_evidence(evidence_id: int, user: User, conn: DB = Depends(get_db)):
    row = conn.execute(
        """
        SELECT c.org_id,f.content,e.file_sha256 FROM renova_files f
        JOIN evidences e ON e.id=f.evidence_id JOIN milestones m ON m.id=e.milestone_id
        JOIN campaigns c ON c.id=m.campaign_id WHERE e.id=%s
    """,
        (evidence_id,),
    ).fetchone()
    check(row, 404, "El soporte no está disponible.")
    if not user.foundation:
        user.require_org(row["org_id"])
    check(
        compute_sha256(row["content"]) == row["file_sha256"], 409, "La huella del archivo no coincide."
    )
    return Response(
        row["content"],
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": f'attachment; filename="soporte-{evidence_id}"',
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


# REVISION HUMANA DE LA ULTIMA EVIDENCIA #


def _review(conn, mid, user, notes, approve):
    user.require_foundation()
    with conn.transaction():
        camp, m = _lock_milestone(conn, mid)
        check(m["status"] == "evidence_submitted", 409, "El hito no tiene una revisión pendiente.")
        ev = conn.execute(
            "SELECT * FROM evidences WHERE milestone_id=%s ORDER BY id DESC LIMIT 1 FOR UPDATE", (mid,)
        ).fetchone()
        check(ev and ev["file_sha256"] == m["evidence_sha256"], 409, "Revisa la última evidencia.")
        conn.execute("UPDATE evidences SET foundation_notes=%s WHERE id=%s", (safe(notes), ev["id"]))
        if not approve:
            return conn.execute(
                "UPDATE milestones SET status='changes_requested' WHERE id=%s RETURNING *", (mid,)
            ).fetchone()
        check(
            ev["pii_clean"] and ev["ai_recommendation"] != "request_changes",
            409,
            "Solicita una corrección antes de aprobar este soporte.",
        )
        check(
            not conn.execute(
                """
            SELECT 1 FROM milestones WHERE campaign_id=%s AND order_index<%s AND status!='released'
        """,
                (camp["id"], m["order_index"]),
            ).fetchone(),
            409,
            "Aprueba los hitos anteriores primero.",
        )
        budget = _hydrate_campaign(conn, camp, Actor())
        check(budget["escrow_balance_cop"] >= m["amount_cop"], 409, "Falta saldo para cubrir este hito.")
        tx = escrow.release(conn, camp, m)
        updated = conn.execute(
            """
            UPDATE milestones SET status='released',release_tx_hash=%s WHERE id=%s RETURNING *
        """,
            (tx, mid),
        ).fetchone()
        conn.execute(
            """
            UPDATE campaigns SET status='completed' WHERE id=%s AND NOT EXISTS
            (SELECT 1 FROM milestones WHERE campaign_id=%s AND status!='released')
        """,
            (camp["id"], camp["id"]),
        )
        return updated


@router.post("/milestones/{milestone_id}/approve")
def approve_milestone(
    milestone_id: int, payload: MilestoneApproveRequest, user: User, conn: DB = Depends(get_db)
):
    return _review(conn, milestone_id, user, payload.foundation_notes, True)


@router.post("/milestones/{milestone_id}/request-changes")
def request_milestone_changes(
    milestone_id: int, payload: MilestoneRejectRequest, user: User, conn: DB = Depends(get_db)
):
    return _review(conn, milestone_id, user, payload.foundation_notes, False)


# COMPROBANTE ANONIMO DE LA DEMO #


@router.get("/donations/{donation_id}/certificate")
def get_donation_certificate(donation_id: int, conn: DB = Depends(get_db)):
    row = conn.execute(
        """
        SELECT d.id,d.certificate_folio,d.amount_cop,d.amount_usdc,d.tx_hash,d.created_at,
               c.id AS campaign_id,c.title AS campaign_title,o.anon_id
        FROM donations d JOIN campaigns c ON c.id=d.campaign_id
        JOIN organizations o ON o.id=c.org_id WHERE d.id=%s
    """,
        (donation_id,),
    ).fetchone()
    check(row, 404, "No se encontró la donación.")
    return {
        **row,
        "issuer": "Reciclando Sonrisas · RENOVA",
        "demo": True,
        "mode": "local" if row["tx_hash"].startswith("demo_") else "testnet",
        "notice": "Comprobante de prueba sin validez tributaria.",
    }
