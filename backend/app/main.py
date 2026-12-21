"""Punto de entrada principal de la API FastAPI de SonrisaVerde (Renova Trust)."""

from __future__ import annotations

from contextlib import asynccontextmanager
import os
import psycopg
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.db import check_db_health, ensure_demo_tables, get_db
from app.core.access import User, _secret, org_code
from app.services import escrow
from app.services.stellar import verify_testnet_tx
from app.core.errors import register_error_handlers
from app.routers import ai_rag, campaigns, orgs, transparency

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_demo_tables()
    yield


app = FastAPI(
    lifespan=lifespan,
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "API REST Privacy-First del programa RENOVA (Fundación Reciclando Sonrisas) "
        "sobre Stellar Testnet con Escrow por hitos, Agentes IA seguros y RAG normativo."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)

app.include_router(orgs.router, prefix="/api", tags=["Organizaciones y Sello Renova"])
app.include_router(campaigns.router, prefix="/api", tags=["Campañas, Escrow e Hitos"])
app.include_router(transparency.router, prefix="/api", tags=["Transparencia Pública"])
app.include_router(ai_rag.router, prefix="/api", tags=["Agentes IA y RAG Normativo"])


@app.get("/api/health", tags=["Sistema"])
def health_check() -> dict[str, str | bool | None]:
    db_ok = check_db_health()
    return {
        "status": "ok" if db_ok else "degraded",
        "database_connected": db_ok,
        "stellar_network": settings.stellar_network,
        "mode": escrow.mode(),
        "contract_id": escrow.active_contract_id(),
    }


@app.get("/api/demo-access", tags=["Sistema"])
def demo_access_hints(conn: psycopg.Connection = Depends(get_db)) -> dict[str, object]:
    """Facilita el cambio rápido de rol durante la evaluación/demo del hackathon."""
    if os.getenv("ALLOW_DEMO_HINTS", "true").lower() not in {"1", "true", "yes"}:
        return {"enabled": False, "foundation_key": None, "org_keys": {}}
    rows = conn.execute("SELECT id FROM organizations ORDER BY id ASC").fetchall()
    return {
        "enabled": True,
        "foundation_key": _secret("FOUNDATION"),
        "org_keys": {str(r["id"]): org_code(r["id"]) for r in rows},
    }


@app.get("/api/session", tags=["Sistema"])
def session(user: User):
    return {
        "role": "foundation" if user.foundation else "organization" if user.org_id else "public",
        "org_id": user.org_id,
    }


@app.get("/api/stellar/transactions/{tx_hash}", tags=["Stellar Testnet"])
def verify_transaction(tx_hash: str):
    return {"network": "TESTNET", "successful": verify_testnet_tx(tx_hash)}
