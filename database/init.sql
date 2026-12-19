-- =============================================================================
-- SonrisaVerde (Renova Trust) — Esquema PostgreSQL 16 Privacy-First + Seed Real
-- Regla de oro: CERO datos personales (PII) ni datos de menores van a blockchain.
-- =============================================================================

BEGIN;

-- 1. Organizaciones Comunitarias (datos operativos off-chain + ID anónimo on-chain)
CREATE TABLE IF NOT EXISTS organizations (
    id                   SERIAL PRIMARY KEY,
    anon_id              VARCHAR(32) UNIQUE NOT NULL,
    name                 VARCHAR(160) NOT NULL,
    municipality         VARCHAR(100) NOT NULL,
    thematic_line        VARCHAR(80) NOT NULL CHECK (
                             thematic_line IN (
                                 'Economía Circular',
                                 'Conservación',
                                 'Turismo Sostenible',
                                 'Desarrollo Territorial'
                             )
                         ),
    ods                  JSONB NOT NULL DEFAULT '[]'::jsonb,
    story                TEXT NOT NULL,
    leader_role          VARCHAR(120) NOT NULL DEFAULT 'Líder Comunitario(a)',
    beneficiaries_count  INTEGER NOT NULL DEFAULT 0 CHECK (beneficiaries_count >= 0),
    has_rut              BOOLEAN NOT NULL DEFAULT FALSE,
    has_chamber_commerce BOOLEAN NOT NULL DEFAULT FALSE,
    stellar_public_key   VARCHAR(64),
    sello_status         VARCHAR(20) NOT NULL DEFAULT 'none' CHECK (
                             sello_status IN ('none', 'pending', 'active', 'revoked')
                         ),
    sello_tx_hash        VARCHAR(128),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Roles del equipo adulto responsable (off-chain; nunca nombres ni datos de menores)
CREATE TABLE IF NOT EXISTS org_members (
    id             SERIAL PRIMARY KEY,
    org_id         INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    role_title     VARCHAR(100) NOT NULL,
    responsibility VARCHAR(240) NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Módulos de fortalecimiento RENOVA (3 módulos obligatorios antes del Sello)
CREATE TABLE IF NOT EXISTS renova_modules (
    id               SERIAL PRIMARY KEY,
    org_id           INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    module_key       VARCHAR(24) NOT NULL CHECK (module_key IN ('portfolio', 'projects', 'finance')),
    completed        BOOLEAN NOT NULL DEFAULT FALSE,
    artifact_summary TEXT NOT NULL DEFAULT '',
    completed_at     TIMESTAMPTZ,
    UNIQUE (org_id, module_key)
);

-- 4. Campañas comunitarias protegidas por Escrow en Stellar Testnet
CREATE TABLE IF NOT EXISTS campaigns (
    id                 SERIAL PRIMARY KEY,
    org_id             INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    title              VARCHAR(180) NOT NULL,
    description        TEXT NOT NULL,
    thematic_line      VARCHAR(80) NOT NULL,
    goal_cop           BIGINT NOT NULL CHECK (goal_cop > 0),
    goal_usdc          NUMERIC(12, 2) NOT NULL CHECK (goal_usdc > 0),
    escrow_contract_id VARCHAR(128),
    status             VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (
                           status IN ('draft', 'active', 'funded', 'completed')
                       ),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Hitos de liberación parcial del Escrow
CREATE TABLE IF NOT EXISTS milestones (
    id              SERIAL PRIMARY KEY,
    campaign_id     INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    order_index     SMALLINT NOT NULL CHECK (order_index > 0),
    title           VARCHAR(160) NOT NULL,
    deliverable     TEXT NOT NULL,
    amount_cop      BIGINT NOT NULL CHECK (amount_cop > 0),
    amount_usdc     NUMERIC(12, 2) NOT NULL CHECK (amount_usdc > 0),
    status          VARCHAR(24) NOT NULL DEFAULT 'locked' CHECK (
                        status IN ('locked', 'evidence_submitted', 'changes_requested', 'released')
                    ),
    evidence_sha256 VARCHAR(64),
    release_tx_hash VARCHAR(128),
    UNIQUE (campaign_id, order_index)
);

-- 6. Evidencias por hito (off-chain + hash SHA-256 + análisis del Auditor IA)
CREATE TABLE IF NOT EXISTS evidences (
    id                  SERIAL PRIMARY KEY,
    milestone_id        INTEGER NOT NULL REFERENCES milestones(id) ON DELETE CASCADE,
    description         TEXT NOT NULL,
    reported_amount_cop BIGINT NOT NULL CHECK (reported_amount_cop > 0),
    file_name           VARCHAR(200) NOT NULL,
    file_sha256         VARCHAR(64) NOT NULL,
    pii_clean           BOOLEAN NOT NULL DEFAULT TRUE,
    pii_warnings        JSONB NOT NULL DEFAULT '[]'::jsonb,
    ai_recommendation   VARCHAR(32) NOT NULL DEFAULT 'review' CHECK (
                            ai_recommendation IN ('approve', 'request_changes', 'review')
                        ),
    ai_notes            TEXT NOT NULL DEFAULT '',
    foundation_notes    TEXT NOT NULL DEFAULT '',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Donaciones protegidas en Escrow y folios de Certificado de Donación
CREATE TABLE IF NOT EXISTS donations (
    id                SERIAL PRIMARY KEY,
    campaign_id       INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    donor_alias       VARCHAR(120) NOT NULL,
    donor_type        VARCHAR(20) NOT NULL DEFAULT 'external' CHECK (
                          donor_type IN ('external', 'foundation')
                      ),
    amount_cop        BIGINT NOT NULL CHECK (amount_cop > 0),
    amount_usdc       NUMERIC(12, 2) NOT NULL CHECK (amount_usdc > 0),
    aml_verified      BOOLEAN NOT NULL DEFAULT TRUE,
    tx_hash           VARCHAR(128) NOT NULL,
    certificate_folio VARCHAR(64) UNIQUE NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Reglamentos y normas compartidas para el RAG (DIAN, ESAL, Ley 1581, RENOVA)
CREATE TABLE IF NOT EXISTS regulations (
    id           SERIAL PRIMARY KEY,
    slug         VARCHAR(80) UNIQUE NOT NULL,
    title        VARCHAR(180) NOT NULL,
    category     VARCHAR(60) NOT NULL,
    content      TEXT NOT NULL,
    source_label VARCHAR(140) NOT NULL,
    uploaded_by  VARCHAR(80) NOT NULL DEFAULT 'Fundación Reciclando Sonrisas',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices para consultas frecuentes de dashboard y transparencia
CREATE INDEX IF NOT EXISTS idx_organizations_sello_status ON organizations(sello_status);
CREATE INDEX IF NOT EXISTS idx_campaigns_org_id ON campaigns(org_id);
CREATE INDEX IF NOT EXISTS idx_milestones_campaign_id ON milestones(campaign_id);
CREATE INDEX IF NOT EXISTS idx_evidences_milestone_id ON evidences(milestone_id);
CREATE INDEX IF NOT EXISTS idx_donations_campaign_id ON donations(campaign_id);
CREATE INDEX IF NOT EXISTS idx_regulations_category ON regulations(category);

-- =============================================================================
-- SEED MULTI-ETAPA (Permite demostrar todo el flujo de punta a punta)
-- =============================================================================

-- Org 1: Sello ACTIVO + Campaña real del reto ($1.000.000 en 3 hitos)
-- Org 2: 3/3 módulos listos -> Sello PENDIENTE (lista para emitir Sello en vivo)
-- Org 3: 2/3 módulos -> SIN Sello (demuestra bloqueo 403 y aprendizaje)
INSERT INTO organizations (
    id, anon_id, name, municipality, thematic_line, ods, story,
    leader_role, beneficiaries_count, has_rut, has_chamber_commerce,
    stellar_public_key, sello_status, sello_tx_hash
) VALUES
(
    1,
    'RENOVA-ORG-001',
    'Tambores Verdes del Atlántico',
    'Puerto Colombia, Atlántico',
    'Economía Circular',
    '["ODS 4", "ODS 11", "ODS 12", "ODS 17"]'::jsonb,
    'Colectivo comunitario que combina danza folclórica y jornadas de recolección de residuos aprovechables con niños y jóvenes del municipio.',
    'Líder Cultural y Ambiental',
    18,
    TRUE,
    TRUE,
    'GBTESTTAMBORESVERDESATLANTICO000000000000000000000000001',
    'active',
    'demo_sello_tx_renova_org_001_stellar_testnet_verified'
),
(
    2,
    'RENOVA-ORG-002',
    'Guardianes del Manglar de Mallorquín',
    'Barranquilla, Atlántico',
    'Conservación',
    '["ODS 11", "ODS 13", "ODS 17"]'::jsonb,
    'Colectivo ribereño dedicado a la restauración del mangle rojo, educación ambiental comunitaria y limpieza de cuerpos de agua.',
    'Coordinador(a) de Conservación',
    32,
    TRUE,
    TRUE,
    'GBTESTGUARDIANESMANGLARMALLORQUIN00000000000000000000002',
    'pending',
    NULL
),
(
    3,
    'RENOVA-ORG-003',
    'Artesanas del Totumo Sostenible',
    'Usiacurí, Atlántico',
    'Turismo Sostenible',
    '["ODS 4", "ODS 12", "ODS 17"]'::jsonb,
    'Asociación local de mujeres artesanas que transforman fibras naturales y residuos vegetales en piezas de ecoturismo responsable.',
    'Representante Legal Comunitaria',
    14,
    TRUE,
    FALSE,
    'GBTESTARTESANASTOTUMOSOSTENIBLE0000000000000000000000003',
    'none',
    NULL
)
ON CONFLICT (anon_id) DO NOTHING;

-- Roles adultos responsables (cero datos personales ni de menores)
INSERT INTO org_members (id, org_id, role_title, responsibility) VALUES
(1, 1, 'Líder Comunitario(a)', 'Vocería ante Reciclando Sonrisas y seguimiento de hitos'),
(2, 1, 'Tesorero(a) Comunitario(a)', 'Custodia de facturas electrónicas y tablero financiero'),
(3, 1, 'Coordinador(a) Ambiental', 'Logística de jornadas de recolección y pesaje de residuos'),
(4, 2, 'Coordinador(a) de Campo', 'Monitoreo de vivero de mangle y siembras'),
(5, 2, 'Responsable Administrativo(a)', 'Control de soportes contables y reportes RENOVA'),
(6, 3, 'Representante Comunitaria', 'Articulación de talleres y portafolio digital'),
(7, 3, 'Encargada de Producción', 'Gestión de insumos sostenibles y calidad')
ON CONFLICT (id) DO NOTHING;

-- Módulos RENOVA (Org 1: 3/3, Org 2: 3/3, Org 3: 2/3)
INSERT INTO renova_modules (org_id, module_key, completed, artifact_summary, completed_at) VALUES
(1, 'portfolio', TRUE, 'Portafolio digital publicado con líneas de Economía Circular y ODS 4/11/12.', NOW() - INTERVAL '10 days'),
(1, 'projects',  TRUE, 'Proyecto estructurado de tambores y sonido por $1.000.000 COP en 3 hitos.', NOW() - INTERVAL '7 days'),
(1, 'finance',   TRUE, 'Tablero financiero configurado con protocolo de facturas DIAN y cero PII.', NOW() - INTERVAL '5 days'),
(2, 'portfolio', TRUE, 'Identidad digital y mapa territorial de Ciénaga de Mallorquín cargados.', NOW() - INTERVAL '6 days'),
(2, 'projects',  TRUE, 'Formulación base de vivero comunitario de mangle completada.', NOW() - INTERVAL '4 days'),
(2, 'finance',   TRUE, 'Control de caja y checklist de soportes contables aprobados.', NOW() - INTERVAL '1 day'),
(3, 'portfolio', TRUE, 'Catálogo comunitario de artesanías sostenibles de Usiacurí cargado.', NOW() - INTERVAL '3 days'),
(3, 'projects',  TRUE, 'Borrador de ruta de ecoturismo artesanal formulado.', NOW() - INTERVAL '2 days'),
(3, 'finance',   FALSE, '', NULL)
ON CONFLICT (org_id, module_key) DO NOTHING;

-- Campaña real del reto ($1.000.000 COP en 3 hitos: $500k + $250k + $250k)
INSERT INTO campaigns (
    id, org_id, title, description, thematic_line,
    goal_cop, goal_usdc, escrow_contract_id, status
) VALUES (
    1,
    1,
    'Tambores y Sonido para Reciclaje con Ritmo',
    'Dotación de tambores ecológicos y equipo de sonido portátil para fortalecer las jornadas comunitarias donde niños y jóvenes bailan mientras recolectan residuos aprovechables en Puerto Colombia.',
    'Economía Circular',
    1000000,
    250.00,
    'CDEMOESCROWTAMBORESVERDESRENOVA000000000000000000000001',
    'funded'
)
ON CONFLICT (id) DO NOTHING;

-- 3 Hitos en los 3 estados clave (released, evidence_submitted, locked)
INSERT INTO milestones (
    id, campaign_id, order_index, title, deliverable,
    amount_cop, amount_usdc, status, evidence_sha256, release_tx_hash
) VALUES
(
    1, 1, 1,
    'Hito 1: Compra de tambores ecológicos y percusión',
    'Factura electrónica de compra de 6 tambores de percusión + registro fotográfico de los instrumentos sin rostros de menores.',
    500000, 125.00,
    'released',
    '7f8e9a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789ab',
    'demo_release_hito1_tambores_500k_stellar_testnet'
),
(
    2, 1, 2,
    'Hito 2: Compra de equipo de sonido portátil',
    'Factura de cabina activa recargable con micrófono inalámbrico para jornadas comunitarias de reciclaje.',
    250000, 62.50,
    'evidence_submitted',
    '4a5b6c7d8e9f0123456789abcdef0123456789abcdef0123456789abcdef1234',
    NULL
),
(
    3, 1, 3,
    'Hito 3: Primera jornada comunitaria de reciclaje y danza',
    'Acta de jornada con pesaje de residuos recuperados (kg) y soporte logístico sin datos personales de menores.',
    250000, 62.50,
    'locked',
    NULL,
    NULL
)
ON CONFLICT (campaign_id, order_index) DO NOTHING;

-- Evidencias (Hito 1 ya aprobado; Hito 2 listo para auditar y liberar en vivo)
INSERT INTO evidences (
    id, milestone_id, description, reported_amount_cop, file_name,
    file_sha256, pii_clean, pii_warnings, ai_recommendation, ai_notes, foundation_notes
) VALUES
(
    1, 1,
    'Factura electrónica FE-4821 por 6 tambores ecológicos y baquetas adquiridos en proveedor local de Barranquilla. Foto únicamente de los instrumentos.',
    500000,
    'factura_fe4821_tambores.pdf',
    '7f8e9a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789ab',
    TRUE,
    '[]'::jsonb,
    'approve',
    'Monto ($500.000 COP) y concepto coinciden con el Hito 1. Sin datos personales detectados (Ley 1581). Cumple soporte contable DIAN.',
    'Aprobado por comité RENOVA. Liberación ejecutada en Stellar Testnet.'
),
(
    2, 2,
    'Factura electrónica FE-9034 por cabina portátil recargable 12 pulgadas con micrófono para actividades ambientales comunitarias.',
    250000,
    'factura_fe9034_sonido_portatil.pdf',
    '4a5b6c7d8e9f0123456789abcdef0123456789abcdef0123456789abcdef1234',
    TRUE,
    '[]'::jsonb,
    'approve',
    'Monto ($250.000 COP) y concepto coinciden exactamente con el Hito 2. Filtro anti-PII limpio. Listo para aprobación humana de Reciclando Sonrisas.',
    ''
)
ON CONFLICT (id) DO NOTHING;

-- Donaciones protegidas en Escrow (externo + cofinanciación de Reciclando Sonrisas)
INSERT INTO donations (
    id, campaign_id, donor_alias, donor_type, amount_cop, amount_usdc,
    aml_verified, tx_hash, certificate_folio
) VALUES
(
    1, 1,
    'Aliado Ambiental del Caribe (Verificado)',
    'external',
    700000, 175.00,
    TRUE,
    'demo_donation_tx_external_700k_stellar_testnet',
    'CERT-RS-2026-0001'
),
(
    2, 1,
    'Fundación Reciclando Sonrisas (Cofinanciación)',
    'foundation',
    300000, 75.00,
    TRUE,
    'demo_donation_tx_foundation_300k_stellar_testnet',
    'CERT-RS-2026-0002'
)
ON CONFLICT (certificate_folio) DO NOTHING;

-- 5 Reglamentos normativos base para el RAG compartido (DIAN / ESAL / Ley 1581 / SARLAFT / RENOVA)
INSERT INTO regulations (slug, title, category, content, source_label) VALUES
(
    'dian-donaciones-esal',
    'Requisitos DIAN para Certificados de Donación en ESAL (RTE)',
    'DIAN y Tributario',
    'Las Entidades Sin Ánimo de Lucro (ESAL) calificadas en el Régimen Tributario Especial (RTE) deben emitir certificados de donación (Art. 257 Estatuto Tributario y Decreto 2150 de 2017) indicando: fecha de la donación, valor en pesos, modalidad de entrega, identificación de la entidad receptora y firma del representante legal o revisor fiscal. Cada peso recibido debe contar con trazabilidad contable verificable y destino alineado al objeto social ambiental.',
    'Estatuto Tributario Art. 257 / Guía ESAL DIAN'
),
(
    'soportes-contables-hitos',
    'Guía de Soportes Contables Válidos para Liberación de Hitos',
    'Contabilidad y Evidencias',
    'Para aprobar y liberar un hito del escrow, la organización comunitaria debe cargar: (1) factura electrónica o documento soporte equivalente emitido por el proveedor con fecha, NIT/RUT del proveedor, descripción del bien o servicio y valor exacto acorde al hito; (2) soporte visual de los bienes o actividad realizada sin exponer rostros ni datos personales de menores. No se aprueban recibos informales sin monto, concepto o relación con el presupuesto aprobado.',
    'Manual Contable Programa RENOVA — Reciclando Sonrisas'
),
(
    'habeas-data-menores-ley-1581',
    'Protección de Datos Personales y Menores (Ley 1581 de 2012)',
    'Privacidad y Menores',
    'Bajo la Ley 1581 de 2012 (Habeas Data Colombia) y el Código de Infancia y Adolescencia, queda estrictamente prohibido registrar en blockchain o vistas públicas nombres completos, números de cédula, teléfonos, direcciones o fotografías identificables de donantes, beneficiarios o menores de edad. En Stellar solo se registran identificadores anónimos (ej. RENOVA-ORG-001), montos, estados del escrow y huellas criptográficas SHA-256 de las evidencias almacenadas off-chain.',
    'Ley 1581 de 2012 / Regla Privacy-First Renova Trust'
),
(
    'debida-diligencia-sarlaft',
    'Verificación Previa de Donantes y Prevención de Lavado (PLA/SARLAFT)',
    'Cumplimiento y Control',
    'La Fundación Reciclando Sonrisas realiza la verificación previa de origen de fondos y debida diligencia de donantes externos antes de canalizar aportes hacia las campañas con escrow. Toda donación externa o cofinanciación institucional pasa por la fundación, que valida el cumplimiento normativo y emite el certificado oficial de donación vinculado al hash de transacción en Stellar.',
    'Política de Cumplimiento y Entidad Vigilada — Reciclando Sonrisas'
),
(
    'reglamento-programa-renova',
    'Reglamento Operativo del Programa RENOVA y Sello Renova',
    'Programa RENOVA',
    'Para recibir el Sello Renova y habilitar campañas con escrow en Stellar, toda organización comunitaria debe completar los 3 módulos obligatorios de formación práctica: (1) Portafolio e Identidad Digital, (2) Banco de Proyectos Estructurados por Hitos, y (3) Tablero Financiero y Evidencias. La fundación evalúa los entregables, otorga el Sello Renova verificable en cadena y puede revocarlo si se detecta incumplimiento reiterado en la rendición de cuentas.',
    'Reglamento Interno Programa RENOVA — Reciclando Sonrisas'
)
ON CONFLICT (slug) DO NOTHING;

-- Sincronizar secuencias SERIAL tras inserts con ID explícito
SELECT setval(pg_get_serial_sequence('organizations', 'id'), COALESCE((SELECT MAX(id) FROM organizations), 1));
SELECT setval(pg_get_serial_sequence('org_members', 'id'),   COALESCE((SELECT MAX(id) FROM org_members), 1));
SELECT setval(pg_get_serial_sequence('campaigns', 'id'),     COALESCE((SELECT MAX(id) FROM campaigns), 1));
SELECT setval(pg_get_serial_sequence('milestones', 'id'),    COALESCE((SELECT MAX(id) FROM milestones), 1));
SELECT setval(pg_get_serial_sequence('evidences', 'id'),     COALESCE((SELECT MAX(id) FROM evidences), 1));
SELECT setval(pg_get_serial_sequence('donations', 'id'),     COALESCE((SELECT MAX(id) FROM donations), 1));

COMMIT;
