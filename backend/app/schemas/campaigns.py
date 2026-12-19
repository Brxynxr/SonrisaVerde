"""Contratos Pydantic para Campañas, Hitos, Donaciones y Evidencias."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class MilestoneCreateInput(BaseModel):
    order_index: int = Field(..., ge=1)
    title: str = Field(..., min_length=5, max_length=160)
    deliverable: str = Field(..., min_length=10, max_length=500)
    amount_cop: int = Field(..., gt=0)


class CampaignCreateRequest(BaseModel):
    org_id: int = Field(..., gt=0)
    title: str = Field(..., min_length=5, max_length=180)
    description: str = Field(..., min_length=15, max_length=2000)
    thematic_line: str = Field(..., min_length=3, max_length=80)
    goal_cop: int = Field(..., gt=0)
    escrow_contract_id: str | None = None
    milestones: list[MilestoneCreateInput] = Field(..., min_length=2, max_length=5)


class DonationCreateRequest(BaseModel):
    donor_alias: str = Field(..., min_length=3, max_length=120)
    donor_type: Literal["external", "foundation"] = "external"
    amount_cop: int = Field(..., gt=0)
    aml_verified: bool = True
    tx_hash: str = Field(..., min_length=8, max_length=128)


class EvidenceSubmitRequest(BaseModel):
    description: str = Field(..., min_length=10, max_length=2000)
    reported_amount_cop: int = Field(..., gt=0)
    file_name: str = Field(..., min_length=3, max_length=200)


class MilestoneApproveRequest(BaseModel):
    release_tx_hash: str = Field(..., min_length=8, max_length=128)
    foundation_notes: str = Field(default="Aprobado por Fundación Reciclando Sonrisas.", max_length=600)


class MilestoneRejectRequest(BaseModel):
    foundation_notes: str = Field(..., min_length=5, max_length=600)
