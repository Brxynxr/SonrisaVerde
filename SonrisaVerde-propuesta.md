# Renova Trust — Propuesta de Hackathon (Reto Renova - Bloque Solidario)

> **De la capacitación al financiamiento: donaciones protegidas y verificables sobre Stellar**  
> Evolución de la Plataforma Digital **RENOVA** de la Fundación **Reciclando Sonrisas**, construida para el reto de **QuillaBlocks** y **Blockchain Acceleration Foundation (BAF)** en **Stellar Testnet**.

- **Equipo:** Breyner Manga & Elian (2 personas)
- **Evento:** Sábado 19 de diciembre de 2026 (IDITEK, Barranquilla)
- **Entrega final:** Domingo 20 de diciembre de 2026, 11:59 p.m. (repositorio + video demo)
- **Regla de oro:** Cero datos personales en blockchain (ni de donantes, ni de beneficiarios, y menos de menores).

---

## 1. Problema y contexto

La Fundación **Reciclando Sonrisas** impulsa el programa **RENOVA** para acompañar organizaciones comunitarias de base en el Atlántico. Aunque estas organizaciones tienen alto liderazgo y arraigo local, enfrentan brechas críticas:

- **90%** falta de recursos económicos (dependencia técnica).
- **80%** debilidad estructural administrativa y contable.
- **70%** limitada visibilidad digital e identidad propia.
- **70%** poca formación en formulación técnica de proyectos.

Como entidad vigilada, la fundación no puede entregar recursos a ciegas: necesita demostrar que cada peso donado se ejecutó según lo acordado.

### Caso real de referencia
Un grupo de niños que baila mientras recoge residuos necesita tambores y equipo de sonido por **$1.000.000** (ejemplo de hitos: `$500.000 + $250.000 + $250.000`).

---

## 2. Solución: Renova Trust

Plataforma que conecta los tres módulos base de **RENOVA** con **IA** y **escrow por hitos en Stellar**:

1. **Módulo 1 — Portafolio e Identidad + Sello Renova (On-Chain)**
   - Compleción de módulos de fortalecimiento (marketing digital, formulación de proyectos y contabilidad).
   - Emisión del **Sello Renova** como credencial verificable vinculada a un ID anónimo en Stellar Testnet (habilita la creación de campañas con escrow).
2. **Módulo 2 — Banco de Proyectos Estructurados con Copiloto IA**
   - Convierte una necesidad en lenguaje natural en presupuesto, entregables e hitos de pago listos para publicar.
3. **Módulo 3 — Tablero Financiero + Escrow en Stellar + Auditor IA de Evidencia**
   - Aportes protegidos en escrow (vía **Trustless Work** o contrato propio en **Soroban**).
   - Subida de evidencia por hito (facturas, recibos o fotos).
   - Revisión asistida por IA (coincidencia de monto/concepto y anonimización) + cálculo de **hash SHA-256** antes de tocar la cadena.
   - Aprobación de Reciclando Sonrisas -> liberación parcial del escrow -> emisión de certificado de donación.
4. **Vista Pública de Transparencia**
   - Consulta en tiempo real de fondos depositados, montos liberados por hito, hashes de evidencia y enlaces a transacciones en Stellar Testnet.

---

## 3. Arquitectura Privacy-First

| Capa Off-Chain (Backend / BD / Almacenamiento) | Capa On-Chain (Stellar Testnet) |
| :--- | :--- |
| Perfil operativo, RUT, Cámara de Comercio | ID anónimo de organización + estado del Sello Renova |
| Archivos de evidencia (facturas, soportes) | Hash SHA-256 de la evidencia aprobada |
| Borradores y análisis del copiloto/auditor IA | Estado del escrow y desglose de hitos |
| Certificados de donación (folio/resumen) | Transacciones de depósito y liberación |

---

## 4. Reparto sugerido para 2 personas

- **Breyner:** Backend, modelo de datos *privacy-first*, copiloto/auditor IA (formulación, extracción, hash SHA-256) y tablero de auditoría para la fundación.
- **Elian:** Frontend del recorrido de 5 pasos, integración con Stellar Testnet / escrow, vista pública de transparencia y grabación/edición del video demo.

---

## 5. Checklist de entrega

- [ ] Flujo completo con el caso real de `$1.000.000` en 3 hitos.
- [ ] Verificación explícita de cero datos personales en cadena.
- [ ] `README.md` con arquitectura, variables de entorno y hashes/TX de prueba.
- [ ] Video demo claro (3-5 min) mostrando creación, escrow, evidencia, aprobación y transparencia.
