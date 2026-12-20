# IMPORTACIONES #

from __future__ import annotations

from typing import Any

import psycopg
from fastapi import APIRouter, Depends, Query
from psycopg.types.json import Jsonb

from app.core.access import Actor, User, org_code
from app.core.db import get_db
from app.schemas.orgs import ModuleCompleteRequest, OrgCreateRequest, SelloIssueRequest
from app.services import escrow
from app.services.common import check, safe

# CONFIGURACION DEL ROUTER #

router = APIRouter()
DB = psycopg.Connection[dict[str, Any]]
MODULES = ("portfolio", "projects", "finance")


# CONSULTAR ORGANIZACION Y BLOQUEAR DURANTE UNA MODIFICACION #


def get_org(conn: DB, org_id: int, lock: bool = False):
    query = "SELECT * FROM organizations WHERE id = %s"
    org = conn.execute(query + (" FOR UPDATE" if lock else ""), (org_id,)).fetchone()
    check(org, 404, "No existe la organización indicada.")
    return org


def _hydrate_org(conn: DB, org: dict, user: Actor, public: bool = False):
    private = not public and (user.foundation or user.org_id == org["id"])
    members = (
        conn.execute(
            """
        SELECT id, role_title, responsibility FROM org_members WHERE org_id = %s ORDER BY id
    """,
            (org["id"],),
        ).fetchall()
        if private
        else []
    )
    modules = conn.execute(
        """
        SELECT module_key, completed, artifact_summary, completed_at
        FROM renova_modules WHERE org_id = %s ORDER BY id
    """,
        (org["id"],),
    ).fetchall()
    result = dict(org)
    # IDENTIFICAR SELLOS AJENOS AL ENTORNO PARA QUE NO SE USEN EN LA DEMO #
    reference = org["sello_tx_hash"]
    result["other_mode"] = bool(
        reference and reference.startswith("demo_") != (escrow.mode() == "local")
    )
    if not private:
        for key in ("has_rut", "has_chamber_commerce", "stellar_public_key", "leader_role"):
            result.pop(key, None)
        for module in modules:
            module["artifact_summary"] = ""
            module["completed_at"] = None
    return {
        **result,
        "members": members,
        "modules": modules,
        "completed_modules": sum(m["completed"] for m in modules),
    }


@router.get("/orgs")
def list_organizations(user: User, public: bool = Query(False), conn: DB = Depends(get_db)):
    rows = conn.execute("SELECT * FROM organizations ORDER BY id").fetchall()
    return [_hydrate_org(conn, row, user, public) for row in rows]


@router.get("/orgs/{org_id}")
def get_organization(org_id: int, user: User, public: bool = Query(False), conn: DB = Depends(get_db)):
    return _hydrate_org(conn, get_org(conn, org_id), user, public)


# REGISTRAR ORGANIZACION, ROLES ADULTOS Y MODULOS EN UNA TRANSACCION #


@router.post("/orgs", status_code=201)
def create_organization(payload: OrgCreateRequest, conn: DB = Depends(get_db)):
    with conn.transaction():
        number = conn.execute(
            "SELECT nextval(pg_get_serial_sequence('organizations','id')) AS n"
        ).fetchone()["n"]
        org = conn.execute(
            """
            INSERT INTO organizations
                (id, anon_id, name, municipality, thematic_line, ods, story, leader_role,
                 beneficiaries_count, has_rut, has_chamber_commerce, stellar_public_key)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING *
        """,
            (
                number,
                f"RENOVA-ORG-{number:03d}",
                safe(payload.name, 3),
                safe(payload.municipality, 3),
                payload.thematic_line,
                Jsonb([safe(o) for o in payload.ods]),
                safe(payload.story, 15),
                safe(payload.leader_role),
                payload.beneficiaries_count,
                payload.has_rut,
                payload.has_chamber_commerce,
                payload.stellar_public_key,
            ),
        ).fetchone()
        for member in payload.members:
            conn.execute(
                """
                INSERT INTO org_members (org_id,role_title,responsibility) VALUES (%s,%s,%s)
            """,
                (number, safe(member.role_title, 3), safe(member.responsibility, 5)),
            )
        for key in MODULES:
            conn.execute("INSERT INTO renova_modules (org_id,module_key) VALUES (%s,%s)", (number, key))
        result = _hydrate_org(conn, org, Actor(org_id=number))
        result["demo_access_code"] = org_code(number)
        return result


# COMPLETAR LOS ENTREGABLES DE RENOVA #


@router.patch("/orgs/{org_id}/modules/{module_key}")
def complete_renova_module(
    org_id: int, module_key: str, payload: ModuleCompleteRequest, user: User, conn: DB = Depends(get_db)
):
    user.require_org(org_id)
    check(module_key in MODULES, 400, "Elige portfolio, projects o finance.")
    with conn.transaction():
        org = get_org(conn, org_id, True)
        check(
            org["sello_status"] in {"none", "revoked"},
            409,
            "La formación ya está en revisión o certificada.",
        )
        updated = conn.execute(
            """
            UPDATE renova_modules SET completed=%s, artifact_summary=%s,
                completed_at=CASE WHEN %s THEN now() ELSE NULL END
            WHERE org_id=%s AND module_key=%s
        """,
            (
                payload.completed,
                safe(payload.artifact_summary, 5),
                payload.completed,
                org_id,
                module_key,
            ),
        )
        check(updated.rowcount == 1, 404, "No se encontró ese módulo.")
        return _hydrate_org(conn, org, user)


def _require_modules(conn, org_id):
    rows = conn.execute(
        "SELECT module_key FROM renova_modules WHERE org_id=%s AND completed", (org_id,)
    ).fetchall()
    check(
        {r["module_key"] for r in rows} == set(MODULES),
        400,
        "Completa los tres módulos RENOVA antes de solicitar el sello.",
    )


# SOLICITUD DEL SELLO #


@router.post("/orgs/{org_id}/sello/request")
def request_sello_renova(org_id: int, user: User, conn: DB = Depends(get_db)):
    user.require_org(org_id)
    with conn.transaction():
        org = get_org(conn, org_id, True)
        _require_modules(conn, org_id)
        check(
            org["sello_status"] in {"none", "revoked"}, 409, "Ya existe una solicitud o un sello activo."
        )
        row = conn.execute(
            "UPDATE organizations SET sello_status='pending' WHERE id=%s RETURNING *", (org_id,)
        ).fetchone()
        return _hydrate_org(conn, row, user)


# LA FUNDACION EMITE O REVOCA EL SELLO Y CONSERVA LA ULTIMA REFERENCIA #


def _change_seal(conn, org_id, user, active):
    user.require_foundation()
    with conn.transaction():
        org = get_org(conn, org_id, True)
        if active:
            check(org["sello_status"] == "pending", 409, "Se necesita una solicitud pendiente.")
            _require_modules(conn, org_id)
        else:
            check(org["sello_status"] == "active", 409, "Solo se revoca un sello activo.")
        previous = org["sello_tx_hash"]
        if previous:
            check(
                previous.startswith("demo_") == (escrow.mode() == "local"),
                409,
                "Este sello pertenece a otro modo. Usa una organización nueva.",
            )
        tx = escrow.seal(conn, org, active)
        row = conn.execute(
            """
            UPDATE organizations SET sello_status=%s, sello_tx_hash=%s WHERE id=%s RETURNING *
        """,
            ("active" if active else "revoked", tx, org_id),
        ).fetchone()
        return _hydrate_org(conn, row, user)


@router.post("/orgs/{org_id}/sello/issue")
def issue_sello_renova(
    org_id: int, user: User, payload: SelloIssueRequest | None = None, conn: DB = Depends(get_db)
):
    check(
        not payload or payload.sello_tx_hash is None, 400, "El servidor genera el comprobante del sello."
    )
    return _change_seal(conn, org_id, user, True)


@router.post("/orgs/{org_id}/sello/revoke")
def revoke_sello_renova(org_id: int, user: User, conn: DB = Depends(get_db)):
    return _change_seal(conn, org_id, user, False)
