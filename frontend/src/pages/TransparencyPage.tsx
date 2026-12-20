import {
  Award,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Lock,
  Radio,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { useRef, useState } from "react";
import { verifyStellarTxApi } from "../lib/api";
import {
  computeFileSha256,
  formatCOP,
  formatUSDC,
  shortHash,
  stellarExpertTxUrl,
} from "../lib/format";
import type { Campaign, Milestone, MilestoneStatus, Organization } from "../lib/types";

interface TransparencyPageProps {
  orgs: Organization[];
  campaigns: Campaign[];
}

export function TransparencyPage({ orgs, campaigns }: TransparencyPageProps) {
  const [orgFilter, setOrgFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | MilestoneStatus>("all");

  // Verificador público de integridad SHA-256
  const [verifyHash, setVerifyHash] = useState<string | null>(null);
  const [verifyFileName, setVerifyFileName] = useState<string | null>(null);
  const [verifyMatch, setVerifyMatch] = useState<{
    campaign: Campaign;
    milestone: Milestone;
  } | null>(null);
  const verifyInputRef = useRef<HTMLInputElement | null>(null);

  // Verificador en vivo contra Stellar Horizon Testnet
  const [horizonHashInput, setHorizonHashInput] = useState("");
  const [horizonStatus, setHorizonStatus] = useState<{
    loading: boolean;
    txHash?: string;
    successful?: boolean;
    error?: string;
  }>({ loading: false });

  async function handleVerifyHorizon(txHash: string) {
    const clean = txHash.trim();
    if (!clean) return;
    setHorizonHashInput(clean);
    setHorizonStatus({ loading: true, txHash: clean });
    try {
      const res = await verifyStellarTxApi(clean);
      setHorizonStatus({ loading: false, txHash: clean, successful: res.successful });
    } catch (err) {
      setHorizonStatus({
        loading: false,
        txHash: clean,
        error: err instanceof Error ? err.message : "No fue posible consultar Horizon Testnet.",
      });
    }
  }

  const totalDonated = campaigns.reduce((acc, c) => acc + c.total_donated_cop, 0);
  const totalReleased = campaigns.reduce((acc, c) => acc + c.total_released_cop, 0);
  const totalProtected = Math.max(0, totalDonated - totalReleased);
  const activeSellos = orgs.filter((o) => o.sello_status === "active").length;

  const allRows = campaigns.flatMap((c) => c.milestones.map((m) => ({ campaign: c, milestone: m })));
  const filteredRows = allRows.filter(({ campaign, milestone }) => {
    const matchOrg = orgFilter === "all" || String(campaign.org_id) === orgFilter;
    const matchStatus = statusFilter === "all" || milestone.status === statusFilter;
    return matchOrg && matchStatus;
  });

  async function handleVerifyFile(file: File | undefined) {
    if (!file) return;
    const digest = await computeFileSha256(file);
    setVerifyFileName(file.name);
    setVerifyHash(digest);
    const found = allRows.find(
      ({ milestone }) =>
        milestone.evidence_sha256 &&
        milestone.evidence_sha256.toLowerCase() === digest.toLowerCase(),
    );
    setVerifyMatch(found ?? null);
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4EBE1] pb-5">
        <div>
          <p className="text-xs font-semibold text-[#245A41]">Veeduría ciudadana y auditoría abierta</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#112118]">
            Tablero Público de Transparencia
          </h1>
          <p className="mt-0.5 text-sm text-[#4A5E52]">
            Verifica aportes en escrow, liberaciones por hito, huellas SHA-256 y perfiles de impacto sin datos personales.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8CB87E] bg-[#EDF4EA] px-3.5 py-1.5 text-xs font-semibold text-[#143326]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#245A41]" />
          Cero datos personales ni de menores en cadena
        </span>
      </div>

      {/* Totales */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E4EBE1] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-[#112118]">{formatCOP(totalDonated)}</p>
          <p className="mt-0.5 text-xs text-[#4A5E52]">Total donado ({formatUSDC(totalDonated)})</p>
        </div>
        <div className="rounded-2xl border border-[#E4EBE1] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-[#245A41]">{formatCOP(totalReleased)}</p>
          <p className="mt-0.5 text-xs text-[#4A5E52]">Liberado con evidencia verificada</p>
        </div>
        <div className="rounded-2xl border border-[#E4EBE1] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-amber-700">{formatCOP(totalProtected)}</p>
          <p className="mt-0.5 text-xs text-[#4A5E52]">Protegido actualmente en Escrow</p>
        </div>
        <div className="rounded-2xl border border-[#E4EBE1] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-[#143326]">{activeSellos}</p>
          <p className="mt-0.5 text-xs text-[#4A5E52]">Sellos Renova activos</p>
        </div>
      </div>

      {/* Verificador interactivo de integridad SHA-256 + Verificador Horizon Testnet */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#E4EBE1] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-md">
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#112118]">
                <FileSearch className="h-4 w-4 text-[#245A41]" />
                Verificador de Facturas (SHA-256)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#4A5E52]">
                Selecciona una factura o soporte local: calculamos su huella en tu navegador y comprobamos
                si coincide con un hito registrado en cadena.
              </p>
            </div>
            <button
              type="button"
              onClick={() => verifyInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#143326]/20 bg-[#F9FBF7] px-4 py-2 text-xs font-semibold text-[#143326] hover:bg-[#EDF4EA]"
            >
              <UploadCloud className="h-4 w-4" />
              Verificar archivo
            </button>
            <input
              ref={verifyInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => void handleVerifyFile(e.target.files?.[0])}
              className="hidden"
            />
          </div>

          {verifyHash && (
            <div
              className={`mt-4 rounded-xl border p-4 text-xs ${
                verifyMatch
                  ? "border-[#8CB87E] bg-[#EDF4EA] text-[#143326]"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <p className="flex items-center gap-1.5 font-semibold">
                {verifyMatch ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#245A41]" />
                    Documento auténtico: coincide con “{verifyMatch.milestone.title}” (
                    {verifyMatch.campaign.organization?.anon_id})
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4 text-amber-700" />
                    Sin coincidencia en el libro actual para “{verifyFileName}”.
                  </>
                )}
              </p>
              <p className="mt-1 break-all font-mono text-[11px] opacity-85">SHA-256: {verifyHash}</p>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#E4EBE1] bg-white p-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#112118]">
            <Radio className="h-4 w-4 text-[#245A41]" />
            Verificador en Vivo · Stellar Horizon Testnet
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#4A5E52]">
            Pega cualquier hash de transacción de 64 caracteres (o haz clic en “Verificar” en la tabla)
            para consultar directamente el ledger público de Stellar Testnet.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleVerifyHorizon(horizonHashInput);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              type="text"
              value={horizonHashInput}
              onChange={(e) => setHorizonHashInput(e.target.value)}
              placeholder="Hash de transacción Stellar (64 hex)..."
              className="flex-1 rounded-full border border-[#E4EBE1] bg-[#F9FBF7] px-3.5 py-2 font-mono text-xs text-[#112118] focus:border-[#245A41] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={horizonStatus.loading}
              className="rounded-full bg-[#143326] px-4 py-2 text-xs font-semibold text-white hover:bg-[#245A41] disabled:opacity-50"
            >
              {horizonStatus.loading ? "Verificando..." : "Verificar"}
            </button>
          </form>

          {horizonStatus.successful !== undefined && (
            <div
              className={`mt-3 rounded-xl border p-3 text-xs ${
                horizonStatus.successful
                  ? "border-[#8CB87E] bg-[#EDF4EA] text-[#143326]"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <p className="font-semibold">
                {horizonStatus.successful
                  ? "Transacción confirmada en vivo en Stellar Testnet (Horizon)."
                  : "Hash no encontrado o no confirmado en Stellar Testnet."}
              </p>
              {horizonStatus.successful && horizonStatus.txHash && (
                <a
                  href={stellarExpertTxUrl(horizonStatus.txHash)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-[#245A41] underline"
                >
                  Abrir en Stellar Expert Testnet
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}
          {horizonStatus.error && (
            <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-700">{horizonStatus.error}</p>
          )}
        </section>
      </div>

      {/* Libro público de hitos con filtros */}
      <section className="overflow-hidden rounded-2xl border border-[#E4EBE1] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4EBE1] px-6 py-4">
          <h2 className="text-base font-semibold text-[#112118]">
            Trazabilidad por Hito ({filteredRows.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filtrar por organización"
              value={orgFilter}
              onChange={(e) => setOrgFilter(e.target.value)}
              className="rounded-full border border-[#E4EBE1] bg-[#F9FBF7] px-3 py-1.5 text-xs text-[#112118]"
            >
              <option value="all">Todas las organizaciones</option>
              {orgs.map((o) => (
                <option key={o.id} value={String(o.id)}>
                  {o.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | MilestoneStatus)}
              className="rounded-full border border-[#E4EBE1] bg-[#F9FBF7] px-3 py-1.5 text-xs text-[#112118]"
            >
              <option value="all">Todos los estados</option>
              <option value="released">Liberado</option>
              <option value="evidence_submitted">En auditoría</option>
              <option value="locked">En Escrow</option>
              <option value="changes_requested">Corrección solicitada</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F9FBF7] text-[#4A5E52]">
              <tr>
                <th className="px-5 py-3 font-semibold">Organización (ID anónimo)</th>
                <th className="px-5 py-3 font-semibold">Hito</th>
                <th className="px-5 py-3 font-semibold">Monto</th>
                <th className="px-5 py-3 font-semibold">Estado</th>
                <th className="px-5 py-3 font-semibold">Hash Evidencia SHA-256</th>
                <th className="px-5 py-3 font-semibold">Referencia de liberación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4EBE1]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-center text-[#4A5E52]">
                    No hay hitos que coincidan con el filtro seleccionado.
                  </td>
                </tr>
              ) : (
                filteredRows.map(({ campaign: c, milestone: m }) => (
                  <tr key={m.id} className="hover:bg-[#F9FBF7]">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#112118]">{c.organization?.name}</p>
                      <p className="font-mono text-[11px] text-[#245A41]">{c.organization?.anon_id}</p>
                    </td>
                    <td className="px-5 py-3.5 text-[#112118]">{m.title}</td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#112118]">
                      {formatCOP(m.amount_cop)}
                    </td>
                    <td className="px-5 py-3.5">
                      {m.status === "released" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF4EA] px-2.5 py-0.5 font-medium text-[#143326]">
                          <CheckCircle2 className="h-3 w-3" />
                          Liberado
                        </span>
                      ) : m.status === "evidence_submitted" ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                          En auditoría
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                          <Lock className="h-3 w-3" />
                          {m.status === "changes_requested" ? "Corrección solicitada" : "En Escrow"}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-[#4A5E52]">
                      <span className="block max-w-44 break-all">
                        {m.evidence_sha256 ? shortHash(m.evidence_sha256, 10, 8) : "Pendiente"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      {m.release_tx_hash && /^[a-f0-9]{64}$/.test(m.release_tx_hash) ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={stellarExpertTxUrl(m.release_tx_hash)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[#245A41] hover:underline"
                          >
                            {shortHash(m.release_tx_hash, 8, 6)}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <button
                            type="button"
                            onClick={() => void handleVerifyHorizon(m.release_tx_hash!)}
                            className="rounded-full border border-[#E4EBE1] bg-[#F9FBF7] px-2 py-0.5 text-[10px] font-semibold text-[#143326] hover:bg-[#EDF4EA]"
                          >
                            Verificar
                          </button>
                        </div>
                      ) : (
                        <span className="text-[#4A5E52]">
                          {m.release_tx_hash ? "Demo local" : "Pendiente de liberación"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Perfiles Públicos de Impacto por Organización */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[#112118]">
            Perfiles Públicos de Impacto ({orgs.length} organizaciones)
          </h2>
          <p className="text-xs text-[#4A5E52]">
            Información territorial y avance en RENOVA abierta al público (sin documentos privados ni datos personales).
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {orgs.map((o) => (
            <article
              key={o.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E4EBE1] bg-white p-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#245A41]">{o.anon_id}</span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      o.sello_status === "active"
                        ? "bg-[#EDF4EA] text-[#143326]"
                        : o.sello_status === "pending"
                        ? "bg-amber-50 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    <Award className="h-3 w-3" />
                    {o.sello_status === "active"
                      ? "Sello Activo"
                      : o.sello_status === "pending"
                      ? "En evaluación"
                      : "En formación"}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#112118]">{o.name}</h3>
                  <p className="text-xs text-[#4A5E52]">
                    {o.municipality} · {o.thematic_line}
                  </p>
                </div>

                <p className="text-xs leading-relaxed text-[#4A5E52]">{o.story}</p>

                <div className="flex flex-wrap gap-1">
                  {o.ods.map((ods) => (
                    <span
                      key={ods}
                      className="rounded-full border border-[#E4EBE1] bg-[#F9FBF7] px-2 py-0.5 text-[11px] text-[#143326]"
                    >
                      {ods}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E4EBE1] pt-3 text-[11px] text-[#4A5E52]">
                <span>{o.completed_modules}/3 módulos RENOVA</span>
                {o.sello_tx_hash && /^[a-f0-9]{64}$/.test(o.sello_tx_hash) ? (
                  <a
                    href={stellarExpertTxUrl(o.sello_tx_hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[#245A41] hover:underline"
                  >
                    Sello en Stellar
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span>{o.beneficiaries_count} beneficiarios</span>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
