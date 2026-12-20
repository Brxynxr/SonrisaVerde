# IMPORTACIONES #

from __future__ import annotations

import os
import secrets
import tempfile
import hmac
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Header
from app.core.config import get_settings
from app.core.errors import ProblemDetailError


# CLAVES LOCALES DE LA DEMO. NO SE ENVIAN EN EL CODIGO DE REACT #


@lru_cache
def _secret(role: str) -> str:
    get_settings()
    configured = os.getenv(role + "_KEY", "").strip()
    if configured:
        return configured
    folder = Path(tempfile.gettempdir()) / "sonrisaverde-local"
    folder.mkdir(mode=0o700, exist_ok=True)
    filename = folder / role
    try:
        with filename.open("x", encoding="utf-8") as fp:
            fp.write(secrets.token_urlsafe(18))
    except FileExistsError:
        pass
    return filename.read_text(encoding="utf-8").strip()


def org_code(org_id: int) -> str:
    key = _secret("ORGANIZATION").encode()
    return hmac.digest(key, f"org:{org_id}".encode(), "sha256").hex()[:16]


@dataclass(frozen=True)
class Actor:
    foundation: bool = False
    org_id: int | None = None

    def require_foundation(self):
        if not self.foundation:
            raise ProblemDetailError(
                status_code=403,
                title="Acceso restringido",
                detail="Se necesita la clave de la fundación.",
            )

    def require_org(self, org_id: int):
        if self.org_id != org_id:
            raise ProblemDetailError(
                status_code=403,
                title="Acceso restringido",
                detail="Ingresa con la clave de esta organización.",
            )


def actor(
    key: str = Header(default="", alias="X-Renova-Key"),
    org: int | None = Header(default=None, alias="X-Org-Id"),
) -> Actor:
    if not key and org is None:
        return Actor()
    expected = _secret("FOUNDATION") if org is None else org_code(org)
    if not key or not secrets.compare_digest(key.encode(), expected.encode()):
        raise ProblemDetailError(
            status_code=403,
            title="Acceso denegado",
            detail="Revisa el perfil y la clave de demostración.",
        )
    return Actor(foundation=org is None, org_id=org)


User = Annotated[Actor, Depends(actor)]


def only_foundation(user: User):
    user.require_foundation()


if __name__ == "__main__":
    import psycopg

    with psycopg.connect(get_settings().database_url) as db:
        print("Fundación:", _secret("FOUNDATION"))
        for number, name in db.execute("SELECT id, name FROM organizations ORDER BY id"):
            print(f"{number} · {name}: {org_code(number)}")
