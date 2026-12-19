# SonrisaVerde — Renova Trust

**De la capacitación al financiamiento: donaciones protegidas y verificables sobre Stellar Testnet.**

Evolución digital del programa **RENOVA** de la **Fundación Reciclando Sonrisas**, construida para el **Reto Bloque Solidario** (QuillaBlocks & Reciclando Sonrisas, Barranquilla).

---

## 1. ¿Qué resuelve?

Las organizaciones comunitarias del Atlántico tienen liderazgo y arraigo territorial, pero enfrentan brechas administrativas, contables y de financiamiento. Como entidad vigilada, **Reciclando Sonrisas** necesita demostrar que cada peso donado se ejecutó con trazabilidad y sin exponer datos personales en blockchain.

**SonrisaVerde (Renova Trust)** cubre el recorrido completo en 5 etapas:
1. **Fortalecimiento (3 Módulos RENOVA):** Portafolio e Identidad, Formulación de Proyectos y Tablero Financiero.
2. **Sello Renova On-Chain:** Credencial verificable emitida por Reciclando Sonrisas en **Stellar Testnet** ligada solo a un ID anónimo (`RENOVA-ORG-XXX`, cero PII). Sin sello activo no se pueden publicar campañas.
3. **Campaña con Copiloto IA Seguro:** Convierte la necesidad comunitaria en presupuesto e hitos validados (`sum(hitos) == meta`) pasando por filtro **Anti-PII**.
4. **Donación Protegida en Escrow + Auditor IA + RAG Normativo:** Los aportes (COP ↔ USDC) quedan en escrow sobre Stellar Testnet y se liberan por hitos tras revisión asistida por **Auditor IA**, hash **SHA-256** de la evidencia y aprobación humana de la Fundación. Incluye un **RAG Normativo Compartido** (DIAN/ESAL, soportes contables, Ley 1581, SARLAFT y RENOVA).
5. **Transparencia Pública y Certificado de Donación:** Consulta abierta de fondos en escrow, montos liberados, hashes `SHA-256`, enlaces a Stellar Expert Testnet y certificados descargables.

---

## 2. Arquitectura y Propiedad del Equipo

| Componente | Tecnología | Carpeta | Responsable |
| :--- | :--- | :--- | :--- |
| **Base de Datos** | PostgreSQL 16 (`postgres:16.4-alpine`) | `database/init.sql` | Breyner |
| **Infraestructura** | Docker Compose + Dockerfiles | `docker-compose.yml`, `.env.example` | Breyner |
| **IA Segura + RAG** | Python (Anti-PII, SHA-256, Copiloto, Auditor, RAG) | `backend/app/ai/`, `backend/app/knowledge_base/` | Breyner |
| **Frontend + Wallet** | Vite + React + TypeScript + Tailwind + Varial/Freighter | `frontend/` | Breyner |
| **QA** | Pytest + pruebas anti-PII y flujo E2E | `backend/tests/` | Breyner |
| **Backend REST + Stellar** | Python 3.12 + FastAPI + Pydantic v2 + Horizon Testnet | `backend/app/{main.py,core,models,schemas,routers,services}` | Elian |

### Regla de Oro (*Privacy-First*)
- **Off-chain (PostgreSQL):** datos operativos, RUT/Cámara de Comercio, roles adultos responsables, facturas/soportes y folios de certificado. **Nunca se almacenan datos personales de menores.**
- **On-chain (Stellar Testnet):** solo `anon_id`, estado del Sello Renova, estado del escrow, montos por hito y hash `SHA-256` de la evidencia aprobada.

---

## 3. Documentación del Proyecto

- **Contexto del reto y rúbrica:** [RETO.md](./RETO.md)
- **Propuesta funcional:** [SonrisaVerde-propuesta.md](./SonrisaVerde-propuesta.md)
- **Documento técnico (contratos SQL, REST y roles):** [docs/DOCUMENTO_TECNICO_ES.md](./docs/DOCUMENTO_TECNICO_ES.md)
- **Backlog de Historias de Usuario (HU-01 a HU-10):** [docs/BACKLOG_HU.md](./docs/BACKLOG_HU.md)
- **Flujo de trabajo en equipo sin colisiones:** [.agents/skills/sonrisaverde-team-workflow/SKILL.md](./.agents/skills/sonrisaverde-team-workflow/SKILL.md)
- **Entregas por Historia de Usuario:** `docs/HU-01.md` ... `docs/HU-10.md`

---

## 4. Cómo Levantar el Proyecto

### Preparación inicial (una sola vez)

```bash
git clone https://github.com/Brxynxr/SonrisaVerde.git
cd SonrisaVerde
cp .env.example .env
```

*(Opcional)* Si deseas usar un modelo LLM externo para el Copiloto/Auditor IA y RAG, agrega `GEMINI_API_KEY` o `OPENAI_API_KEY` en `.env`. Si los dejas vacíos, el sistema corre automáticamente con el **motor determinista local** sin requerir internet ni cuota.

---

### Opción A — Levantar todo con Docker Compose (Recomendado)

Levanta **PostgreSQL 16** (con esquema + seed multi-etapa automático), **Backend FastAPI** y **Frontend Vite**:

```bash
docker compose up --build
```

Para levantar solo la base de datos PostgreSQL mientras desarrollas el backend o frontend localmente:

```bash
docker compose up -d db
```

**Puertos disponibles:**
- Frontend (Vite): `http://localhost:5173`
- Backend API (FastAPI + Swagger): `http://localhost:8000` / `http://localhost:8000/docs`
- PostgreSQL 16: `localhost:5432` (`db=sonrisaverde`, `user=renova_user`)

Para reiniciar la base de datos desde cero con `database/init.sql`:

```bash
docker compose down -v && docker compose up -d db
```

---

### Opción B — Levantar cada servicio por separado (Desarrollo Local)

#### 1. Base de datos PostgreSQL
Puedes usar el contenedor `db` (`docker compose up -d db`) o una instancia local de PostgreSQL 16 ejecutando:

```bash
psql -U renova_user -d sonrisaverde -f database/init.sql
```

#### 2. Backend (Python 3.12 + FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export DATABASE_URL="postgresql://renova_user:renova_dev_password_change_me@localhost:5432/sonrisaverde"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Ejecutar pruebas QA (`pytest`):

```bash
cd backend
pytest -v
```

#### 3. Frontend (Node 22 + Vite + React + TypeScript + Tailwind)

```bash
cd frontend
npm install
npm run dev
```

Compilar para verificación de producción:

```bash
cd frontend
npm run build
```

---

## 5. Escenario Precargado (Seed Multi-Etapa)

Al iniciar PostgreSQL se cargan automáticamente 3 organizaciones en distintas fases del programa **RENOVA** más 5 reglamentos normativos:
1. **Tambores Verdes del Atlántico (`RENOVA-ORG-001`):** Sello Renova **activo**, campaña de **\$1.000.000 COP** fondeada en escrow y 3 hitos (`released`, `evidence_submitted`, `locked`).
2. **Guardianes del Manglar de Mallorquín (`RENOVA-ORG-002`):** 3/3 módulos listos y Sello Renova **pendiente** (lista para emitir sello on-chain en vivo).
3. **Artesanas del Totumo Sostenible (`RENOVA-ORG-003`):** 2/3 módulos completados y **sin sello** (demuestra bloqueo `403` antes de terminar la formación).
