# IMPORTACIONES #

import re
import httpx

from app.core.errors import ProblemDetailError


# CONFIGURACION DE STELLAR TESTNET #

HORIZON_TESTNET_URL = "https://horizon-testnet.stellar.org"


# FUNCION PARA VERIFICAR TRANSACCIONES DE PRUEBA #


def verify_testnet_tx(tx_hash: str) -> bool:

    # NORMALIZAR HASH #

    tx_hash = tx_hash.strip().lower()

    # VALIDAR FORMATO DEL HASH #

    if not re.fullmatch(r"[a-f0-9]{64}", tx_hash):
        return False

    # CONFIGURAR URL DE CONSULTA #

    url = f"{HORIZON_TESTNET_URL}/transactions/{tx_hash}"

    try:
        # CONSULTAR TRANSACCION #

        response = httpx.get(url, timeout=10.0)

        # VALIDAR EXISTENCIA #

        if response.status_code == 404:
            return False

        # VALIDAR RESPUESTA DE HORIZON #

        response.raise_for_status()

        # OBTENER INFORMACION #

        transaction = response.json()
        if not isinstance(transaction, dict):
            raise ValueError("Respuesta no válida de Horizon")

        # VALIDAR RESULTADO DE LA TRANSACCION #

        return transaction.get("hash") == tx_hash and transaction.get("successful") is True

    except (httpx.HTTPError, ValueError) as error:
        raise ProblemDetailError(
            status_code=503,
            title="Error en Stellar Testnet",
            detail="No fue posible verificar la transacción.",
        ) from error
