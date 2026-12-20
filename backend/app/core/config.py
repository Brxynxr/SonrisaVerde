"""Configuración centralizada del backend leyendo variables de entorno."""

from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel


def _load_root_dotenv() -> None:
    """Carga .env de la raíz en desarrollo local si no existe en el entorno."""
    location = Path(__file__).resolve()
    # EN DOCKER EL MONTAJE ES /app/app/core, CON VARIABLES DE COMPOSE.
    if len(location.parents) <= 3:
        return
    env_path = location.parents[3] / ".env"
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


class Settings(BaseModel):
    app_name: str = "SonrisaVerde — Renova Trust API"
    app_version: str = "0.1.0"
    database_url: str
    cors_origins: list[str]
    stellar_network: str = "TESTNET"
    stellar_horizon_url: str = "https://horizon-testnet.stellar.org"
    cop_per_usdc: float = 4000.0


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    _load_root_dotenv()
    raw_origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    raw_db_url = os.getenv(
        "DATABASE_URL",
        "postgresql://renova_user:renova_dev_password_change_me@localhost:5432/sonrisaverde",
    )
    # Permite correr uvicorn directo en Windows/Linux sin cambiar .env (que usa @db: para Docker)
    if not Path("/.dockerenv").exists() and "@db:" in raw_db_url:
        raw_db_url = raw_db_url.replace("@db:", "@localhost:")

    return Settings(
        database_url=raw_db_url,
        cors_origins=[o.strip() for o in raw_origins.split(",") if o.strip()],
        stellar_network=os.getenv("STELLAR_NETWORK", "TESTNET"),
        stellar_horizon_url=os.getenv(
            "STELLAR_HORIZON_URL",
            "https://horizon-testnet.stellar.org",
        ),
        cop_per_usdc=float(os.getenv("COP_PER_USDC", "4000")),
    )
