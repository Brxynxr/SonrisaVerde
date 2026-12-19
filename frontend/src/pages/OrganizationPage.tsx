import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  Sprout,
  Upload,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { RagAssistant } from "../components/RagAssistant";
import { auditEvidenceApi, formulateCampaignAi, type EvidenceAuditApiResponse } from "../lib/api";
import { computeFileSha256, formatCOP, formatFileSize, formatUSDC } from "../lib/format";
import type { Campaign, CampaignDraftResponse, Organization } from "../lib/types";

interface OrganizationPageProps {
  orgs: Organization[];
  campaigns: Campaign[];
  initialOrgId?: number;
  onCompleteModule: (orgId: number, moduleKey: "portfolio" | "projects" | "finance", summary: string) => void;
  onRequestSello: (orgId: number) => void;
  onPublishCampaign: (orgId: number, draft: CampaignDraftResponse) => void;
  onSubmitEvidence: (
    milestoneId: number,
    fileName: string,
    amountCop: number,
    description: string,
    audit?: EvidenceAuditApiResponse
  ) => void;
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
  const [selectedOrgId, setSelectedOrgId] = useState<number>(initialOrgId ?? orgs[0]?.id ?? 1);
  const [activeTab, setActiveTab] = useState<OrgTab>("renova");

  const org = orgs.find((o) => o.id === selectedOrgId) ?? orgs[0];
  const orgCampaigns = campaigns.filter((c) => c.org_id === org?.id);

  const [needText, setNeedText] = useState(
    "Necesitamos construir un vivero comunitario de mangle rojo con señalización ecológica y jornada de siembra participativa."
  );
  const [goalCop, setGoalCop] = useState(1600000);
  const [draft, setDraft] = useState<CampaignDraftResponse | null>(null);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [evMilestoneId, setEvMilestoneId] = useState<number | null>(null);
  const [evFileName, setEvFileName] = useState("factura_fe9201_jornada.pdf");
  const [evFileSize, setEvFileSize] = useState<number | null>(null);
  const [evFileSha256, setEvFileSha256] = useState<string | null>(null);
  const [evPreviewUrl, setEvPreviewUrl] = useState<string | null>(null);
  const [evDragActive, setEvDragActive] = useState(false);
  const [evError, setEvError] = useState<string | null>(null);
  const [evSubmitting, setEvSubmitting] = useState(false);
  const [evAmount, setEvAmount] = useState(250000);
  const [evDesc, setEvDesc] = useState(
    "Factura electrónica de logística y pesaje de 180 kg de residuos aprovechables en jornada comunitaria (sin rostros de menores)."
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handlePickedFile(file: File | undefined) {
    if (!file) return;
    setEvError(null);
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setEvError("Formato no permitido. Sube un archivo PDF, JPG, PNG o WEBP.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setEvError("El archivo supera el límite de 10 MB.");
      return;
    }
    setEvFileName(file.name);
    setEvFileSize(file.size);
    if (evPreviewUrl) URL.revokeObjectURL(evPreviewUrl);
    setEvPreviewUrl(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
    const sha = await computeFileSha256(file);
    setEvFileSha256(sha);
  }

  function clearPickedFile() {
    if (evPreviewUrl) URL.revokeObjectURL(evPreviewUrl);
    setEvPreviewUrl(null);
    setEvFileSize(null);
    setEvFileSha256(null);
    setEvError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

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
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#112118]">
            {org.name}
          </h1>
          <p className="mt-0.5 text-sm text-[#4A5E52]">
            {org.municipality} · {org.thematic_line} · {org.completed_modules}/3 módulos RENOVA
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-[#4A5E52]">Cambiar escenario:</label>
          <select
            value={org.id}
            onChange={(e) => {
              setSelectedOrgId(Number(e.target.value));
              setDraft(null);
              setStatusNotice(null);
            }}
            className="rounded-full border border-[#E4EBE1] bg-white px-4 py-2 text-xs font-medium text-[#112118] focus:border-[#245A41] focus:outline-none"
          >
            {orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} ({o.completed_modules}/3 · Sello: {o.sello_status})
              </option>
            ))}
          </select>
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
                  Completa los 3 módulos obligatorios para solicitar el Sello Renova en Stellar.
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
                        className="rounded-full bg-[#245A41] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#143326]"
                      >
                        Completar módulo
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {org.sello_status === "none" && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#EDF4EA] p-4">
                <p className="text-xs text-[#143326]">
                  {org.completed_modules === 3
                    ? "Módulos completos. Envía tu solicitud a Reciclando Sonrisas."
                    : "Completa el módulo pendiente para habilitar tu Sello Renova."}
                </p>
                <button
                  type="button"
                  disabled={org.completed_modules < 3}
                  onClick={() => {
                    onRequestSello(org.id);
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
                Describe tu necesidad en tus palabras: el Copiloto aplica Anti-PII y cuadra los hitos al peso exacto.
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
              <strong>{org.name}</strong> aún no cuenta con un <strong>Sello Renova activo</strong>. Completa
              tus 3 módulos en la pestaña anterior y solicita la habilitación a Reciclando Sonrisas.
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="grid gap-4 md:grid-cols-12">
                <div className="md:col-span-8">
                  <label className="text-xs font-medium text-[#4A5E52]">
                    Necesidad comunitaria (prueba incluir un correo o teléfono para ver el Guardrail Anti-PII)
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
                    {copilotLoading ? "Estructurando con Groq..." : "Generar borrador con IA"}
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
                      <div key={m.order_index} className="rounded-xl border border-[#E4EBE1] bg-white p-4">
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
                      <strong>{formatCOP(draft.milestones.reduce((s, m) => s + m.amount_cop, 0))}</strong>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onPublishCampaign(org.id, draft);
                        setDraft(null);
                        setActiveTab("evidences");
                        setStatusNotice("Campaña publicada con Escrow en Stellar Testnet.");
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
              <div key={camp.id} className="space-y-3 rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] p-5">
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

                {evMilestoneId && camp.milestones.some((m) => m.id === evMilestoneId) && (() => {
                  const targetMilestone = camp.milestones.find((m) => m.id === evMilestoneId)!;
                  return (
                    <div className="space-y-4 rounded-2xl border border-[#8CB87E] bg-white p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#143326]">
                            Cargar muestra y soporte contable — {targetMilestone.title}
                          </p>
                          <p className="text-xs text-[#4A5E52]">
                            Arrastra tu factura PDF o foto de los bienes (sin rostros de menores). Calculamos su huella SHA-256 al instante.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            clearPickedFile();
                            setEvMilestoneId(null);
                          }}
                          className="rounded-lg p-1 text-[#4A5E52] hover:bg-[#EDF4EA]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Zona Drag & Drop */}
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setEvDragActive(true);
                        }}
                        onDragLeave={() => setEvDragActive(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setEvDragActive(false);
                          void handlePickedFile(e.dataTransfer.files?.[0]);
                        }}
                        onClick={() => fileInputRef.current?.click()}
                        className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                          evDragActive
                            ? "border-[#143326] bg-[#EDF4EA]"
                            : "border-[#8CB87E]/70 bg-[#F9FBF7] hover:border-[#245A41] hover:bg-[#EDF4EA]/50"
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,image/jpeg,image/png,image/webp"
                          onChange={(e) => void handlePickedFile(e.target.files?.[0])}
                          className="hidden"
                        />

                        {evFileSha256 ? (
                          <div className="flex flex-wrap items-center justify-center gap-4 text-left">
                            {evPreviewUrl ? (
                              <img
                                src={evPreviewUrl}
                                alt="Vista previa de evidencia"
                                className="h-16 w-20 rounded-xl border border-[#E4EBE1] object-cover"
                              />
                            ) : (
                              <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#EDF4EA] text-[#245A41]">
                                <FileText className="h-6 w-6" />
                              </span>
                            )}
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="truncate text-xs font-semibold text-[#112118]">
                                {evFileName}{" "}
                                {evFileSize !== null && (
                                  <span className="font-normal text-[#4A5E52]">
                                    ({formatFileSize(evFileSize)})
                                  </span>
                                )}
                              </p>
                              <p className="break-all font-mono text-[11px] text-[#245A41]">
                                SHA-256 real: {evFileSha256}
                              </p>
                              <p className="flex items-center gap-1 text-[11px] text-[#4A5E52]">
                                <ShieldCheck className="h-3.5 w-3.5 text-[#245A41]" />
                                El archivo se guarda off-chain; solo esta huella va a Stellar Testnet.
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <UploadCloud className="mx-auto h-8 w-8 text-[#245A41]" />
                            <p className="text-sm font-medium text-[#112118]">
                              Arrastra y suelta tu factura o foto aquí, o haz clic para seleccionar
                            </p>
                            <p className="text-xs text-[#4A5E52]">
                              PDF, JPG, PNG o WEBP · Máximo 10 MB · Cero rostros de menores (Ley 1581)
                            </p>
                          </div>
                        )}
                      </div>

                      {evError && (
                        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{evError}</p>
                      )}

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="text-xs font-medium text-[#4A5E52]">Nombre del soporte</label>
                          <input
                            type="text"
                            value={evFileName}
                            onChange={(e) => setEvFileName(e.target.value)}
                            className="mt-1 w-full rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] px-3 py-2 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-[#4A5E52]">Monto ejecutado (COP)</label>
                          <input
                            type="number"
                            value={evAmount}
                            onChange={(e) => setEvAmount(Number(e.target.value))}
                            className="mt-1 w-full rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] px-3 py-2 font-mono text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-medium text-[#4A5E52]">
                          Descripción del entregable y número de factura DIAN
                        </label>
                        <textarea
                          rows={2}
                          value={evDesc}
                          onChange={(e) => setEvDesc(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] p-3 text-xs"
                        />
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            clearPickedFile();
                            setEvMilestoneId(null);
                          }}
                          className="rounded-full border border-[#E4EBE1] px-4 py-2 text-xs text-[#4A5E52]"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={evSubmitting}
                          onClick={async () => {
                            setEvSubmitting(true);
                            try {
                              const audit = await auditEvidenceApi({
                                milestone_title: targetMilestone.title,
                                milestone_deliverable: targetMilestone.deliverable,
                                milestone_amount_cop: targetMilestone.amount_cop,
                                reported_amount_cop: evAmount,
                                evidence_description: evDesc,
                                file_name: evFileName,
                                file_sha256: evFileSha256 ?? undefined,
                              });
                              onSubmitEvidence(evMilestoneId, evFileName, evAmount, evDesc, audit);
                              clearPickedFile();
                              setEvMilestoneId(null);
                              setStatusNotice(
                                `Evidencia enviada con SHA-256 verificado (Auditor IA: ${audit.provider_used}). Lista para revisión en el Panel Fundación.`
                              );
                            } finally {
                              setEvSubmitting(false);
                            }
                          }}
                          className="rounded-full bg-[#143326] px-5 py-2 text-xs font-semibold text-white hover:bg-[#245A41] disabled:opacity-50"
                        >
                          {evSubmitting ? "Analizando con Auditor IA..." : "Enviar soporte a revisión"}
                        </button>
                      </div>
                    </div>
                  );
                })()}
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
