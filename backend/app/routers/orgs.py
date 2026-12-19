"""Router de Organizaciones, Módulos RENOVA y Sello Renova (Base + guía HU-04 para Elian)."""

from __future__ import annotations

from typing import Any

import psycopg
from fastapi import APIRouter, Depends, Query

from app.core.db import get_db
from app.core.errors import ProblemDetailError
from app.schemas.orgs import ModuleCompleteRequest, OrgCreateRequest, SelloIssueRequest

router = APIRouter()


def _hydrate_org(conn: psycopg.Connection[dict[str, Any]], org: dict[str, Any], public: bool) -> dict[str, Any]:
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, role_title, responsibility FROM org_members WHERE org_id = %s ORDER BY id",
            (org["id"],),
        )
        members = cur.fetchall()
        cur.execute(
            "SELECT module_key, completed, artifact_summary, completed_at FROM renova_modules WHERE org_id = %s ORDER BY id",
            (org["id"],),
        )
        modules = cur.fetchall()

    result = dict(org)
    if public:
        result.pop("has_rut", None)
        result.pop("has_chamber_commerce", None)
    result["members"] = members
    result["modules"] = modules
    result["completed_modules"] = sum(1 for m in modules if m["completed"])
    return result


@router.get("/orgs")
def list_organizations(
    public: bool = Query(default=False, description="Si es true, oculta datos internos off-chain."),
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> list[dict[str, Any]]:
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM organizations ORDER BY id ASC")
        rows = cur.fetchall()
    return [_hydrate_org(conn, row, public=public) for row in rows]


@router.get("/orgs/{org_id}")
def get_organization(
    org_id: int,
    public: bool = Query(default=False),
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM organizations WHERE id = %s", (org_id,))
        row = cur.fetchone()
    if not row:
        raise ProblemDetailError(
            status_code=404,
            title="Organización no encontrada",
            detail=f"No existe una organización con id={org_id}.",
        )
    return _hydrate_org(conn, row, public=public)


@router.post("/orgs", status_code=201)
def create_organization(
    payload: OrgCreateRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-04 (Elian): implementar inserción de org + roles adultos + 3 módulos RENOVA en PostgreSQL."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-04)",
        detail="Elian: implementa POST /api/orgs siguiendo backend/README.md y docs/DOCUMENTO_TECNICO_ES.md.",
    )


@router.patch("/orgs/{org_id}/modules/{module_key}")
def complete_renova_module(
    org_id: int,
    module_key: str,
    payload: ModuleCompleteRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-04 (Elian): actualizar módulo ('portfolio' | 'projects' | 'finance') en renova_modules."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-04)",
        detail="Elian: implementa PATCH /api/orgs/{org_id}/modules/{module_key}.",
    )


@router.post("/orgs/{org_id}/sello/request")
def request_sello_renova(
    org_id: int,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-04 (Elian): validar 3/3 módulos completados (si no -> 400) y pasar sello_status a 'pending'."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-04)",
        detail="Elian: implementa POST /api/orgs/{org_id}/sello/request.",
    )


@router.post("/orgs/{org_id}/sello/issue")
def issue_sello_renova(
    org_id: int,
    payload: SelloIssueRequest,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-04 (Elian): guardar sello_tx_hash (Stellar Testnet) y activar sello_status='active'."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-04)",
        detail="Elian: implementa POST /api/orgs/{org_id}/sello/issue.",
    )


@router.post("/orgs/{org_id}/sello/revoke")
def revoke_sello_renova(
    org_id: int,
    conn: psycopg.Connection[dict[str, Any]] = Depends(get_db),
) -> dict[str, Any]:
    """HU-04 (Elian): cambiar sello_status a 'revoked'."""
    raise ProblemDetailError(
        status_code=501,
        title="Pendiente de implementación (HU-04)",
        detail="Elian: implementa POST /api/orgs/{org_id}/sello/revoke.",
    )
