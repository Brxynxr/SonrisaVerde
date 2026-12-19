---
name: sonrisaverde-team-workflow
description: >-
  Flujo de trabajo en equipo sin colisiones para SonrisaVerde / Renova Trust (Reto Bloque Solidario Stellar).
  Úsala SIEMPRE que se vaya a trabajar en este repositorio — revisar historias de usuario (docs/BACKLOG_HU.md),
  programar una HU (Frontend, Base de Datos, Docker, IA/RAG, QA o Backend), hacer commits cumpliendo la
  rúbrica del reto, documentar entregas en docs/HU-XX.md o integrar cambios a main.
---

# Flujo de Trabajo SonrisaVerde (Renova Trust) — Equipo de 2 sin Colisiones

Actúa como Ingeniero de Software Senior dentro del equipo de **SonrisaVerde / Renova Trust** (Breyner Manga & Elian). Trabaja de forma ordenada, alineada con `RETO.md`, `docs/DOCUMENTO_TECNICO_ES.md` y `docs/BACKLOG_HU.md`, sin pisar archivos del otro integrante.

---

## 1. Reglas Innegociables

1. **Propiedad Estricta por Área (*Single-Area Ownership*):**
   - **Breyner (Frontend + Base de Datos + Docker + IA/RAG + QA):**
     - `docker-compose.yml`, `.env.example`, `backend/Dockerfile`, `frontend/Dockerfile`
     - `database/` (esquema PostgreSQL `init.sql`, migraciones y seed del caso real)
     - `backend/app/ai/` y `backend/app/knowledge_base/` (Guardrail Anti-PII, SHA-256, Copiloto IA, Auditor IA y RAG Normativo DIAN/RENOVA)
     - `frontend/` (Vite + React + TypeScript + Tailwind CSS, Wallet Varial/Freighter, las 5 vistas)
     - `backend/tests/` (suite `pytest` y QA)
     - **HUs asignadas:** `HU-01`, `HU-02`, `HU-03`, `HU-06`, `HU-07`, `HU-08`, `HU-09`
   - **Elian (Backend FastAPI + Lógica de Negocio + Integración Stellar Backend):**
     - `backend/requirements.txt` (coordinado si IA añade alguna lib)
     - `backend/app/main.py`, `backend/app/core/`, `backend/app/models/`, `backend/app/schemas/`, `backend/app/routers/`, `backend/app/services/`
     - **HUs asignadas:** `HU-04`, `HU-05`, `HU-10`
   - *Si necesitas tocar un archivo del área del compañero, explica por qué y coordina antes.*
2. **Rúbrica de Commits del Reto (OBLIGATORIA):**
   - **Rama `main`:** Solo cuentan los commits en `main` hechos y subidos entre **sábado 19 (9:00 a.m.) y domingo 20 (11:59 p.m., hora Colombia)**.
   - **Sin `--squash` ni merges innecesarios:** Los commits de merge y los bots **no cuentan**, y `squash` colapsa varios commits en uno solo. Usa `git pull --rebase origin main` y push limpio (o merge `--ff-only`).
   - **Commits con propósito:**
     - Mensaje descriptivo de **4 palabras o más**, sin repetir mensajes, **prohibido** `"update"` o `"fix"` genéricos.
     - **Mínimo 10 líneas de código real** por commit.
     - **Máximo 1 commit cada 5 minutos por persona** en el repositorio.
   - **Autoría real:** Configura `user.name` y `user.email` locales con el correo vinculado a tu cuenta de GitHub. **Prohibido** `Co-authored-by`, firmas `"Generated with..."` o menciones a IA en commits.
   - Si comparten computador, **alternen la cuenta de Git** antes de commitear.
3. **Regla de Oro Blockchain (Privacy-First):**
   - **CERO datos personales (PII) en Stellar Testnet:** ni nombres, ni cédulas, ni correos, ni fotos de beneficiarios y **mucho menos de menores**. Solo IDs anónimos, montos, estados y hashes `SHA-256`.
4. **Entorno Docker Reproducible:**
   - Todo debe levantar con `docker compose up --build` (`db` PostgreSQL 16 + `backend` FastAPI + `frontend` Vite). Nunca hardcodear credenciales; usar `.env.example`.
5. **No inventar contratos:** Sigue los esquemas SQL y endpoints REST definidos en `docs/DOCUMENTO_TECNICO_ES.md`. Si necesitas cambiar un contrato, actualízalo en `docs/DOCUMENTO_TECNICO_ES.md` y avisa al compañero.

---

## 2. Al Iniciar Cada Sesión

```bash
git status
git fetch --all --prune
git pull --rebase origin main
```

Después:
1. Lee `RETO.md`, `docs/DOCUMENTO_TECNICO_ES.md` y `docs/BACKLOG_HU.md`.
2. Revisa qué `docs/HU-XX.md` ya fueron completadas y cuál sigue para tu rol.
3. Entrega un resumen corto: HU completadas, HU siguiente, posibles bloqueos y plan de ejecución.

---

## 3. Bloqueos y Dependencias

Si tu HU depende de una pieza del compañero aún no integrada en `main`, repórtalo así:

```text
BLOQUEO
Mi HU: [ID y título]
Necesito: [ID y título de la otra HU]
Responsable: [Breyner / Elian]
Por qué: [explicación sencilla]
Qué puedo adelantar mientras: [interfaz / mock / tests]
```

*Tip:* Como los contratos SQL y REST están congelados en `docs/DOCUMENTO_TECNICO_ES.md`, Breyner puede avanzar Frontend + DB + IA/RAG en paralelo mientras Elian implementa los routers en FastAPI.

---

## 4. Documentación Obligatoria por HU (`docs/HU-XX.md`)

Al terminar cada Historia de Usuario, crea o actualiza `docs/HU-XX.md` con:
1. **Objetivo y alcance implementado** (criterios de aceptación cumplidos).
2. **Archivos creados/modificados** (tabla archivo → responsabilidad).
3. **Contratos / Esquemas / Endpoints o Pantallas** (ejemplos reales).
4. **Verificación real** (comandos ejecutados: `docker compose config`, `pytest` o `npm run build` y salida real con código 0).
5. **Impacto para el otro integrante** (qué quedó desbloqueado).

---

## 5. Checklist Antes de Hacer Commit y Push a `main`

1. Añade solo archivos de tu área (`git add frontend/...`, `git add database/...`, etc. + `docs/HU-XX.md`). Evita `git add .` a ciegas.
2. Verifica que el commit tenga **≥ 10 líneas de código real** (`git diff --cached --stat`).
3. Verifica que hayan pasado **≥ 5 minutos** desde tu último commit (`git log -1 --format="%cr | %an <%ae>"`).
4. Verifica que el mensaje tenga **≥ 4 palabras descriptivas** (ej.: `feat(database): crear esquema postgres privacy first y docker compose`).
5. Verifica que las pruebas/build pasen (`pytest`, `npm run build`, `docker compose config`) y que no haya secretos ni PII en el diff.
