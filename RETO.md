# Reto Bloque Solidario con Reciclando Sonrisas: Renova

**De la capacitación al financiamiento: donaciones protegidas y verificables sobre Stellar**

> Construyan el sistema que acompañe a una organización comunitaria del Atlántico desde su fortalecimiento hasta recibir fondos para sus iniciativas, con cada peso protegido en un escrow y visible para quien dona.

- **Organizadores:** QuillaBlocks & Reciclando Sonrisas
- **Fecha:** Sábado 19 de diciembre de 2026
- **Horario:** 9:00 a.m. a 2:00 p.m.
- **Lugar:** IDITEK, Cra. 53 #53-105, Barranquilla

---

## 01. El contexto

Reciclando Sonrisas lleva 10 años trabajando por el ambiente y las comunidades del Atlántico. Con su programa **Renova** acompaña a organizaciones comunitarias de base: grupos de barrio, colectivos ambientales e iniciativas de ecoturismo o artesanías. Muchas hacen un trabajo enorme, pero no pasan de tener Cámara de Comercio y RUT.

Para crecer necesitan dos cosas: **fortalecerse** y **conseguir recursos**. La fundación no puede canalizar donaciones a una organización que todavía no sabe administrarlas. Además, como entidad vigilada, tiene que demostrar que cada peso donado se ejecutó.

---

## 02. El reto

Construyan sobre **Stellar** el sistema que lleve a una organización comunitaria de la capacitación al financiamiento de sus iniciativas, con cada donación protegida y verificable.

### Un caso real de la fundación
Un grupo de niños que bailan mientras recogen residuos necesita tambores y un equipo de sonido por **$1.000.000**. ¿Cómo llegan a recibir ese apoyo, y cómo sabe el donante que su aporte se usó para eso?

---

## 03. El recorrido que debe cubrir su solución

1. **Fortalecimiento:** La organización completa los módulos de Renova: marketing digital, formulación de proyectos y contabilidad.
2. **Habilitación:** Al terminar, Reciclando Sonrisas le otorga el **Sello Renova** y la habilita para pedir fondos. Ustedes deciden cómo se representa esa habilitación.
3. **Campaña:** La organización carga su proyecto: meta, presupuesto, entregables e hitos de pago (por ejemplo: `$500.000 + $250.000 + $250.000`).
4. **Donación protegida:** Los aportes quedan en un *escrow* y se liberan por hitos, cuando la organización sube la evidencia y la fundación la aprueba. Pueden aportar la fundación o donantes externos. Todo pasa por Reciclando Sonrisas, que emite los certificados de donación.
5. **Transparencia:** El donante y la fundación pueden ver en cualquier momento cuánto entró, cuánto se liberó y con qué evidencia.

---

## 04. Dónde está el foco blockchain

El corazón del reto son las **donaciones con escrow en Stellar**. Pueden hacerlo de dos formas:

- **Trustless Work:** Una infraestructura de escrows sobre Stellar lista para integrar. Ideal para enfocarse en la experiencia y el flujo completo.
- **Su propio contrato en Soroban:** Escriban el contrato inteligente del escrow en Rust y conéctenlo a su aplicación. Ideal si quieren ir más profundo en blockchain.

---

## 05. Espacio para crear

El recorrido es la guía, no una lista cerrada. Algunas ideas para ir más allá:

- Emitir la habilitación como credencial verificable en la cadena: un **"Sello Renova"** que cualquiera puede comprobar.
- Donaciones desde cualquier país, en dólares digitales que se convierten a pesos.
- Usar IA para revisar la evidencia o ayudar a formular la campaña.
- Un perfil público de impacto para cada organización.

### Reglas
- **Ningún dato personal va a la blockchain:** ni de donantes ni de beneficiarios, y menos de niños. Solo datos de prueba.
- La verificación de donantes (prevención de lavado de activos) la hace la fundación. Su solución puede asumirla como un paso previo.
- Todo en **testnet de Stellar**.
- Equipos de **1 a 4 personas**.
- **Entrega final:** hasta el domingo 20 de diciembre a las 11:59 p.m. (repositorio y video demo).

### Rúbrica de commits y reglas de participación
- **Rama y ventana de tiempo:** Cuentan los commits de la rama principal (`main`) hechos y subidos entre el **sábado 19, 9:00 a.m.** y el **domingo 20, 11:59 p.m.** (hora de Colombia). Si trabajan en otra rama, únanla a `main` antes del cierre.
- **Commits con propósito:** Cuenta cada commit con un mensaje descriptivo que diga qué cambió (**4 palabras o más**, sin repetir, nada de `"update"` o `"fix"`), con **al menos 10 líneas de código real**, y de cada persona **máximo 1 cada 5 minutos** por repositorio.
- **Sin merges ni bots:** Los commits de merge y los hechos por bots no cuentan.
- **Sin squash al fusionar:** Fusionar sin `"squash"` (esa opción convierte varios commits en uno solo).
- **Repositorio público:** El repositorio debe ser público durante todo el evento.
- **Autoría en Git:** Cada commit se cuenta a su autor; usar en `git` un correo vinculado a la cuenta de GitHub. Si comparten computador, alternar la cuenta de Git (commits desde una sola cuenta cuentan para una sola persona).
- **Meta colectiva (donación):** Para desbloquear la donación para Reciclando Sonrisas no basta con los **130 commits** colectivos: al menos el **80 % de los asistentes** debe tener commits propios.
- **Hitos y premios:** Demos preliminares el sábado a la 1:00 p.m., entrega final el domingo 20 a las 11:59 p.m. y ganadores el lunes 21. Los equipos ganadores pueden destinar parte de su premio a la fundación si así lo deciden.

### Qué evaluamos
- Que resuelva el problema real de la fundación.
- Que blockchain tenga un uso con sentido, no decorativo.
- Qué tan completo y funcional quedó el recorrido.
- Creatividad y experiencia de uso.
- Claridad del demo en video.

---

## 06. Premios y meta colectiva

- **Premios:** Primer lugar 75 USD, segundo 45 USD, tercero 30 USD.
- Los ganadores se anuncian el **lunes 21 de diciembre**.
- **Meta colectiva:** Si entre todos los equipos llegamos a **130 commits**, se desbloquea una donación para Reciclando Sonrisas.

---

## 07. Agenda

| Hora | Actividad |
| :--- | :--- |
| **9:00 a.m.** | Registro, bienvenida y conformación de equipos |
| **9:30 a.m.** | Reciclando Sonrisas presenta la fundación y Renova; QuillaBlocks presenta el reto y Stellar |
| **10:00 a.m.** | Construcción en equipos, con acompañamiento de QuillaBlocks |
| **1:00 p.m.** | Demos preliminares: no tienen que estar terminados |
| **1:40 p.m.** | Cierre del día y avance de la meta de commits |
| **Domingo 20** | Entrega final hasta las 11:59 p.m.: repositorio y video demo |
| **Lunes 21** | Anuncio de ganadores y resultado de la meta de commits |

---

## 08. Recursos

| Recurso | Enlace |
| :--- | :--- |
| Documentación de Stellar | https://developers.stellar.org |
| Trustless Work | https://docs.trustlesswork.com |
| Stellar Laboratory (cuentas y transacciones de prueba) | https://lab.stellar.org |
| Wallet Varial (antes Freighter) | https://varialwallet.com |

---

> **Al final del día:** Todos los proyectos quedan en un banco de soluciones para Reciclando Sonrisas: ideas funcionales que pueden inspirar o acelerar la plataforma que la fundación quiere construir.

---

## 09. Fundación Reciclando Sonrisas — Presentación Institucional y Programa RENOVA

> "Creamos ecosistemas sostenibles, transformando entornos en símbolos de oportunidad."
> Conecta, aprende y actúa con Reciclando Sonrisas.

### ¿Quiénes somos?

La **Fundación Reciclando Sonrisas** es una organización sin ánimo de lucro comprometida con el bienestar regional y la protección del medio ambiente. A través de la educación ambiental, la cocreación de soluciones sostenibles y el impulso de iniciativas verdes, promueve la participación ciudadana, contribuye al cumplimiento de los ODS y trabaja por un futuro más sostenible.

### Ejes de gestión

- Educación ambiental comunitaria.
- Cocreación de soluciones sostenibles.
- Impulso a iniciativas verdes y sostenibles.

#### Líneas temáticas
- **Conservación:** Protección y restauración de biodiversidad y ecosistemas, y educación ambiental.
- **Economía circular:** Prevención de residuos, reciclaje inclusivo y transformación de materiales.
- **Turismo sostenible:** Experiencias responsables que preservan el patrimonio natural y cultural.
- **Desarrollo territorial:** Bienestar social articulado con el cuidado ambiental y la capacidad productiva.

### Trayectoria e impacto en cifras

| Métrica | Valor |
| :--- | :--- |
| Estrategias y actividades realizadas | 196 |
| Beneficios acumulados | 9.220 |
| Voluntarios movilizados | 1.411 |
| Kilogramos de residuos gestionados | 20.159 |
| Árboles sembrados | 1.905 |

#### Aporte a los Objetivos de Desarrollo Sostenible (ODS)
- **ODS 4:** Educación de calidad
- **ODS 11:** Ciudades y comunidades sostenibles
- **ODS 12:** Producción y consumo responsables
- **ODS 13:** Acción por el clima
- **ODS 17:** Alianzas para lograr los objetivos

### Radiografía de las organizaciones locales

#### Lo que TIENEN (Fortalezas)
- **100%** — Liderazgo y compromiso de sus miembros
- **90%** — Reconocimiento de su propia comunidad
- **90%** — Profundo conocimiento del territorio local
- **70%** — Experiencia ambiental comprobada

#### Lo que NECESITAN (Brechas)
- **90%** — Falta de recursos económicos (dependencia técnica)
- **80%** — Debilidad estructural administrativa y contable
- **70%** — Limitada visibilidad digital e identidad propia
- **70%** — Poca formación en formulación técnica de proyectos

### Programa RENOVA

Una estrategia integral de formación aplicada e innovación digital que convierte el conocimiento local en capacidades organizacionales.

#### Teoría de cambio
1. **Diagnóstico:** Identificación de capacidades reales, brechas operativas y oportunidades territoriales.
2. **Formación práctica:** Desarrollo de competencias mediante el enfoque *"Aprender Haciendo"*, adaptado al ritmo local.
3. **Herramientas MVP:** Co-creación de productos funcionales y digitales (portafolios, proyectos, tableros) que los líderes dominan.
4. **Articulación y sostenibilidad:** Organizaciones autónomas, con mejores prácticas de gestión, listas para alianzas, financiación y protección de su territorio a largo plazo.

#### Plataforma Digital RENOVA (Módulos)
- **Módulo 1: Repositorio de Portafolio e Identidad** — Descargable y editable.
- **Módulo 2: Banco de Proyectos Estructurados** — Listos para convocatorias.
- **Módulo 3: Tablero Financiero** — Actualización continua.
- **Beneficio clave:** Permite a las comunidades conservar y editar sus instrumentos sin depender de asesoría técnica constante y conectarlos directamente con aliados.

### Contacto de la Fundación

- **Teléfono / WhatsApp:** 315 718 9059
- **TikTok / Redes:** `@reciclandosonrisas`
- **Correo:** `info@reciclandosonrisas` / `reciclandodospto@gmail.com`
