import { CheckCircle2, ExternalLink, Lock, ShieldCheck } from "lucide-react";
import { formatCOP, formatUSDC, shortHash, stellarExpertTxUrl } from "../lib/format";
import type { Campaign, Organization } from "../lib/types";

interface TransparencyPageProps {
  orgs: Organization[];
  campaigns: Campaign[];
}

export function TransparencyPage({ orgs, campaigns }: TransparencyPageProps) {
  const totalDonated = campaigns.reduce((acc, c) => acc + c.total_donated_cop, 0);
  const totalReleased = campaigns.reduce((acc, c) => acc + c.total_released_cop, 0);
  const totalProtected = Math.max(0, totalDonated - totalReleased);
  const activeSellos = orgs.filter((o) => o.sello_status === "active").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-[#132219]">Tablero Público de Transparencia</h1>
          <p className="text-sm text-[#4B5D52]">
            Consulta los aportes, las liberaciones y la huella de cada soporte. Solo se muestran las
            campañas del modo actual.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8CB87E] bg-[#EEF4EB] px-3 py-1 text-xs font-medium text-[#1B4332]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
          Cero datos personales ni de menores en cadena
        </span>
      </div>

      {/* Totales */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-[#132219]">{formatCOP(totalDonated)}</p>
          <p className="mt-0.5 text-xs text-[#4B5D52]">Total donado ({formatUSDC(totalDonated)})</p>
        </div>
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-[#2D6A4F]">{formatCOP(totalReleased)}</p>
          <p className="mt-0.5 text-xs text-[#4B5D52]">Liberado con evidencia verificada</p>
        </div>
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-amber-700">{formatCOP(totalProtected)}</p>
          <p className="mt-0.5 text-xs text-[#4B5D52]">Protegido actualmente en Escrow</p>
        </div>
        <div className="rounded-xl border border-[#E3E9DF] bg-white p-5">
          <p className="text-xl font-bold tabular-nums text-[#1B4332]">{activeSellos}</p>
          <p className="mt-0.5 text-xs text-[#4B5D52]">Sellos Renova activos</p>
        </div>
      </div>

      {/* Libro público de hitos */}
      <section className="overflow-hidden rounded-xl border border-[#E3E9DF] bg-white">
        <div className="border-b border-[#E3E9DF] px-6 py-4">
          <h2 className="text-base font-semibold text-[#132219]">
            Trazabilidad por Hito (Escrow + Huella SHA-256 + Stellar Expert)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAFBF8] text-[#4B5D52]">
              <tr>
                <th className="px-5 py-3 font-semibold">Organización (ID anónimo)</th>
                <th className="px-5 py-3 font-semibold">Hito</th>
                <th className="px-5 py-3 font-semibold">Monto</th>
                <th className="px-5 py-3 font-semibold">Estado</th>
                <th className="px-5 py-3 font-semibold">Hash Evidencia SHA-256</th>
                <th className="px-5 py-3 font-semibold">Referencia de liberación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E9DF]">
              {campaigns.flatMap((c) =>
                c.milestones.map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAFBF8]">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#132219]">{c.organization?.name}</p>
                      <p className="font-mono text-[11px] text-[#2D6A4F]">{c.organization?.anon_id}</p>
                    </td>
                    <td className="px-5 py-3.5 text-[#132219]">{m.title}</td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#132219]">
                      {formatCOP(m.amount_cop)}
                    </td>
                    <td className="px-5 py-3.5">
                      {m.status === "released" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4EB] px-2.5 py-0.5 font-medium text-[#1B4332]">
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
                    <td className="px-5 py-3.5 font-mono text-[11px] text-[#4B5D52]">
                      <span className="block max-w-44 break-all">
                        {m.evidence_sha256 || "Pendiente"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      {m.release_tx_hash && /^[a-f0-9]{64}$/.test(m.release_tx_hash) ? (
                        <a
                          href={stellarExpertTxUrl(m.release_tx_hash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[#2D6A4F] hover:underline"
                        >
                          {shortHash(m.release_tx_hash, 8, 6)}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[#4B5D52]">
                          {m.release_tx_hash ? "Demo local" : "Pendiente de liberación"}
                        </span>
                      )}
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
