import {
  Award,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { RagAssistant } from "../components/RagAssistant";
import { downloadSupport, uploadRegulationApi } from "../lib/api";
import { formatCOP, shortHash, stellarExpertTxUrl } from "../lib/format";
import type { Campaign, Organization, RegulationDocument } from "../lib/types";

interface FoundationPageProps {
  orgs: Organization[];
  campaigns: Campaign[];
  regulations: RegulationDocument[];
  onIssueSello: (orgId: number) => Promise<unknown>;
  onRevokeSello: (orgId: number) => Promise<unknown>;
  onApproveMilestone: (milestoneId: number, notes?: string) => Promise<unknown>;
  onRequestChanges: (milestoneId: number, notes: string) => Promise<unknown>;
  onAddRegulation: (doc: RegulationDocument) => void;
}

type FoundationTab = "sellos" | "audit" | "rag";

export function FoundationPage({
  orgs,
  campaigns,
  regulations,
  onIssueSello,
  onRevokeSello,
  onApproveMilestone,
  onRequestChanges,
  onAddRegulation,
}: FoundationPageProps) {
  const [activeTab, setActiveTab] = useState<FoundationTab>("audit");
  const [notice, setNotice] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [regTitle, setRegTitle] = useState("");
  const [regCategory, setRegCategory] = useState("DIAN y Tributario");
  const [regSource, setRegSource] = useState("Circular Interna Reciclando Sonrisas 2026");
  const [regContent, setRegContent] = useState("");

  const activeSellos = orgs.filter((o) => o.sello_status === "active").length;
  const totalEscrow = campaigns.reduce((acc, c) => acc + c.escrow_balance_cop, 0);
  const totalReleased = campaigns.reduce((acc, c) => acc + c.total_released_cop, 0);

  const pendingMilestones = campaigns.flatMap((c) =>
    c.milestones
      .filter((m) => m.status === "evidence_submitted")
      .map((m) => ({ campaign: c, milestone: m })),
  );

  async function handleAddRegulation(e: React.FormEvent) {
    e.preventDefault();
    if (regTitle.trim().length < 5 || regContent.trim().length < 20) return;
    const slug = regTitle
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 60);
    let saved: RegulationDocument;
    try {
      saved = await uploadRegulationApi({
        slug,
        title: regTitle.trim(),
        category: regCategory,
        source_label: regSource.trim(),
        content: regContent.trim(),
      });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "No se guardó el reglamento.");
      return;
    }
    onAddRegulation(saved);
    setRegTitle("");
    setRegContent("");
    setNotice(`Reglamento "${saved.title}" publicado en el RAG compartido.`);
  }

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E4EBE1] pb-5">
        <p className="text-xs font-semibold text-[#245A41]">Entidad Vigilada · Programa RENOVA</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#112118]">
          Panel Fundación Reciclando Sonrisas
        </h1>
        <p className="mt-0.5 text-sm text-[#4A5E52]">
          Habilitación de Sellos Renova on-chain, auditoría de evidencias asistida por IA y reglamentos
          compartidos.
        </p>
      </div>

      {/* Franja ejecutiva limpia */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E4EBE1] bg-white p-5">
          <p className="text-2xl font-semibold tabular-nums text-[#143326]">{orgs.length}</p>
          <p className="mt-0.5 text-xs text-[#4A5E52]">Organizaciones acompañadas</p>
        </div>
        <div className="rounded-2xl border border-[#E4EBE1] bg-white p-5">
          <p className="text-2xl font-semibold tabular-nums text-[#245A41]">{activeSellos}</p>
          <p className="mt-0.5 text-xs text-[#4A5E52]">Sellos Renova activos</p>
        </div>
        <div className="rounded-2xl border border-[#E4EBE1] bg-white p-5">
          <p className="text-xl font-semibold tabular-nums text-[#112118]">{formatCOP(totalEscrow)}</p>
          <p className="mt-0.5 text-xs text-[#4A5E52]">Protegido en Escrow</p>
        </div>
        <div className="rounded-2xl border border-[#E4EBE1] bg-white p-5">
          <p className="text-xl font-semibold tabular-nums text-[#245A41]">
            {formatCOP(totalReleased)}
          </p>
          <p className="mt-0.5 text-xs text-[#4A5E52]">Liberado con evidencia</p>
        </div>
      </div>

      {/* Sub-pestañas limpias */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("audit")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === "audit"
              ? "bg-[#143326] text-white"
              : "border border-[#E4EBE1] bg-white text-[#4A5E52] hover:bg-[#EDF4EA]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Auditoría de Hitos ({pendingMilestones.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("sellos")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === "sellos"
              ? "bg-[#143326] text-white"
              : "border border-[#E4EBE1] bg-white text-[#4A5E52] hover:bg-[#EDF4EA]"
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          Sellos Renova ({orgs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("rag")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === "rag"
              ? "bg-[#143326] text-white"
              : "border border-[#E4EBE1] bg-white text-[#4A5E52] hover:bg-[#EDF4EA]"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Reglamentos RAG ({regulations.length})
        </button>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#8CB87E] bg-[#EDF4EA] px-4 py-3 text-sm text-[#143326]">
          {notice}
        </div>
      )}

      {/* TAB 1: Auditoría IA */}
      {activeTab === "audit" && (
        <section className="space-y-4 rounded-2xl border border-[#E4EBE1] bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#112118]">
              Evidencias pendientes de aprobación humana
            </h2>
            <p className="text-xs text-[#4A5E52]">
              El auditor compara los datos declarados. Revisa el soporte antes de decidir.
            </p>
          </div>

          {pendingMilestones.length === 0 ? (
            <div className="rounded-xl bg-[#F9FBF7] p-6 text-sm text-[#4A5E52]">
              No hay hitos pendientes de revisión ahora mismo.
            </div>
          ) : (
            <div className="space-y-4">
              {pendingMilestones.map(({ campaign, milestone }) => {
                const latestEv = milestone.evidences[0];
                return (
                  <div
                    key={milestone.id}
                    className="space-y-4 rounded-2xl border border-[#8CB87E] bg-[#F9FBF7] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#245A41]">
                          {campaign.organization?.name} · {campaign.title}
                        </p>
                        <h3 className="text-base font-semibold text-[#112118]">{milestone.title}</h3>
                      </div>
                      <span className="font-mono text-base font-bold text-[#143326]">
                        {formatCOP(milestone.amount_cop)}
                      </span>
                    </div>

                    {latestEv && (
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-1.5 rounded-xl border border-[#E4EBE1] bg-white p-4 text-xs">
                          <p className="font-semibold text-[#112118]">Soporte cargado</p>
                          <p className="text-[#4A5E52]">{latestEv.description}</p>
                          <p className="font-mono text-[11px] text-[#4A5E52]">
                            {latestEv.has_file ? "Archivo" : "Metadatos"}: {latestEv.file_name}
                          </p>
                          {latestEv.has_file && (
                            <button
                              className="font-semibold underline"
                              onClick={() =>
                                downloadSupport(latestEv.id, latestEv.file_name).catch((err) =>
                                  setNotice(err.message),
                                )
                              }
                            >
                              Descargar soporte
                            </button>
                          )}
                          <p className="break-all font-mono text-[11px] text-[#245A41]">
                            SHA-256: {latestEv.file_sha256}
                          </p>
                        </div>

                        <div className="space-y-2 rounded-xl border border-[#E4EBE1] bg-white p-4 text-xs">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-[#143326]">Dictamen del Auditor IA</p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-semibold ${
                                latestEv.ai_recommendation === "approve"
                                  ? "bg-[#EDF4EA] text-[#143326]"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {latestEv.ai_recommendation === "approve"
                                ? "Sugiere aprobar"
                                : "Revisar / Corregir"}
                            </span>
                          </div>
                          <p className="text-[#4A5E52]">{latestEv.ai_notes}</p>
                          <p className="flex items-center gap-1.5 text-[11px] text-[#143326]">
                            {latestEv.pii_clean ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5 text-[#245A41]" />
                                Filtro Anti-PII y menores: limpio (Ley 1581)
                              </>
                            ) : (
                              <>
                                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                                Alerta Anti-PII detectada
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    )}

                    <label className="block text-xs text-[#4A5E52]">
                      Observación para la organización
                      <input
                        value={notes[milestone.id] ?? ""}
                        placeholder="Explica el cambio que necesitas antes de aprobar"
                        onChange={(e) => setNotes({ ...notes, [milestone.id]: e.target.value })}
                        maxLength={600}
                        className="mt-1 w-full rounded-lg border border-[#d1ddd0] bg-white p-2 text-sm"
                      />
                    </label>
                    <div className="flex flex-wrap justify-end gap-2 border-t border-[#E4EBE1] pt-3">
                      <button
                        type="button"
                        onClick={async () => {
                          setNotice(null);
                          if (
                            !(await onRequestChanges(
                              milestone.id,
                              notes[milestone.id]?.trim() ||
                                "Ajusta el monto o adjunta un soporte ficticio legible que corresponda al hito.",
                            ))
                          )
                            return;
                          setNotice(`Se solicitó corrección para ${milestone.title}.`);
                        }}
                        className="rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-medium text-amber-900 hover:bg-amber-50"
                      >
                        Solicitar corrección
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setNotice(null);
                          if (
                            !(await onApproveMilestone(
                              milestone.id,
                              notes[milestone.id]?.trim() || undefined,
                            ))
                          )
                            return;
                          setNotice(`Hito aprobado y liberado (${formatCOP(milestone.amount_cop)}).`);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#143326] px-5 py-2 text-xs font-semibold text-white hover:bg-[#245A41]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Aprobar y liberar {formatCOP(milestone.amount_cop)}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Sellos Renova */}
      {activeTab === "sellos" && (
        <section className="space-y-4 rounded-2xl border border-[#E4EBE1] bg-white p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#112118]">
              Emisión y revocación del Sello Renova
            </h2>
            <p className="text-xs text-[#4A5E52]">
              Solo el identificador anónimo (<span className="font-mono">RENOVA-ORG-XXX</span>) va a
              blockchain; RUT y Cámara de Comercio permanecen off-chain.
            </p>
          </div>

          <div className="divide-y divide-[#E4EBE1] rounded-xl border border-[#E4EBE1]">
            {orgs.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#245A41]">{o.anon_id}</span>
                    <span className="text-sm font-semibold text-[#112118]">{o.name}</span>
                    <span className="text-xs text-[#4A5E52]">· {o.municipality}</span>
                  </div>
                  <p className="text-xs text-[#4A5E52]">
                    Módulos: <strong>{o.completed_modules}/3</strong> · RUT:{" "}
                    <strong>{o.has_rut ? "Verificado" : "Pendiente"}</strong> · Cámara:{" "}
                    <strong>{o.has_chamber_commerce ? "Verificada" : "En trámite"}</strong>
                  </p>
                  {o.sello_tx_hash && /^[a-f0-9]{64}$/.test(o.sello_tx_hash) && (
                    <a
                      href={stellarExpertTxUrl(o.sello_tx_hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-[#245A41] hover:underline"
                    >
                      TX Sello: {shortHash(o.sello_tx_hash)}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {o.sello_status === "pending" && (
                    <button
                      type="button"
                      onClick={async () => {
                        setNotice(null);
                        if (!(await onIssueSello(o.id))) return;
                        setNotice(`Sello Renova emitido para ${o.name}.`);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#143326] px-4 py-2 text-xs font-semibold text-white hover:bg-[#245A41]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Emitir Sello Renova
                    </button>
                  )}
                  {o.sello_status === "active" && (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4EA] px-3 py-1 text-xs font-semibold text-[#143326]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Activo
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          setNotice(null);
                          if (!(await onRevokeSello(o.id))) return;
                          setNotice(`Sello Renova revocado para ${o.name}.`);
                        }}
                        className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Revocar
                      </button>
                    </>
                  )}
                  {o.sello_status === "none" && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                      En formación ({o.completed_modules}/3)
                    </span>
                  )}
                  {o.sello_status === "revoked" && (
                    <span className="text-xs text-amber-800">Revocado · Esperando nueva solicitud</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Reglamentos RAG */}
      {activeTab === "rag" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <RagAssistant role="foundation" />
          </div>
          <section className="rounded-2xl border border-[#E4EBE1] bg-white p-6 lg:col-span-5">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#143326]">
              <FilePlus2 className="h-4 w-4 text-[#245A41]" />
              Cargar nuevo reglamento ({regulations.length} activos)
            </h3>
            <form onSubmit={handleAddRegulation} className="mt-4 space-y-3">
              <input
                type="text"
                value={regTitle}
                onChange={(e) => setRegTitle(e.target.value)}
                placeholder="Título del reglamento o circular"
                className="w-full rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] px-3.5 py-2.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={regCategory}
                  onChange={(e) => setRegCategory(e.target.value)}
                  className="rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] px-2.5 py-2 text-xs"
                >
                  <option>DIAN y Tributario</option>
                  <option>Contabilidad y Evidencias</option>
                  <option>Privacidad y Menores</option>
                  <option>Programa RENOVA</option>
                </select>
                <input
                  type="text"
                  value={regSource}
                  onChange={(e) => setRegSource(e.target.value)}
                  placeholder="Fuente / Circular"
                  className="rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] px-2.5 py-2 text-xs"
                />
              </div>
              <textarea
                rows={4}
                value={regContent}
                onChange={(e) => setRegContent(e.target.value)}
                placeholder="Contenido normativo que podrán consultar las organizaciones..."
                className="w-full rounded-xl border border-[#E4EBE1] bg-[#F9FBF7] p-3 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#143326] py-2.5 text-xs font-semibold text-white hover:bg-[#245A41]"
              >
                Publicar reglamento compartido
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
