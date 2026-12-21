"""Dos modos separados. Las claves efímeras del laboratorio solo sirven para Testnet."""

from __future__ import annotations

import hashlib
import json
import os
import time
from pathlib import Path
from uuid import uuid4

import httpx
from stellar_sdk import (
    Asset,
    Keypair,
    Network,
    SorobanServer,
    TransactionBuilder,
    TransactionEnvelope,
    scval,
)
from stellar_sdk.client.requests_client import RequestsClient
from stellar_sdk.contract import ContractClient
from stellar_sdk.soroban_rpc import GetTransactionStatus, SendTransactionStatus

from app.core.config import get_settings
from app.core.errors import ProblemDetailError
from app.services.common import check
from app.services.stellar import verify_testnet_tx

# RED Y CUENTAS AISLADAS. NUNCA SE ACEPTAN SEMILLAS NI DESTINOS DEL NAVEGADOR #

NETWORK = Network.TESTNET_NETWORK_PASSPHRASE
RPC = "https://soroban-testnet.stellar.org"
BASE = Path(__file__).resolve().parents[2]
PRIVATE = Path(os.getenv("RENOVA_LAB_DIR", str(BASE / ".testnet")))
STATE = PRIVATE / "laboratorio.json"
WASM = BASE / "contract" / "renova_escrow.wasm"
# ESCALA DIDACTICA: 1.000.000 COP SIMULADOS = 1 XLM DE PRUEBA #
UNITS = 10


def mode() -> str:
    settings = get_settings()
    value = os.getenv("RENOVA_MODE", "local").lower()
    check(
        settings.stellar_network.upper() == "TESTNET" and value in {"local", "testnet"},
        503,
        "Se admite únicamente la demo local o Stellar Testnet.",
    )
    return value


def server():
    return SorobanServer(RPC, client=RequestsClient(num_retries=0, request_timeout=12, post_timeout=15))


def _save(path: Path, value: dict):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value), encoding="utf-8")
    tmp.chmod(0o600)
    tmp.replace(path)


def setup():
    # DESPLIEGUE OPCIONAL Y EXPLICITO, FUERA DEL ARRANQUE DE LA API #
    check(mode() == "testnet" and WASM.is_file(), 400, "Activa el modo testnet y revisa el WASM.")
    PRIVATE.mkdir(mode=0o700, exist_ok=True)
    if not STATE.exists():
        _save(STATE, {role: Keypair.random().secret for role in ("foundation", "external", "recipient")})
    config = json.loads(STATE.read_text())
    if config.get("contract"):
        return config["contract"]
    keys = [Keypair.from_secret(config[role]) for role in ("foundation", "external", "recipient")]
    with server() as rpc:
        check(rpc.get_network().passphrase == NETWORK, 503, "La red no coincide con Testnet.")
        for key in keys:
            base = "https://horizon-testnet.stellar.org/accounts/"
            result = httpx.get(base + key.public_key, timeout=15)
            if result.status_code == 404:
                httpx.get(
                    "https://friendbot.stellar.org", params={"addr": key.public_key}, timeout=45
                ).raise_for_status()
            else:
                result.raise_for_status()
        admin = keys[0]
        opts = dict(
            source=admin.public_key, signer=admin, soroban_server=rpc, network_passphrase=NETWORK
        )
        wasm_id = ContractClient.upload_contract_wasm(WASM.read_bytes(), **opts)
        args = [scval.to_address(key.public_key) for key in keys]
        args.append(scval.to_address(Asset.native().contract_id(NETWORK)))
        config["contract"] = ContractClient.create_contract(wasm_id, constructor_args=args, **opts)
        _save(STATE, config)
    return config["contract"]


def _config():
    check(STATE.is_file(), 503, "Primero prepara el contrato de prueba con el comando del README.")
    config = json.loads(STATE.read_text())
    check(config.get("contract"), 503, "El contrato de prueba aún no está listo.")
    return config


def contract_id() -> str:
    return _config()["contract"] if mode() == "testnet" else "demo_local_" + uuid4().hex


def active_contract_id() -> str | None:
    if mode() != "testnet" or not STATE.is_file():
        return None
    try:
        return json.loads(STATE.read_text()).get("contract")
    except Exception:
        return None


def matches_mode(ref: str | None) -> bool:
    if mode() == "local":
        return bool(ref and ref.startswith(("CDEMO", "demo_")))
    return bool(ref and STATE.exists() and ref == _config()["contract"])


def check_campaign(campaign):
    ref = campaign.get("escrow_contract_id") or ""
    check(
        matches_mode(ref),
        409,
        "Esta campaña pertenece a otra demo. Crea una campaña nueva en el modo actual.",
    )


def _send(rpc, contract, signer, action, args, tag):
    # CONSERVAR EL MISMO SOBRE FIRMADO SI SE INTERRUMPE LA CONFIRMACION #
    digest = hashlib.sha256(
        (contract + action + tag + signer.public_key).encode()
        + b"".join(item.to_xdr_bytes() for item in args)
    ).hexdigest()
    path = PRIVATE / (digest + ".json")
    if path.exists():
        saved = json.loads(path.read_text())
        envelope = TransactionEnvelope.from_xdr(saved["xdr"], NETWORK)
        if saved.get("confirmed"):
            return envelope.hash_hex()
    else:
        builder = TransactionBuilder(rpc.load_account(signer.public_key), NETWORK, base_fee=100)
        unsigned = (
            builder.append_invoke_contract_function_op(contract, action, args).set_timeout(120).build()
        )
        envelope = rpc.prepare_transaction(unsigned)
        envelope.sign(signer)
        _save(path, {"xdr": envelope.to_xdr()})

    digest_tx = envelope.hash_hex()
    result = rpc.get_transaction(digest_tx)
    if result.status == GetTransactionStatus.NOT_FOUND:
        sent = rpc.send_transaction(envelope)
        if sent.status == SendTransactionStatus.ERROR:
            check(
                verify_testnet_tx(digest_tx),
                409,
                "Testnet rechazó la operación. Revisa el comprobante local.",
            )
        else:
            check(sent.hash == digest_tx, 503, "La referencia de la transacción no coincide.")
            for _ in range(20):
                time.sleep(1)
                result = rpc.get_transaction(digest_tx)
                if result.status != GetTransactionStatus.NOT_FOUND:
                    break
    if result.status == GetTransactionStatus.FAILED:
        path.unlink(missing_ok=True)
        check(False, 409, "El contrato rechazó la acción. Comprueba sello, orden y saldo.")
    # EL HASH SE CALCULA SOBRE LA LLAMADA LOCAL, NUNCA LO ELIGE EL CLIENTE #
    if result.status != GetTransactionStatus.SUCCESS:
        check(verify_testnet_tx(digest_tx), 503, "Confirmación pendiente. Reintenta la misma acción.")
    else:
        check(result.transaction_hash == digest_tx, 503, "La respuesta del RPC no corresponde al envío.")
    _save(path, {"xdr": envelope.to_xdr(), "confirmed": True})
    return digest_tx


def _invoke(conn, action, args, role="foundation", tag=""):
    if mode() == "local":
        return "demo_" + action + "_" + uuid4().hex
    config = _config()
    try:
        # SERIALIZAR LAS SECUENCIAS DE LAS CUENTAS DE LABORATORIO #
        conn.execute("SELECT pg_advisory_xact_lock(276431)")
        signer = Keypair.from_secret(config[role])
        with server() as rpc:
            check(rpc.get_network().passphrase == NETWORK, 503, "Red no válida.")
            return _send(rpc, config["contract"], signer, action, args, tag)
    except ProblemDetailError:
        raise
    except Exception as exc:
        raise ProblemDetailError(
            status_code=503,
            title="Stellar Testnet",
            detail="No se confirmó la operación en Testnet. Revisa la conexión y el despliegue.",
        ) from exc


def seal(conn, org, active):
    previous = org["sello_tx_hash"] or "initial"
    return _invoke(conn, "seal", [scval.to_uint32(org["id"]), scval.to_bool(active)], tag=previous)


def open_budget(conn, campaign, amounts):
    return _invoke(
        conn,
        "open",
        [
            scval.to_uint32(campaign["id"]),
            scval.to_uint32(campaign["org_id"]),
            scval.to_vec([scval.to_int128(cop * UNITS) for cop in amounts]),
        ],
    )


def fund(conn, campaign, amount, role, reference):
    check_campaign(campaign)
    if mode() == "local":
        return "demo_fund_" + reference.hex
    signer = Keypair.from_secret(_config()[role])
    return _invoke(
        conn,
        "fund",
        [
            scval.to_uint32(campaign["id"]),
            scval.to_address(signer.public_key),
            scval.to_int128(amount * UNITS),
            scval.to_bytes(hashlib.sha256(reference.bytes).digest()),
        ],
        role,
    )


def release(conn, campaign, milestone):
    check_campaign(campaign)
    return _invoke(
        conn,
        "release",
        [
            scval.to_uint32(campaign["id"]),
            scval.to_uint32(milestone["order_index"]),
            scval.to_bytes(bytes.fromhex(milestone["evidence_sha256"])),
        ],
    )


if __name__ == "__main__":
    print("Contrato de Stellar Testnet:", setup())
