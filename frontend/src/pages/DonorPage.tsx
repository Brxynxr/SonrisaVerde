import { CheckCircle2, ExternalLink, HeartHandshake, Printer, Radio, Search, ShieldCheck } from "lucide-react";
import { useState, useRef } from "react";
import { QrCodeSvg } from "../components/QrCodeSvg";
import { formatCOP, formatUSDC, shortHash, stellarExpertTxUrl } from "../lib/format";
import { requestJson, verifyStellarTxApi, type HorizonVerifyResult } from "../lib/api";
import type { Campaign, Donation } from "../lib/types";

interface DonorPageProps {
  campaigns: Campaign[];
  foundation: boolean;
  mode: "local" | "testnet";
  onDonate: (
    campaignId: number,
    donorAlias: string,
    donorType: "external" | "foundation",
    amountCop: number,
    reference: string,
  ) => Promise<Donation | null>;
}

export function DonorPage({ campaigns, onDonate, foundation, mode }: DonorPageProps) {
  const requestIds = useRef(new Map<string, string>());
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [lineFilter, setLineFilter] = useState<string>("Todas");
  const THEMATIC_FILTERS = [
    "Todas",
    "Economía Circular",
    "Conservación",
    "Turismo Sostenible",
    "Desarrollo Territorial",
  ];

  const verifiedCampaigns = campaigns.filter((c) => {
    const modeMatch =
      c.organization?.sello_status === "active" &&
      (mode === "local"
        ? /^(CDEMO|demo_)/.test(c.escrow_contract_id || "")
        : /^C[A-Z2-7]{55}$/.test(c.escrow_contract_id || ""));
    if (!modeMatch) return false;
    const lineMatch = lineFilter === "Todas" || c.thematic_line === lineFilter;
    const q = searchTerm.trim().toLowerCase();
    const searchMatch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      (c.organization?.name.toLowerCase().includes(q) ?? false);
    return lineMatch && searchMatch;
  });
  const [donorAlias, setDonorAlias] = useState("Donante Solidario (Verificado)");
  const [donorType, setDonorType] = useState<"external" | "foundation">("external");
  const [amountCop, setAmountCop] = useState(200000);
  const [activeCert, setActiveCert] = useState<{ campaign: Campaign; donation: Donation } | null>(null);
  const [certHorizonState, setCertHorizonState] = useState<{
    loading: boolean;
    result?: HorizonVerifyResult;
    error?: string;
  }>({ loading: false });

  async function handleVerifyCertHorizon(txHash: string) {
    setCertHorizonState({ loading: true });
    try {
      const result = await verifyStellarTxApi(txHash);
      setCertHorizonState({ loading: false, result });
    } catch (err) {
      setCertHorizonState({
        loading: false,
        error: err instanceof Error ? err.message : "No se pudo consultar Horizon Testnet.",
      });
    }
  }

  return (
    <div className="space-y-8">
      <div className={activeCert ? "no-print" : "space-y-4"}>
        <div className="border-b border-[#E4EBE1] pb-5">
          <p className="text-xs font-semibold text-[#245A41]">
            Donaciones protegidas · Modo {mode === "testnet" ? "Stellar Testnet" : "Demo Local"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#112118]">
            Campañas Verificadas con Sello Renova
          </h1>
          <p className="mt-0.5 text-sm text-[#4A5E52]">
            Usa un alias ficticio. Cada aporte queda protegido en escrow por hitos y genera comprobante verificable.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {THEMATIC_FILTERS.map((line) => (
              <button
                key={line}
                type="button"
                onClick={() => setLineFilter(line)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  lineFilter === line
                    ? "bg-[#143326] text-white"
                    : "border border-[#E4EBE1] bg-white text-[#4A5E52] hover:bg-[#EDF4EA]"
                }`}
              >
                {line}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#4A5E52]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar iniciativa u organización..."
              className="w-full rounded-full border border-[#E4EBE1] bg-white py-2 pl-8 pr-3 text-xs text-[#112118] focus:border-[#245A41] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className={activeCert ? "no-print" : "space-y-6"}>
        {error && (
          <p role="alert" className="text-red-800">
            {error}
          </p>
        )}
        {!verifiedCampaigns.length && (
          <p>Publica una campaña con sello activo en este modo para poder probar las donaciones.</p>
        )}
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
                      {formatCOP(camp.total_donated_cop)} recaudados (
                      {formatUSDC(camp.total_donated_cop)})
                    </span>
                    <span className="font-mono text-[#4B5D52]">
                      Meta: {formatCOP(camp.goal_cop)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EEF4EB]">
                    <div className="h-full rounded-full bg-[#2D6A4F]" style={{ width: `${pct}%` }} />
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
                    {mode === "local" ? "Aporte simulado" : "Aporte con XLM de Testnet"}
                  </h3>
                  <div>
                    <label className="text-xs text-[#4B5D52]">Alias ficticio (privado)</label>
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
                      {foundation && (
                        <option value="foundation">Cofinanciación Fundación Reciclando Sonrisas</option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#4B5D52]">Monto en COP</label>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={amountCop}
                      onChange={(e) => setAmountCop(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-[#E3E9DF] bg-white px-3 py-2 font-mono text-sm"
                    />
                    <p className="mt-1 font-mono text-xs text-[#4B5D52]">
                      {mode === "local"
                        ? "Referencia: " + formatUSDC(amountCop)
                        : (amountCop / 1000000).toFixed(6) + " XLM de prueba"}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={camp.status !== "active" || amountCop <= 0}
                    onClick={async () => {
                      const key = JSON.stringify([camp.id, donorAlias, donorType, amountCop]);
                      const rid = requestIds.current.get(key) ?? crypto.randomUUID();
                      requestIds.current.set(key, rid);
                      const created = await onDonate(camp.id, donorAlias, donorType, amountCop, rid);
                      if (!created) return;
                      requestIds.current.delete(key);
                      setActiveCert({ campaign: camp, donation: created });
                    }}
                    className="w-full rounded-lg bg-[#1B4332] py-2.5 text-sm font-medium text-white hover:bg-[#2D6A4F]"
                  >
                    {camp.status === "active" ? "Registrar aporte de prueba" : "Meta alcanzada"}
                  </button>
                  {camp.donations.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const d = await requestJson<Donation>(
                            `/api/donations/${camp.donations[0].id}/certificate`,
                          );
                          setActiveCert({ campaign: camp, donation: d });
                        } catch {
                          setError("No se pudo consultar el comprobante.");
                        }
                      }}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4 print:static print:bg-white">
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
                CERTIFICADO DE PRUEBA · SIN VALIDEZ TRIBUTARIA
              </p>
              <h3 className="text-lg font-bold text-[#132219]">
                Fundación Reciclando Sonrisas — Programa RENOVA
              </h3>
              <p className="text-sm text-[#4B5D52]">
                Registro de un aporte de demostración para la iniciativa{" "}
                <strong>{activeCert.campaign.title}</strong> (
                {activeCert.campaign.organization?.anon_id}), sin transferencia de dinero real.
              </p>

              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-[#E3E9DF] bg-[#FAFBF8] p-4 text-xs">
                <div>
                  <dt className="text-[#4B5D52]">Aportante (alias)</dt>
                  <dd className="mt-0.5 font-semibold text-[#132219]">
                    {activeCert.donation.donor_alias || "Reservado"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4B5D52]">Monto simulado</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#1B4332]">
                    {formatCOP(activeCert.donation.amount_cop)} ({activeCert.donation.amount_usdc} USDC)
                  </dd>
                </div>
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#E3E9DF] pt-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <dt className="text-[#4B5D52]">Referencia verificable en Stellar Testnet</dt>
                    <dd className="mt-0.5">
                      {/^[a-f0-9]{64}$/.test(activeCert.donation.tx_hash) ? (
                        <a
                          href={stellarExpertTxUrl(activeCert.donation.tx_hash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[#2D6A4F] hover:underline"
                        >
                          {shortHash(activeCert.donation.tx_hash, 16, 10)}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="font-mono text-[#4B5D52]">
                          Demo local · {shortHash(activeCert.donation.tx_hash)}
                        </span>
                      )}
                    </dd>
                    <p className="text-[11px] text-[#4B5D52]">
                      Escanea el código QR con tu celular para abrir la auditoría pública en Stellar Expert.
                    </p>
                    {/^[a-f0-9]{64}$/.test(activeCert.donation.tx_hash) && (
                      <div className="no-print pt-1">
                        <button
                          type="button"
                          disabled={certHorizonState.loading}
                          onClick={() => void handleVerifyCertHorizon(activeCert.donation.tx_hash)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#143326]/20 bg-white px-3 py-1 text-[11px] font-semibold text-[#143326] hover:bg-[#EDF4EA] disabled:opacity-50"
                        >
                          <Radio className="h-3 w-3 text-[#245A41]" />
                          {certHorizonState.loading
                            ? "Consultando Horizon Testnet..."
                            : "Verificar en Stellar Horizon (en vivo)"}
                        </button>
                      </div>
                    )}
                    {certHorizonState.result && (
                      <p
                        className={`text-[11px] font-semibold ${
                          certHorizonState.result.successful ? "text-[#245A41]" : "text-amber-700"
                        }`}
                      >
                        {certHorizonState.result.successful
                          ? `Confirmada en vivo en Horizon (${certHorizonState.result.network})`
                          : "Transacción aún no confirmada en Horizon Testnet."}
                      </p>
                    )}
                    {certHorizonState.error && (
                      <p className="text-[11px] text-red-700">{certHorizonState.error}</p>
                    )}
                  </div>
                  <QrCodeSvg
                    value={
                      /^[a-f0-9]{64}$/.test(activeCert.donation.tx_hash)
                        ? stellarExpertTxUrl(activeCert.donation.tx_hash)
                        : "https://stellar.expert/explorer/testnet/contract/CDJL6JT3AZ76U5FTEMFZAPZGNMMAEP3HRNQR7SSMCOLKFZZPP36XTHII"
                    }
                    size={96}
                    label="QR de verificación en Stellar Expert Testnet"
                  />
                </div>
              </dl>
            </div>

            <div className="no-print mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#143326] px-5 py-2 text-xs font-semibold text-white hover:bg-[#245A41]"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimir / Guardar PDF
              </button>
              <button
                type="button"
                onClick={() => {
                  setCertHorizonState({ loading: false });
                  setActiveCert(null);
                }}
                className="rounded-full border border-[#E3E9DF] px-4 py-2 text-xs font-medium text-[#4B5D52]"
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
