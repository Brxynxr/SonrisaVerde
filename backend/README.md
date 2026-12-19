# Guía Rápida del Backend — SonrisaVerde (para Elian)

Esta carpeta ya tiene la **arquitectura base de FastAPI + PostgreSQL 16 + RFC 7807 + IA/RAG** lista y funcionando.

## 1. Estructura de carpetas

```text
backend/app/
├── main.py                # App FastAPI, CORS, registro de routers y GET /api/health
├── core/
│   ├── config.py          # Lee DATABASE_URL, CORS_ORIGINS, STELLAR_NETWORK desde .env
│   ├── db.py              # Dependencia get_db() para conectarte a PostgreSQL (psycopg v3)
│   └── errors.py          # ProblemDetailError (errores estándar RFC 7807)
├── schemas/
│   ├── orgs.py            # Contratos Pydantic de HU-04 (orgs, módulos, sello)
│   └── campaigns.py       # Contratos Pydantic de HU-05 (campañas, donaciones, evidencias, hitos)
├── routers/
│   ├── ai_rag.py          # YA LISTO: /api/ai/* y /api/rag/* conectados a app/ai/
│   ├── transparency.py    # YA LISTO: GET /api/transparency (cero PII)
│   ├── orgs.py            # TUYO (HU-04): GET ya funciona; completa POST y PATCH
│   └── campaigns.py       # TUYO (HU-05): GET ya funciona; completa POST de campañas/hitos/donaciones
├── services/              # TUYO (HU-10): verificación de tx_hash en Stellar Horizon Testnet
├── ai/                    # DE BREYNER (NO TOCAR): pii_guard, copilot, auditor, rag
└── knowledge_base/        # DE BREYNER (NO TOCAR): 5 reglamentos DIAN/ESAL/Ley 1581/RENOVA
```

## 2. Cómo correr el backend en 3 pasos

1. Levanta PostgreSQL 16 con Docker desde la raíz del repo:
   ```bash
   docker compose up -d db
   ```
2. Activa tu entorno virtual e instala dependencias:
   ```bash
   cd backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
3. Inicia FastAPI y abre Swagger UI en **`http://localhost:8000/docs`**:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

## 3. Qué te toca implementar exactamente

- **HU-04 (`app/routers/orgs.py`):**
  1. `POST /api/orgs`: insertar en `organizations`, crear `anon_id` (`RENOVA-ORG-00X`), insertar `members` en `org_members` y crear los 3 registros iniciales en `renova_modules` (`portfolio`, `projects`, `finance`).
  2. `PATCH /api/orgs/{org_id}/modules/{module_key}`: marcar módulo completado + guardar `artifact_summary`.
  3. `POST /api/orgs/{org_id}/sello/request`: validar que los 3 módulos estén `completed = TRUE` (si no, lanzar `ProblemDetailError(status_code=400, ...)`) y pasar `sello_status = 'pending'`.
  4. `POST /api/orgs/{org_id}/sello/issue` y `revoke`: actualizar `sello_status` y `sello_tx_hash`.
- **HU-05 (`app/routers/campaigns.py`):**
  1. `POST /api/campaigns`: verificar `sello_status == 'active'` (**si no, `403`**), validar `sum(hitos) == goal_cop` y pasar textos por `scan_and_redact_pii`.
  2. `POST /api/campaigns/{id}/donations`: insertar donación + generar folio único `CERT-RS-2026-XXXX`.
  3. `POST /api/milestones/{id}/evidence`: llamar a `audit_evidence(...)` de `app.ai.auditor`, guardar en `evidences` y pasar hito a `evidence_submitted`.
  4. `POST /api/milestones/{id}/approve` y `request-changes`: actualizar estado y `release_tx_hash`.
  5. `GET /api/donations/{donation_id}/certificate`: devolver datos del Certificado de Donación.
- **HU-10 (`app/services/stellar.py`):** consultar `https://horizon-testnet.stellar.org/transactions/{tx_hash}` con `httpx` para verificar transacciones reales.

> **Regla de commits:** haz commits de ≥10 líneas de código real, mensajes descriptivos de ≥4 palabras, máximo 1 cada 5 minutos y sube con `git pull --rebase origin main && git push origin main`.
