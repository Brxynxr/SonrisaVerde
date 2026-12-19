import {
  Award,
  CheckCircle2,
  ExternalLink,
  FilePlus2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { RagAssistant } from "../components/RagAssistant";
import { uploadRegulationApi } from "../lib/api";
import { formatCOP, shortHash, stellarExpertTxUrl } from "../lib/format";
import type { Campaign, Organization, RegulationDocument } from "../lib/types";

interface FoundationPageProps {
  orgs: Organization[];
  campaigns: Campaign[];
  regulations: RegulationDocument[];
  onIssueSello: (orgId: number) => void;
  onRevokeSello: (orgId: number) => void;
  onApproveMilestone: (milestoneId: number) => void;
  onRequestChanges: (milestoneId: number, notes: string) => void;
  onAddRegulation: (doc: RegulationDocument) => void;
}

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
  const [notice, setNotice] = useState<string | null>(null);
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
      .map((m) => ({ campaign: c, milestone: m }))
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
    const saved = await uploadRegulationApi({
      slug,
      title: regTitle.trim(),
      category: regCategory,
      source_label: regSource.trim(),
      content: regContent.trim(),
    });
    onAddRegulation(saved);
    setRegTitle("");
    setRegContent("");
    setNotice(`Reglamento "${saved.title}" agregado al RAG compartido.`);
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-[#132219]">
          Panel Fundación Reciclando Sonrisas
        </h1>
        <p className="text-sm text-[#4B5D52]">
          Control de vigilancia: habilitación de Sellos Renova on-chain, auditoría de hitos asistida por IA y gestión normativa.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg border border-[#8CB87E] bg-[#EEF4EB] px-4 py-3 text-sm text-[#1B4332]">
          {notice}
        </div>
      )}

      {/* KPIs ejecutivos */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <p className="text-2xl font-bold tabular-nums text-[#1B4332]">{orgs.length}</p>
          <p className="mt-0.5 text-xs text-[#4B5D52]">Organizaciones acompañadas</p>
        </div>
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <p className="text-2xl font-bold tabular-nums text-[#2D6A4F]">{activeSellos}</p>
          <p className="mt-0.5 text-xs text-[#4B5D52]">Sellos Renova activos</p>
        </div>
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-[#132219]">{formatCOP(totalEscrow)}</p>
          <p className="mt-0.5 text-xs text-[#4B5D52]">Protegido en Escrow</p>
        </div>
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-[#2D6A4F]">{formatCOP(totalReleased)}</p>
          <p className="mt-0.5 text-xs text-[#4B5D52]">Liberado con evidencia</p>
        </div>
      </div>

      {/* Bandeja de Sello Renova On-Chain */}
      <section className="space-y-4 rounded-xl border border-[#E3E9DF] bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[#132219]">
              <Award className="h-5 w-5 text-[#2D6A4F]" />
              Habilitación de Sello Renova (Stellar Testnet)
            </h2>
            <p className="text-xs text-[#4B5D52]">
              Solo se ancla el identificador anónimo (<span className="font-mono">RENOVA-ORG-XXX</span>) en cadena; RUT y Cámara de Comercio permanecen off-chain.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#E3E9DF] rounded-lg border border-[#E3E9DF]">
          {orgs.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-[#2D6A4F]">{o.anon_id}</span>
                  <span className="text-sm font-semibold text-[#132219]">{o.name}</span>
                  <span className="rounded-full bg-[#FAFBF8] px-2 py-0.5 text-xs text-[#4B5D52]">
                    {o.municipality}
                  </span>
                </div>
                <p className="text-xs text-[#4B5D52]">
                  Módulos: <strong>{o.completed_modules}/3</strong> · RUT:{" "}
                  <strong>{o.has_rut ? "Verificado" : "Pendiente"}</strong> · Cámara de Comercio:{" "}
                  <strong>{o.has_chamber_commerce ? "Verificada" : "En trámite"}</strong>
                </p>
                {o.sello_tx_hash && (
                  <a
                    href={stellarExpertTxUrl(o.sello_tx_hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-[#2D6A4F] hover:underline"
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
                    onClick={() => {
                      onIssueSello(o.id);
                      setNotice(`Sello Renova emitido en Stellar Testnet para ${o.name} (${o.anon_id}).`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#2D6A4F]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Emitir Sello Renova en Stellar
                  </button>
                )}
                {o.sello_status === "active" && (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4EB] px-3 py-1 text-xs font-semibold text-[#1B4332]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Activo
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onRevokeSello(o.id);
                        setNotice(`Sello Renova revocado para ${o.name}.`);
                      }}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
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
                  <button
                    type="button"
                    onClick={() => {
                      onIssueSello(o.id);
                      setNotice(`Sello Renova reactivado para ${o.name}.`);
                    }}
                    className="rounded-lg border border-[#E3E9DF] px-3 py-1.5 text-xs font-medium text-[#1B4332] hover:bg-[#EEF4EB]"
                  >
                    Reactivar Sello
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Auditoría de Evidencias con Auditor IA (Human-in-the-Loop) */}
      <section className="space-y-4 rounded-xl border border-[#E3E9DF] bg-white p-6">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold text-[#132219]">
            <Sparkles className="h-5 w-5 text-[#2D6A4F]" />
            Auditoría de Hitos y Liberación de Escrow
          </h2>
          <p className="text-xs text-[#4B5D52]">
            El Auditor IA verifica monto, soporte DIAN y filtro Anti-PII, pero <strong>solo Reciclando Sonrisas</strong> aprueba y libera fondos en Stellar.
          </p>
        </div>

        {pendingMilestones.length === 0 ? (
          <div className="rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] p-5 text-sm text-[#4B5D52]">
            No hay hitos pendientes de revisión ahora mismo. Todos los soportes enviados ya fueron procesados.
          </div>
        ) : (
          <div className="space-y-4">
            {pendingMilestones.map(({ campaign, milestone }) => {
              const latestEv = milestone.evidences[0];
              return (
                <div
                  key={milestone.id}
                  className="space-y-4 rounded-xl border border-[#8CB87E] bg-[#FAFBF8] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[#2D6A4F]">
                        {campaign.organization?.name} · {campaign.title}
                      </p>
                      <h3 className="text-base font-semibold text-[#132219]">{milestone.title}</h3>
                    </div>
                    <span className="font-mono text-base font-bold text-[#1B4332]">
                      {formatCOP(milestone.amount_cop)}
                    </span>
                  </div>

                  {latestEv && (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-lg border border-[#E3E9DF] bg-white p-4 text-xs space-y-1.5">
                        <p className="font-semibold text-[#132219]">Soporte cargado por la organización</p>
                        <p className="text-[#4B5D52]">{latestEv.description}</p>
                        <p className="font-mono text-[11px] text-[#4B5D52]">
                          Archivo: {latestEv.file_name}
                        </p>
                        <p className="font-mono text-[11px] text-[#2D6A4F] break-all">
                          SHA-256: {latestEv.file_sha256}
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#E3E9DF] bg-white p-4 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-[#1B4332]">Dictamen del Auditor IA</p>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-semibold ${
                              latestEv.ai_recommendation === "approve"
                                ? "bg-[#EEF4EB] text-[#1B4332]"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            Sugerencia: {latestEv.ai_recommendation === "approve" ? "Aprobar" : "Revisar / Corregir"}
                          </span>
                        </div>
                        <p className="text-[#4B5D52]">{latestEv.ai_notes}</p>
                        <p className="flex items-center gap-1.5 text-[11px] text-[#1B4332]">
                          {latestEv.pii_clean ? (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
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

                  <div className="flex flex-wrap justify-end gap-2 border-t border-[#E3E9DF] pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        onRequestChanges(
                          milestone.id,
                          "Por favor adjuntar factura electrónica con NIT del proveedor visible."
                        );
                        setNotice(`Se solicitó corrección para ${milestone.title}.`);
                      }}
                      className="rounded-lg border border-amber-300 bg-white px-4 py-2 text-xs font-medium text-amber-900 hover:bg-amber-50"
                    >
                      Solicitar corrección
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onApproveMilestone(milestone.id);
                        setNotice(
                          `Hito aprobado y liberado (${formatCOP(milestone.amount_cop)}) en Stellar Testnet. Ya aparece en Transparencia.`
                        );
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#2D6A4F]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Aprobar y liberar {formatCOP(milestone.amount_cop)} en Stellar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Gestión del RAG Normativo */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <RagAssistant role="foundation" />
        </div>
        <section className="rounded-xl border border-[#E3E9DF] bg-white p-5 lg:col-span-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-[#1B4332]">
            <FilePlus2 className="h-4 w-4 text-[#2D6A4F]" />
            Cargar nuevo reglamento al RAG ({regulations.length} activos)
          </h3>
          <form onSubmit={handleAddRegulation} className="mt-3 space-y-3">
            <input
              type="text"
              value={regTitle}
              onChange={(e) => setRegTitle(e.target.value)}
              placeholder="Título del reglamento o circular"
              className="w-full rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={regCategory}
                onChange={(e) => setRegCategory(e.target.value)}
                className="rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] px-2.5 py-2 text-xs"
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
                className="rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] px-2.5 py-2 text-xs"
              />
            </div>
            <textarea
              rows={3}
              value={regContent}
              onChange={(e) => setRegContent(e.target.value)}
              placeholder="Contenido normativo que podrán consultar las organizaciones..."
              className="w-full rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] p-2.5 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#2D6A4F] py-2 text-xs font-medium text-white hover:bg-[#1B4332]"
            >
              Publicar reglamento compartido
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
