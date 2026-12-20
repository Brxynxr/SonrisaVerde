# Plan de Mejoras y Robustez — Sonrisa Verde (Entrega Final)

> **Rama de trabajo:** `feat/integracion-final` (`main` intacta como respaldo seguro).
> **Base verificada:** Contrato Soroban en Rust (`contracts/renova/src/lib.rs` + `renova_escrow.wasm`), Backend FastAPI + PostgreSQL 16 + Control de acceso + IA/RAG Groq (`27 passed` en `pytest`), y Frontend Vite + React + Tailwind (`npm run build` OK).
> **Objetivo:** Aprovechar las horas antes del cierre (domingo 11:59 p.m.) para llevar el proyecto de "MVP funcional" a **producto robusto, completo y ganador**.

---

## 1. Prioridad P0 — Impacto Directo ante el Jurado (Hacer Primero)

### 1.1 Despliegue Real del Contrato Soroban en Stellar Testnet + Pruebas en Cadena
- **Estado actual:** El contrato `renova_escrow.wasm` está compilado y probado en local, pero aún no se ha desplegado en Stellar Testnet pública ni existen `tx_hash` reales documentados.
- **Mejora:**
  - Levantar el laboratorio en modo `RENOVA_MODE=testnet` y desplegar el contrato Soroban real en Stellar Testnet.
  - Ejecutar el flujo real completo en Testnet (Emitir Sello → Abrir Campaña → Donar → Subir Evidencia → Liberar Hito) y verificar cada hash con `GET /api/stellar/transactions/{tx_hash}`.
  - Mostrar en el **Navbar** el indicador vivo del modo (`Stellar Testnet` con enlace directo al Contract ID en Stellar Expert vs `Demo Local`).
  - Documentar el **Contract ID** y los **TX hashes reales** en `README.md`.

### 1.2 Zona Drag & Drop de Evidencias + SHA-256 Instantáneo + Visor en Fundación
- **Estado actual:** `OrganizationPage.tsx` usa un `<input type="file">` básico sin arrastrar/soltar ni vista previa, y no muestra la huella `SHA-256` antes de subir.
- **Mejora:**
  - Integrar la zona **Drag & Drop** elegante con vista previa de imagen/PDF y cálculo instantáneo de `SHA-256` en navegador (`crypto.subtle.digest`), manteniendo conectada la subida real al backend PostgreSQL.
  - En `FoundationPage.tsx`, mostrar claramente el **botón de descarga/inspección del soporte** + las alertas del Auditor IA y el historial de correcciones solicitadas.

### 1.3 Verificador Público de Integridad SHA-256 + Perfil Público de Impacto (`TransparencyPage.tsx`)
- **Estado actual:** El Tablero de Transparencia muestra totales y la tabla de hitos, pero aún no ofrece filtros, verificación interactiva de documentos ni perfil público por organización (idea destacada en `RETO.md`).
- **Mejora:**
  - **Verificador de Facturas en 1 clic:** Cualquier donante o auditor puede arrastrar un archivo PDF/imagen en `Transparencia`, la app calcula su `SHA-256` local y confirma al instante si coincide con la huella inmutable registrada en Stellar Testnet (*"Documento auténtico · Coincide con Hito X"*).
  - **Filtros** por organización y estado del hito (`Liberado`, `En auditoría`, `En Escrow`).
  - **Perfil Público de Impacto** por organización: líneas temáticas, ODS, municipio, Sello Renova verificable en Stellar Expert y métricas agregadas (**cero PII**).

---

## 2. Prioridad P1 — Experiencia de Usuario (UX) y Alcance Funcional

### 2.1 Vista Donante Enriquecida (`DonorPage.tsx`) + Certificado con QR Verificable
- **Estado actual:** Muestra las campañas sin filtros ni búsqueda y el certificado imprimible solo tiene enlace de texto.
- **Mejora:**
  - Añadir **buscador** y **filtros por línea temática** (*Economía Circular*, *Conservación*, *Turismo Sostenible*, *Desarrollo Territorial*).
  - Añadir **código QR verificable** (SVG ligero generado localmente) dentro del **Certificado de Donación imprimible/PDF** apuntando directo a la transacción en Stellar Expert Testnet.
  - Mostrar historial de donaciones recientes de la campaña (solo alias anónimos + monto COP/USDC + enlace Stellar).

### 2.2 Flujo de Login, Registro de Organización y Feedback Visual (`LoginModal.tsx` + Toasts)
- **Estado actual:** Los errores y avisos aparecen como párrafos sueltos; si un evaluador entra sin conocer la clave de demostración (`X-Renova-Key`), puede quedarse atascado.
- **Mejora:**
  - Sistema limpio de **notificaciones Toast** no intrusivas (éxito, advertencia Anti-PII, error) en toda la SPA.
  - En `LoginModal.tsx`, mejorar el flujo de **Registro de nueva organización comunitaria** (mostrando claramente el código de acceso generado con botón "Copiar" y entrada en 1 clic) + pista clara para evaluadores locales.

### 2.3 Copiloto IA Editable Antes de Publicar (`OrganizationPage.tsx`)
- **Estado actual:** El borrador generado por el Copiloto IA se muestra de solo lectura antes de confirmar.
- **Mejora:**
  - Permitir que el líder comunitario **edite el título, la descripción y los nombres/entregables de los 3 hitos** generados por Groq antes de publicar (reforzando el principio *human-in-the-loop* real).

---

## 3. Prioridad P2 — Robustez Técnica, Seguridad y QA

### 3.1 Blindaje de Seguridad y Privacidad (OWASP + Ley 1581)
- Añadir pruebas automatizadas en `backend/tests/test_renova_flow.py` verificando explícitamente que:
  - `/api/transparency` y `/api/orgs?public=true` **nunca** filtren `has_rut`, `has_chamber_commerce`, correos ni datos personales.
  - La descarga de evidencias use encabezados seguros (`Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`).
  - El Copiloto IA y el RAG manejen timeouts y payloads extremos sin devolver `500`.

### 3.2 Endurecimiento de Documentación y Video Demo
- Actualizar `README.md` con:
  - Arquitectura final (Frontend Vite/React + Backend FastAPI + PostgreSQL 16 + Contrato Soroban Rust + IA/RAG Groq).
  - Contract ID real en Stellar Testnet y hashes verificables en Stellar Expert.
  - Instrucciones probadas tanto en **Docker Compose** como en **desarrollo local (Linux y Windows)**.
- Revisar el guion de video demo (3–5 min) en `NOTAS_PROYECTO.md` alineado con el flujo real en Testnet.
- Al finalizar y verificar todo (`pytest`, `npm run build`, pruebas en vivo), integrar `feat/integracion-final` a `main` **sin `--squash`** cumpliendo la rúbrica de commits.
