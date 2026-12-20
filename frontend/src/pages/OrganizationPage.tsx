import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  Lock,
  Sparkles,
  Sprout,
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
  onCompleteModule: (
    orgId: number,
    moduleKey: "portfolio" | "projects" | "finance",
    summary: string,
  ) => Promise<unknown>;
  onRequestSello: (orgId: number) => Promise<unknown>;
  onPublishCampaign: (orgId: number, draft: CampaignDraftResponse) => Promise<unknown>;
  onSubmitEvidence: (
    milestoneId: number,
    fileName: string,
    amountCop: number,
    description: string,
    data?: string,
  ) => Promise<unknown>;
}

type OrgTab = "renova" | "copilot" | "evidences" | "rag";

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
  const selectedOrgId = initialOrgId ?? orgs[0]?.id;
  const [activeTab, setActiveTab] = useState<OrgTab>("renova");

  const org = orgs.find((o) => o.id === selectedOrgId) ?? orgs[0];
  const orgCampaigns = campaigns.filter((c) => c.org_id === org?.id);

  const [needText, setNeedText] = useState(
    "Necesitamos construir un vivero comunitario de mangle rojo con señalización ecológica y jornada de siembra participativa.",
  );
  const [goalCop, setGoalCop] = useState(1600000);
  const [draft, setDraft] = useState<CampaignDraftResponse | null>(null);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [evMilestoneId, setEvMilestoneId] = useState<number | null>(null);
  const [evFileName, setEvFileName] = useState("factura_fe9201_jornada.pdf");
  const [fileContent, setFileContent] = useState<string>();
  const [evAmount, setEvAmount] = useState(250000);
  const [evDesc, setEvDesc] = useState(
    "Factura electrónica de logística y pesaje de 180 kg de residuos aprovechables en jornada comunitaria (sin personas identificables).",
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
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : "No se logró generar el borrador.");
    } finally {
      setCopilotLoading(false);
    }
  }

  const tabs: { id: OrgTab; label: string; icon: typeof Sprout }[] = [
    { id: "renova", label: "Fortalecimiento y Perfil", icon: Sprout },
    { id: "copilot", label: "Copiloto IA", icon: Sparkles },
    { id: "evidences", label: `Evidencias (${orgCampaigns.length})`, icon: FileCheck2 },
    { id: "rag", label: "Asistente RAG", icon: BookOpen },
  ];

  return (
    <div className="space-y-7">
      {/* Encabezado limpio con selector compacto de organización */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4EBE1] pb-5">
        <div>
          <p className="font-mono text-xs font-medium text-[#245A41]">{org.anon_id}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#112118]">{org.name}</h1>
          <p className="mt-0.5 text-sm text-[#4A5E52]">
            {org.municipality} · {org.thematic_line} · {org.completed_modules}/3 módulos RENOVA
          </p>
        </div>
      </div>

      {/* Sub-pestañas enfocadas (una tarea a la vez) */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#143326] text-white"
                  : "border border-[#E4EBE1] bg-white text-[#4A5E52] hover:bg-[#EDF4EA] hover:text-[#143326]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {statusNotice && (
        <div className="rounded-xl border border-[#8CB87E] bg-[#EDF4EA] px-4 py-3 text-sm text-[#143326]">
          {statusNotice}
        </div>
      )}

      {/* TAB 1: Perfil + Módulos RENOVA */}
      {activeTab === "renova" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-5 rounded-2xl border border-[#E4EBE1] bg-white p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#112118]">Portafolio Comunitario</h2>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  org.sello_status === "active"
                    ? "bg-[#EDF4EA] text-[#143326]"
                    : org.sello_status === "pending"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                Sello:{" "}
                {org.sello_status === "active"
                  ? "Activo"
                  : org.sello_status === "pending"
                    ? "Pendiente"
                    : org.sello_status === "revoked"
                      ? "Revocado"
                      : "Sin sello"}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#4A5E52]">{org.story}</p>

            <div className="flex flex-wrap gap-1.5">
              {org.ods.map((ods) => (
                <span
                  key={ods}
                  className="rounded-full border border-[#E4EBE1] bg-[#F9FBF7] px-2.5 py-0.5 text-xs font-medium text-[#143326]"
                >
                  {ods}
                </span>
              ))}
            </div>

            <div className="border-t border-[#E4EBE1] pt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#112118]">
                <Users className="h-3.5 w-3.5 text-[#245A41]" />
                Equipo adulto responsable (off-chain · {org.beneficiaries_count} beneficiarios)
              </h3>
              <ul className="mt-2.5 space-y-2">
                {org.members.map((m) => (
                  <li key={m.id} className="rounded-xl bg-[#F9FBF7] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-[#112118]">{m.role_title}:</span>{" "}
                    <span className="text-[#4A5E52]">{m.responsibility}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="space-y-5 rounded-2xl border border-[#E4EBE1] bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#112118]">Ruta de 3 Módulos RENOVA</h2>
                <p className="text-xs text-[#4A5E52]">
                  Completa los tres módulos para solicitar el Sello Renova.
                </p>
              </div>
              <span className="font-mono text-sm font-semibold text-[#143326]">
                {org.completed_modules}/3
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EDF4EA]">
              <div
                className="h-full rounded-full bg-[#245A41] transition-all"
                style={{ width: `${(org.completed_modules / 3) * 100}%` }}
              />
            </div>

            <div className="space-y-3">
              {org.modules.map((mod) => {
                const info = MODULE_LABELS[mod.module_key];
                return (
                  <div
                    key={mod.module_key}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] p-4"
                  >
                    <div className="max-w-md space-y-1">
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#112118]">
                        <CheckCircle2
                          className={`h-4 w-4 ${mod.completed ? "text-[#245A41]" : "text-slate-300"}`}
                        />
                        {info.title}
                      </p>
                      <p className="text-xs text-[#4A5E52]">{info.desc}</p>
                      {mod.artifact_summary && (
                        <p className="text-xs text-[#143326]">Entregable: {mod.artifact_summary}</p>
                      )}
                    </div>
                    {!mod.completed && (
                      <div className="w-full space-y-2">
                        <label className="block text-xs text-[#4A5E52]">
                          Resumen del entregable
                          <textarea
                            rows={2}
                            maxLength={600}
                            className="mt-1 block w-full rounded-lg border border-[#d1ddd0] p-2 text-sm"
                            value={summaries[mod.module_key] ?? info.desc}
                            onChange={(e) =>
                              setSummaries({ ...summaries, [mod.module_key]: e.target.value })
                            }
                          />
                        </label>
                        <button
                          type="button"
                          onClick={async () => {
                            setStatusNotice(null);
                            if (
                              !(await onCompleteModule(
                                org.id,
                                mod.module_key,
                                summaries[mod.module_key] ?? info.desc,
                              ))
                            )
                              return;
                            setStatusNotice(
                              org.completed_modules === 2
                                ? "Módulos completos. Ya puedes solicitar tu Sello Renova."
                                : "Módulo completado.",
                            );
                          }}
                          className="rounded-full bg-[#245A41] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#143326]"
                        >
                          Completar módulo
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {(org.sello_status === "none" || org.sello_status === "revoked") && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#EDF4EA] p-4">
                <p className="text-xs text-[#143326]">
                  {org.completed_modules === 3
                    ? "Módulos completos. Envía tu solicitud a Reciclando Sonrisas."
                    : "Completa el módulo pendiente para habilitar tu Sello Renova."}
                </p>
                <button
                  type="button"
                  disabled={org.completed_modules < 3}
                  onClick={async () => {
                    setStatusNotice(null);
                    if (!(await onRequestSello(org.id))) return;
                    setStatusNotice("Solicitud enviada a Fundación Reciclando Sonrisas.");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#143326] px-4 py-2 text-xs font-semibold text-white hover:bg-[#245A41] disabled:opacity-40"
                >
                  <Award className="h-3.5 w-3.5" />
                  Solicitar Sello Renova
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Copiloto IA */}
      {activeTab === "copilot" && (
        <section className="rounded-2xl border border-[#E4EBE1] bg-white p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#112118]">
                <Sparkles className="h-5 w-5 text-[#245A41]" />
                Copiloto IA de Formulación de Campañas
              </h2>
              <p className="mt-0.5 text-xs text-[#4A5E52]">
                Describe tu necesidad en tus palabras: el Copiloto aplica Anti-PII y cuadra los hitos al
                peso exacto.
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
            <div className="mt-5 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-6 text-sm text-amber-900">
              <strong>{org.name}</strong> aún no cuenta con un <strong>Sello Renova activo</strong>.
              Completa tus 3 módulos en la pestaña anterior y solicita la habilitación a Reciclando
              Sonrisas.
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="grid gap-4 md:grid-cols-12">
                <div className="md:col-span-8">
                  <label className="text-xs font-medium text-[#4A5E52]">
                    Necesidad comunitaria (prueba incluir un correo o teléfono para ver el Guardrail
                    Anti-PII)
                  </label>
                  <textarea
                    rows={3}
                    value={needText}
                    onChange={(e) => setNeedText(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] p-3.5 text-sm text-[#112118] focus:border-[#245A41] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-between gap-3 md:col-span-4">
                  <div>
                    <label className="text-xs font-medium text-[#4A5E52]">Meta total (COP)</label>
                    <input
                      type="number"
                      min={100000}
                      step={50000}
                      value={goalCop}
                      onChange={(e) => setGoalCop(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] px-3.5 py-2.5 font-mono text-sm"
                    />
                    <p className="mt-1 font-mono text-xs text-[#4A5E52]">
                      Equivalente: {formatUSDC(goalCop)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={copilotLoading}
                    onClick={handleGenerateDraft}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#143326] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#245A41] disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    {copilotLoading ? "Preparando borrador…" : "Generar borrador con IA"}
                  </button>
                </div>
              </div>

              {draft && (
                <div className="space-y-4 rounded-2xl border border-[#8CB87E] bg-[#F9FBF7] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#143326]">{draft.title}</h3>
                    <span className="rounded-full bg-white px-3 py-1 font-mono text-xs text-[#245A41]">
                      motor: {draft.provider_used} · confirmación humana
                    </span>
                  </div>

                  {!draft.pii_clean && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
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

                  <p className="text-sm text-[#4A5E52]">{draft.description}</p>

                  <div className="grid gap-3 md:grid-cols-3">
                    {draft.milestones.map((m) => (
                      <div
                        key={m.order_index}
                        className="rounded-xl border border-[#E4EBE1] bg-white p-4"
                      >
                        <p className="text-xs font-semibold text-[#143326]">{m.title}</p>
                        <p className="mt-1 text-xs text-[#4A5E52]">{m.deliverable}</p>
                        <p className="mt-2 font-mono text-xs font-semibold text-[#112118]">
                          {formatCOP(m.amount_cop)} · {m.amount_usdc} USDC
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4EBE1] pt-3">
                    <p className="font-mono text-xs text-[#143326]">
                      Suma verificada:{" "}
                      <strong>
                        {formatCOP(draft.milestones.reduce((s, m) => s + m.amount_cop, 0))}
                      </strong>
                    </p>
                    <button
                      type="button"
                      disabled={!draft.pii_clean}
                      onClick={async () => {
                        setStatusNotice(null);
                        if (!(await onPublishCampaign(org.id, draft))) return;
                        setDraft(null);
                        setActiveTab("evidences");
                        setStatusNotice("Campaña registrada con el presupuesto por hitos.");
                      }}
                      className="rounded-full bg-[#245A41] px-5 py-2 text-xs font-semibold text-white hover:bg-[#143326]"
                    >
                      Confirmar y publicar campaña
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Evidencias */}
      {activeTab === "evidences" && (
        <section className="space-y-4 rounded-2xl border border-[#E4EBE1] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#112118]">Tablero Financiero y Evidencias</h2>
          {orgCampaigns.length === 0 ? (
            <p className="text-sm text-[#4A5E52]">
              Esta organización aún no tiene campañas publicadas. Crea una desde la pestaña{" "}
              <strong>Copiloto IA</strong> cuando tengas tu Sello Renova activo.
            </p>
          ) : (
            orgCampaigns.map((camp) => (
              <div
                key={camp.id}
                className="space-y-3 rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[#143326]">{camp.title}</h3>
                    <p className="font-mono text-xs text-[#4A5E52]">
                      Recaudado: {formatCOP(camp.total_donated_cop)} · Liberado:{" "}
                      {formatCOP(camp.total_released_cop)} · En Escrow:{" "}
                      {formatCOP(camp.escrow_balance_cop)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {camp.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4EBE1] bg-white p-4"
                    >
                      <div className="max-w-xl">
                        <p className="text-sm font-medium text-[#112118]">{m.title}</p>
                        <p className="text-xs text-[#4A5E52]">{m.deliverable}</p>
                        {m.status === "changes_requested" && (
                          <p className="mt-2 text-xs font-medium text-amber-800">
                            Corrección solicitada · {m.evidences[0]?.foundation_notes}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-semibold text-[#112118]">
                          {formatCOP(m.amount_cop)}
                        </span>
                        {m.status === "locked" || m.status === "changes_requested" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEvMilestoneId(m.id);
                              setFileContent(undefined);
                              setEvFileName("factura_demo.pdf");
                              setEvAmount(m.amount_cop);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#143326] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#245A41]"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Subir evidencia
                          </button>
                        ) : (
                          <span className="rounded-full bg-[#EDF4EA] px-3 py-1 text-xs font-medium text-[#143326]">
                            {m.status === "released" ? "Liberado" : "En revisión Fundación"}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {evMilestoneId && camp.milestones.some((m) => m.id === evMilestoneId) && (
                  <div className="space-y-3 rounded-xl border border-[#8CB87E] bg-white p-4">
                    <p className="text-xs font-semibold text-[#143326]">
                      Soporte ficticio · PDF, PNG o JPG de hasta 2 MiB. Sin datos personales ni rostros.
                    </p>
                    <input
                      aria-label="Adjuntar soporte de prueba"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="block w-full text-xs file:mr-3 file:rounded-lg file:bg-[#EDF4EA] file:p-2"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        setFileContent(undefined);
                        if (!f) return;
                        if (f.size > 2097152 || f.size === 0) {
                          e.target.value = "";
                          setStatusNotice("El archivo debe pesar entre 1 byte y 2 MiB.");
                          return;
                        }
                        const reader = new FileReader();
                        reader.onload = () => {
                          setFileContent(String(reader.result).split(",")[1]);
                          setEvFileName(f.name);
                        };
                        reader.onerror = () => setStatusNotice("No se pudo leer el archivo.");
                        reader.readAsDataURL(f);
                      }}
                    />
                    <p className="text-xs text-[#4A5E52]">
                      En modo local puedes omitir el archivo. En ese caso se calcula la huella de la
                      descripción, el monto y el nombre.
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        readOnly={Boolean(fileContent)}
                        value={evFileName}
                        onChange={(e) => setEvFileName(e.target.value)}
                        className="rounded-lg border border-[#E4EBE1] px-3 py-2 text-xs"
                      />
                      <input
                        type="number"
                        value={evAmount}
                        onChange={(e) => setEvAmount(Number(e.target.value))}
                        className="rounded-lg border border-[#E4EBE1] px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={evDesc}
                      onChange={(e) => setEvDesc(e.target.value)}
                      className="w-full rounded-lg border border-[#E4EBE1] p-2.5 text-xs"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEvMilestoneId(null)}
                        className="rounded-full border border-[#E4EBE1] px-3.5 py-1.5 text-xs text-[#4A5E52]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setStatusNotice(null);
                          if (
                            !(await onSubmitEvidence(
                              evMilestoneId,
                              evFileName,
                              evAmount,
                              evDesc,
                              fileContent,
                            ))
                          )
                            return;
                          setEvMilestoneId(null);
                          setStatusNotice(
                            "Evidencia enviada con huella SHA-256 para auditoría de la Fundación.",
                          );
                        }}
                        className="rounded-full bg-[#245A41] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#143326]"
                      >
                        Enviar a revisión
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 4: RAG Normativo */}
      {activeTab === "rag" && <RagAssistant role="organization" />}
    </div>
  );
}
