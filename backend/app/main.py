"""Punto de entrada principal de la API FastAPI de SonrisaVerde (Renova Trust)."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.db import check_db_health
from app.core.errors import register_error_handlers
from app.routers import ai_rag, campaigns, orgs, transparency

settings = get_settings()

app = FastAPI(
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
def health_check() -> dict[str, str | bool]:
    db_ok = check_db_health()
    return {
        "status": "ok" if db_ok else "degraded",
        "database_connected": db_ok,
        "stellar_network": settings.stellar_network,
    }
