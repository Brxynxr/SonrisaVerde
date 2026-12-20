"""Pruebas de integración de la arquitectura FastAPI + PostgreSQL + rutas IA/RAG."""

from __future__ import annotations

import os

from fastapi.testclient import TestClient

os.environ["DATABASE_URL"] = os.getenv(
    "TEST_DATABASE_URL",
    os.getenv(
        "DATABASE_URL",
        "postgresql://renova_user:renova_dev_password_change_me@localhost:5432/sonrisaverde",
    ),
)

from app.core.config import get_settings  # noqa: E402

get_settings.cache_clear()

from app.main import app  # noqa: E402
from app.core.db import ensure_demo_tables

ensure_demo_tables()

client = TestClient(app)


def test_health_connects_to_postgres() -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database_connected"] is True


def test_orgs_and_campaigns_return_multistage_seed() -> None:
    orgs_resp = client.get("/api/orgs?public=true")
    assert orgs_resp.status_code == 200
    orgs = orgs_resp.json()
    assert len(orgs) >= 3
    assert "has_rut" not in orgs[0]
    assert orgs[0]["sello_status"] == "active"

    camps_resp = client.get("/api/campaigns")
    assert camps_resp.status_code == 200
    camps = camps_resp.json()
    assert len(camps) >= 1
    assert camps[0]["goal_cop"] == 1_000_000
    assert len(camps[0]["milestones"]) == 3


def test_transparency_endpoint_returns_live_metrics() -> None:
    resp = client.get("/api/transparency")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_organizations"] >= 3
    assert data["active_sellos_renova"] >= 1
    assert data["total_donated_cop"] >= 1_000_000
    assert data["total_released_cop"] >= 500_000


def test_rag_documents_endpoint_returns_five_base_regulations() -> None:
    resp = client.get("/api/rag/documents")
    assert resp.status_code == 200
    docs = resp.json()
    assert len(docs) >= 5
    slugs = {d["slug"] for d in docs}
    assert "dian-donaciones-esal" in slugs
    assert "habeas-data-menores-ley-1581" in slugs


def test_public_endpoints_never_leak_internal_fields_or_pii() -> None:
    public_orgs = client.get("/api/orgs?public=true").json()
    for org in public_orgs:
        assert "has_rut" not in org
        assert "has_chamber_commerce" not in org

    transparency = client.get("/api/transparency").json()
    serialized = str(transparency)
    assert "has_rut" not in serialized
    assert "@" not in serialized
