# Sonrisa Verde — Plataforma RENOVA sobre Stellar Testnet

**De la capacitación al financiamiento: donaciones protegidas por hitos y verificables sobre Stellar Testnet.**

Evolución digital del programa **RENOVA** de la **Fundación Reciclando Sonrisas** (Barranquilla, Atlántico), construida para el **Reto Bloque Solidario** (QuillaBlocks & Reciclando Sonrisas).

---

## 1. Contrato Soroban Desplegado en Stellar Testnet

- **Red:** Stellar Testnet (el constructor del contrato rechaza cualquier otra red).
- **Contract ID:** `CDJL6JT3AZ76U5FTEMFZAPZGNMMAEP3HRNQR7SSMCOLKFZZPP36XTHII`
- **Explorador público:** https://stellar.expert/explorer/testnet/contract/CDJL6JT3AZ76U5FTEMFZAPZGNMMAEP3HRNQR7SSMCOLKFZZPP36XTHII
- **Código fuente Rust:** [contracts/renova/src/lib.rs](contracts/renova/src/lib.rs) (`seal`, `open`, `fund`, `release`, `budget`, `proof`).
- **WASM compilado:** `backend/contract/renova_escrow.wasm`.

### Evidencia Real Confirmada en Stellar Testnet
| Operación en Cadena | Organización / Campaña | Hash de Transacción (Testnet) |
| :--- | :--- | :--- |
| **Sello Renova (`seal`)** | `RENOVA-ORG-001` · Tambores Verdes del Atlántico | [`39d37e1d7aadc99b53aa60176454f08aff7b420beea472ff7fe33d5bae4c68aa`](https://stellar.expert/explorer/testnet/tx/39d37e1d7aadc99b53aa60176454f08aff7b420beea472ff7fe33d5bae4c68aa) |
| **Apertura Escrow (`open`)** | Tambores y Sonido (`$1.000.000 COP`) | [`dc59b30a617b73ced25e7e0ebcb6d14b01e4d779b5740ba9d3c6f8b5c054cfae`](https://stellar.expert/explorer/testnet/tx/dc59b30a617b73ced25e7e0ebcb6d14b01e4d779b5740ba9d3c6f8b5c054cfae) |
| **Donación en Escrow (`fund`)** | Aporte externo (`$700.000 COP`) | [`f53e94776084522fe9e98624bd6aafff66f70220235d0ae232a7707a8519edff`](https://stellar.expert/explorer/testnet/tx/f53e94776084522fe9e98624bd6aafff66f70220235d0ae232a7707a8519edff) |
| **Sello Renova (`seal`)** | `RENOVA-ORG-002` · Guardianes del Manglar | [`0854f11db610bdddd53d76860820a4ec59d250e42302022debcbcfb68c360cd5`](https://stellar.expert/explorer/testnet/tx/0854f11db610bdddd53d76860820a4ec59d250e42302022debcbcfb68c360cd5) |
| **Apertura Escrow (`open`)** | Vivero Mangle Rojo (`$1.200.000 COP`) | [`904a62c42635874430a35d14b5ad4adcf9026fc197410df2aafab4321ff18828`](https://stellar.expert/explorer/testnet/tx/904a62c42635874430a35d14b5ad4adcf9026fc197410df2aafab4321ff18828) |
| **Liberación Hito 1 (`release`)** | Hito 1 con huella `SHA-256` (`$600.000 COP`) | [`69190ed99b7fad6ffb71570d145f2c5a5db1f73cf6faa44883f925b5563cff9b`](https://stellar.expert/explorer/testnet/tx/69190ed99b7fad6ffb71570d145f2c5a5db1f73cf6faa44883f925b5563cff9b) |

> **Privacidad desde el diseño (Ley 1581 de 2012):** Ningún dato personal ni de menores va a la blockchain. En Stellar solo viven identificadores anónimos, montos de prueba, estado del Sello Renova y huellas criptográficas `SHA-256` de los soportes guardados off-chain.

---

## 2. Capacidades Principales

1. **Fortalecimiento RENOVA (3 Módulos):** Portafolio e Identidad, Formulación de Proyectos y Tablero Financiero. Sin completar los 3 módulos y obtener el **Sello Renova**, el sistema bloquea la creación de campañas (`403 Forbidden`).
2. **Copiloto IA Seguro + Guardrail Anti-PII (Groq + fallback local):** Estructura proyectos con hitos editables cuya suma coincide al peso exacto (`sum(hitos) == meta`), redactando correos, teléfonos, cédulas y menciones sensibles de menores antes de tocar la IA o la cadena.
3. **Escrow por Hitos en Soroban + Auditor IA (*Human-in-the-Loop*):** Las donaciones (mostradas en COP y USDC) quedan bloqueadas en el contrato. La organización sube evidencias con **Drag & Drop y cálculo real `SHA-256`**, el Auditor IA las evalúa contra el **RAG Normativo (DIAN / Ley 1581 / SARLAFT / RENOVA)**, y **solo la Fundación Reciclando Sonrisas** aprueba y libera cada tramo.
4. **Transparencia Pública + Verificador de Integridad `SHA-256`:** Cualquier ciudadano consulta fondos en escrow, liberaciones, perfiles públicos de impacto y puede arrastrar una factura para comprobar en su navegador si su `SHA-256` coincide con la huella registrada en Stellar.

---

## 3. Cómo Levantar el Proyecto

### Opción A — Docker Compose (Linux, macOS y Windows PowerShell)

```bash
cp .env.example .env
docker compose up -d --build --wait
docker compose exec backend python -m app.core.access
```

- **Frontend:** http://localhost:5173
- **API FastAPI + Swagger:** http://localhost:8000/docs
- **Healthcheck:** http://localhost:8000/api/health
- El tercer comando imprime los códigos de demostración para iniciar sesión como **Fundación** u **Organización** (no muestres las claves en el video).

### Opción B — Desarrollo Local por Separado (Linux / Windows)

1. **PostgreSQL 16:** `docker compose up -d db`
2. **Backend FastAPI:**
   ```bash
   cd backend
   python3 -m venv .venv
   source .venv/bin/activate   # En Windows PowerShell: .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
   *(Para activar transacciones reales en Stellar Testnet, define `RENOVA_MODE=testnet`, ejecuta `python -m app.services.escrow` una sola vez para desplegar/cargar el contrato y levanta `uvicorn` con `RENOVA_MODE=testnet`.)*
3. **Frontend Vite:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## 4. Verificación Automatizada (QA)

```bash
# Backend (IA, Anti-PII, RAG, Flujo completo, Permisos, Horizon y Soroban)
cd backend && PYTHONPATH=. pytest -v

# Frontend (TypeScript strict + Vite production bundle)
cd frontend && npm run build
```

---

## 5. Documentación de Referencia

- [RETO.md](RETO.md) — Enunciado del reto y rúbrica.
- [docs/DOCUMENTO_TECNICO_ES.md](docs/DOCUMENTO_TECNICO_ES.md) — Arquitectura, roles, modelo PostgreSQL y contratos REST.
- [docs/MEJORAS_ENTREGA_FINAL.md](docs/MEJORAS_ENTREGA_FINAL.md) — Plan de endurecimiento para la entrega final.
- [backend/README.md](backend/README.md) — Guía técnica del backend.
