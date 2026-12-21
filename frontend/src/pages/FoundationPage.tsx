import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FilePlus2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { RagAssistant } from "../components/RagAssistant";
import { downloadSupport, uploadRegulationApi } from "../lib/api";
import {
  formatCOP,
  isRealStellarHash,
  shortHash,
  stellarExpertTxUrl,
} from "../lib/format";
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

type FoundationTab = "audit" | "sellos" | "rag";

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
    setNotice(`Reglamento "${saved.title}" publicado en la base normativa RAG.`);
  }

  return (
    <div className="space-y-7">
      <div className="border-b border-[#E1EAE0] pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1E563B]">
          Entidad Vigilada · Programa RENOVA
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#0F1F17]">
          Panel Fundación Reciclando Sonrisas
        </h1>
        <p className="mt-0.5 text-sm text-[#4C6155]">
          Gobernanza de Sellos Renova en Stellar, auditoría de desembolsos asistida por IA y base
          normativa compartida.
        </p>
      </div>

      {/* KPIs ejecutivos */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="surface-card p-5">
          <p className="text-2xl font-semibold tabular-nums text-[#0F291E]">{orgs.length}</p>
          <p className="mt-0.5 text-xs text-[#4C6155]">Organizaciones acompañadas</p>
        </div>
        <div className="surface-card p-5">
          <p className="text-2xl font-semibold tabular-nums text-[#1E563B]">{activeSellos}</p>
          <p className="mt-0.5 text-xs text-[#4C6155]">Sellos Renova activos</p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xl font-semibold tabular-nums text-[#0F1F17]">{formatCOP(totalEscrow)}</p>
          <p className="mt-0.5 text-xs text-[#4C6155]">Resguardado en Escrow</p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xl font-semibold tabular-nums text-[#1E563B]">
            {formatCOP(totalReleased)}
          </p>
          <p className="mt-0.5 text-xs text-[#4C6155]">Liberado con evidencia</p>
        </div>
      </div>

      {/* Navegación por pestañas en cápsula */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#E1EAE0] bg-white p-1.5 w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("audit")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
            activeTab === "audit"
              ? "bg-[#0F291E] text-white shadow-2xs"
              : "text-[#4C6155] hover:bg-[#F7FAF6] hover:text-[#0F291E]"
          }`}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Auditoría de Hitos ({pendingMilestones.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("sellos")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
            activeTab === "sellos"
              ? "bg-[#0F291E] text-white shadow-2xs"
              : "text-[#4C6155] hover:bg-[#F7FAF6] hover:text-[#0F291E]"
          }`}
        >
          <Award className="h-3.5 w-3.5" />
          Sellos Renova ({orgs.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("rag")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
            activeTab === "rag"
              ? "bg-[#0F291E] text-white shadow-2xs"
              : "text-[#4C6155] hover:bg-[#F7FAF6] hover:text-[#0F291E]"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Reglamentos RAG ({regulations.length})
        </button>
      </div>

      {notice && (
        <div className="rounded-2xl border border-[#8CB87E] bg-[#EAF2E7] px-4 py-3 text-xs font-medium text-[#0F291E]">
          {notice}
        </div>
      )}

      {/* TAB 1: Auditoría de Hitos */}
      {activeTab === "audit" && (
        <section className="surface-card space-y-5 p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#0F1F17]">
              Evidencias pendientes de aprobación humana
            </h2>
            <p className="text-xs text-[#4C6155]">
              El Auditor IA pre-evalúa montos, coherencia y privacidad Ley 1581. Tu aprobación ejecuta la
              función <code className="font-mono text-[#1E563B]">release</code> en el contrato Soroban.
            </p>
          </div>

          {pendingMilestones.length === 0 ? (
            <div className="rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-6 text-xs text-[#4C6155]">
              Bandeja al día: no hay hitos pendientes de revisión en este momento.
            </div>
          ) : (
            <div className="space-y-4">
              {pendingMilestones.map(({ campaign, milestone }) => {
                const latestEv = milestone.evidences[0];
                return (
                  <div
                    key={milestone.id}
                    className="space-y-4 rounded-2xl border border-[#8CB87E] bg-[#F7FAF6] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#1E563B]">
                          {campaign.organization?.name} ({campaign.organization?.anon_id}) ·{" "}
                          {campaign.title}
                        </p>
                        <h3 className="mt-0.5 text-base font-semibold text-[#0F1F17]">
                          {milestone.title}
                        </h3>
                      </div>
                      <span className="rounded-full bg-white px-3.5 py-1 font-mono text-sm font-bold text-[#0F291E] shadow-2xs">
                        {formatCOP(milestone.amount_cop)}
                      </span>
                    </div>

                    {latestEv && (
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2 rounded-xl border border-[#E1EAE0] bg-white p-4 text-xs">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-[#0F1F17]">Soporte contable recibido</p>
                            {latestEv.has_file && (
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 rounded-full bg-[#EAF2E7] px-2.5 py-1 text-[11px] font-semibold text-[#0F291E] hover:bg-[#d8e8d3]"
                                onClick={() =>
                                  downloadSupport(latestEv.id, latestEv.file_name).catch((err) =>
                                    setNotice(err.message),
                                  )
                                }
                              >
                                <Download className="h-3 w-3" />
                                Descargar PDF/Imagen
                              </button>
                            )}
                          </div>
                          <p className="leading-relaxed text-[#4C6155]">{latestEv.description}</p>
                          <p className="font-mono text-[11px] text-[#4C6155]">
                            Documento: {latestEv.file_name} · Reportado:{" "}
                            {formatCOP(latestEv.reported_amount_cop)}
                          </p>
                          <p className="break-all rounded-lg bg-[#F7FAF6] px-2.5 py-1.5 font-mono text-[11px] text-[#1E563B]">
                            SHA-256: {latestEv.file_sha256}
                          </p>
                        </div>

                        <div className="space-y-2.5 rounded-xl border border-[#E1EAE0] bg-white p-4 text-xs">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-[#0F291E]">Dictamen del Auditor IA</p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                latestEv.ai_recommendation === "approve"
                                  ? "bg-[#EAF2E7] text-[#0F291E]"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {latestEv.ai_recommendation === "approve"
                                ? "Sugiere aprobar"
                                : "Sugiere revisión"}
                            </span>
                          </div>
                          <p className="leading-relaxed text-[#4C6155]">{latestEv.ai_notes}</p>
                          <p className="flex items-center gap-1.5 pt-1 text-[11px] font-medium text-[#0F291E]">
                            {latestEv.pii_clean ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5 text-[#1E563B]" />
                                Guardrail Anti-PII y menores: limpio (Ley 1581)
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

                    <label className="block text-xs font-medium text-[#4C6155]">
                      Nota de auditoría o instrucción de mejora
                      <input
                        value={notes[milestone.id] ?? ""}
                        placeholder="Opcional al aprobar; obligatoria o descriptiva al solicitar cambios…"
                        onChange={(e) => setNotes({ ...notes, [milestone.id]: e.target.value })}
                        maxLength={600}
                        className="mt-1 w-full rounded-xl border border-[#E1EAE0] bg-white px-3.5 py-2 text-xs text-[#0F1F17] focus:border-[#1E563B] focus:outline-none"
                      />
                    </label>

                    <div className="flex flex-wrap justify-end gap-2 border-t border-[#E1EAE0] pt-3">
                      <button
                        type="button"
                        onClick={async () => {
                          setNotice(null);
                          if (
                            !(await onRequestChanges(
                              milestone.id,
                              notes[milestone.id]?.trim() ||
                                "Por favor ajusta el soporte contable para que coincida con el monto y entregable del hito.",
                            ))
                          )
                            return;
                          setNotice(`Se solicitó corrección para ${milestone.title}.`);
                        }}
                        className="rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-50"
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
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0F291E] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B]"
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
        <section className="surface-card space-y-4 p-6">
          <div>
            <h2 className="text-lg font-semibold text-[#0F1F17]">
              Emisión y gobernanza del Sello Renova
            </h2>
            <p className="text-xs text-[#4C6155]">
              Solo el código anónimo (<span className="font-mono text-[#1E563B]">RENOVA-ORG-XXX</span>)
              se registra en Stellar Testnet; documentos legales permanecen resguardados off-chain.
            </p>
          </div>

          <div className="divide-y divide-[#E1EAE0] overflow-hidden rounded-2xl border border-[#E1EAE0]">
            {orgs.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 transition-colors hover:bg-[#F7FAF6]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#EAF2E7] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1E563B]">
                      {o.anon_id}
                    </span>
                    <span className="text-sm font-semibold text-[#0F1F17]">{o.name}</span>
                    <span className="text-xs text-[#4C6155]">· {o.municipality}</span>
                  </div>
                  <p className="text-xs text-[#4C6155]">
                    Módulos: <strong>{o.completed_modules}/3</strong> · RUT:{" "}
                    <strong>{o.has_rut ? "Verificado" : "Pendiente"}</strong> · Cámara de Comercio:{" "}
                    <strong>{o.has_chamber_commerce ? "Verificada" : "En trámite"}</strong>
                  </p>
                  {isRealStellarHash(o.sello_tx_hash) && (
                    <a
                      href={stellarExpertTxUrl(o.sello_tx_hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#1E563B] hover:underline"
                    >
                      TX Sello en Stellar: {shortHash(o.sello_tx_hash)}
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
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0F291E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Emitir Sello Renova
                    </button>
                  )}
                  {o.sello_status === "active" && (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2E7] px-3 py-1 text-xs font-semibold text-[#0F291E]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#1E563B]" />
                        Activo
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          setNotice(null);
                          if (!(await onRevokeSello(o.id))) return;
                          setNotice(`Sello Renova revocado para ${o.name}.`);
                        }}
                        className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
                      >
                        Revocar
                      </button>
                    </>
                  )}
                  {o.sello_status === "none" && (
                    <span className="rounded-full border border-[#E1EAE0] bg-[#F7FAF6] px-3 py-1 text-xs text-[#4C6155]">
                      En formación ({o.completed_modules}/3)
                    </span>
                  )}
                  {o.sello_status === "revoked" && (
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                      Revocado · Esperando solicitud
                    </span>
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
          <section className="surface-card p-6 lg:col-span-5">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#0F291E]">
              <FilePlus2 className="h-4 w-4 text-[#1E563B]" />
              Publicar circular o reglamento ({regulations.length} activos)
            </h3>
            <p className="mt-1 text-xs text-[#4C6155]">
              Quedará indexado de inmediato para consultas de todas las organizaciones comunitarias.
            </p>
            <form onSubmit={handleAddRegulation} className="mt-4 space-y-3">
              <input
                type="text"
                value={regTitle}
                onChange={(e) => setRegTitle(e.target.value)}
                placeholder="Título del reglamento o circular"
                className="w-full rounded-xl border border-[#E1EAE0] bg-[#F7FAF6] px-3.5 py-2.5 text-xs focus:border-[#1E563B] focus:bg-white focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={regCategory}
                  onChange={(e) => setRegCategory(e.target.value)}
                  className="rounded-xl border border-[#E1EAE0] bg-[#F7FAF6] px-2.5 py-2 text-xs focus:border-[#1E563B] focus:bg-white focus:outline-none"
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
                  className="rounded-xl border border-[#E1EAE0] bg-[#F7FAF6] px-2.5 py-2 text-xs focus:border-[#1E563B] focus:bg-white focus:outline-none"
                />
              </div>
              <textarea
                rows={4}
                value={regContent}
                onChange={(e) => setRegContent(e.target.value)}
                placeholder="Redacta los lineamientos contables, tributarios o de protección de datos…"
                className="w-full rounded-xl border border-[#E1EAE0] bg-[#F7FAF6] p-3 text-xs focus:border-[#1E563B] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-[#0F291E] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B]"
              >
                Publicar en RAG compartido
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
