"""Contratos Pydantic para Organizaciones, Módulos RENOVA y Sello Renova."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class OrgMemberInput(BaseModel):
    role_title: str = Field(..., min_length=3, max_length=100)
    responsibility: str = Field(..., min_length=5, max_length=240)


class OrgCreateRequest(BaseModel):
    name: str = Field(..., min_length=3, max_length=160)
    municipality: str = Field(..., min_length=3, max_length=100)
    thematic_line: Literal[
        "Economía Circular",
        "Conservación",
        "Turismo Sostenible",
        "Desarrollo Territorial",
    ]
    ods: list[str] = Field(default_factory=lambda: ["ODS 11", "ODS 17"])
    story: str = Field(..., min_length=15, max_length=1500)
    leader_role: str = Field(default="Líder Comunitario(a)", max_length=120)
    beneficiaries_count: int = Field(default=0, ge=0, le=2147483647)
    has_rut: bool = False
    has_chamber_commerce: bool = False
    stellar_public_key: str | None = Field(None, pattern=r"^G[A-Z2-7]{55}$")
    members: list[OrgMemberInput] = Field(default_factory=list)


class ModuleCompleteRequest(BaseModel):
    completed: bool = True
    artifact_summary: str = Field(..., min_length=5, max_length=600)


class SelloIssueRequest(BaseModel):
    sello_tx_hash: None = None


class RenovaModuleOut(BaseModel):
    module_key: str
    completed: bool
    artifact_summary: str
    completed_at: datetime | None = None
