import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Lock,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import { useState } from "react";
import { RagAssistant } from "../components/RagAssistant";
import { formulateCampaignAi } from "../lib/api";
import { formatCOP, formatUSDC } from "../lib/format";
import type { Campaign, CampaignDraftResponse, Organization } from "../lib/types";

interface OrganizationPageProps {
  orgs: Organization[];
  campaigns: Campaign[];
  initialOrgId?: number;
  onCompleteModule: (orgId: number, moduleKey: "portfolio" | "projects" | "finance", summary: string) => void;
  onRequestSello: (orgId: number) => void;
  onPublishCampaign: (orgId: number, draft: CampaignDraftResponse) => void;
  onSubmitEvidence: (milestoneId: number, fileName: string, amountCop: number, description: string) => void;
}

const MODULE_LABELS: Record<"portfolio" | "projects" | "finance", { title: string; desc: string }> = {
  portfolio: {
    title: "Módulo 1 · Portafolio e Identidad Digital",
    desc: "Perfil público, territorio, línea temática RENOVA y ODS (cero datos personales).",
  },
  projects: {
    title: "Módulo 2 · Formulación de Proyectos por Hitos",
    desc: "Cómo dividir una meta en entregables verificables con presupuesto cuadrado.",
  },
  finance: {
    title: "Módulo 3 · Tablero Financiero y Soportes DIAN",
    desc: "Control de caja, facturas electrónicas válidas y protocolo de protección de menores.",
  },
};

export function OrganizationPage({
  orgs,
  campaigns,
  initialOrgId,
  onCompleteModule,
  onRequestSello,
  onPublishCampaign,
  onSubmitEvidence,
}: OrganizationPageProps) {
  const [selectedOrgId, setSelectedOrgId] = useState<number>(initialOrgId ?? orgs[0]?.id ?? 1);
  const org = orgs.find((o) => o.id === selectedOrgId) ?? orgs[0];
  const orgCampaigns = campaigns.filter((c) => c.org_id === org?.id);

  // Copiloto IA state
  const [needText, setNeedText] = useState(
    "Necesitamos construir un vivero comunitario de mangle rojo con señalización ecológica y jornada de siembra participativa."
  );
  const [goalCop, setGoalCop] = useState(1600000);
  const [draft, setDraft] = useState<CampaignDraftResponse | null>(null);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Evidencia state
  const [evMilestoneId, setEvMilestoneId] = useState<number | null>(null);
  const [evFileName, setEvFileName] = useState("factura_fe9201_jornada.pdf");
  const [evAmount, setEvAmount] = useState(250000);
  const [evDesc, setEvDesc] = useState(
    "Factura electrónica de logística y pesaje de 180 kg de residuos aprovechables en jornada comunitaria (sin rostros de menores)."
  );

  if (!org) return null;

  async function handleGenerateDraft() {
    setCopilotLoading(true);
    setStatusNotice(null);
    try {
      const result = await formulateCampaignAi({
        need_description: needText,
        goal_cop: goalCop,
        municipality: org.municipality,
        thematic_line: org.thematic_line,
        milestones_count: 3,
      });
      setDraft(result);
    } finally {
      setCopilotLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Selector de organización para demostrar las 3 etapas */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E3E9DF] bg-white p-5">
        <div>
          <h1 className="text-xl font-semibold text-[#132219]">Panel de Organización Comunitaria</h1>
          <p className="text-sm text-[#4B5D52]">
            Cambia entre las 3 organizaciones precargadas para explorar cada etapa de RENOVA.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {orgs.map((o) => {
            const selected = o.id === org.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  setSelectedOrgId(o.id);
                  setDraft(null);
                  setStatusNotice(null);
                }}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  selected
                    ? "border-[#1B4332] bg-[#EEF4EB] text-[#1B4332]"
                    : "border-[#E3E9DF] bg-[#FAFBF8] text-[#4B5D52] hover:border-[#8CB87E]"
                }`}
              >
                <p className="font-semibold">{o.name}</p>
                <p className="mt-0.5 font-mono text-[11px]">
                  {o.completed_modules}/3 módulos · Sello: {o.sello_status}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {statusNotice && (
        <div className="rounded-lg border border-[#8CB87E] bg-[#EEF4EB] px-4 py-3 text-sm text-[#1B4332]">
          {statusNotice}
        </div>
      )}

      {/* Perfil + Equipo adulto (cero datos de menores) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-xl border border-[#E3E9DF] bg-white p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-mono text-xs text-[#2D6A4F]">{org.anon_id}</span>
              <h2 className="mt-0.5 text-lg font-semibold text-[#132219]">{org.name}</h2>
              <p className="text-xs text-[#4B5D52]">
                {org.municipality} · {org.thematic_line}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                org.sello_status === "active"
                  ? "bg-[#EEF4EB] text-[#1B4332]"
                  : org.sello_status === "pending"
                  ? "bg-amber-50 text-amber-800"
                  : "bg-slate-100 text-slate-700"
              }`}
            >
              Sello: {org.sello_status === "active" ? "Activo" : org.sello_status === "pending" ? "Pendiente" : "Sin sello"}
            </span>
          </div>

          <p className="text-sm leading-relaxed text-[#4B5D52]">{org.story}</p>

          <div className="flex flex-wrap gap-1.5">
            {org.ods.map((ods) => (
              <span
                key={ods}
                className="rounded-md border border-[#E3E9DF] bg-[#FAFBF8] px-2 py-0.5 text-xs font-medium text-[#1B4332]"
              >
                {ods}
              </span>
            ))}
          </div>

          <div className="border-t border-[#E3E9DF] pt-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#132219]">
              <Users className="h-3.5 w-3.5 text-[#2D6A4F]" />
              Equipo adulto responsable (off-chain · {org.beneficiaries_count} beneficiarios comunitarios)
            </h3>
            <ul className="mt-2 space-y-1.5">
              {org.members.map((m) => (
                <li key={m.id} className="rounded-lg bg-[#FAFBF8] px-3 py-2 text-xs">
                  <span className="font-semibold text-[#132219]">{m.role_title}:</span>{" "}
                  <span className="text-[#4B5D52]">{m.responsibility}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Ruta de 3 Módulos RENOVA */}
        <section className="space-y-4 rounded-xl border border-[#E3E9DF] bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#132219]">Fortalecimiento RENOVA</h2>
              <p className="text-xs text-[#4B5D52]">
                Completa los 3 módulos obligatorios para solicitar tu Sello Renova en Stellar Testnet.
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-[#1B4332]">
              {org.completed_modules}/3
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF4EB]">
            <div
              className="h-full rounded-full bg-[#2D6A4F] transition-all"
              style={{ width: `${(org.completed_modules / 3) * 100}%` }}
            />
          </div>

          <div className="space-y-3">
            {org.modules.map((mod) => {
              const info = MODULE_LABELS[mod.module_key];
              return (
                <div
                  key={mod.module_key}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] p-4"
                >
                  <div className="max-w-md space-y-1">
                    <p className="flex items-center gap-2 text-sm font-semibold text-[#132219]">
                      <CheckCircle2
                        className={`h-4 w-4 ${mod.completed ? "text-[#2D6A4F]" : "text-slate-300"}`}
                      />
                      {info.title}
                    </p>
                    <p className="text-xs text-[#4B5D52]">{info.desc}</p>
                    {mod.artifact_summary && (
                      <p className="text-xs text-[#1B4332]">Entregable: {mod.artifact_summary}</p>
                    )}
                  </div>
                  {!mod.completed && (
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteModule(
                          org.id,
                          mod.module_key,
                          "Tablero financiero y protocolo de facturas DIAN sin datos de menores completado."
                        );
                        setStatusNotice("Módulo 3 completado. Ya puedes solicitar tu Sello Renova.");
                      }}
                      className="rounded-lg bg-[#2D6A4F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B4332]"
                    >
                      Completar módulo
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {org.sello_status === "none" && (
            <div className="flex items-center justify-between rounded-lg border border-[#E3E9DF] bg-[#EEF4EB]/60 p-4">
              <p className="text-xs text-[#1B4332]">
                {org.completed_modules === 3
                  ? "Todos los módulos listos. Envía tu solicitud a Reciclando Sonrisas."
                  : "Completa el módulo pendiente para habilitar la solicitud del Sello Renova."}
              </p>
              <button
                type="button"
                disabled={org.completed_modules < 3}
                onClick={() => {
                  onRequestSello(org.id);
                  setStatusNotice(
                    "Solicitud enviada. Ahora cambia al rol Fundación para emitir el Sello Renova on-chain."
                  );
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#2D6A4F] disabled:opacity-40"
              >
                <Award className="h-3.5 w-3.5" />
                Solicitar Sello Renova
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Copiloto IA de Formulación de Campañas (bloqueado con candado si no tiene sello) */}
      <section className="rounded-xl border border-[#E3E9DF] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#132219]">
              <Sparkles className="h-5 w-5 text-[#2D6A4F]" />
              Crear Campaña con Copiloto IA Seguro
            </h2>
            <p className="text-xs text-[#4B5D52]">
              Describe tu necesidad en lenguaje cotidiano: el Copiloto valida Anti-PII y cuadra los hitos al peso exacto.
            </p>
          </div>
          {org.sello_status !== "active" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
              <Lock className="h-3.5 w-3.5" />
              Bloqueado sin Sello Renova activo (403)
            </span>
          )}
        </div>

        {org.sello_status !== "active" ? (
          <div className="mt-4 rounded-lg border border-dashed border-amber-300 bg-amber-50/60 p-5 text-sm text-amber-900">
            <strong>{org.name}</strong> todavía no tiene un <strong>Sello Renova activo</strong> en Stellar
            Testnet. Completa los 3 módulos y pide a la <strong>Fundación Reciclando Sonrisas</strong> que
            emita tu sello para desbloquear campañas protegidas en escrow.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid gap-4 md:grid-cols-12">
              <div className="md:col-span-8">
                <label className="text-xs font-medium text-[#4B5D52]">
                  Describe qué necesita tu comunidad (prueba escribir un teléfono o correo para ver el filtro Anti-PII)
                </label>
                <textarea
                  rows={3}
                  value={needText}
                  onChange={(e) => setNeedText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] p-3 text-sm text-[#132219] focus:border-[#2D6A4F] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex flex-col justify-between gap-3 md:col-span-4">
                <div>
                  <label className="text-xs font-medium text-[#4B5D52]">Meta total en COP</label>
                  <input
                    type="number"
                    min={100000}
                    step={50000}
                    value={goalCop}
                    onChange={(e) => setGoalCop(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] px-3 py-2 font-mono text-sm text-[#132219]"
                  />
                  <p className="mt-1 font-mono text-xs text-[#4B5D52]">
                    Equivalente referencial: {formatUSDC(goalCop)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={copilotLoading}
                  onClick={handleGenerateDraft}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#2D6A4F] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  {copilotLoading ? "Estructurando con Groq..." : "Generar borrador con IA"}
                </button>
              </div>
            </div>

            {draft && (
              <div className="space-y-4 rounded-xl border border-[#8CB87E] bg-[#FAFBF8] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#1B4332]">{draft.title}</h3>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-xs text-[#2D6A4F]">
                    motor: {draft.provider_used} · confirmación humana obligatoria
                  </span>
                </div>

                {!draft.pii_clean && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-4 w-4" />
                      Guardrail Anti-PII activado (Ley 1581):
                    </p>
                    <ul className="mt-1 list-disc pl-5">
                      {draft.pii_warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-sm text-[#4B5D52]">{draft.description}</p>

                <div className="grid gap-3 md:grid-cols-3">
                  {draft.milestones.map((m) => (
                    <div key={m.order_index} className="rounded-lg border border-[#E3E9DF] bg-white p-3.5">
                      <p className="text-xs font-semibold text-[#1B4332]">{m.title}</p>
                      <p className="mt-1 text-xs text-[#4B5D52]">{m.deliverable}</p>
                      <p className="mt-2 font-mono text-xs font-semibold text-[#132219]">
                        {formatCOP(m.amount_cop)} · {m.amount_usdc} USDC
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E3E9DF] pt-3">
                  <p className="font-mono text-xs text-[#1B4332]">
                    Suma verificada de hitos:{" "}
                    <strong>{formatCOP(draft.milestones.reduce((s, m) => s + m.amount_cop, 0))}</strong>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onPublishCampaign(org.id, draft);
                      setDraft(null);
                      setStatusNotice("Campaña publicada con Escrow en Stellar Testnet. Ya aparece en la vista Donante.");
                    }}
                    className="rounded-lg bg-[#2D6A4F] px-4 py-2 text-sm font-medium text-white hover:bg-[#1B4332]"
                  >
                    Confirmar y publicar campaña
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Evidencias de campañas activas */}
      {orgCampaigns.length > 0 && (
        <section className="space-y-4 rounded-xl border border-[#E3E9DF] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#132219]">Tablero Financiero y Evidencias por Hito</h2>
          {orgCampaigns.map((camp) => (
            <div key={camp.id} className="space-y-3 rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#1B4332]">{camp.title}</h3>
                  <p className="font-mono text-xs text-[#4B5D52]">
                    Recaudado: {formatCOP(camp.total_donated_cop)} · Liberado: {formatCOP(camp.total_released_cop)} · En Escrow: {formatCOP(camp.escrow_balance_cop)}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {camp.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E9DF] bg-white p-3.5"
                  >
                    <div className="max-w-xl">
                      <p className="text-sm font-medium text-[#132219]">{m.title}</p>
                      <p className="text-xs text-[#4B5D52]">{m.deliverable}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-semibold text-[#132219]">
                        {formatCOP(m.amount_cop)}
                      </span>
                      {m.status === "locked" || m.status === "changes_requested" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEvMilestoneId(m.id);
                            setEvAmount(m.amount_cop);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2D6A4F]"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Subir evidencia
                        </button>
                      ) : (
                        <span className="rounded-full bg-[#EEF4EB] px-2.5 py-1 text-xs font-medium text-[#1B4332]">
                          {m.status === "released" ? "Liberado" : "En revisión Fundación"}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {evMilestoneId && camp.milestones.some((m) => m.id === evMilestoneId) && (
                <div className="space-y-3 rounded-lg border border-[#8CB87E] bg-white p-4">
                  <p className="text-xs font-semibold text-[#1B4332]">
                    Cargar soporte contable (genera hash SHA-256 y pasa por Auditor IA)
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={evFileName}
                      onChange={(e) => setEvFileName(e.target.value)}
                      placeholder="Nombre del archivo factura"
                      className="rounded-lg border border-[#E3E9DF] px-3 py-2 text-xs"
                    />
                    <input
                      type="number"
                      value={evAmount}
                      onChange={(e) => setEvAmount(Number(e.target.value))}
                      className="rounded-lg border border-[#E3E9DF] px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={evDesc}
                    onChange={(e) => setEvDesc(e.target.value)}
                    className="w-full rounded-lg border border-[#E3E9DF] p-2.5 text-xs"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEvMilestoneId(null)}
                      className="rounded-lg border border-[#E3E9DF] px-3 py-1.5 text-xs text-[#4B5D52]"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSubmitEvidence(evMilestoneId, evFileName, evAmount, evDesc);
                        setEvMilestoneId(null);
                        setStatusNotice(
                          "Evidencia enviada con huella SHA-256. Cambia al rol Fundación para auditarla y liberar el hito."
                        );
                      }}
                      className="rounded-lg bg-[#2D6A4F] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#1B4332]"
                    >
                      Enviar a revisión
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <RagAssistant role="organization" />
    </div>
  );
}
