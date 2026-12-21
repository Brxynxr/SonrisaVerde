"""Pruebas de integración de la arquitectura FastAPI + PostgreSQL + rutas IA/RAG."""

from __future__ import annotations

import os
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.rows import dict_row

os.environ["DATABASE_URL"] = os.getenv(
    "TEST_DATABASE_URL",
    os.getenv(
        "DATABASE_URL",
        "postgresql://renova_user:renova_dev_password_change_me@localhost:5432/sonrisaverde",
    ),
)

from app.core.config import get_settings  # noqa: E402

get_settings.cache_clear()

from app.core.db import ensure_demo_tables, get_db  # noqa: E402
from app.main import app  # noqa: E402

ensure_demo_tables()

INIT_SQL = Path(__file__).resolve().parents[2] / "database" / "init.sql"


@pytest.fixture()
def scaffold_client(monkeypatch):
    """Ejecuta cada prueba sobre una transacción aislada con rollback garantizado."""
    monkeypatch.setenv("RENOVA_MODE", "local")
    with (
        TestClient(app) as client,
        psycopg.connect(get_settings().database_url, row_factory=dict_row) as db,
    ):
        with db.transaction(force_rollback=True):
            # Si la BD de desarrollo fue migrada a Testnet, restaura la semilla local solo dentro del rollback
            has_local = db.execute(
                "SELECT 1 FROM campaigns WHERE escrow_contract_id LIKE 'CDEMO%' OR escrow_contract_id LIKE 'demo_%' LIMIT 1"
            ).fetchone()
            if not has_local and INIT_SQL.is_file():
                db.execute("TRUNCATE organizations, regulations RESTART IDENTITY CASCADE")
                sql_body = INIT_SQL.read_text(encoding="utf-8")
                sql_body = sql_body.replace("BEGIN;", "").replace("COMMIT;", "")
                db.execute(sql_body)
            app.dependency_overrides[get_db] = lambda: db
            try:
                yield client
            finally:
                app.dependency_overrides.pop(get_db)


def test_health_connects_to_postgres(scaffold_client: TestClient) -> None:
    resp = scaffold_client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database_connected"] is True


def test_orgs_and_campaigns_return_multistage_seed(scaffold_client: TestClient) -> None:
    orgs_resp = scaffold_client.get("/api/orgs?public=true")
    assert orgs_resp.status_code == 200
    orgs = orgs_resp.json()
    assert len(orgs) >= 3
    assert "has_rut" not in orgs[0]
    assert orgs[0]["sello_status"] == "active"

    camps_resp = scaffold_client.get("/api/campaigns")
    assert camps_resp.status_code == 200
    camps = camps_resp.json()
    assert len(camps) >= 1
    assert camps[0]["goal_cop"] == 1_000_000
    assert len(camps[0]["milestones"]) == 3


def test_transparency_endpoint_returns_live_metrics(scaffold_client: TestClient) -> None:
    resp = scaffold_client.get("/api/transparency")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_organizations"] >= 3
    assert data["active_sellos_renova"] >= 1
    assert data["total_donated_cop"] >= 1_000_000
    assert data["total_released_cop"] >= 500_000


def test_rag_documents_endpoint_returns_five_base_regulations(scaffold_client: TestClient) -> None:
    resp = scaffold_client.get("/api/rag/documents")
    assert resp.status_code == 200
    docs = resp.json()
    assert len(docs) >= 5
    slugs = {d["slug"] for d in docs}
    assert "dian-donaciones-esal" in slugs
    assert "habeas-data-menores-ley-1581" in slugs


def test_public_endpoints_never_leak_internal_fields_or_pii(scaffold_client: TestClient) -> None:
    public_orgs = scaffold_client.get("/api/orgs?public=true").json()
    for org in public_orgs:
        assert "has_rut" not in org
        assert "has_chamber_commerce" not in org

    transparency = scaffold_client.get("/api/transparency").json()
    serialized = str(transparency)
    assert "has_rut" not in serialized
    assert "@" not in serialized
