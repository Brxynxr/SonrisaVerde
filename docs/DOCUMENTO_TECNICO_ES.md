> **Nota de implementación.** Este documento recoge el diseño inicial. La versión entregada usa un contrato propio de Soroban con XLM de prueba, credenciales de laboratorio y dos tablas auxiliares. Para el alcance efectivo, las rutas y las pruebas, consulta [el README actualizado](../README.md) y [HU-10](HU-10.md).

# Documento Técnico — SonrisaVerde (Renova Trust)

> **Fuente de verdad técnica del proyecto.** Alineado con `RETO.md` y `SonrisaVerde-propuesta.md`.
> Cualquier cambio en tablas SQL, endpoints o contratos debe reflejarse aquí para mantener sincronizados a **Breyner (Frontend / PostgreSQL / Docker / IA-RAG / QA)** y **Elian (Backend FastAPI / Stellar)**.

---

## 1. Visión y Arquitectura

**SonrisaVerde (Renova Trust)** conecta a las organizaciones comunitarias del Atlántico con la **Fundación Reciclando Sonrisas** y **donantes**, cubriendo el recorrido completo:
**Fortalecimiento (3 Módulos RENOVA) → Sello Renova On-Chain → Campaña con Copiloto IA → Donación en Escrow (Stellar Testnet) → Evidencia con Auditor IA + SHA-256 → Liberación por Hitos → Transparencia Pública y Certificado de Donación.**

### Stack Tecnológico y Servicios Docker (`docker-compose.yml`)
1. **`db` — PostgreSQL 16 (`postgres:16-alpine`):**
   - Persistencia relacional *privacy-first* inicializada automáticamente con `database/init.sql` (esquema + seed del caso real) y healthcheck `pg_isready`.
2. **`backend` — Python 3.12 + FastAPI (`backend/`):**
   - REST API con Pydantic v2, `psycopg` / SQLAlchemy, manejo de errores RFC 7807.
   - Módulo aislado de IA y RAG (`backend/app/ai/` + `backend/app/knowledge_base/`) mantenido por Breyner para que Elian solo lo importe desde los routers sin conflictos de merge.
3. **`frontend` — Vite + React + TypeScript + Tailwind CSS (`frontend/`):**
   - 5 vistas limpias (Light Mode), `@stellar/freighter-api` (Varial Wallet), `@stellar/stellar-sdk` y Trustless Work (Stellar Testnet).

### Separación de Carpetas (Cero Colisiones)
```text
SonrisaVerde/
├── docker-compose.yml           # [Breyner] Orquestación db + backend + frontend
├── .env.example                 # [Breyner] Variables de entorno sin secretos
├── database/
│   └── init.sql                 # [Breyner] Esquema PostgreSQL + seed real
├── backend/
│   ├── Dockerfile               # [Breyner]
│   ├── requirements.txt         # [Compartido]
│   ├── app/
│   │   ├── main.py              # [Elian] App FastAPI, CORS, RFC 7807
│   │   ├── core/                # [Elian] Config, conexión PostgreSQL
│   │   ├── models/              # [Elian] Acceso a datos / consultas SQL
│   │   ├── schemas/             # [Elian] Contratos Pydantic REST
│   │   ├── routers/             # [Elian] Endpoints REST (/api/...)
│   │   ├── services/            # [Elian] Lógica de negocio + verificación Stellar
│   │   ├── ai/                  # [Breyner] pii_guard.py, copilot.py, auditor.py, rag.py
│   │   └── knowledge_base/      # [Breyner] Documentos normativos DIAN/ESAL/RENOVA (.md)
│   └── tests/                   # [Breyner] Suite pytest y QA
└── frontend/                    # [Breyner] Vite + React + TS + Tailwind + Stellar Wallet
```

---

## 2. Roles del Sistema (3 Roles + Vista Pública)

| Rol | Identificador | Capacidades Clave |
| :--- | :--- | :--- |
| **Organización Comunitaria** | `organization` | Registro del líder + roles adultos off-chain (sin menores), completar 3 módulos RENOVA, solicitar Sello Renova, usar Copiloto IA para crear campaña (solo con sello activo), subir evidencias por hito y consultar RAG normativo. |
| **Fundación Reciclando Sonrisas** | `foundation` | KPIs de vigilancia, emitir/revocar **Sello Renova** on-chain, revisar evidencias con **Auditor IA**, aprobar y liberar hitos del Escrow (o solicitar corrección), cofinanciar campañas, emitir Certificados de Donación y cargar reglamentos al RAG. |
| **Donante** | `donor` | Explorar campañas verificadas con Sello Renova, donar al Escrow en Stellar Testnet (COP ↔ USDC), descargar Certificado de Donación y seguir hitos en vivo. |
| **Vista Pública** | `public` | Solo lectura (sin login): Tablero de Transparencia, perfil público de impacto, verificación de Sello Renova, hashes `SHA-256` y enlaces a Stellar Expert Testnet. |

---

## 3. Arquitectura Privacy-First (Regla de Oro)

| Off-Chain (`PostgreSQL` en `db`) | On-Chain (`Stellar Testnet`) |
| :--- | :--- |
| Datos del líder, RUT, Cámara de Comercio, municipio | `anon_id` (ej. `RENOVA-ORG-001`) + estado del Sello Renova |
| Roles adultos del equipo y conteo de beneficiarios (nunca datos de menores) | Estado del Escrow y montos por hito |
| Archivos/facturas de evidencia y notas de auditoría | Hash `SHA-256` de cada evidencia aprobada |
| Borradores del Copiloto IA y dictámenes del Auditor IA | `tx_hash` de depósitos y liberaciones parciales |
| Certificados de donación (folio interno) | `tx_hash` verificable en Stellar Expert Testnet |

---

## 4. Modelo de Datos PostgreSQL (`database/init.sql`)

- `organizations`: `id (SERIAL PK)`, `anon_id (VARCHAR UNIQUE)`, `name`, `municipality`, `thematic_line`, `ods (JSONB)`, `story`, `leader_role`, `beneficiaries_count`, `has_rut (BOOLEAN)`, `has_chamber_commerce (BOOLEAN)`, `stellar_public_key`, `sello_status` (`none` | `pending` | `active` | `revoked`), `sello_tx_hash`, `created_at`.
- `org_members`: `id`, `org_id (FK)`, `role_title`, `responsibility` *(solo roles adultos off-chain; sin documentos ni datos de menores)*.
- `renova_modules`: `id`, `org_id (FK)`, `module_key` (`portfolio` | `projects` | `finance`), `completed (BOOLEAN)`, `artifact_summary`, `completed_at`, `UNIQUE(org_id, module_key)`.
- `campaigns`: `id`, `org_id (FK)`, `title`, `description`, `thematic_line`, `goal_cop (BIGINT)`, `goal_usdc (NUMERIC(12,2))`, `escrow_contract_id`, `status` (`draft` | `active` | `funded` | `completed`), `created_at`.
- `milestones`: `id`, `campaign_id (FK)`, `order_index`, `title`, `deliverable`, `amount_cop (BIGINT)`, `amount_usdc (NUMERIC(12,2))`, `status` (`locked` | `evidence_submitted` | `changes_requested` | `released`), `evidence_sha256`, `release_tx_hash`.
- `evidences`: `id`, `milestone_id (FK)`, `description`, `reported_amount_cop (BIGINT)`, `file_name`, `file_sha256`, `pii_clean (BOOLEAN)`, `pii_warnings (JSONB)`, `ai_recommendation`, `ai_notes`, `foundation_notes`, `created_at`.
- `donations`: `id`, `campaign_id (FK)`, `donor_alias`, `donor_type` (`external` | `foundation`), `amount_cop (BIGINT)`, `amount_usdc (NUMERIC(12,2))`, `aml_verified (BOOLEAN)`, `tx_hash`, `certificate_folio (UNIQUE)`, `created_at`.
- `regulations`: `id`, `slug (UNIQUE)`, `title`, `category`, `content`, `source_label`, `uploaded_by`, `created_at`.

### Escenario Multi-Etapa Precargado (Seed en `database/init.sql`)
1. **Organización 1 (`RENOVA-ORG-001` — *Tambores Verdes del Atlántico*, Puerto Colombia, Economía Circular):** 3/3 módulos, **Sello Renova `active`**, campaña real del reto (*"Tambores y Sonido para Reciclaje con Ritmo"* — **\$1.000.000 COP / 250.00 USDC**), 2 donaciones en Escrow (`\$700k` externo + `\$300k` cofinanciación Fundación) y 3 hitos en sus 3 estados:
   - Hito 1 (**\$500.000 COP**): `released` (aprobado, con factura y `file_sha256`).
   - Hito 2 (**\$250.000 COP**): `evidence_submitted` (listo para Auditor IA + liberación en vivo).
   - Hito 3 (**\$250.000 COP**): `locked` (protegido en Escrow).
2. **Organización 2 (`RENOVA-ORG-002` — *Guardianes del Manglar de Mallorquín*, Barranquilla, Conservación):** 3/3 módulos, **Sello Renova `pending`** (lista para emitir el sello on-chain en vivo y lanzar campaña con Copiloto IA).
3. **Organización 3 (`RENOVA-ORG-003` — *Artesanas del Totumo Sostenible*, Usiacurí, Turismo Sostenible):** 2/3 módulos (falta `finance`), **Sello Renova `none`** (demuestra bloqueo `403` antes de completar RENOVA).
4. **5 Reglamentos base en `regulations`:** DIAN/ESAL, Soportes Contables, Ley 1581 (Habeas Data y Menores), Debida Diligencia SARLAFT y Reglamento Operativo RENOVA.

---

## 5. Contratos de API REST (`http://localhost:8000`)

Todos los errores siguen formato estructurado RFC 7807 (`type`, `title`, `status`, `detail`).

### Salud y Transparencia
- `GET /api/health` → estado del backend y conexión PostgreSQL.
- `GET /api/transparency` → métricas agregadas (total en escrow, total liberado, campañas activas, Sellos Renova, historial de hitos liberados con `evidence_sha256` y `tx_hash`).

### Organizaciones y Sello Renova
- `GET /api/orgs` / `GET /api/orgs/{org_id}` → listado/detalle (`public=true` oculta RUT/Cámara de Comercio).
- `POST /api/orgs` → crea organización + roles adultos + inicializa 3 módulos RENOVA.
- `PATCH /api/orgs/{org_id}/modules/{module_key}` → marca módulo completado con resumen de artefacto.
- `POST /api/orgs/{org_id}/sello/request` → requiere 3/3 módulos completados; pasa a `pending`.
- `POST /api/orgs/{org_id}/sello/issue` → Fundación registra `sello_tx_hash` (Stellar Testnet) y pasa a `active`.
- `POST /api/orgs/{org_id}/sello/revoke` → Fundación revoca sello (`revoked`).

### Campañas, Escrow, Evidencias y Certificados
- `GET /api/campaigns` / `GET /api/campaigns/{campaign_id}` → detalle con hitos, donaciones y evidencias.
- `POST /api/campaigns` → **bloqueado con `403` si `sello_status != active`**; valida `sum(hitos) == goal_cop` y pasa por `pii_guard`.
- `POST /api/campaigns/{campaign_id}/donations` → registra aporte protegido en escrow (`tx_hash` Stellar Testnet) y genera `certificate_folio`.
- `GET /api/donations/{donation_id}/certificate` → datos completos del Certificado de Donación emitido a nombre de Reciclando Sonrisas.
- `POST /api/milestones/{milestone_id}/evidence` → sube evidencia, corre `pii_guard`, calcula `SHA-256` real y ejecuta el **Auditor IA**.
- `POST /api/milestones/{milestone_id}/approve` → Fundación aprueba y guarda `release_tx_hash` de Stellar Testnet (pasa a `released`).
- `POST /api/milestones/{milestone_id}/request-changes` → Fundación solicita corrección con comentario (pasa a `changes_requested`).

### Agentes IA Seguros y RAG Normativo
- `POST /api/ai/formulate-campaign` → recibe necesidad en lenguaje natural + meta COP → devuelve borrador estructurado (sin guardar) con hitos validados + reporte anti-PII.
- `POST /api/ai/audit-evidence` → evalúa coherencia monto/concepto + reglas RAG + PII (*solo recomendación*).
- `GET /api/rag/documents` / `POST /api/rag/documents` → lista o agrega reglamentos (DIAN/ESAL/RENOVA).
- `POST /api/rag/query` → responde pregunta normativa citando fragmentos exactos de la base de conocimiento.

---

## 6. Manejo de Errores Obligatorio (Frontend + Stellar)
- **Wallet no instalada:** aviso claro con enlace directo a `https://varialwallet.com` y modo de inspección controlada.
- **Red incorrecta:** validación explícita de `TESTNET` antes de firmar.
- **Saldo insuficiente en Testnet:** botón directo para fondear cuenta vía **Friendbot** (`https://friendbot.stellar.org`).
- **Rechazo de firma / timeout:** mensaje amigable sin perder datos del formulario.
- **Bloqueo Anti-PII:** alerta visible antes de guardar o enviar si el texto contiene cédula, teléfono, correo o mención sensible de menores.
