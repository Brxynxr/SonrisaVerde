import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  HeartHandshake,
  Lock,
  Radio,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  formatCOP,
  formatUSDC,
  isRealStellarHash,
  shortHash,
  stellarExpertContractUrl,
  stellarExpertTxUrl,
} from "../lib/format";
import type { AppRole, Campaign, Organization } from "../lib/types";

interface HomePageProps {
  orgs: Organization[];
  campaigns: Campaign[];
  contractId: string | null;
  onNavigate: (view: AppRole) => void;
  onOpenLogin: () => void;
}

/* Componente ligero de aparición fluida al hacer scroll (IntersectionObserver) */
function Reveal({
  children,
  delayMs = 0,
  className = "",
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`reveal-base ${visible ? "reveal-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

const INTERACTIVE_FLOW = [
  {
    num: "01",
    short: "Formación RENOVA",
    title: "Capacitación práctica antes de pedir fondos",
    desc: "Cada organización comunitaria completa 3 módulos aplicados: portafolio digital, formulación por hitos y tablero financiero DIAN. Sin los 3 módulos, el sistema bloquea la apertura de campañas (403).",
    onChain: "Off-chain · Custodia institucional",
    privacy: "RUT, Cámara de Comercio y roles adultos nunca tocan blockchain.",
    highlight: "3/3 Módulos obligatorios",
  },
  {
    num: "02",
    short: "Sello en Stellar",
    title: "Credencial verificable Sello Renova on-chain",
    desc: "Cuando la organización supera la evaluación, Fundación Reciclando Sonrisas ejecuta la función seal() en el contrato Soroban y habilita su código anónimo RENOVA-ORG-XXX.",
    onChain: "Soroban Testnet · seal(org_id, true)",
    privacy: "Solo un ID anónimo se registra en Stellar; cero nombres propios.",
    highlight: "Habilitación pública verificable",
  },
  {
    num: "03",
    short: "Escrow por Hitos",
    title: "Cada donación entra resguardada a un contrato inteligente",
    desc: "Los aportes externos y de cofinanciación quedan custodiados en el contrato Soroban divididos en hitos exactos. El dinero nunca se entrega sin entregables aprobados.",
    onChain: "Soroban Testnet · fund(campaign_id, amount)",
    privacy: "Comprobante con código QR y folio; sin datos personales del donante en cadena.",
    highlight: "100 % trazable en Horizon",
  },
  {
    num: "04",
    short: "Auditor IA y Liberación",
    title: "Factura SHA-256 + Auditor IA + Firma humana",
    desc: "La organización sube su factura con Drag & Drop. El Auditor IA verifica montos y cumplimiento Ley 1581; solo tras la aprobación humana de Reciclando Sonrisas se ejecuta release().",
    onChain: "Soroban Testnet · release(milestone, sha256)",
    privacy: "Guardrail Anti-PII automático bloquea rostros o datos de menores.",
    highlight: "Desembolso auditable al instante",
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

/* 7 fotografías organizadas en una silueta orgánica de Hoja / Copa de Manglar */
const LEAF_COLLAGE = {
  crown: {
    src: "/community/iniciativa-verde.jpg",
    tag: "Impacto Sostenible",
    caption: "Acción colectiva con trazabilidad real.",
  },
  leftWing: [
    {
      src: "/community/taller-agua.jpg",
      tag: "Educación Ambiental",
      caption: "Talleres sobre cuidado del agua.",
    },
    {
      src: "/community/educacion-verde.jpg",
      tag: "Economía Circular",
      caption: "Aprovechamiento y cultura verde.",
    },
  ],
  centerCore: {
    src: "/community/manglar-liderazgo.jpg",
    tag: "Liderazgo Territorial · Atlántico",
    caption: "Organizaciones de base fortalecidas por el programa RENOVA.",
  },
  rightWing: [
    {
      src: "/community/jornada-comunidad.jpg",
      tag: "Desarrollo Territorial",
      caption: "Participación e identidad local.",
    },
    {
      src: "/community/educacion-taller.jpg",
      tag: "Aprender Haciendo",
      caption: "Formación práctica al ritmo local.",
    },
  ],
  roots: [
    {
      src: "/community/sonrisas-escuela.jpg",
      tag: "Red Reciclando Sonrisas",
      caption: "Comunidades activas en el territorio.",
    },
    {
      src: "/community/iniciativa-territorio.jpg",
      tag: "Iniciativas Verdes",
      caption: "Proyectos que transforman entornos.",
    },
  ],
};

export function HomePage({
  orgs,
  campaigns,
  contractId,
  onNavigate,
  onOpenLogin,
}: HomePageProps) {
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [scrollDepth, setScrollDepth] = useState(0);

  // Profundiza suavemente el velo verde obsidiana conforme el usuario baja en el scroll
  useEffect(() => {
    const onScroll = () => {
      const ratio = Math.min(1, window.scrollY / Math.max(window.innerHeight * 0.85, 500));
      setScrollDepth(ratio);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activeSellos = orgs.filter((o) => o.sello_status === "active").length;
  const totalDonated = campaigns.reduce((acc, c) => acc + c.total_donated_cop, 0);
  const totalReleased = campaigns.reduce((acc, c) => acc + c.total_released_cop, 0);

  const liveCampaigns = campaigns.filter((c) => c.organization?.sello_status === "active").slice(0, 2);

  const releasedPair = campaigns
    .flatMap((c) => c.milestones.map((m) => ({ campaign: c, milestone: m })))
    .find(({ milestone }) => milestone.status === "released");

  const featuredCampaign = releasedPair?.campaign ?? campaigns[0];
  const sampleMilestone = releasedPair?.milestone ?? featuredCampaign?.milestones[0];
  const hasRealReleaseTx = isRealStellarHash(sampleMilestone?.release_tx_hash);
  const currentStep = INTERACTIVE_FLOW[activeStepIdx];

  return (
    <div className="relative min-h-screen w-full text-white">
      {/* FONDO FIJO INMERSIVO (exactamente 100vw x 100vh fijo al viewport durante todo el scroll) */}
      <div className="pointer-events-none fixed left-0 top-0 z-0 h-screen w-screen overflow-hidden bg-[#06140E]">
        <img
          src="/community/hero-manglar-caribe.jpg"
          alt=""
          aria-hidden="true"
          className="animate-hero-zoom h-full w-full object-cover object-center"
        />
        {/* Degradado editorial lateral para el Hero */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, rgba(6,24,17,0.92) 0%, rgba(7,28,20,0.74) 38%, rgba(7,28,20,0.18) 68%, rgba(6,20,14,0.08) 100%)",
          }}
        />
        {/* Velo dinámico que oscurece suavemente al bajar para mantener máxima legibilidad */}
        <div
          className="absolute inset-0 bg-[#05140E] transition-opacity duration-200"
          style={{ opacity: scrollDepth * 0.72 }}
        />
      </div>

      {/* CAPA DE CONTENIDO FLOTANTE SOBRE EL FONDO FIJO */}
      <div className="relative z-10">
        {/* 1. HERO CINEMATOGRÁFICO + BARRA HUD ON-CHAIN */}
        <section className="flex min-h-[96vh] w-full flex-col justify-between">
          <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 pb-12 pt-32 sm:px-6 sm:pt-36">
            <div className="max-w-2xl space-y-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C6F6D5] backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#4ADE80]" />
                Programa RENOVA · Stellar Soroban Testnet
              </div>

              <h1 className="text-4xl font-semibold leading-[1.03] tracking-[-0.03em] text-white sm:text-6xl lg:text-[4.15rem]">
                Cada peso protegido.
                <br />
                Cada impacto <span className="text-[#8CE0A7]">visible.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                Llevamos a organizaciones comunitarias del Atlántico de la capacitación al
                financiamiento con escrow por hitos en Stellar y auditoría IA, sin exponer datos
                personales en cadena.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate("donor")}
                  className="inline-flex items-center gap-2 rounded-full bg-[#EAF5EC] px-7 py-3.5 text-sm font-semibold text-[#06140E] shadow-lg transition-all hover:bg-white hover:shadow-xl"
                >
                  <HeartHandshake className="h-4 w-4 text-[#1E563B]" />
                  Apoyar una causa
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("transparency")}
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20"
                >
                  Auditar en Stellar
                  <ArrowUpRight className="h-4 w-4 text-[#8CE0A7]" />
                </button>
              </div>
            </div>
          </div>

          {/* Barra HUD On-Chain */}
          <div className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 sm:pb-10">
            <div className="grid divide-y divide-white/12 rounded-2xl border border-white/15 bg-[#071911]/70 backdrop-blur-xl sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              <div className="px-5 py-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Credenciales on-chain
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-white">
                  {activeSellos}{" "}
                  <span className="text-sm font-normal text-white/75">Sellos Renova activos</span>
                </p>
              </div>

              <div className="px-5 py-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Escrow Soroban
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-white">
                  {formatCOP(totalDonated)}
                </p>
              </div>

              <div className="px-5 py-4">
                <p className="text-[11px] font-medium uppercase tracking-wider text-white/60">
                  Liberado con Auditor IA
                </p>
                <p className="mt-1 text-xl font-semibold tabular-nums text-[#8CE0A7]">
                  {formatCOP(totalReleased)}
                </p>
              </div>

              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8CE0A7]">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#4ADE80]" />
                    Stellar Testnet · En vivo
                  </p>
                  <p className="mt-1 font-mono text-xs text-white/80">
                    {contractId ? `Contrato ${shortHash(contractId, 5, 4)}` : "Escrow verificado"}
                  </p>
                </div>
                {contractId && (
                  <a
                    href={stellarExpertContractUrl(contractId)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Inspeccionar contrato Soroban en Stellar Expert"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECCIONES QUE EMERGEN CON FLUIDEZ SOBRE EL MANGLAR FIJO */}
        <div className="mx-auto max-w-6xl space-y-28 px-4 py-20 sm:px-6 sm:py-24">
          {/* 2. ESCAPARATE DE CAMPAÑAS VIVAS EN CRISTAL AHUMADO */}
          <section id="campanas" className="scroll-mt-24 space-y-8">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8CE0A7]">
                    Iniciativas habilitadas con Sello Renova
                  </p>
                  <h2 className="text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">
                    Campañas vivas protegidas por hitos
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate("donor")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
                >
                  Ver todas las campañas
                  <ArrowRight className="h-3.5 w-3.5 text-[#8CE0A7]" />
                </button>
              </div>
            </Reveal>

            <div className="grid gap-6 lg:grid-cols-2">
              {liveCampaigns.map((camp, idx) => {
                const pct = Math.min(100, Math.round((camp.total_donated_cop / camp.goal_cop) * 100));
                const releasedCount = camp.milestones.filter((m) => m.status === "released").length;

                return (
                  <Reveal key={camp.id} delayMs={idx * 120}>
                    <article className="glass-dark glass-dark-hover flex h-full flex-col justify-between p-7">
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8CE0A7]/30 bg-[#8CE0A7]/15 px-3 py-1 text-xs font-semibold text-[#C6F6D5]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[#8CE0A7]" />
                            {camp.organization?.anon_id} · Sello Activo
                          </span>
                          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] font-medium text-white/75">
                            {camp.thematic_line}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-xl font-semibold tracking-[-0.015em] text-white">
                            {camp.title}
                          </h3>
                          <p className="mt-1 text-xs text-white/65">
                            {camp.organization?.name} · {camp.organization?.municipality}
                          </p>
                        </div>

                        <p className="line-clamp-2 text-sm leading-relaxed text-white/80">
                          {camp.description}
                        </p>

                        {/* Progreso luminoso */}
                        <div className="space-y-2 rounded-2xl border border-white/10 bg-black/25 p-4">
                          <div className="flex items-baseline justify-between text-xs">
                            <span className="font-mono font-semibold text-white">
                              {formatCOP(camp.total_donated_cop)}{" "}
                              <span className="font-normal text-white/60">
                                ({formatUSDC(camp.total_donated_cop)})
                              </span>
                            </span>
                            <span className="font-mono font-semibold text-[#8CE0A7]">{pct}%</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#4ADE80] to-[#8CE0A7] transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-white/65">
                            <span>Meta: {formatCOP(camp.goal_cop)}</span>
                            <span>
                              {releasedCount}/{camp.milestones.length} hitos liberados
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                        <span className="font-mono text-[11px] text-white/65">
                          Escrow: {formatCOP(camp.escrow_balance_cop)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate("donor")}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5EC] px-5 py-2 text-xs font-semibold text-[#06140E] transition-colors hover:bg-white"
                        >
                          {camp.status === "active" ? "Donar a esta causa" : "Ver trazabilidad"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </section>

          {/* 3. RECORRIDO TECNOLÓGICO INTERACTIVO (01 -> 04) */}
          <section className="space-y-8">
            <Reveal>
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8CE0A7]">
                  Arquitectura de confianza paso a paso
                </p>
                <h2 className="text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">
                  Cómo viaja cada peso de la capacitación al impacto
                </h2>
              </div>
            </Reveal>

            <Reveal delayMs={100}>
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-5">
                  {INTERACTIVE_FLOW.map((step, idx) => {
                    const active = idx === activeStepIdx;
                    return (
                      <button
                        key={step.num}
                        type="button"
                        onClick={() => setActiveStepIdx(idx)}
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left backdrop-blur-xl transition-all ${
                          active
                            ? "border-[#8CE0A7]/50 bg-[#123827]/85 text-white shadow-lg"
                            : "border-white/12 bg-[#071811]/65 text-white/80 hover:border-white/25 hover:bg-[#0B2218]/80"
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                              active
                                ? "bg-[#8CE0A7] text-[#06140E]"
                                : "border border-white/15 bg-white/5 text-[#8CE0A7]"
                            }`}
                          >
                            {step.num}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-white">{step.short}</p>
                            <p className="text-[11px] text-white/65">{step.highlight}</p>
                          </div>
                        </div>
                        <ArrowRight
                          className={`h-4 w-4 shrink-0 transition-transform ${
                            active ? "translate-x-0.5 text-[#8CE0A7]" : "text-white/35"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="glass-dark flex flex-col justify-between p-7 sm:p-8 lg:col-span-7">
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8CE0A7]/30 bg-[#8CE0A7]/15 px-3 py-1 font-mono text-xs font-semibold text-[#C6F6D5]">
                        Etapa {currentStep.num} · {currentStep.short}
                      </span>
                      <span className="font-mono text-xs text-[#8CE0A7]">{currentStep.onChain}</span>
                    </div>

                    <h3 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                      {currentStep.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-white/80">{currentStep.desc}</p>
                  </div>

                  <div className="mt-8 grid gap-3 border-t border-white/12 pt-5 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-black/25 p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8CE0A7]">
                        <Radio className="h-3.5 w-3.5" />
                        Capa Blockchain / Ejecución
                      </p>
                      <p className="mt-1 font-mono text-xs text-white/90">{currentStep.onChain}</p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/25 p-3.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8CE0A7]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Privacidad Ley 1581
                      </p>
                      <p className="mt-1 text-xs text-white/75">{currentStep.privacy}</p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>

          {/* 4. FUNDACIÓN RECICLANDO SONRISAS */}
          <section id="fundacion" className="scroll-mt-24">
            <Reveal>
              <div className="glass-dark px-7 py-11 sm:px-12 sm:py-14">
                <div className="flex flex-wrap items-center justify-between gap-6">
                  <div className="max-w-2xl space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8CE0A7]">
                      10 años en el Atlántico · Entidad vigilada
                    </p>
                    <h2 className="text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl">
                      Creamos ecosistemas sostenibles, transformando entornos en símbolos de
                      oportunidad
                    </h2>
                    <p className="max-w-xl text-sm leading-relaxed text-white/75">
                      Las organizaciones de base tienen 100 % compromiso territorial, pero el 80 %
                      requiere fortalecimiento administrativo y el 90 % acceso a recursos. RENOVA
                      une capacitación práctica con financiamiento transparente.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-white/95 px-5 py-3.5 shadow-md">
                    <img
                      src="/logo-reciclando-sonrisas.png"
                      alt="Fundación Reciclando Sonrisas"
                      className="h-10 w-auto object-contain"
                    />
                  </div>
                </div>

                <div className="mt-11 grid grid-cols-2 gap-8 border-t border-white/12 pt-10 lg:grid-cols-4">
                  {FOUNDATION_IMPACT.map((item) => (
                    <div key={item.label}>
                      <p className="text-3xl font-semibold tabular-nums text-[#8CE0A7] sm:text-4xl">
                        {item.value}
                      </p>
                      <p className="mt-1.5 text-xs text-white/70">{item.label}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-10 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-2 lg:grid-cols-4">
                  {THEMATIC_LINES.map((line) => (
                    <div key={line.name} className="space-y-1">
                      <p className="text-sm font-semibold text-white">{line.name}</p>
                      <p className="text-xs leading-relaxed text-white/65">{line.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </section>

          {/* 5. PRUEBA VERIFICABLE EN STELLAR */}
          <section id="blockchain" className="scroll-mt-24 grid items-center gap-10 lg:grid-cols-12">
            <Reveal className="space-y-6 lg:col-span-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8CE0A7]">
                  Auditoría abierta · Cero PII
                </p>
                <h2 className="text-3xl font-semibold tracking-[-0.02em] text-white sm:text-4xl">
                  Transparencia comprobable en segundos
                </h2>
                <p className="text-sm leading-relaxed text-white/75">
                  No pedimos fe ciega: cada liberación de fondos deja una huella SHA-256 del soporte
                  contable anclada en el contrato Soroban, verificable públicamente en Horizon.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#8CE0A7]/30 bg-[#8CE0A7]/15 text-[#8CE0A7]">
                    <Lock className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Contrato Soroban en Rust sobre Testnet
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/70">
                      Reglas inmutables para Sello Renova, apertura de presupuestos, fondeo y
                      desembolso únicamente con hash de evidencia.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#8CE0A7]/30 bg-[#8CE0A7]/15 text-[#8CE0A7]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Copiloto IA, Auditor IA y RAG Normativo DIAN
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/70">
                      Asistencia inteligente con citas verificables y guardrail automático contra
                      datos personales o de menores.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delayMs={120} className="lg:col-span-6">
              <div className="glass-dark glass-dark-hover p-7 sm:p-8">
                <div className="flex items-center justify-between border-b border-white/12 pb-4">
                  <div>
                    <p className="text-xs font-semibold text-[#8CE0A7]">Evidencia real en cadena</p>
                    <p className="mt-0.5 font-mono text-xs text-white/65">
                      Stellar Testnet · {featuredCampaign?.organization?.anon_id || "RENOVA-ORG-002"}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8CE0A7]/30 bg-[#8CE0A7]/15 px-3 py-1 text-xs font-semibold text-[#C6F6D5]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#8CE0A7]" />
                    {sampleMilestone?.status === "released" ? "Liberado on-chain" : "En Escrow"}
                  </span>
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <p className="text-xs text-white/65">
                      {featuredCampaign?.organization?.name ||
                        "Guardianes del Manglar de Mallorquín"}
                    </p>
                    <h3 className="mt-0.5 text-lg font-semibold text-white">
                      {sampleMilestone?.title ||
                        "Hito 1: Sustrato, bolsas biodegradables y plántulas"}
                    </h3>
                  </div>

                  <dl className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-black/25 px-5 py-1.5 text-xs">
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-white/65">Monto liberado</dt>
                      <dd className="font-mono text-sm font-semibold text-[#8CE0A7]">
                        {formatCOP(sampleMilestone?.amount_cop || 600000)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-white/65">Protección Ley 1581</dt>
                      <dd className="font-semibold text-[#C6F6D5]">Verificado · 0 PII en cadena</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4 py-3">
                      <dt className="shrink-0 text-white/65">Huella SHA-256</dt>
                      <dd className="truncate font-mono text-[11px] text-white/90">
                        {shortHash(sampleMilestone?.evidence_sha256, 14, 10)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                  {hasRealReleaseTx ? (
                    <a
                      href={stellarExpertTxUrl(sampleMilestone?.release_tx_hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#8CE0A7] hover:underline"
                    >
                      Inspeccionar TX en Stellar Expert
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : contractId ? (
                    <a
                      href={stellarExpertContractUrl(contractId)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#8CE0A7] hover:underline"
                    >
                      Ver Contrato Soroban en Stellar Expert
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => onNavigate("transparency")}
                    className="font-semibold text-white hover:text-[#8CE0A7]"
                  >
                    Abrir tablero público →
                  </button>
                </div>
              </div>
            </Reveal>
          </section>

          {/* 6. COLLAGE ORGÁNICO EN SILUETA DE HOJA / ÁRBOL COMUNITARIO */}
          <section id="comunidad" className="scroll-mt-24 space-y-12">
            <Reveal>
              <div className="mx-auto max-w-2xl space-y-2 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8CE0A7]">
                  Territorio vivo · Archivo institucional off-chain
                </p>
                <h2 className="text-3xl font-semibold tracking-[-0.025em] text-white sm:text-4xl">
                  Un ecosistema tejido por las comunidades
                </h2>
                <p className="text-sm text-white/70">
                  Cada fotografía forma parte de la silueta del trabajo real de Reciclando Sonrisas
                  en el Atlántico (cero imágenes en blockchain).
                </p>
              </div>
            </Reveal>

            {/* Composición simétrica en forma de Hoja / Copa de Manglar */}
            <div className="relative mx-auto max-w-5xl space-y-5">
              {/* Corona superior (punta de la hoja) */}
              <Reveal delayMs={60} className="mx-auto max-w-sm">
                <figure className="group relative overflow-hidden rounded-t-[4rem] rounded-b-2xl border border-white/15 bg-black/40 shadow-2xl">
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <img
                      src={LEAF_COLLAGE.crown.src}
                      alt={LEAF_COLLAGE.crown.caption}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#05140E]/90 via-[#05140E]/45 to-transparent p-4 pt-10">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8CE0A7]">
                      {LEAF_COLLAGE.crown.tag}
                    </p>
                    <p className="text-xs text-white/90">{LEAF_COLLAGE.crown.caption}</p>
                  </figcaption>
                </figure>
              </Reveal>

              {/* Cuerpo central de la hoja: Ala izquierda + Núcleo alto + Ala derecha */}
              <div className="grid items-center gap-5 md:grid-cols-12">
                {/* Ala izquierda (bordes orgánicos de hoja izquierda) */}
                <div className="space-y-5 md:col-span-4">
                  {LEAF_COLLAGE.leftWing.map((item, idx) => (
                    <Reveal key={item.src} delayMs={120 + idx * 90}>
                      <figure
                        className={`group relative overflow-hidden border border-white/15 bg-black/40 shadow-xl ${
                          idx === 0
                            ? "rounded-tl-[3.25rem] rounded-br-[2.5rem] rounded-tr-2xl rounded-bl-2xl"
                            : "rounded-bl-[3.25rem] rounded-tr-[2.5rem] rounded-tl-2xl rounded-br-2xl"
                        }`}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden">
                          <img
                            src={item.src}
                            alt={item.caption}
                            loading="lazy"
                            className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                          />
                        </div>
                        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#05140E]/90 via-[#05140E]/45 to-transparent p-4 pt-10">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8CE0A7]">
                            {item.tag}
                          </p>
                          <p className="text-xs text-white/90">{item.caption}</p>
                        </figcaption>
                      </figure>
                    </Reveal>
                  ))}
                </div>

                {/* Núcleo central (nervadura protagonista) */}
                <Reveal delayMs={180} className="md:col-span-4">
                  <figure className="group relative overflow-hidden rounded-[2.5rem] border-2 border-[#8CE0A7]/35 bg-black/40 shadow-2xl">
                    <div className="aspect-[3/4.1] w-full overflow-hidden">
                      <img
                        src={LEAF_COLLAGE.centerCore.src}
                        alt={LEAF_COLLAGE.centerCore.caption}
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#05140E]/95 via-[#05140E]/55 to-transparent p-5 pt-14">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8CE0A7]">
                        {LEAF_COLLAGE.centerCore.tag}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-white/90">
                        {LEAF_COLLAGE.centerCore.caption}
                      </p>
                    </figcaption>
                  </figure>
                </Reveal>

                {/* Ala derecha (bordes orgánicos de hoja derecha) */}
                <div className="space-y-5 md:col-span-4">
                  {LEAF_COLLAGE.rightWing.map((item, idx) => (
                    <Reveal key={item.src} delayMs={160 + idx * 90}>
                      <figure
                        className={`group relative overflow-hidden border border-white/15 bg-black/40 shadow-xl ${
                          idx === 0
                            ? "rounded-tr-[3.25rem] rounded-bl-[2.5rem] rounded-tl-2xl rounded-br-2xl"
                            : "rounded-br-[3.25rem] rounded-tl-[2.5rem] rounded-tr-2xl rounded-bl-2xl"
                        }`}
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden">
                          <img
                            src={item.src}
                            alt={item.caption}
                            loading="lazy"
                            className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                          />
                        </div>
                        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#05140E]/90 via-[#05140E]/45 to-transparent p-4 pt-10">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8CE0A7]">
                            {item.tag}
                          </p>
                          <p className="text-xs text-white/90">{item.caption}</p>
                        </figcaption>
                      </figure>
                    </Reveal>
                  ))}
                </div>
              </div>

              {/* Base / Raíces (estrechando la silueta orgánica abajo) */}
              <div className="mx-auto grid max-w-2xl gap-5 sm:grid-cols-2">
                {LEAF_COLLAGE.roots.map((item, idx) => (
                  <Reveal key={item.src} delayMs={220 + idx * 90}>
                    <figure
                      className={`group relative overflow-hidden border border-white/15 bg-black/40 shadow-xl ${
                        idx === 0
                          ? "rounded-bl-[3rem] rounded-tr-2xl rounded-tl-2xl rounded-br-2xl"
                          : "rounded-br-[3rem] rounded-tl-2xl rounded-tr-2xl rounded-bl-2xl"
                      }`}
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden">
                        <img
                          src={item.src}
                          alt={item.caption}
                          loading="lazy"
                          className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#05140E]/90 via-[#05140E]/45 to-transparent p-4 pt-10">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8CE0A7]">
                          {item.tag}
                        </p>
                        <p className="text-xs text-white/90">{item.caption}</p>
                      </figcaption>
                    </figure>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* 7. CIERRE CINEMATOGRÁFICO */}
          <Reveal>
            <section className="glass-dark flex flex-wrap items-center justify-between gap-6 px-8 py-10 sm:px-12">
              <div className="max-w-xl space-y-2">
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white sm:text-3xl">
                  Listo para ver la trazabilidad en acción
                </h2>
                <p className="text-sm text-white/75">
                  Apoya una iniciativa con Sello Renova o ingresa al panel de Organización o
                  Fundación.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate("donor")}
                  className="rounded-full bg-[#EAF5EC] px-6 py-3 text-sm font-semibold text-[#06140E] transition-colors hover:bg-white"
                >
                  Ver campañas y donar
                </button>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/20"
                >
                  Ingresar al panel
                </button>
              </div>
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
