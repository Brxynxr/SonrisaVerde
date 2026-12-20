"""Conexión limpia a PostgreSQL 16 usando psycopg (v3) con dict_row."""

from __future__ import annotations

from collections.abc import Generator
from typing import Any

import psycopg
from psycopg.rows import dict_row

from .config import get_settings


def get_db() -> Generator[psycopg.Connection[dict[str, Any]], None, None]:
    """Dependencia FastAPI: entrega una conexión PostgreSQL con filas tipo dict."""
    settings = get_settings()
    conn = psycopg.connect(settings.database_url, row_factory=dict_row)
    try:
        yield conn
    finally:
        conn.close()


def check_db_health() -> bool:
    """Ejecuta SELECT 1 para comprobar conectividad real con PostgreSQL."""
    settings = get_settings()
    try:
        with psycopg.connect(settings.database_url, connect_timeout=3) as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1")
                return cur.fetchone() is not None
    except Exception:
        return False


def ensure_demo_tables() -> None:
    # CREAR SOLO LAS DOS TABLAS ADICIONALES SI EL EQUIPO YA TIENE DATOS #
    from pathlib import Path

    with psycopg.connect(get_settings().database_url, connect_timeout=5) as conn:
        conn.execute("SELECT pg_advisory_xact_lock(276431, 1)")
        conn.execute(Path(__file__).with_name("upgrade.sql").read_text(encoding="utf-8"))
