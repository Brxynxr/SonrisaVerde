"""Pruebas unitarias y de integración para HU-02 (Anti-PII, SHA-256 y Copiloto IA)."""

from __future__ import annotations

import os
from pathlib import Path

from app.ai.copilot import CampaignDraftRequest, formulate_campaign
from app.ai.pii_guard import assert_onchain_safe, compute_sha256, scan_and_redact_pii


def test_pii_guard_clean_text_passes() -> None:
    text = (
        "Colectivo comunitario en Puerto Colombia solicita tambores ecológicos y "
        "cabina de sonido para jornadas ambientales de reciclaje."
    )
    result = scan_and_redact_pii(text)
    assert result.pii_clean is True
    assert result.warnings == []
    assert result.redacted_text == text


def test_pii_guard_redacts_sensitive_data_and_minors() -> None:
    raw = (
        "Contacto lider@ejemplo.com, tel 3157189059, C.C. 1045678912, "
        "Cra. 53 #53-105, el niño Juan Pérez sale en fotos de los niños."
    )
    result = scan_and_redact_pii(raw)
    assert result.pii_clean is False
    assert len(result.warnings) >= 5
    assert "lider@ejemplo.com" not in result.redacted_text
    assert "3157189059" not in result.redacted_text
    assert "1045678912" not in result.redacted_text
    assert "Juan Pérez" not in result.redacted_text
    assert "[EMAIL-REDACTED]" in result.redacted_text
    assert "[ID-REDACTED]" in result.redacted_text
    assert "[PHONE-REDACTED]" in result.redacted_text


def test_compute_sha256_is_deterministic() -> None:
    digest = compute_sha256(b"factura_fe4821_tambores")
    assert len(digest) == 64
    assert digest == compute_sha256("factura_fe4821_tambores")


def test_assert_onchain_safe_blocks_pii_and_allows_anonymous_payload() -> None:
    safe_payload = {
        "anon_id": "RENOVA-ORG-001",
        "sello_status": "active",
        "milestone_amount_cop": 500000,
        "evidence_sha256": compute_sha256("soporte-hito-1"),
    }
    assert assert_onchain_safe(safe_payload).pii_clean is True

    unsafe_payload = {
        "anon_id": "RENOVA-ORG-001",
        "donor_email": "donante@correo.com",
    }
    unsafe_result = assert_onchain_safe(unsafe_payload)
    assert unsafe_result.pii_clean is False
    assert len(unsafe_result.warnings) == 1


def test_copilot_fallback_reconciles_exact_sum_and_redacts_pii() -> None:
    req = CampaignDraftRequest(
        need_description=(
            "Somos un grupo comunitario en Puerto Colombia que necesita tambores y sonido "
            "para reciclaje, escribir a correo@test.com o llamar al 3001234567."
        ),
        goal_cop=1_000_000,
        municipality="Puerto Colombia",
        milestones_count=3,
    )
    draft = formulate_campaign(req, use_external_llm=False)

    assert draft.provider_used == "fallback"
    assert draft.requires_human_confirmation is True
    assert draft.pii_clean is False
    assert len(draft.pii_warnings) >= 2
    assert "correo@test.com" not in draft.description
    assert "3001234567" not in draft.description
    assert len(draft.milestones) == 3
    assert sum(m.amount_cop for m in draft.milestones) == 1_000_000
    assert draft.thematic_line == "Economía Circular"


def test_copilot_handles_non_divisible_goal_exact_sum() -> None:
    req = CampaignDraftRequest(
        need_description="Construcción de vivero comunitario de mangle rojo en Ciénaga de Mallorquín.",
        goal_cop=1_000_001,
        municipality="Barranquilla",
        milestones_count=4,
    )
    draft = formulate_campaign(req, use_external_llm=False)
    assert len(draft.milestones) == 4
    assert sum(m.amount_cop for m in draft.milestones) == 1_000_001
    assert all(m.amount_cop > 0 for m in draft.milestones)
    assert draft.thematic_line == "Conservación"


def test_copilot_live_groq_integration_if_key_present() -> None:
    env_file = Path(__file__).resolve().parents[2] / ".env"
    if not os.getenv("GROQ_API_KEY") and env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith("GROQ_API_KEY="):
                os.environ["GROQ_API_KEY"] = line.split("=", 1)[1].strip()
                break

    if not os.getenv("GROQ_API_KEY"):
        return

    req = CampaignDraftRequest(
        need_description=(
            "Colectivo ribereño necesita montar un vivero comunitario de mangle rojo "
            "con señalización ecológica y jornada de siembra en Mallorquín."
        ),
        goal_cop=1_600_000,
        municipality="Barranquilla, Atlántico",
        milestones_count=3,
    )
    draft = formulate_campaign(req, use_external_llm=True)
    assert draft.provider_used == "groq"
    assert draft.requires_human_confirmation is True
    assert draft.pii_clean is True
    assert len(draft.milestones) == 3
    assert sum(m.amount_cop for m in draft.milestones) == 1_600_000
