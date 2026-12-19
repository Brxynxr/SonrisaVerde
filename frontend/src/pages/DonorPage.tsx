import { CheckCircle2, ExternalLink, HeartHandshake, Printer, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { formatCOP, formatUSDC, shortHash, stellarExpertTxUrl } from "../lib/format";
import type { Campaign, Donation } from "../lib/types";

interface DonorPageProps {
  campaigns: Campaign[];
  onDonate: (
    campaignId: number,
    donorAlias: string,
    donorType: "external" | "foundation",
    amountCop: number
  ) => Donation;
}

export function DonorPage({ campaigns, onDonate }: DonorPageProps) {
  const verifiedCampaigns = campaigns.filter(
    (c) => !c.organization || c.organization.sello_status === "active"
  );
  const [donorAlias, setDonorAlias] = useState("Donante Solidario (Verificado)");
  const [donorType, setDonorType] = useState<"external" | "foundation">("external");
  const [amountCop, setAmountCop] = useState(200000);
  const [activeCert, setActiveCert] = useState<{ campaign: Campaign; donation: Donation } | null>(
    null
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-[#132219]">
          Campañas Verificadas con Sello Renova
        </h1>
        <p className="text-sm text-[#4B5D52]">
          Cada aporte queda protegido en un escrow por hitos en Stellar Testnet y genera un Certificado de Donación emitido a nombre de Reciclando Sonrisas.
        </p>
      </div>

      <div className="space-y-6">
        {verifiedCampaigns.map((camp) => {
          const pct = Math.min(100, Math.round((camp.total_donated_cop / camp.goal_cop) * 100));
          return (
            <article
              key={camp.id}
              className="grid gap-6 rounded-2xl border border-[#E3E9DF] bg-white p-6 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4EB] px-3 py-1 text-xs font-semibold text-[#1B4332]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#2D6A4F]" />
                    Sello Renova Verificado · {camp.organization?.anon_id}
                  </span>
                  <span className="rounded-full border border-[#E3E9DF] px-2.5 py-0.5 text-xs text-[#4B5D52]">
                    {camp.thematic_line}
                  </span>
                </div>

                <div>
                  <h2 className="text-xl font-semibold text-[#132219]">{camp.title}</h2>
                  <p className="mt-0.5 text-xs text-[#4B5D52]">
                    {camp.organization?.name} · {camp.organization?.municipality}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-[#4B5D52]">{camp.description}</p>

                {/* Barra de progreso */}
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-mono font-semibold text-[#1B4332]">
                      {formatCOP(camp.total_donated_cop)} recaudados ({formatUSDC(camp.total_donated_cop)})
                    </span>
                    <span className="font-mono text-[#4B5D52]">
                      Meta: {formatCOP(camp.goal_cop)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF4EB]">
                    <div
                      className="h-full rounded-full bg-[#2D6A4F]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Desglose de hitos */}
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-[#132219]">
                    Desglose de liberación por hitos en Escrow:
                  </p>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {camp.milestones.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#1B4332]">
                            {formatCOP(m.amount_cop)}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              m.status === "released"
                                ? "bg-[#EEF4EB] text-[#1B4332]"
                                : m.status === "evidence_submitted"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-white text-[#4B5D52]"
                            }`}
                          >
                            {m.status === "released"
                              ? "Liberado"
                              : m.status === "evidence_submitted"
                              ? "En auditoría"
                              : "En Escrow"}
                          </span>
                        </div>
                        <p className="mt-1 font-medium text-[#132219]">{m.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Caja de donación protegida */}
              <div className="flex flex-col justify-between space-y-4 rounded-xl border border-[#E3E9DF] bg-[#FAFBF8] p-5 lg:col-span-4">
                <div className="space-y-3">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-[#1B4332]">
                    <HeartHandshake className="h-4 w-4 text-[#2D6A4F]" />
                    Aportar al Escrow (Stellar Testnet)
                  </h3>
                  <div>
                    <label className="text-xs text-[#4B5D52]">Alias público (sin datos personales)</label>
                    <input
                      type="text"
                      value={donorAlias}
                      onChange={(e) => setDonorAlias(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#E3E9DF] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#4B5D52]">Tipo de aporte</label>
                    <select
                      value={donorType}
                      onChange={(e) => setDonorType(e.target.value as "external" | "foundation")}
                      className="mt-1 w-full rounded-lg border border-[#E3E9DF] bg-white px-3 py-2 text-xs"
                    >
                      <option value="external">Donante externo (verificación previa Fundación)</option>
                      <option value="foundation">Cofinanciación Fundación Reciclando Sonrisas</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#4B5D52]">Monto en COP</label>
                    <input
                      type="number"
                      min={20000}
                      step={50000}
                      value={amountCop}
                      onChange={(e) => setAmountCop(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E3E9DF] bg-white px-3 py-2 font-mono text-sm"
                    />
                    <p className="mt-1 font-mono text-xs text-[#4B5D52]">
                      Equivalente: {formatUSDC(amountCop)}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      const created = onDonate(camp.id, donorAlias, donorType, amountCop);
                      setActiveCert({ campaign: camp, donation: created });
                    }}
                    className="w-full rounded-lg bg-[#1B4332] py-2.5 text-sm font-medium text-white hover:bg-[#2D6A4F]"
                  >
                    Donar protegido en Escrow
                  </button>
                  {camp.donations.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveCert({ campaign: camp, donation: camp.donations[0] })
                      }
                      className="w-full rounded-lg border border-[#E3E9DF] bg-white py-2 text-xs font-medium text-[#1B4332] hover:bg-[#EEF4EB]"
                    >
                      Ver último Certificado de Donación
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal de Certificado de Donación imprimible */}
      {activeCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-[#E3E9DF] bg-white p-8 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3E9DF] pb-4">
              <img
                src="/logo-reciclando-sonrisas.png"
                alt="Fundación Reciclando Sonrisas"
                className="h-10 w-auto"
              />
              <span className="font-mono text-xs font-semibold text-[#2D6A4F]">
                {activeCert.donation.certificate_folio}
              </span>
            </div>

            <div className="mt-5 space-y-3">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#2D6A4F]">
                <CheckCircle2 className="h-4 w-4" />
                CERTIFICADO DE DONACIÓN PROTEGIDA EN ESCROW (STELLAR TESTNET)
              </p>
              <h3 className="text-lg font-bold text-[#132219]">
                Fundación Reciclando Sonrisas — Programa RENOVA
              </h3>
              <p className="text-sm text-[#4B5D52]">
                Certifica que se recibió un aporte con destinación específica para la iniciativa{" "}
                <strong>{activeCert.campaign.title}</strong> ({activeCert.campaign.organization?.anon_id}),
                protegido en escrow por hitos verificables (Art. 257 E.T. · Entidad Vigilada).
              </p>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#E3E9DF] bg-[#FAFBF8] p-4 text-xs">
                <div>
                  <dt className="text-[#4B5D52]">Aportante (alias)</dt>
                  <dd className="mt-0.5 font-semibold text-[#132219]">{activeCert.donation.donor_alias}</dd>
                </div>
                <div>
                  <dt className="text-[#4B5D52]">Monto protegido</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#1B4332]">
                    {formatCOP(activeCert.donation.amount_cop)} ({activeCert.donation.amount_usdc} USDC)
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#4B5D52]">Comprobante en Stellar Testnet (cero PII on-chain)</dt>
                  <dd className="mt-0.5">
                    <a
                      href={stellarExpertTxUrl(activeCert.donation.tx_hash)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[#2D6A4F] hover:underline"
                    >
                      {shortHash(activeCert.donation.tx_hash, 16, 10)}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="no-print mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#2D6A4F]"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir / Guardar PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveCert(null)}
                className="rounded-lg border border-[#E3E9DF] px-4 py-2 text-xs font-medium text-[#4B5D52]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
