import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { formatCOP, shortHash, stellarExpertTxUrl } from "../lib/format";
import type { AppRole, Campaign, Organization } from "../lib/types";

interface HomePageProps {
  orgs: Organization[];
  campaigns: Campaign[];
  onNavigate: (view: AppRole) => void;
  onOpenLogin: () => void;
}

const FLOW_STEPS = [
  {
    num: "01",
    title: "Formación RENOVA",
    desc: "Cada organización completa 3 módulos prácticos de portafolio, proyectos y contabilidad.",
  },
  {
    num: "02",
    title: "Sello Renova en Stellar",
    desc: "Reciclando Sonrisas emite una credencial verificable ligada solo a un ID anónimo.",
  },
  {
    num: "03",
    title: "Donación en Escrow",
    desc: "La demo usa aportes de prueba por hitos. Los montos en COP y USDC son ilustrativos.",
  },
  {
    num: "04",
    title: "Evidencia y Liberación",
    desc: "Factura revisada con Auditor IA + huella SHA-256 + aprobación humana antes de liberar.",
  },
];

const FOUNDATION_IMPACT = [
  { value: "196", label: "Estrategias ejecutadas" },
  { value: "9.220", label: "Beneficios acumulados" },
  { value: "20.159 kg", label: "Residuos gestionados" },
  { value: "1.905", label: "Árboles sembrados" },
];

const THEMATIC_LINES = [
  { name: "Conservación", desc: "Restauración de manglares, biodiversidad y cuidado del agua." },
  { name: "Economía circular", desc: "Prevención de residuos, reciclaje inclusivo y transformación." },
  { name: "Turismo sostenible", desc: "Experiencias comunitarias que preservan el patrimonio local." },
  { name: "Desarrollo territorial", desc: "Autonomía productiva articulada con el cuidado ambiental." },
];

const COMMUNITY_GALLERY = [
  {
    src: "/community/manglar-liderazgo.jpg",
    tag: "Conservación · Manglar",
    caption: "Liderazgo territorial y viveros comunitarios en el Atlántico.",
  },
  {
    src: "/community/taller-agua.jpg",
    tag: "Educación Ambiental",
    caption: "Talleres prácticos sobre cuidado del agua y cuerpos hídricos.",
  },
  {
    src: "/community/jornada-comunidad.jpg",
    tag: "Desarrollo Territorial",
    caption: "Jornadas comunitarias de participación e identidad local.",
  },
  {
    src: "/community/educacion-verde.jpg",
    tag: "Economía Circular",
    caption: "Formación temprana en aprovechamiento y cuidado del entorno.",
  },
  {
    src: "/community/sonrisas-escuela.jpg",
    tag: "Red Reciclando Sonrisas",
    caption: "Comunidades activas construyendo ecosistemas sostenibles.",
  },
  {
    src: "/community/educacion-taller.jpg",
    tag: "Aprender Haciendo",
    caption: "Formación práctica adaptada al ritmo de cada comunidad.",
  },
  {
    src: "/community/iniciativa-territorio.jpg",
    tag: "Iniciativas Verdes",
    caption: "Proyectos locales que fortalecen el tejido ambiental del Atlántico.",
  },
  {
    src: "/community/iniciativa-verde.jpg",
    tag: "Impacto Sostenible",
    caption: "Acción colectiva con trazabilidad y propósito social.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Con RENOVA ordenamos nuestras facturas y dividimos el proyecto de tambores en tres entregas claras. Ahora los donantes confían porque ven cada avance.",
    author: "Liderazgo Comunitario · Puerto Colombia",
    role: "Colectivo Tambores Verdes del Atlántico",
  },
  {
    quote:
      "Puedo aportar desde el exterior viendo el equivalente en pesos y comprobar en Stellar en qué fecha se liberó cada hito con su soporte contable.",
    author: "Aliado Ambiental del Caribe",
    role: "Donante verificado · Certificado CERT-RS-2026-0001",
  },
  {
    quote:
      "El filtro Anti-PII y el Sello Renova on-chain nos permiten acompañar a las comunidades como entidad vigilada, cuidando siempre la privacidad de los niños.",
    author: "Equipo Técnico RENOVA",
    role: "Fundación Reciclando Sonrisas · Barranquilla",
  },
];

export function HomePage({ orgs, campaigns, onNavigate, onOpenLogin }: HomePageProps) {
  const activeSellos = orgs.filter((o) => o.sello_status === "active").length;
  const totalDonated = campaigns.reduce((acc, c) => acc + c.total_donated_cop, 0);
  const totalReleased = campaigns.reduce((acc, c) => acc + c.total_released_cop, 0);
  const sampleMilestone = campaigns
    .find((c) => c.id === 1)
    ?.milestones.find((m) => m.status === "released");

  return (
    <div className="space-y-24 pb-12">
      {/* 1. Hero amplio, respirable y con punto focal editorial */}
      <section className="grid items-center gap-12 pt-6 lg:grid-cols-12 lg:pt-10">
        <div className="space-y-7 lg:col-span-6">
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#245A41]">
            <span className="h-2 w-2 rounded-full bg-[#8CB87E]" />
            Programa RENOVA · Fundación Reciclando Sonrisas
          </p>

          <h1 className="text-4xl font-semibold leading-[1.06] tracking-[-0.03em] text-[#112118] sm:text-5xl lg:text-[3.35rem]">
            De la capacitación al financiamiento verificable en cada comunidad
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-[#4A5E52]">
            Acompañamos a organizaciones de base del Atlántico para que se fortalezcan, reciban su Sello
            Renova y canalicen donaciones protegidas por hitos en Stellar, sin exponer datos personales
            en blockchain.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("donor")}
              className="inline-flex items-center gap-2 rounded-full bg-[#143326] px-7 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#245A41]"
            >
              <HeartHandshake className="h-4 w-4" />
              Donar ahora
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 rounded-full border border-[#143326]/20 bg-white px-7 py-3.5 text-sm font-semibold text-[#143326] transition-colors hover:bg-[#EDF4EA]"
            >
              Ingresar
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid max-w-md grid-cols-3 gap-6 pt-4">
            <div>
              <p className="text-2xl font-semibold tabular-nums text-[#143326]">{activeSellos}</p>
              <p className="mt-0.5 text-xs text-[#4A5E52]">Sellos activos</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-[#112118]">
                {formatCOP(totalDonated)}
              </p>
              <p className="mt-0.5 text-xs text-[#4A5E52]">En Escrow</p>
            </div>
            <div>
              <p className="text-2xl font-semibold tabular-nums text-[#245A41]">
                {formatCOP(totalReleased)}
              </p>
              <p className="mt-0.5 text-xs text-[#4A5E52]">Liberado</p>
            </div>
          </div>
        </div>

        {/* Composición fotográfica con prueba on-chain flotante */}
        <div className="relative lg:col-span-6">
          <div className="overflow-hidden rounded-3xl bg-[#EDF4EA]">
            <div className="aspect-[5/4.4] w-full overflow-hidden">
              <img
                src="/community/manglar-liderazgo.jpg"
                alt="Liderazgo comunitario y vivero de manglar de Fundación Reciclando Sonrisas"
                className="h-full w-full object-cover object-top"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4EBE1] bg-white/95 px-5 py-4 shadow-sm backdrop-blur sm:absolute sm:bottom-5 sm:left-5 sm:right-5 sm:mt-0">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EDF4EA] text-[#245A41]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#112118]">
                  Ejemplo · Tambores Verdes · Hito 1
                </p>
                <p className="font-mono text-[11px] text-[#4A5E52]">
                  RENOVA-ORG-001 · {formatCOP(500000)} · 0 PII
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("transparency")}
              className="text-xs font-semibold text-[#245A41] hover:underline"
            >
              Ver prueba
            </button>
          </div>
        </div>
      </section>

      {/* 2. Franja secuencial limpia (sin cajas repetitivas) */}
      <section className="border-y border-[#E4EBE1] py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {FLOW_STEPS.map((step) => (
            <div key={step.num} className="space-y-2.5">
              <span className="font-mono text-xs font-medium text-[#8CB87E]">{step.num}</span>
              <h2 className="text-base font-semibold text-[#112118]">{step.title}</h2>
              <p className="text-sm leading-relaxed text-[#4A5E52]">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Fundación Reciclando Sonrisas — Bloque arquitectónico verde bosque */}
      <section id="fundacion" className="scroll-mt-24">
        <div className="rounded-3xl bg-[#143326] px-7 py-12 text-white sm:px-12 sm:py-14">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-medium text-[#8CB87E]">
                10 años en el Atlántico · Entidad vigilada
              </p>
              <h2 className="text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">
                Creamos ecosistemas sostenibles, transformando entornos en símbolos de oportunidad
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-[#D4E4D0]">
                Las organizaciones de base tienen 100 % compromiso territorial, pero el 80 % necesita
                fortalecimiento administrativo y el 90 % acceso a recursos. RENOVA cierra esa brecha con
                herramientas reales y rendición de cuentas transparente.
              </p>
            </div>

            <div className="rounded-2xl bg-white px-5 py-3.5 shadow-sm">
              <img
                src="/logo-reciclando-sonrisas.png"
                alt="Fundación Reciclando Sonrisas"
                className="h-10 w-auto object-contain"
              />
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-8 border-t border-white/15 pt-10 lg:grid-cols-4">
            {FOUNDATION_IMPACT.map((item) => (
              <div key={item.label}>
                <p className="text-3xl font-semibold tabular-nums text-[#B7E4C7] sm:text-4xl">
                  {item.value}
                </p>
                <p className="mt-1.5 text-xs text-[#D4E4D0]">{item.label}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {THEMATIC_LINES.map((line) => (
              <div key={line.name} className="space-y-1">
                <p className="text-sm font-semibold text-white">{line.name}</p>
                <p className="text-xs leading-relaxed text-[#C7DAC3]">{line.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Blockchain Stellar + Privacidad + Comprobante real */}
      <section id="blockchain" className="scroll-mt-24 grid items-center gap-12 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-6">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#112118]">
              Transparencia verificable sobre Stellar, sin exponer personas
            </h2>
            <p className="text-sm leading-relaxed text-[#4A5E52]">
              Usamos blockchain exactamente donde aporta confianza real: proteger cada aporte en un
              escrow por etapas y dejar constancia pública de cada peso liberado.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex gap-4">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDF4EA] text-[#245A41]">
                <Lock className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#112118]">
                  Escrow por hitos con aprobación humana
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#4A5E52]">
                  El dinero permanece protegido y solo se libera cuando la organización sube su factura
                  y Reciclando Sonrisas la aprueba.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDF4EA] text-[#245A41]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#112118]">
                  Copiloto IA, Auditor IA y RAG normativo DIAN
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#4A5E52]">
                  Ayuda a formular proyectos con presupuestos exactos y consulta reglas de soportes
                  contables y Ley 1581 sin tomar decisiones financieras solo.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EDF4EA] text-[#245A41]">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-[#112118]">
                  Privacidad reforzada para niños y donantes
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#4A5E52]">
                  Guardrail Anti-PII automático: nunca subimos nombres, cédulas ni fotos a Stellar; solo
                  identificadores anónimos y huellas SHA-256.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Comprobante táctil verificable */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-[#E4EBE1] bg-white p-7 shadow-xs sm:p-8">
            <div className="flex items-center justify-between border-b border-[#E4EBE1] pb-4">
              <div>
                <p className="text-xs font-semibold text-[#245A41]">Ejemplo de comprobante</p>
                <p className="mt-0.5 font-mono text-xs text-[#4A5E52]">Demo local · RENOVA-ORG-001</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4EA] px-3 py-1 text-xs font-semibold text-[#143326]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#245A41]" />
                Liberado
              </span>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <p className="text-xs text-[#4A5E52]">Iniciativa · Tambores Verdes del Atlántico</p>
                <h3 className="mt-1 text-lg font-semibold text-[#112118]">
                  {sampleMilestone?.title || "Hito 1: Compra de tambores ecológicos y percusión"}
                </h3>
              </div>

              <dl className="divide-y divide-[#E4EBE1] rounded-2xl bg-[#F9FBF7] px-5 py-2 text-xs">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-[#4A5E52]">Monto liberado</dt>
                  <dd className="font-mono text-sm font-semibold text-[#143326]">
                    {formatCOP(sampleMilestone?.amount_cop || 500000)}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-[#4A5E52]">Protección de datos (Ley 1581)</dt>
                  <dd className="font-semibold text-[#245A41]">Verificado · 0 PII en cadena</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <dt className="shrink-0 text-[#4A5E52]">Huella SHA-256</dt>
                  <dd className="truncate font-mono text-[11px] text-[#112118]">
                    {shortHash(sampleMilestone?.evidence_sha256, 14, 10)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
              {/^[a-f0-9]{64}$/.test(sampleMilestone?.release_tx_hash || "") && (
                <a
                  href={stellarExpertTxUrl(sampleMilestone?.release_tx_hash)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono font-medium text-[#245A41] hover:underline"
                >
                  Inspeccionar en Stellar Expert
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigate("transparency")}
                className="font-semibold text-[#143326] hover:underline"
              >
                Ver tablero público completo
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Galería comunitaria en bucle continuo (amplia y fluida) */}
      <section id="comunidad" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#112118]">
              El trabajo vivo de las comunidades
            </h2>
            <p className="text-sm text-[#4A5E52]">
              Jornadas de Reciclando Sonrisas en el Atlántico · pasa el cursor para pausar.
            </p>
          </div>
          <span className="text-xs text-[#4A5E52]">
            Galería institucional off-chain · cero fotos en blockchain
          </span>
        </div>

        <div className="relative overflow-hidden py-2">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#F9FBF7] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#F9FBF7] to-transparent" />

          <div className="animate-community-loop gap-5">
            {[...COMMUNITY_GALLERY, ...COMMUNITY_GALLERY].map((item, idx) => (
              <figure
                key={`${item.src}-${idx}`}
                className="group w-80 shrink-0 overflow-hidden rounded-2xl border border-[#E4EBE1] bg-white"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#EDF4EA]">
                  <img
                    src={item.src}
                    alt={item.caption}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-103"
                  />
                </div>
                <figcaption className="space-y-1 p-4">
                  <p className="text-xs font-semibold text-[#245A41]">{item.tag}</p>
                  <p className="text-xs leading-relaxed text-[#4A5E52]">{item.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Voces editoriales (limpias, con acento lateral en vez de cajas pesadas) */}
      <section className="space-y-8">
        <div className="space-y-1">
          <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#112118]">
            Confianza construida desde el territorio
          </h2>
          <p className="text-sm text-[#4A5E52]">
            Comunidades fortalecidas, donantes informados y gestión auditable.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <blockquote
              key={t.author}
              className="flex flex-col justify-between border-l-2 border-[#8CB87E] pl-5"
            >
              <p className="text-sm leading-relaxed text-[#112118]">“{t.quote}”</p>
              <footer className="mt-5">
                <p className="text-xs font-semibold text-[#143326]">{t.author}</p>
                <p className="mt-0.5 text-xs text-[#4A5E52]">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* 7. Cierre minimalista */}
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-3xl border border-[#E4EBE1] bg-white px-8 py-10 sm:px-12">
        <div className="max-w-xl space-y-2">
          <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#143326]">
            Acompaña una iniciativa real con transparencia total
          </h2>
          <p className="text-sm text-[#4A5E52]">
            Explora las campañas con Sello Renova activo o ingresa a tu espacio de trabajo en Sonrisa
            Verde.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate("donor")}
            className="rounded-full bg-[#143326] px-6 py-3 text-sm font-semibold text-white hover:bg-[#245A41]"
          >
            Ver campañas y donar
          </button>
          <button
            type="button"
            onClick={onOpenLogin}
            className="rounded-full border border-[#143326]/20 bg-[#F9FBF7] px-6 py-3 text-sm font-semibold text-[#143326] hover:bg-[#EDF4EA]"
          >
            Ingresar
          </button>
        </div>
      </section>
    </div>
  );
}
