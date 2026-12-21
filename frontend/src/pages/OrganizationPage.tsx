import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ExternalLink,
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
import { formulateCampaignAi } from "../lib/api";
import {
  computeFileSha256,
  formatCOP,
  formatFileSize,
  formatUSDC,
  isRealStellarHash,
  shortHash,
  stellarExpertTxUrl,
} from "../lib/format";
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
    desc: "División de metas en entregables verificables con presupuesto cuadrado al peso.",
  },
  finance: {
    title: "Módulo 3 · Tablero Financiero y Soportes DIAN",
    desc: "Control de caja, facturas electrónicas válidas y protocolo de protección de menores.",
  },
};

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const COL_PHONE_RE = /\b(?:\+?57[\s-]?)?3\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/;
const DOC_ID_RE = /\b(?:cc|c\.c\.|ti|t\.i\.|c[eé]dula|documento)\s*[:#-]?\s*\d{6,12}\b/i;
const MINOR_UNSAFE_RE =
  /(?<!\bsin\s)\b(?:fotos?|rostros?|caras?|retratos?|nombres?)\s+de\s+(?:los\s+|las\s+)?(?:ni[ñn]os|ni[ñn]as|menores)\b/i;

function evaluateDraftPii(nextDraft: CampaignDraftResponse): CampaignDraftResponse {
  const combined = [
    nextDraft.title,
    nextDraft.description,
    ...nextDraft.milestones.flatMap((m) => [m.title, m.deliverable]),
  ].join(" ");

  const warnings: string[] = [];
  if (EMAIL_RE.test(combined)) {
    warnings.push("Retira correos electrónicos personales del borrador público.");
  }
  if (COL_PHONE_RE.test(combined)) {
    warnings.push("Retira números de celular o WhatsApp personales del borrador público.");
  }
  if (DOC_ID_RE.test(combined)) {
    warnings.push("Retira números de cédula o documentos de identidad (Ley 1581).");
  }
  if (MINOR_UNSAFE_RE.test(combined)) {
    warnings.push("Prohibido incluir fotos, rostros o nombres de niños, niñas o menores.");
  }
  if (/\[DATO_PERSONAL_REMOVIDO\]|\[CONTACTO_REMOVIDO\]/i.test(combined)) {
    warnings.push("Reemplaza las marcas [DATO_PERSONAL_REMOVIDO] por redacción institucional limpia.");
  }

  return {
    ...nextDraft,
    pii_clean: warnings.length === 0,
    pii_warnings: warnings,
  };
}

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
    "Necesitamos fortalecer nuestro vivero comunitario con herramientas, señalización ecológica y una jornada educativa sin rostros de menores.",
  );
  const [goalCop, setGoalCop] = useState(1500000);
  const [draft, setDraft] = useState<CampaignDraftResponse | null>(null);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [evMilestoneId, setEvMilestoneId] = useState<number | null>(null);
  const [evFileName, setEvFileName] = useState("factura_fe9201_jornada.pdf");
  const [fileContent, setFileContent] = useState<string>();
  const [evFileSize, setEvFileSize] = useState<number | null>(null);
  const [evFileSha256, setEvFileSha256] = useState<string | null>(null);
  const [evPreviewUrl, setEvPreviewUrl] = useState<string | null>(null);
  const [evDragActive, setEvDragActive] = useState(false);
  const [evFileError, setEvFileError] = useState<string | null>(null);
  const [evAmount, setEvAmount] = useState(250000);
  const [evDesc, setEvDesc] = useState(
    "Factura electrónica DIAN y registro fotográfico de materiales entregados en sede comunitaria, sin rostros de menores ni datos personales.",
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handlePickedEvidenceFile(file: File | undefined) {
    if (!file) return;
    setEvFileError(null);
    const allowed = ["application/pdf", "image/jpeg", "image/png"];
    if (!allowed.includes(file.type)) {
      setEvFileError("Formato no permitido. Sube un archivo PDF, JPG o PNG.");
      return;
    }
    if (file.size === 0 || file.size > 2097152) {
      setEvFileError("El archivo debe pesar entre 1 byte y 2 MiB.");
      return;
    }
    setEvFileName(file.name);
    setEvFileSize(file.size);
    if (evPreviewUrl) URL.revokeObjectURL(evPreviewUrl);
    setEvPreviewUrl(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
    const sha = await computeFileSha256(file);
    setEvFileSha256(sha);

    const reader = new FileReader();
    reader.onload = () => {
      setFileContent(String(reader.result).split(",")[1]);
    };
    reader.onerror = () => setEvFileError("No se pudo leer el archivo.");
    reader.readAsDataURL(file);
  }

  function clearEvidenceFile() {
    if (evPreviewUrl) URL.revokeObjectURL(evPreviewUrl);
    setEvPreviewUrl(null);
    setEvFileSize(null);
    setEvFileSha256(null);
    setFileContent(undefined);
    setEvFileError(null);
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
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : "No se logró generar el borrador.");
    } finally {
      setCopilotLoading(false);
    }
  }

  function updateDraft(patch: Partial<CampaignDraftResponse>) {
    if (!draft) return;
    setDraft(evaluateDraftPii({ ...draft, ...patch }));
  }

  const hasReleasedMilestone = orgCampaigns.some((c) =>
    c.milestones.some((m) => m.status === "released" || m.status === "evidence_submitted"),
  );

  const journeySteps: {
    step: string;
    label: string;
    sub: string;
    done: boolean;
    targetTab: OrgTab;
  }[] = [
    {
      step: "01",
      label: "Módulos RENOVA",
      sub: `${org.completed_modules}/3 completados`,
      done: org.completed_modules === 3,
      targetTab: "renova",
    },
    {
      step: "02",
      label: "Sello Renova",
      sub:
        org.sello_status === "active"
          ? "Credencial activa"
          : org.sello_status === "pending"
            ? "En revisión"
            : "Por habilitar",
      done: org.sello_status === "active",
      targetTab: "renova",
    },
    {
      step: "03",
      label: "Campaña con IA",
      sub: orgCampaigns.length > 0 ? `${orgCampaigns.length} publicada(s)` : "Formular por hitos",
      done: orgCampaigns.length > 0,
      targetTab: "copilot",
    },
    {
      step: "04",
      label: "Evidencias y Escrow",
      sub: hasReleasedMilestone ? "Soportes en curso" : "Subir facturas SHA-256",
      done: hasReleasedMilestone,
      targetTab: "evidences",
    },
  ];

  const tabs: { id: OrgTab; label: string; icon: typeof Sprout }[] = [
    { id: "renova", label: "Fortalecimiento y Perfil", icon: Sprout },
    { id: "copilot", label: "Copiloto IA", icon: Sparkles },
    { id: "evidences", label: `Evidencias (${orgCampaigns.length})`, icon: FileCheck2 },
    { id: "rag", label: "Asistente RAG", icon: BookOpen },
  ];

  return (
    <div className="space-y-7">
      {/* Encabezado limpio con identidad y estado del Sello */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E1EAE0] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#EAF2E7] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1E563B]">
              {org.anon_id}
            </span>
            <span className="text-xs text-[#4C6155]">
              {org.municipality} · {org.thematic_line}
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#0F1F17]">
            {org.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              org.sello_status === "active"
                ? "border border-[#8CB87E]/50 bg-[#EAF2E7] text-[#0F291E]"
                : org.sello_status === "pending"
                  ? "border border-amber-200 bg-amber-50 text-amber-800"
                  : "border border-[#E1EAE0] bg-white text-[#4C6155]"
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            {org.sello_status === "active"
              ? "Sello Renova Activo"
              : org.sello_status === "pending"
                ? "Sello en evaluación"
                : org.sello_status === "revoked"
                  ? "Sello revocado"
                  : "En etapa de formación"}
          </span>
          {isRealStellarHash(org.sello_tx_hash) && (
            <a
              href={stellarExpertTxUrl(org.sello_tx_hash)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#E1EAE0] bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-[#1E563B] hover:border-[#8CB87E]"
            >
              TX {shortHash(org.sello_tx_hash, 6, 4)}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {/* Ruta visual de 4 etapas (interactiva y ligera) */}
      <div className="surface-card grid divide-y divide-[#E1EAE0] overflow-hidden sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {journeySteps.map((s) => (
          <button
            key={s.step}
            type="button"
            onClick={() => setActiveTab(s.targetTab)}
            className="flex items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F7FAF6]"
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold ${
                s.done
                  ? "bg-[#0F291E] text-white"
                  : "border border-[#E1EAE0] bg-[#F7FAF6] text-[#4C6155]"
              }`}
            >
              {s.done ? <CheckCircle2 className="h-4 w-4" /> : s.step}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#0F1F17]">{s.label}</p>
              <p className="truncate text-[11px] text-[#4C6155]">{s.sub}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Navegación por pestañas en cápsula */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#E1EAE0] bg-white p-1.5 w-fit">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                active
                  ? "bg-[#0F291E] text-white shadow-2xs"
                  : "text-[#4C6155] hover:bg-[#F7FAF6] hover:text-[#0F291E]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {statusNotice && (
        <div className="rounded-2xl border border-[#8CB87E] bg-[#EAF2E7] px-4 py-3 text-xs font-medium text-[#0F291E]">
          {statusNotice}
        </div>
      )}

      {/* TAB 1: Perfil + Módulos RENOVA */}
      {activeTab === "renova" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="surface-card space-y-5 p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0F1F17]">Portafolio Comunitario</h2>
              <span className="font-mono text-xs text-[#4C6155]">
                {org.beneficiaries_count} beneficiarios
              </span>
            </div>

            <p className="text-sm leading-relaxed text-[#4C6155]">{org.story}</p>

            <div className="flex flex-wrap gap-1.5">
              {org.ods.map((ods) => (
                <span
                  key={ods}
                  className="rounded-full border border-[#E1EAE0] bg-[#F7FAF6] px-2.5 py-0.5 text-xs font-medium text-[#0F291E]"
                >
                  {ods}
                </span>
              ))}
            </div>

            <div className="border-t border-[#E1EAE0] pt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#0F1F17]">
                <Users className="h-3.5 w-3.5 text-[#1E563B]" />
                Equipo adulto responsable (custodia off-chain)
              </h3>
              <ul className="mt-2.5 space-y-2">
                {org.members.map((m) => (
                  <li
                    key={m.id}
                    className="rounded-xl border border-[#E1EAE0]/70 bg-[#F7FAF6] px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-semibold text-[#0F1F17]">{m.role_title}:</span>{" "}
                    <span className="text-[#4C6155]">{m.responsibility}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="surface-card space-y-5 p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#0F1F17]">Ruta de 3 Módulos RENOVA</h2>
                <p className="text-xs text-[#4C6155]">
                  Completa los tres entregables prácticos para habilitar tu solicitud de Sello Renova.
                </p>
              </div>
              <span className="rounded-full bg-[#EAF2E7] px-3 py-1 font-mono text-xs font-semibold text-[#0F291E]">
                {org.completed_modules}/3
              </span>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAF2E7]">
              <div
                className="h-full rounded-full bg-[#1E563B] transition-all duration-500"
                style={{ width: `${(org.completed_modules / 3) * 100}%` }}
              />
            </div>

            <div className="space-y-3">
              {org.modules.map((mod) => {
                const info = MODULE_LABELS[mod.module_key];
                return (
                  <div
                    key={mod.module_key}
                    className="rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-4 transition-colors"
                  >
                    <div className="space-y-1">
                      <p className="flex items-center gap-2 text-sm font-semibold text-[#0F1F17]">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            mod.completed ? "text-[#1E563B]" : "text-slate-300"
                          }`}
                        />
                        {info.title}
                      </p>
                      <p className="pl-6 text-xs text-[#4C6155]">{info.desc}</p>
                      {mod.artifact_summary && (
                        <p className="pl-6 pt-1 text-xs font-medium text-[#0F291E]">
                          Entregable registrado: {mod.artifact_summary}
                        </p>
                      )}
                    </div>

                    {!mod.completed && (
                      <div className="mt-3 space-y-2.5 pl-6">
                        <label className="block text-xs font-medium text-[#4C6155]">
                          Resumen del entregable completado
                          <textarea
                            rows={2}
                            maxLength={600}
                            className="mt-1 block w-full rounded-xl border border-[#E1EAE0] bg-white p-2.5 text-xs text-[#0F1F17] focus:border-[#1E563B] focus:outline-none"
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
                                ? "3/3 módulos completados. Ya puedes solicitar tu Sello Renova."
                                : "Módulo registrado correctamente.",
                            );
                          }}
                          className="rounded-full bg-[#0F291E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B]"
                        >
                          Registrar entregable y completar módulo
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {(org.sello_status === "none" || org.sello_status === "revoked") && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#8CB87E]/50 bg-[#EAF2E7] p-4">
                <p className="text-xs font-medium text-[#0F291E]">
                  {org.completed_modules === 3
                    ? "Ruta formativa completa. Envía tu solicitud de Sello Renova a Reciclando Sonrisas."
                    : "Completa los módulos restantes para desbloquear la solicitud del Sello Renova."}
                </p>
                <button
                  type="button"
                  disabled={org.completed_modules < 3}
                  onClick={async () => {
                    setStatusNotice(null);
                    if (!(await onRequestSello(org.id))) return;
                    setStatusNotice("Solicitud enviada a Fundación Reciclando Sonrisas.");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0F291E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B] disabled:opacity-40"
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
        <section className="surface-card p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#0F1F17]">
                <Sparkles className="h-5 w-5 text-[#1E563B]" />
                Copiloto IA de Formulación por Hitos
              </h2>
              <p className="mt-0.5 text-xs text-[#4C6155]">
                Describe tu iniciativa: el Copiloto estructura 3 hitos verificables, cuadra el presupuesto
                al peso exacto y verifica cumplimiento Ley 1581.
              </p>
            </div>
            {org.sello_status !== "active" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                <Lock className="h-3.5 w-3.5" />
                Requiere Sello Renova activo (403)
              </span>
            )}
          </div>

          {org.sello_status !== "active" ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-6 text-sm text-amber-900">
              <p className="max-w-xl text-xs leading-relaxed">
                <strong>{org.name}</strong> aún no tiene un <strong>Sello Renova activo</strong>. Para
                proteger a los donantes, el sistema bloquea la apertura de escrows hasta completar los 3
                módulos RENOVA y recibir la habilitación de Reciclando Sonrisas.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("renova")}
                className="rounded-full bg-[#0F291E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E563B]"
              >
                Ir a Módulos RENOVA
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div className="grid gap-4 md:grid-cols-12">
                <div className="md:col-span-8">
                  <label className="text-xs font-medium text-[#4C6155]">
                    Necesidad comunitaria (puedes probar incluir un teléfono o correo para ver el Guardrail
                    Anti-PII en acción)
                  </label>
                  <textarea
                    rows={3}
                    value={needText}
                    onChange={(e) => setNeedText(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-3.5 text-sm text-[#0F1F17] focus:border-[#1E563B] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-col justify-between gap-3 md:col-span-4">
                  <div>
                    <label className="text-xs font-medium text-[#4C6155]">Meta total (COP)</label>
                    <input
                      type="number"
                      min={100000}
                      step={50000}
                      value={goalCop}
                      onChange={(e) => setGoalCop(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] px-3.5 py-2.5 font-mono text-sm text-[#0F1F17] focus:border-[#1E563B] focus:bg-white focus:outline-none"
                    />
                    <p className="mt-1 font-mono text-xs text-[#4C6155]">
                      Referencia: {formatUSDC(goalCop)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={copilotLoading}
                    onClick={handleGenerateDraft}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0F291E] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E563B] disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    {copilotLoading ? "Estructurando hitos…" : "Generar borrador con IA"}
                  </button>
                </div>
              </div>

              {draft && (
                <div className="space-y-4 rounded-2xl border border-[#8CB87E] bg-[#F7FAF6] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#1E563B]">
                      Borrador editable · Revisa y confirma antes de abrir el contrato Escrow
                    </p>
                    <span className="rounded-full border border-[#E1EAE0] bg-white px-3 py-1 font-mono text-[11px] text-[#1E563B]">
                      motor: {draft.provider_used} · validación humana
                    </span>
                  </div>

                  {!draft.pii_clean ? (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-4 w-4" />
                        Guardrail Anti-PII activo (edita los campos abajo para limpiar y habilitar la
                        publicación):
                      </p>
                      <ul className="mt-1 list-disc pl-5">
                        {draft.pii_warnings.map((w) => (
                          <li key={w}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2E7] px-3 py-1 text-xs font-semibold text-[#0F291E]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#1E563B]" />
                      Verificación Anti-PII limpia · Listo para publicar en Stellar
                    </p>
                  )}

                  <div className="space-y-2.5">
                    <div>
                      <label className="text-[11px] font-medium text-[#4C6155]">
                        Título de la campaña
                      </label>
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) => updateDraft({ title: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-[#E1EAE0] bg-white px-3.5 py-2 text-sm font-semibold text-[#0F291E] focus:border-[#1E563B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#4C6155]">
                        Descripción pública (sin datos personales ni de menores)
                      </label>
                      <textarea
                        rows={2}
                        value={draft.description}
                        onChange={(e) => updateDraft({ description: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-[#E1EAE0] bg-white p-3 text-xs text-[#4C6155] focus:border-[#1E563B] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    {draft.milestones.map((m, idx) => (
                      <div
                        key={m.order_index}
                        className="space-y-2 rounded-xl border border-[#E1EAE0] bg-white p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-semibold text-[#1E563B]">
                            Hito 0{idx + 1}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#0F1F17]">
                            {formatCOP(m.amount_cop)}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={m.title}
                          onChange={(e) => {
                            const next = draft.milestones.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item,
                            );
                            updateDraft({ milestones: next });
                          }}
                          className="w-full rounded-lg border border-[#E1EAE0] bg-[#F7FAF6] px-2.5 py-1.5 text-xs font-semibold text-[#0F291E]"
                        />
                        <textarea
                          rows={2}
                          value={m.deliverable}
                          onChange={(e) => {
                            const next = draft.milestones.map((item, i) =>
                              i === idx ? { ...item, deliverable: e.target.value } : item,
                            );
                            updateDraft({ milestones: next });
                          }}
                          className="w-full rounded-lg border border-[#E1EAE0] bg-[#F7FAF6] p-2 text-[11px] text-[#4C6155]"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E1EAE0] pt-3">
                    <p className="font-mono text-xs text-[#0F291E]">
                      Suma exacta verificada:{" "}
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
                        setStatusNotice("Campaña publicada con escrow por hitos.");
                      }}
                      className="rounded-full bg-[#0F291E] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B] disabled:opacity-40"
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
        <section className="surface-card space-y-5 p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#0F1F17]">Tablero Financiero y Evidencias</h2>
            <p className="text-xs text-[#4C6155]">
              Adjunta la factura electrónica de cada hito para generar su huella SHA-256 y solicitar el
              desembolso del escrow.
            </p>
          </div>

          {orgCampaigns.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-6">
              <p className="text-xs text-[#4C6155]">
                Esta organización aún no tiene campañas activas. Usa el <strong>Copiloto IA</strong> cuando
                tu Sello Renova esté activo.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("copilot")}
                className="rounded-full bg-[#0F291E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E563B]"
              >
                Abrir Copiloto IA
              </button>
            </div>
          ) : (
            orgCampaigns.map((camp) => (
              <div
                key={camp.id}
                className="space-y-4 rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E1EAE0] pb-3">
                  <div>
                    <h3 className="text-base font-semibold text-[#0F291E]">{camp.title}</h3>
                    <p className="mt-0.5 font-mono text-xs text-[#4C6155]">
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
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E1EAE0] bg-white p-4"
                    >
                      <div className="max-w-xl space-y-0.5">
                        <p className="text-sm font-semibold text-[#0F1F17]">{m.title}</p>
                        <p className="text-xs text-[#4C6155]">{m.deliverable}</p>
                        {m.status === "changes_requested" && (
                          <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                            Observación Fundación: {m.evidences[0]?.foundation_notes}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-semibold text-[#0F1F17]">
                          {formatCOP(m.amount_cop)}
                        </span>
                        {m.status === "locked" || m.status === "changes_requested" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEvMilestoneId(m.id);
                              setFileContent(undefined);
                              setEvFileName("factura_soporte_dian.pdf");
                              setEvAmount(m.amount_cop);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0F291E] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B]"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Subir soporte
                          </button>
                        ) : (
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              m.status === "released"
                                ? "bg-[#EAF2E7] text-[#0F291E]"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {m.status === "released" ? "Liberado" : "En revisión Fundación"}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {evMilestoneId && camp.milestones.some((m) => m.id === evMilestoneId) && (
                  <div className="space-y-4 rounded-2xl border border-[#8CB87E] bg-white p-5 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#0F291E]">
                          Cargar factura y evidencia del hito (PDF, PNG o JPG · máx. 2 MiB)
                        </p>
                        <p className="text-xs text-[#4C6155]">
                          Sin datos personales ni rostros de menores. Calculamos su huella SHA-256 en tu
                          navegador.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          clearEvidenceFile();
                          setEvMilestoneId(null);
                        }}
                        aria-label="Cerrar carga de evidencia"
                        className="rounded-full p-1 text-[#4C6155] hover:bg-[#EAF2E7]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setEvDragActive(true);
                      }}
                      onDragLeave={() => setEvDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setEvDragActive(false);
                        void handlePickedEvidenceFile(e.dataTransfer.files?.[0]);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
                        evDragActive
                          ? "border-[#0F291E] bg-[#EAF2E7]"
                          : "border-[#8CB87E]/70 bg-[#F7FAF6] hover:border-[#1E563B] hover:bg-[#EAF2E7]/40"
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        aria-label="Adjuntar soporte de prueba"
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        className="hidden"
                        onChange={(e) => void handlePickedEvidenceFile(e.target.files?.[0])}
                      />

                      {evFileSha256 ? (
                        <div className="flex flex-wrap items-center gap-4 text-left">
                          {evPreviewUrl ? (
                            <img
                              src={evPreviewUrl}
                              alt="Vista previa del soporte"
                              className="h-16 w-20 rounded-xl border border-[#E1EAE0] object-cover"
                            />
                          ) : (
                            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#EAF2E7] text-[#1E563B]">
                              <FileText className="h-6 w-6" />
                            </span>
                          )}
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="truncate text-xs font-semibold text-[#0F1F17]">
                              {evFileName}{" "}
                              {evFileSize !== null && (
                                <span className="font-normal text-[#4C6155]">
                                  ({formatFileSize(evFileSize)})
                                </span>
                              )}
                            </p>
                            <p className="break-all font-mono text-[11px] text-[#1E563B]">
                              SHA-256: {evFileSha256}
                            </p>
                            <p className="flex items-center gap-1 text-[11px] text-[#4C6155]">
                              <ShieldCheck className="h-3.5 w-3.5 text-[#1E563B]" />
                              Archivo custodiado off-chain; únicamente su huella criptográfica se ancla en
                              Stellar.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <UploadCloud className="mx-auto h-8 w-8 text-[#1E563B]" />
                          <p className="text-sm font-medium text-[#0F1F17]">
                            Arrastra tu factura PDF o imagen aquí, o haz clic para seleccionar
                          </p>
                          <p className="text-xs text-[#4C6155]">
                            Verificamos integridad SHA-256 y pre-auditamos coherencia contable con IA.
                          </p>
                        </div>
                      )}
                    </div>

                    {evFileError && (
                      <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{evFileError}</p>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-[11px] font-medium text-[#4C6155]">
                          Nombre del documento
                        </label>
                        <input
                          type="text"
                          readOnly={Boolean(fileContent)}
                          value={evFileName}
                          onChange={(e) => setEvFileName(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[#E1EAE0] bg-[#F7FAF6] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-[#4C6155]">
                          Valor reportado en factura (COP)
                        </label>
                        <input
                          type="number"
                          value={evAmount}
                          onChange={(e) => setEvAmount(Number(e.target.value))}
                          className="mt-1 w-full rounded-xl border border-[#E1EAE0] bg-[#F7FAF6] px-3 py-2 font-mono text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-[#4C6155]">
                        Descripción contable y de entrega
                      </label>
                      <textarea
                        rows={2}
                        value={evDesc}
                        onChange={(e) => setEvDesc(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#E1EAE0] bg-[#F7FAF6] p-3 text-xs"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          clearEvidenceFile();
                          setEvMilestoneId(null);
                        }}
                        className="rounded-full border border-[#E1EAE0] px-4 py-1.5 text-xs font-medium text-[#4C6155] hover:bg-[#F7FAF6]"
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
                          clearEvidenceFile();
                          setEvMilestoneId(null);
                          setStatusNotice(
                            "Soporte enviado con huella SHA-256 para aprobación de Reciclando Sonrisas.",
                          );
                        }}
                        className="rounded-full bg-[#0F291E] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E563B]"
                      >
                        Enviar soporte a revisión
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
