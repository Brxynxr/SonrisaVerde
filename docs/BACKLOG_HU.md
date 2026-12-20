# Backlog de Historias de Usuario — SonrisaVerde (Renova Trust)

> **10 HUs atómicas** sin colisiones entre **Breyner** y **Elian**.
> Cada HU terminada se documenta en `docs/HU-XX.md` (`.agents/skills/sonrisaverde-team-workflow/SKILL.md`).

---

## Mapa de Asignación

| ID | Título | Responsable | Carpeta | Fase | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **HU-01** | Docker Compose + PostgreSQL 16 + Seed Real | **Breyner** | `docker-compose.yml`, `database/` | Demo 1:00 p.m. | Completada |
| **HU-02** | Guardrail Anti-PII, SHA-256 y Copiloto IA | **Breyner** | `backend/app/ai/` | Demo 1:00 p.m. | Completada |
| **HU-03** | Auditor IA y RAG Normativo (DIAN/RENOVA) | **Breyner** | `backend/app/ai/`, `knowledge_base/` | Demo 1:00 p.m. | Completada |
| **HU-04** | Backend Core: Orgs, Módulos y Sello Renova | **Elian** | `backend/app/{core,models,routers}` | Demo 1:00 p.m. | Implementada y probada localmente |
| **HU-05** | Backend: Campañas, Escrow, Hitos y Certificados | **Elian** | `backend/app/routers/` | Demo 1:00 p.m. | Flujo local probado · falta validación en red |
| **HU-06** | Frontend Base, Portada y Wallet Stellar | **Breyner** | `frontend/src/{lib,components}` | Demo 1:00 p.m. | Completada |
| **HU-07** | Frontend: Panel Organización Comunitaria | **Breyner** | `frontend/src/pages/` | Demo 1:00 p.m. | Completada |
| **HU-08** | Frontend: Panel Fundación Reciclando Sonrisas | **Breyner** | `frontend/src/pages/` | Demo 1:00 p.m. | Completada |
| **HU-09** | Frontend: Donante, Transparencia y QA (`pytest`) | **Breyner** | `frontend/src/pages/`, `backend/tests/` | Demo 1:00 p.m. | Completada |
| **HU-10** | Backend: Rutas IA/RAG, Horizon Testnet y `README` | **Elian** | `backend/app/{routers,services}` | Entrega Dom | Horizon verificado · falta despliegue y prueba integral |

---

## Criterios Concisos por HU

### HU-01 — Docker Compose + PostgreSQL 16 + Seed Real (`Breyner`)
- **Entregables:** `docker-compose.yml` (`db`, `backend`, `frontend`), `.env.example`, `backend/Dockerfile`, `frontend/Dockerfile`, `database/init.sql`.
- **Listo cuando:** `docker compose config` pasa, PostgreSQL levanta sano (`pg_isready`), existen las 8 tablas *privacy-first* y está precargado *Tambores Verdes* (`\$1.000.000` en 3 hitos) + 5 reglamentos.

### HU-02 — Guardrail Anti-PII, SHA-256 y Copiloto IA (`Breyner`)
- **Entregables:** `backend/app/ai/pii_guard.py` y `backend/app/ai/copilot.py`.
- **Listo cuando:** detecta/enmascara cédulas, teléfonos, emails y menciones de menores; calcula `SHA-256` real; y el Copiloto genera borrador Pydantic con `sum(hitos) == goal_cop` y fallback local.

### HU-03 — Auditor IA y RAG Normativo DIAN/RENOVA (`Breyner`)
- **Entregables:** `backend/app/ai/auditor.py`, `backend/app/ai/rag.py`, `backend/app/knowledge_base/*.md` (5 documentos).
- **Listo cuando:** el RAG responde citando fuentes exactas (DIAN/ESAL, soportes, Ley 1581, SARLAFT, RENOVA) sin requerir internet, y el Auditor sugiere *aprobar / corregir* sin liberar fondos solo.

### HU-04 — Backend Core: Orgs, Módulos y Sello Renova (`Elian`)
- **Entregables:** `backend/app/{main.py,core/,models/,schemas/,routers/orgs.py}`.
- **Listo cuando:** `GET /api/health` verifica PostgreSQL, hay manejo RFC 7807, CRUD de orgs + roles adultos, actualización de 3 módulos y endpoints `/sello/{request,issue,revoke}`.

### HU-05 — Backend: Campañas, Escrow, Hitos y Certificados (`Elian`)
- **Entregables:** `backend/app/routers/{campaigns.py,milestones.py,transparency.py}`.
- **Listo cuando:** `POST /api/campaigns` devuelve `403` sin Sello activo y valida suma de hitos; registra donaciones al escrow, evidencias, aprobación/corrección de hitos, certificado y `/api/transparency`.

### HU-06 — Frontend Base, Portada y Wallet Stellar (`Breyner`)
- **Entregables:** proyecto `frontend/` (Vite + React + TS + Tailwind), layout con selector de rol, Portada de Reciclando Sonrisas, `lib/api.ts` y `lib/stellar.ts`.
- **Listo cuando:** `npm run build` pasa, detecta Varial/Freighter, valida `TESTNET`, incluye botón Friendbot y muestra errores amigables.

### HU-07 — Frontend: Panel Organización Comunitaria (`Breyner`)
- **Entregables:** vista de Organización (Perfil/Portafolio sin datos de menores, 3 módulos `0/3 → 3/3`, solicitud de Sello, Copiloto IA con candado si no hay sello, evidencias y chat RAG).
- **Listo cuando:** permite completar el recorrido de la organización de principio a fin mostrando alertas anti-PII en vivo.

### HU-08 — Frontend: Panel Fundación Reciclando Sonrisas (`Breyner`)
- **Entregables:** vista de Fundación (KPIs, emitir/revocar Sello Renova en Stellar, Auditor IA + aprobar/liberar o pedir corrección de hitos, y subir reglamentos al RAG).
- **Listo cuando:** la Fundación puede otorgar el sello y liberar un hito del escrow con `tx_hash` visible.

### HU-09 — Frontend: Donante, Transparencia y Suite QA (`Breyner`)
- **Entregables:** vista Donante (donación en Escrow COP ↔ USDC + Certificado imprimible), Tablero Público de Transparencia (`SHA-256` + Stellar Expert) y `backend/tests/` (`pytest`).
- **Listo cuando:** `pytest` y `npm run build` pasan con código 0 y se valida explícitamente cero PII en payloads on-chain.

### HU-10 — Backend: Rutas IA/RAG, Horizon Testnet y `README` (`Elian`)
- **Entregables:** `backend/app/routers/{ai.py,rag.py}`, verificación de `tx_hash` en Horizon Testnet (`backend/app/services/stellar.py`) y `README.md` final.
- **Listo cuando:** `/api/ai/*` y `/api/rag/*` están expuestos, los `tx_hash` de prueba se verifican en Testnet y el `README.md` documenta arquitectura y arranque Docker.
