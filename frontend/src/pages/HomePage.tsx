import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  HeartHandshake,
  Lock,
  Quote,
  ShieldCheck,
  Sparkles,
  Sprout,
} from "lucide-react";
import { formatCOP, shortHash, stellarExpertTxUrl } from "../lib/format";
import type { AppRole, Campaign, Organization } from "../lib/types";

interface HomePageProps {
  orgs: Organization[];
  campaigns: Campaign[];
  onNavigate: (view: AppRole) => void;
  onOpenLogin: () => void;
}

const FOUNDATION_IMPACT = [
  { value: "196", label: "Estrategias y actividades" },
  { value: "9.220", label: "Beneficios acumulados" },
  { value: "20.159 kg", label: "Residuos gestionados" },
  { value: "1.905", label: "Árboles sembrados" },
];

const THEMATIC_LINES = [
  {
    name: "Conservación",
    desc: "Restauración de manglares, biodiversidad y educación ambiental.",
  },
  {
    name: "Economía circular",
    desc: "Prevención de residuos, reciclaje inclusivo y transformación de materiales.",
  },
  {
    name: "Turismo sostenible",
    desc: "Experiencias comunitarias que preservan el patrimonio natural y cultural.",
  },
  {
    name: "Desarrollo territorial",
    desc: "Bienestar social articulado con el cuidado ambiental y la autonomía local.",
  },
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
      "Como donante del exterior puedo aportar en dólares digitales, ver el equivalente en pesos y comprobar en Stellar en qué fecha se liberó cada hito con su soporte.",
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
  const sampleMilestone = campaigns[0]?.milestones.find((m) => m.status === "released");

  return (
    <div className="space-y-20 pb-8">
      {/* 1. Hero institucional limpio con fotografía real */}
      <section className="grid items-center gap-10 pt-2 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8CB87E]/50 bg-[#EEF4EB] px-3.5 py-1 text-xs font-medium text-[#1B4332]">
            <Sprout className="h-3.5 w-3.5 text-[#2D6A4F]" />
            Fundación Reciclando Sonrisas · Programa RENOVA
          </div>

          <h1 className="text-4xl font-bold leading-[1.12] tracking-tight text-[#132219] sm:text-5xl">
            Capacitación comunitaria y donaciones verificables peso a peso
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-[#4B5D52]">
            Acompañamos a organizaciones de base del Atlántico desde su formación administrativa hasta
            recibir fondos protegidos en un escrow por hitos sobre Stellar, con transparencia pública y
            cero datos personales en blockchain.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("donor")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
            >
              <HeartHandshake className="h-4 w-4" />
              Donar a una iniciativa
            </button>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-2 rounded-xl border border-[#1B4332]/25 bg-white px-6 py-3 text-sm font-semibold text-[#1B4332] hover:bg-[#EEF4EB]"
            >
              Ingresar a la plataforma
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid max-w-lg grid-cols-3 gap-4 border-t border-[#E3E9DF] pt-5">
            <div>
              <p className="text-xl font-bold tabular-nums text-[#1B4332]">{activeSellos}</p>
              <p className="text-xs text-[#4B5D52]">Sello Renova activo</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-[#132219]">{formatCOP(totalDonated)}</p>
              <p className="text-xs text-[#4B5D52]">Protegido en Escrow</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-[#2D6A4F]">{formatCOP(totalReleased)}</p>
              <p className="text-xs text-[#4B5D52]">Liberado con prueba</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative overflow-hidden rounded-2xl border border-[#E3E9DF] bg-white shadow-sm">
            <div className="aspect-[4/4.3] w-full overflow-hidden bg-[#EEF4EB]">
              <img
                src="/community/manglar-liderazgo.jpg"
                alt="Liderazgo comunitario y vivero de manglar de Fundación Reciclando Sonrisas"
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-[#E3E9DF] bg-white px-5 py-3.5 text-xs">
              <div>
                <p className="font-semibold text-[#132219]">Atlántico, Colombia</p>
                <p className="text-[#4B5D52]">Ecosistemas sostenibles con liderazgo local</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4EB] px-2.5 py-1 font-medium text-[#1B4332]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
                10 años
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Sobre la Fundación Reciclando Sonrisas */}
      <section id="fundacion" className="scroll-mt-24 space-y-8">
        <div className="rounded-2xl bg-[#1B4332] p-8 text-white sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <p className="text-xs font-semibold text-[#8CB87E]">Fundación Reciclando Sonrisas</p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Transformamos entornos en símbolos de oportunidad
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-[#D8E7D3]">
                Las organizaciones comunitarias del Atlántico tienen 100 % compromiso y arraigo local,
                pero el 80 % enfrenta brechas contables y el 90 % carece de financiación. Con el
                programa <strong>RENOVA</strong> fortalecemos sus capacidades antes de canalizar recursos.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:col-span-5">
              {FOUNDATION_IMPACT.map((item) => (
                <div key={item.label} className="rounded-xl bg-white/8 p-4">
                  <p className="text-2xl font-bold tabular-nums text-[#B7E4C7]">{item.value}</p>
                  <p className="mt-1 text-xs text-[#D8E7D3]">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-3 border-t border-white/15 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {THEMATIC_LINES.map((line) => (
              <div key={line.name} className="rounded-lg bg-white/5 p-3.5">
                <p className="text-sm font-semibold text-white">{line.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#D8E7D3]">{line.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Blockchain Stellar + Escrow + Privacidad + Prueba real verificable */}
      <section id="blockchain" className="scroll-mt-24 space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-[#132219]">
            Por qué usamos Blockchain sobre Stellar
          </h2>
          <p className="text-sm leading-relaxed text-[#4B5D52]">
            Aquí la blockchain no es decorativa: actúa como una caja fuerte pública por etapas y un
            notario verificable que protege tanto al donante como a la comunidad.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
              <ShieldCheck className="h-5 w-5 text-[#2D6A4F]" />
              <h3 className="mt-3 text-sm font-semibold text-[#132219]">Sello Renova verificable</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5D52]">
                Ninguna organización puede abrir campaña sin completar los 3 módulos RENOVA y recibir su
                sello emitido por Reciclando Sonrisas en Stellar Testnet.
              </p>
            </div>
            <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
              <Lock className="h-5 w-5 text-[#2D6A4F]" />
              <h3 className="mt-3 text-sm font-semibold text-[#132219]">Escrow liberado por hitos</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5D52]">
                Las donaciones no se entregan de golpe: se bloquean en escrow y se liberan tramo por
                tramo al aprobar cada factura y evidencia.
              </p>
            </div>
            <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
              <Sparkles className="h-5 w-5 text-[#2D6A4F]" />
              <h3 className="mt-3 text-sm font-semibold text-[#132219]">IA segura + RAG DIAN</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5D52]">
                Copiloto de formulación, Auditor IA de evidencias y base normativa DIAN/Ley 1581 siempre
                bajo aprobación humana (*human-in-the-loop*).
              </p>
            </div>
            <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
              <CheckCircle2 className="h-5 w-5 text-[#2D6A4F]" />
              <h3 className="mt-3 text-sm font-semibold text-[#132219]">Cero datos personales en cadena</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5D52]">
                Protección estricta de menores y donantes: en Stellar solo viven IDs anónimos, montos y
                huellas criptográficas SHA-256.
              </p>
            </div>
          </div>

          {/* Muestra real de comprobante on-chain */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#8CB87E] bg-white p-6 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#EEF4EB] px-3 py-1 text-xs font-semibold text-[#1B4332]">
                  Muestra real verificable
                </span>
                <span className="font-mono text-xs text-[#2D6A4F]">RENOVA-ORG-001</span>
              </div>

              <div>
                <p className="text-xs text-[#4B5D52]">Caso real · Tambores Verdes del Atlántico</p>
                <h3 className="mt-1 text-base font-semibold text-[#132219]">
                  {sampleMilestone?.title || "Hito 1: Compra de tambores ecológicos y percusión"}
                </h3>
              </div>

              <dl className="space-y-2.5 rounded-xl bg-[#FAFBF8] p-4 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#4B5D52]">Monto liberado</dt>
                  <dd className="font-mono font-semibold text-[#1B4332]">
                    {formatCOP(sampleMilestone?.amount_cop || 500000)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#4B5D52]">Filtro Anti-PII / Menores</dt>
                  <dd className="font-semibold text-[#2D6A4F]">Aprobado · 0 PII</dd>
                </div>
                <div>
                  <dt className="text-[#4B5D52]">Huella de factura (SHA-256)</dt>
                  <dd className="mt-0.5 font-mono text-[11px] text-[#132219]">
                    {shortHash(sampleMilestone?.evidence_sha256, 16, 12)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E9DF] pt-4 text-xs">
              <a
                href={stellarExpertTxUrl(sampleMilestone?.release_tx_hash)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono font-medium text-[#2D6A4F] hover:underline"
              >
                Ver en Stellar Expert
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate("transparency")}
                className="font-semibold text-[#1B4332] hover:underline"
              >
                Abrir tablero completo
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Galería comunitaria en bucle continuo */}
      <section id="comunidad" className="scroll-mt-24 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#132219]">
              Trabajo real en las comunidades del Atlántico
            </h2>
            <p className="text-sm text-[#4B5D52]">
              Registro institucional de jornadas de Reciclando Sonrisas (pasa el cursor para pausar).
            </p>
          </div>
          <span className="text-xs text-[#4B5D52]">Galería off-chain · nunca almacenada en blockchain</span>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#E3E9DF] bg-white py-5">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white to-transparent" />

          <div className="animate-community-loop gap-4 px-4">
            {[...COMMUNITY_GALLERY, ...COMMUNITY_GALLERY].map((item, idx) => (
              <figure
                key={`${item.src}-${idx}`}
                className="w-72 shrink-0 overflow-hidden rounded-xl border border-[#E3E9DF] bg-[#FAFBF8]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#EEF4EB]">
                  <img
                    src={item.src}
                    alt={item.caption}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <figcaption className="space-y-1 p-3.5">
                  <p className="text-[11px] font-semibold text-[#2D6A4F]">{item.tag}</p>
                  <p className="text-xs leading-relaxed text-[#4B5D52]">{item.caption}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Voces y testimonios de confianza */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#132219]">
            Confianza construida desde el territorio
          </h2>
          <p className="text-sm text-[#4B5D52]">
            Cómo viven el recorrido las comunidades, los donantes y el equipo de Reciclando Sonrisas.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <blockquote
              key={t.author}
              className="flex flex-col justify-between rounded-xl border border-[#E3E9DF] bg-white p-6"
            >
              <div>
                <Quote className="h-5 w-5 text-[#8CB87E]" />
                <p className="mt-3 text-sm leading-relaxed text-[#132219]">“{t.quote}”</p>
              </div>
              <footer className="mt-5 border-t border-[#E3E9DF] pt-3">
                <p className="text-xs font-semibold text-[#1B4332]">{t.author}</p>
                <p className="text-[11px] text-[#4B5D52]">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* 6. CTA final limpio */}
      <section className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-[#8CB87E]/60 bg-[#EEF4EB] p-8">
        <div className="max-w-xl space-y-1.5">
          <h2 className="text-xl font-bold text-[#1B4332]">
            ¿Listo para apoyar o fortalecer una organización comunitaria?
          </h2>
          <p className="text-sm text-[#4B5D52]">
            Explora las campañas con Sello Renova verificado o ingresa a tu panel según tu rol.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate("donor")}
            className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2D6A4F]"
          >
            Ver campañas y donar
          </button>
          <button
            type="button"
            onClick={onOpenLogin}
            className="rounded-xl border border-[#1B4332]/25 bg-white px-5 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#FAFBF8]"
          >
            Ingresar con mi cuenta
          </button>
        </div>
      </section>
    </div>
  );
}
