import { ArrowRight, Lock, ShieldCheck, Sparkles, Sprout } from "lucide-react";
import { formatCOP } from "../lib/format";
import type { AppRole, Campaign, Organization } from "../lib/types";

interface HomePageProps {
  orgs: Organization[];
  campaigns: Campaign[];
  onNavigate: (role: AppRole) => void;
}

const FOUNDATION_IMPACT = [
  { value: "196", label: "Estrategias y actividades" },
  { value: "9.220", label: "Beneficios acumulados" },
  { value: "20.159 kg", label: "Residuos gestionados" },
  { value: "1.905", label: "Árboles sembrados" },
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

const JOURNEY_STEPS = [
  {
    step: "1",
    title: "Fortalecimiento RENOVA",
    text: "Cada organización completa 3 módulos prácticos: Portafolio, Formulación y Tablero Financiero.",
  },
  {
    step: "2",
    title: "Sello Renova On-Chain",
    text: "Reciclando Sonrisas otorga una credencial verificable en Stellar ligada solo a un ID anónimo.",
  },
  {
    step: "3",
    title: "Campaña con Copiloto IA",
    text: "Estructura presupuestos e hitos exactos con filtro Anti-PII y asistente normativo DIAN.",
  },
  {
    step: "4",
    title: "Escrow por Hitos en Stellar",
    text: "Los fondos quedan protegidos y se liberan tramo por tramo solo al aprobar evidencias con hash SHA-256.",
  },
  {
    step: "5",
    title: "Transparencia y Certificado",
    text: "Cualquier donante verifica cuánto entró, cuánto se liberó y descarga su Certificado de Donación.",
  },
];

export function HomePage({ orgs, campaigns, onNavigate }: HomePageProps) {
  const activeSellos = orgs.filter((o) => o.sello_status === "active").length;
  const totalEscrow = campaigns.reduce((acc, c) => acc + c.total_donated_cop, 0);
  const totalReleased = campaigns.reduce((acc, c) => acc + c.total_released_cop, 0);

  return (
    <div className="space-y-12">
      {/* Hero limpio y con jerarquía editorial */}
      <section className="grid items-center gap-8 rounded-2xl border border-[#E3E9DF] bg-white p-8 sm:p-10 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF4EB] px-3 py-1 text-xs font-medium text-[#1B4332]">
            <Sprout className="h-3.5 w-3.5 text-[#2D6A4F]" />
            Programa RENOVA · Fundación Reciclando Sonrisas
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#132219] sm:text-4xl">
            De la capacitación al financiamiento verificable para las comunidades del Atlántico
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#4B5D52]">
            Acompañamos a organizaciones comunitarias desde su fortalecimiento administrativo hasta recibir
            donaciones protegidas en escrow por hitos sobre Stellar Testnet, con cero datos personales en cadena.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate("organization")}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2D6A4F]"
            >
              Entrar como Organización
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("foundation")}
              className="rounded-lg border border-[#1B4332]/25 bg-white px-5 py-2.5 text-sm font-medium text-[#1B4332] hover:bg-[#EEF4EB]"
            >
              Panel Reciclando Sonrisas
            </button>
            <button
              type="button"
              onClick={() => onNavigate("donor")}
              className="rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] px-5 py-2.5 text-sm font-medium text-[#132219] hover:border-[#8CB87E]"
            >
              Donar a una campaña
            </button>
          </div>
        </div>

        {/* Resumen vivo del ecosistema */}
        <div className="rounded-xl border border-[#E3E9DF] bg-[#FAFBF8] p-6 lg:col-span-5">
          <p className="text-xs font-semibold text-[#2D6A4F]">Estado en vivo · Stellar Testnet</p>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#E3E9DF] bg-white p-4">
              <p className="text-2xl font-bold tabular-nums text-[#1B4332]">{orgs.length}</p>
              <p className="mt-0.5 text-xs text-[#4B5D52]">Organizaciones en RENOVA</p>
            </div>
            <div className="rounded-lg border border-[#E3E9DF] bg-white p-4">
              <p className="text-2xl font-bold tabular-nums text-[#2D6A4F]">{activeSellos}</p>
              <p className="mt-0.5 text-xs text-[#4B5D52]">Sellos Renova activos</p>
            </div>
            <div className="rounded-lg border border-[#E3E9DF] bg-white p-4">
              <p className="text-lg font-bold tabular-nums text-[#132219]">{formatCOP(totalEscrow)}</p>
              <p className="mt-0.5 text-xs text-[#4B5D52]">Aportes en Escrow</p>
            </div>
            <div className="rounded-lg border border-[#E3E9DF] bg-white p-4">
              <p className="text-lg font-bold tabular-nums text-[#2D6A4F]">{formatCOP(totalReleased)}</p>
              <p className="mt-0.5 text-xs text-[#4B5D52]">Liberado con evidencia</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-xs text-[#4B5D52]">
            <Lock className="h-3.5 w-3.5 text-[#2D6A4F]" />
            <span>Privacidad desde el diseño: cero PII ni datos de menores en blockchain.</span>
          </div>
        </div>
      </section>

      {/* Recorrido secuencial de 5 pasos */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-[#132219]">El recorrido Renova Trust</h2>
            <p className="text-sm text-[#4B5D52]">
              Cinco etapas conectadas donde la capacitación desbloquea la confianza verificable.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("transparency")}
            className="text-sm font-medium text-[#2D6A4F] hover:text-[#1B4332]"
          >
            Ver tablero público de transparencia
          </button>
        </div>

        <ol className="grid gap-4 md:grid-cols-5">
          {JOURNEY_STEPS.map((s) => (
            <li
              key={s.step}
              className="rounded-xl border border-[#E3E9DF] bg-white p-5"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF4EB] text-xs font-bold text-[#1B4332]">
                {s.step}
              </span>
              <h3 className="mt-3 text-sm font-semibold text-[#132219]">{s.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B5D52]">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Galería en bucle continuo del trabajo real en comunidad */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-[#132219]">
              Trabajo real en las comunidades del Atlántico
            </h2>
            <p className="text-sm text-[#4B5D52]">
              Jornadas de Reciclando Sonrisas (galería institucional off-chain · pasa el cursor para pausar).
            </p>
          </div>
          <span className="text-xs text-[#4B5D52]">
            Cero fotos ni datos personales se suben a blockchain
          </span>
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

      {/* Trayectoria real de Reciclando Sonrisas */}
      <section className="rounded-2xl bg-[#1B4332] p-8 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="text-lg font-semibold">
              10 años transformando entornos en símbolos de oportunidad
            </h2>
            <p className="mt-1 text-sm text-[#D8E7D3]">
              Fundación Reciclando Sonrisas impulsa conservación, economía circular, turismo sostenible
              y desarrollo territorial en el Atlántico (ODS 4, 11, 12, 13 y 17).
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs text-[#EEF4EB]">
            <ShieldCheck className="h-4 w-4 text-[#8CB87E]" />
            Entidad vigilada · Certificados DIAN
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-6 sm:grid-cols-4">
          {FOUNDATION_IMPACT.map((item) => (
            <div key={item.label}>
              <p className="text-2xl font-bold tabular-nums text-[#B7E4C7]">{item.value}</p>
              <p className="mt-0.5 text-xs text-[#D8E7D3]">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pilares diferenciales */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <Sparkles className="h-5 w-5 text-[#2D6A4F]" />
          <h3 className="mt-3 text-sm font-semibold text-[#132219]">Agentes IA con control humano</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#4B5D52]">
            El Copiloto estructura presupuestos exactos y el Auditor revisa facturas contra reglas DIAN,
            pero nunca publican ni liberan fondos sin aprobación humana.
          </p>
        </div>
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <ShieldCheck className="h-5 w-5 text-[#2D6A4F]" />
          <h3 className="mt-3 text-sm font-semibold text-[#132219]">Protección reforzada de menores</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#4B5D52]">
            Guardrail Anti-PII determinista que bloquea cédulas, teléfonos, correos y nombres o fotos de
            niños antes de tocar la IA o Stellar Testnet.
          </p>
        </div>
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <Lock className="h-5 w-5 text-[#2D6A4F]" />
          <h3 className="mt-3 text-sm font-semibold text-[#132219]">Escrow auditable peso a peso</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#4B5D52]">
            Cada hito liberado queda respaldado por su huella SHA-256 y enlace público a Stellar Expert Testnet.
          </p>
        </div>
      </section>
    </div>
  );
}
