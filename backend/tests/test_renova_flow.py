"""Recorrido de la demo aislado en una transacción que se revierte al terminar."""

import base64
from uuid import uuid4

import httpx
import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.rows import dict_row

from app.ai.pii_guard import compute_sha256
from app.core.access import _secret
from app.core.config import get_settings
from app.core.db import get_db
from app.core.errors import ProblemDetailError
from app.main import app
from app.services import stellar


@pytest.fixture()
def demo(monkeypatch):
    monkeypatch.setenv("RENOVA_MODE", "local")
    monkeypatch.setenv("AI_PROVIDER", "fallback")
    with (
        TestClient(app) as client,
        psycopg.connect(get_settings().database_url, row_factory=dict_row) as db,
    ):
        with db.transaction(force_rollback=True):
            app.dependency_overrides[get_db] = lambda: db
            try:
                yield client
            finally:
                app.dependency_overrides.pop(get_db)


ORG = dict(
    name="Huerta Escuela",
    municipality="Galapa",
    thematic_line="Conservación",
    story="Recuperamos zonas verdes en el municipio.",
    members=[dict(role_title="Coordinación", responsibility="Coordinar los talleres")],
)
SUPPORT = b"%PDF-1.4\n%test data"
EVIDENCE = dict(
    file_name="factura.pdf",
    description="Factura por material de siembra.",
    reported_amount_cop=60000,
    file_base64=base64.b64encode(SUPPORT).decode(),
)


def register(client):
    res = client.post("/api/orgs", json=ORG)
    assert res.status_code == 201, res.text
    org = res.json()
    assert org["anon_id"] == f"RENOVA-ORG-{org['id']:03d}"
    assert org["completed_modules"] == 0 and len(org["modules"]) == 3
    headers = {"X-Renova-Key": org["demo_access_code"], "X-Org-Id": str(org["id"])}
    return org["id"], headers, {"X-Renova-Key": _secret("FOUNDATION")}


def campaign(oid):
    return dict(
        org_id=oid,
        title="Vivero verde",
        thematic_line="Conservación",
        description="Material del vivero comunitario y jornada de siembra.",
        goal_cop=100000,
        milestones=[
            dict(title=f"Etapa {i}", order_index=i, deliverable="Factura de materiales", amount_cop=v)
            for i, v in enumerate((60000, 40000), 1)
        ],
    )


def ready(c):
    oid, org, foundation = register(c)
    path = f"/api/orgs/{oid}"
    assert c.post(path + "/sello/request", headers=org).status_code == 400
    assert c.post("/api/campaigns", headers=org, json=campaign(oid)).status_code == 403
    for key in ("portfolio", "projects", "finance"):
        assert c.patch(
            f"{path}/modules/{key}", headers=org, json={"artifact_summary": "Actividad realizada."}
        ).is_success
    assert c.post(path + "/sello/request", headers=org).json()["sello_status"] == "pending"
    assert c.post(path + "/sello/issue", headers=org).status_code == 403
    assert c.post(path + "/sello/issue", headers=foundation).json()["sello_status"] == "active"
    assert c.post(path + "/sello/issue", headers=foundation).status_code == 409
    return oid, org, foundation


def test_permissions_and_rollback(demo):
    c = demo
    oid, org, foundation = register(c)
    assert c.get("/api/session", headers={"X-Renova-Key": "invalida"}).status_code == 403
    assert c.post("/api/rag/documents", json={}).status_code == 403
    assert c.post(f"/api/orgs/{oid}/sello/issue", headers=foundation).status_code == 409
    assert (
        c.patch(
            f"/api/orgs/{oid + 1}/modules/finance",
            headers=org,
            json={"artifact_summary": "Taller listo."},
        ).status_code
        == 403
    )
    assert "has_rut" not in c.get(f"/api/orgs/{oid}?public=false").json()
    assert "has_rut" in c.get(f"/api/orgs/{oid}", headers=org).json()
    before = len(c.get("/api/orgs").json())
    bad = dict(ORG, members=[dict(role_title="Presidenta", responsibility="Correo info@example.org")])
    assert c.post("/api/orgs", json=bad).status_code == 422
    assert len(c.get("/api/orgs").json()) == before


def test_budget_and_pii(demo):
    c = demo
    oid, org, foundation = ready(c)
    bad = campaign(oid)
    bad["milestones"][1]["order_index"] = 1
    for body, status in [
        (bad, 400),
        (dict(campaign(oid), goal_cop=120000), 400),
        (dict(campaign(oid), title="Contacto correo@example.org"), 422),
    ]:
        assert c.post("/api/campaigns", headers=org, json=body).status_code == status
    assert not any(x["org_id"] == oid for x in c.get("/api/campaigns").json())
    assert (
        c.post(f"/api/orgs/{oid}/sello/revoke", headers=foundation).json()["sello_status"] == "revoked"
    )
    assert c.post("/api/campaigns", headers=org, json=campaign(oid)).status_code == 403


def test_funding_review_certificate_and_release(demo):
    c = demo
    oid, org, foundation = ready(c)
    result = c.post("/api/campaigns", headers=org, json=campaign(oid))
    assert result.status_code == 201, result.text
    camp = result.json()
    url = f"/api/campaigns/{camp['id']}"
    a, b = [f"/api/milestones/{m['id']}" for m in camp["milestones"]]
    donation = dict(amount_cop=100000, donor_alias="Equipo educativo", request_id=str(uuid4()))
    assert c.post(url + "/donations", json=dict(donation, tx_hash="f" * 64)).status_code == 422
    assert c.post(url + "/donations", json=dict(donation, donor_type="foundation")).status_code == 403
    assert c.post(url + "/donations", json=dict(donation, amount_cop=100001)).status_code == 409
    assert c.post(a + "/approve", headers=foundation, json={}).status_code == 409
    assert (
        c.post(
            a + "/evidence",
            headers=org,
            json=dict(EVIDENCE, description="Texto contacto privado@example.org"),
        ).status_code
        == 422
    )
    assert (
        c.post(a + "/evidence", headers=org, json=dict(EVIDENCE, reported_amount_cop=80000)).json()[
            "audit"
        ]["recommendation"]
        == "request_changes"
    )
    assert c.post(a + "/approve", headers=foundation, json={}).status_code == 409
    assert c.post(
        a + "/request-changes", headers=foundation, json={"foundation_notes": "Corregir el valor."}
    ).is_success
    ev = c.post(a + "/evidence", headers=org, json=EVIDENCE).json()
    assert ev["file_sha256"] == compute_sha256(SUPPORT)
    assert ev["audit"]["can_auto_release"] is False
    doc = f"/api/evidences/{ev['id']}/file"
    assert c.get(doc).status_code == 403
    assert c.get(doc, headers=foundation).content == SUPPORT
    assert c.post(a + "/approve", headers=foundation, json={}).status_code == 409
    gift = c.post(url + "/donations", json=donation)
    assert gift.status_code == 201, gift.text
    did = gift.json()["id"]
    assert c.post(url + "/donations", json=donation).json()["id"] == did
    assert c.post(url + "/donations", json=dict(donation, request_id=str(uuid4()))).status_code == 409
    cert = c.get(f"/api/donations/{did}/certificate").json()
    assert cert["certificate_folio"].startswith("CERT-RS-") and "donor_alias" not in cert
    assert "donor_alias" not in c.get(url).json()["donations"][0]
    assert c.get(url).json()["milestones"][0]["evidences"] == []
    assert c.post(
        b + "/evidence", headers=org, json=dict(EVIDENCE, reported_amount_cop=40000)
    ).is_success
    assert c.post(b + "/approve", headers=foundation, json={}).status_code == 409
    assert c.post(a + "/approve", headers=org, json={}).status_code == 403
    assert c.post(a + "/approve", headers=foundation, json={}).json()["status"] == "released"
    assert c.post(a + "/approve", headers=foundation, json={}).status_code == 409
    assert c.get(url).json()["escrow_balance_cop"] == 40000
    assert c.post(b + "/approve", headers=foundation, json={}).is_success
    final = c.get(url).json()
    assert final["status"] == "completed" and final["escrow_balance_cop"] == 0
    assert final["total_donated_cop"] == final["total_released_cop"] == 100000


@pytest.mark.parametrize(
    "status,body,success",
    [
        (200, {"hash": "a" * 64, "successful": True}, True),
        (200, {"hash": "a" * 64, "successful": False}, False),
        (404, {}, False),
        (200, {"hash": "b" * 64, "successful": True}, False),
    ],
)
def test_horizon(monkeypatch, status, body, success):
    def get(url, timeout):
        assert url == "https://horizon-testnet.stellar.org/transactions/" + "a" * 64
        return httpx.Response(status, request=httpx.Request("GET", url), json=body)

    monkeypatch.setattr(stellar.httpx, "get", get)
    assert stellar.verify_testnet_tx("A" * 64) is success
    assert not stellar.verify_testnet_tx("demo_1234")


def test_horizon_unavailable(monkeypatch):
    def fail(*args, **kwargs):
        raise httpx.ReadTimeout("offline")

    monkeypatch.setattr(stellar.httpx, "get", fail)
    with pytest.raises(ProblemDetailError) as error:
        stellar.verify_testnet_tx("a" * 64)
    assert error.value.status_code == 503


def test_testnet_without_contract_fails_closed(demo, monkeypatch, tmp_path):
    from app.services import escrow

    c = demo
    monkeypatch.setenv("RENOVA_MODE", "testnet")
    monkeypatch.setattr(escrow, "STATE", tmp_path / "missing.json")
    assert c.get("/api/campaigns").json() == []
    assert c.get("/api/transparency").json()["total_donated_cop"] == 0
    oid, org, foundation = register(c)
    path = f"/api/orgs/{oid}"
    for key in ("portfolio", "projects", "finance"):
        assert c.patch(
            f"{path}/modules/{key}", headers=org, json={"artifact_summary": "Actividad realizada."}
        ).is_success
    assert c.post(path + "/sello/request", headers=org).is_success
    assert c.post(path + "/sello/issue", headers=foundation).status_code == 503
    assert c.get(path).json()["sello_status"] == "pending"


def test_soroban_operation_roundtrip(monkeypatch, tmp_path):
    # DOBLE DE RPC: CONSTRUIR Y LEER XDR REAL SIN PUBLICAR EN LA RED #
    from types import SimpleNamespace
    from stellar_sdk import Keypair, Account, StrKey, scval, TransactionEnvelope
    from app.services import escrow
    from stellar_sdk.soroban_rpc import SendTransactionStatus, GetTransactionStatus

    contract = StrKey.encode_contract(bytes([3]) * 32)
    signer = Keypair.random()
    sent = []

    class Rpc:
        def load_account(self, pk):
            return Account(pk, 123)

        def prepare_transaction(self, tx):
            return tx

        def send_transaction(self, tx):
            sent.append(tx.to_xdr())
            return SimpleNamespace(status=SendTransactionStatus.PENDING, hash=tx.hash_hex())

        def get_transaction(self, h):
            return SimpleNamespace(
                status=GetTransactionStatus.SUCCESS if sent else GetTransactionStatus.NOT_FOUND,
                transaction_hash=h,
            )

    monkeypatch.setattr(escrow, "PRIVATE", tmp_path)
    monkeypatch.setattr(escrow.time, "sleep", lambda _: None)
    params = [scval.to_uint32(1), scval.to_uint32(2), scval.to_bytes(bytes([5]) * 32)]
    receipt = escrow._send(Rpc(), contract, signer, "release", params, "")
    assert receipt == escrow._send(Rpc(), contract, signer, "release", params, "")
    assert len(sent) == 1
    envelope = TransactionEnvelope.from_xdr(sent[0], escrow.NETWORK)
    assert envelope.hash_hex() == receipt
    args = envelope.transaction.operations[0].host_function.invoke_contract
    assert args.function_name.sc_symbol == b"release" and args.args == params
