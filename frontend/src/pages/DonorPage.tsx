import {
  CheckCircle2,
  ExternalLink,
  HeartHandshake,
  Printer,
  Radio,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { QrCodeSvg } from "../components/QrCodeSvg";
import { requestJson, verifyStellarTxApi, type HorizonVerifyResult } from "../lib/api";
import {
  formatCOP,
  formatUSDC,
  isRealStellarHash,
  shortHash,
  stellarExpertContractUrl,
  stellarExpertTxUrl,
} from "../lib/format";
import type { Campaign, Donation } from "../lib/types";

interface DonorPageProps {
  campaigns: Campaign[];
  foundation: boolean;
  mode: "local" | "testnet";
  contractId: string | null;
  onOpenLogin: () => void;
  onDonate: (
    campaignId: number,
    donorAlias: string,
    donorType: "external" | "foundation",
    amountCop: number,
    reference: string,
  ) => Promise<Donation | null>;
}

const THEMATIC_FILTERS = [
  "Todas",
  "Economía Circular",
  "Conservación",
  "Turismo Sostenible",
  "Desarrollo Territorial",
];

const QUICK_AMOUNTS = [100000, 200000, 300000];

export function DonorPage({
  campaigns,
  onDonate,
  foundation,
  mode,
  contractId,
  onOpenLogin,
}: DonorPageProps) {
  const requestIds = useRef(new Map<string, string>());
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [lineFilter, setLineFilter] = useState<string>("Todas");

  const [donorAlias, setDonorAlias] = useState("Aliado Ambiental del Caribe");
  const [donorType, setDonorType] = useState<"external" | "foundation">("external");
  const [amountCop, setAmountCop] = useState(200000);
  const [activeCert, setActiveCert] = useState<{ campaign: Campaign; donation: Donation } | null>(
    null,
  );
  const [certHorizonState, setCertHorizonState] = useState<{
    loading: boolean;
    result?: HorizonVerifyResult;
    error?: string;
  }>({ loading: false });

  // Si se cierra la sesión de Fundación, restablece automáticamente el tipo a externo para evitar 403
  useEffect(() => {
    if (!foundation && donorType === "foundation") {
      setDonorType("external");
    }
  }, [foundation, donorType]);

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
      <div className={activeCert ? "no-print" : "space-y-5"}>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E1EAE0] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1E563B]">
              Donaciones protegidas · {mode === "testnet" ? "Stellar Soroban Testnet" : "Modo Local"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#0F1F17]">
              Campañas Verificadas con Sello Renova
            </h1>
            <p className="mt-0.5 text-sm text-[#4C6155]">
              Cada aporte entra directamente al escrow inteligente y solo se libera por hitos cuando
              Reciclando Sonrisas aprueba la evidencia contable.
            </p>
          </div>

          {contractId && (
            <a
              href={stellarExpertContractUrl(contractId)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E1EAE0] bg-white px-3.5 py-1.5 font-mono text-xs font-medium text-[#1E563B] transition-colors hover:border-[#8CB87E] hover:bg-[#EAF2E7]/50"
            >
              Contrato Soroban {shortHash(contractId, 5, 4)}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {THEMATIC_FILTERS.map((line) => (
              <button
                key={line}
                type="button"
                onClick={() => setLineFilter(line)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  lineFilter === line
                    ? "bg-[#0F291E] text-white"
                    : "border border-[#E1EAE0] bg-white text-[#4C6155] hover:bg-[#EAF2E7]/60 hover:text-[#0F291E]"
                }`}
              >
                {line}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-3.5 w-3.5 text-[#4C6155]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar iniciativa u organización…"
              className="w-full rounded-full border border-[#E1EAE0] bg-white py-2 pl-9 pr-3.5 text-xs text-[#0F1F17] focus:border-[#1E563B] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className={activeCert ? "no-print" : "space-y-6"}>
        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          >
            {error}
          </p>
        )}

        {!verifiedCampaigns.length && (
          <div className="surface-card flex flex-wrap items-center justify-between gap-4 p-8">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0F1F17]">
                No encontramos campañas que coincidan con este filtro
              </p>
              <p className="text-xs text-[#4C6155]">
                Restablece la búsqueda o ingresa como Organización con Sello Renova activo para
                formular una nueva campaña.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(lineFilter !== "Todas" || searchTerm) && (
                <button
                  type="button"
                  onClick={() => {
                    setLineFilter("Todas");
                    setSearchTerm("");
                  }}
                  className="rounded-full border border-[#E1EAE0] bg-[#F7FAF6] px-4 py-2 text-xs font-semibold text-[#0F291E] hover:bg-[#EAF2E7]"
                >
                  Mostrar todas
                </button>
              )}
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F291E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E563B]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Ingresar al panel
              </button>
            </div>
          </div>
        )}

        {verifiedCampaigns.map((camp) => {
          const pct = Math.min(100, Math.round((camp.total_donated_cop / camp.goal_cop) * 100));
          const remainingCop = Math.max(0, camp.goal_cop - camp.total_donated_cop);

          return (
            <article key={camp.id} className="surface-card grid gap-6 p-6 sm:p-7 lg:grid-cols-12">
              <div className="space-y-5 lg:col-span-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2E7] px-3 py-1 text-xs font-semibold text-[#0F291E]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#1E563B]" />
                    Sello Renova Activo · {camp.organization?.anon_id}
                  </span>
                  <span className="rounded-full border border-[#E1EAE0] bg-[#F7FAF6] px-2.5 py-0.5 text-xs font-medium text-[#4C6155]">
                    {camp.thematic_line}
                  </span>
                  {camp.status !== "active" && (
                    <span className="rounded-full bg-[#0F291E] px-2.5 py-0.5 text-xs font-semibold text-white">
                      100 % Financiada
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-xl font-semibold tracking-[-0.015em] text-[#0F1F17]">
                    {camp.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#4C6155]">
                    {camp.organization?.name} · {camp.organization?.municipality}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-[#4C6155]">{camp.description}</p>

                {/* Barra de progreso con métricas claras */}
                <div className="space-y-2 rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#0F291E]">
                      {formatCOP(camp.total_donated_cop)} recaudados ({formatUSDC(camp.total_donated_cop)})
                    </span>
                    <span className="font-mono text-[#4C6155]">
                      Meta: {formatCOP(camp.goal_cop)} · {pct}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E1EAE0]">
                    <div
                      className="h-full rounded-full bg-[#1E563B] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 pt-0.5 text-[11px] text-[#4C6155]">
                    <span>Liberado con soporte: {formatCOP(camp.total_released_cop)}</span>
                    <span>Protegido en Escrow: {formatCOP(camp.escrow_balance_cop)}</span>
                  </div>
                </div>

                {/* Desglose de hitos */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#0F1F17]">
                    Ruta de desembolso protegido por hitos:
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {camp.milestones.map((m, idx) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-[#E1EAE0] bg-[#F7FAF6] p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-semibold text-[#0F291E]">
                            {formatCOP(m.amount_cop)}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              m.status === "released"
                                ? "bg-[#EAF2E7] text-[#0F291E]"
                                : m.status === "evidence_submitted"
                                  ? "bg-amber-50 text-amber-800"
                                  : "border border-[#E1EAE0] bg-white text-[#4C6155]"
                            }`}
                          >
                            {m.status === "released"
                              ? "Liberado"
                              : m.status === "evidence_submitted"
                                ? "En auditoría"
                                : "En Escrow"}
                          </span>
                        </div>
                        <p className="mt-1.5 font-medium text-[#0F1F17]">
                          {idx + 1}. {m.title}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Panel táctil de donación protegida */}
              <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-5 lg:col-span-4">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-[#0F291E]">
                      <HeartHandshake className="h-4 w-4 text-[#1E563B]" />
                      {mode === "testnet" ? "Aporte en Escrow Testnet" : "Aporte protegido"}
                    </h3>
                    {remainingCop > 0 && (
                      <span className="font-mono text-[11px] text-[#1E563B]">
                        Cupo: {formatCOP(remainingCop)}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-[#4C6155]">
                      Alias privado (nunca se publica en blockchain)
                    </label>
                    <input
                      type="text"
                      value={donorAlias}
                      onChange={(e) => setDonorAlias(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E1EAE0] bg-white px-3 py-2 text-xs text-[#0F1F17] focus:border-[#1E563B] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-medium text-[#4C6155]">Canal del aporte</label>
                    <select
                      value={donorType}
                      onChange={(e) => setDonorType(e.target.value as "external" | "foundation")}
                      className="mt-1 w-full rounded-xl border border-[#E1EAE0] bg-white px-3 py-2 text-xs text-[#0F1F17] focus:border-[#1E563B] focus:outline-none"
                    >
                      <option value="external">Donante externo (AML verificado)</option>
                      {foundation && (
                        <option value="foundation">Cofinanciación Fundación Reciclando Sonrisas</option>
                      )}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-medium text-[#4C6155]">Monto en COP</label>
                      <div className="flex gap-1">
                        {QUICK_AMOUNTS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setAmountCop(
                                remainingCop > 0 ? Math.min(preset, remainingCop) : preset,
                              )
                            }
                            className="rounded-full border border-[#E1EAE0] bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-[#0F291E] hover:border-[#8CB87E] hover:bg-[#EAF2E7]"
                          >
                            {preset / 1000}k
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min={1}
                      step={10000}
                      value={amountCop}
                      onChange={(e) => setAmountCop(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-[#E1EAE0] bg-white px-3 py-2 font-mono text-sm text-[#0F1F17] focus:border-[#1E563B] focus:outline-none"
                    />
                    <p className="mt-1 font-mono text-[11px] text-[#4C6155]">
                      {mode === "local"
                        ? `Equivalente: ${formatUSDC(amountCop)}`
                        : `${formatUSDC(amountCop)} · ${(amountCop / 1000000).toFixed(4)} XLM Testnet`}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    disabled={camp.status !== "active" || amountCop <= 0}
                    onClick={async () => {
                      setError("");
                      const key = JSON.stringify([camp.id, donorAlias, donorType, amountCop]);
                      const rid = requestIds.current.get(key) ?? crypto.randomUUID();
                      requestIds.current.set(key, rid);
                      const created = await onDonate(camp.id, donorAlias, donorType, amountCop, rid);
                      if (!created) return;
                      requestIds.current.delete(key);
                      setCertHorizonState({ loading: false });
                      setActiveCert({ campaign: camp, donation: created });
                    }}
                    className="w-full rounded-full bg-[#0F291E] py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B] disabled:opacity-45"
                  >
                    {camp.status === "active"
                      ? "Proteger aporte en Escrow"
                      : "Meta completada en Escrow"}
                  </button>

                  {camp.donations.length > 0 && (
                    <button
                      type="button"
                      onClick={async () => {
                        setError("");
                        try {
                          const d = await requestJson<Donation>(
                            `/api/donations/${camp.donations[0].id}/certificate`,
                          );
                          setCertHorizonState({ loading: false });
                          setActiveCert({ campaign: camp, donation: d });
                        } catch {
                          setError("No se pudo consultar el comprobante.");
                        }
                      }}
                      className="w-full rounded-full border border-[#E1EAE0] bg-white py-2 text-xs font-semibold text-[#0F291E] transition-colors hover:bg-[#EAF2E7]/60"
                    >
                      Ver último Certificado ({camp.donations[0].certificate_folio})
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Modal institucional de Certificado de Donación imprimible */}
      {activeCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F291E]/45 p-4 backdrop-blur-xs print:static print:bg-white print:backdrop-blur-none">
          <div className="my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E1EAE0] bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-[#E1EAE0] pb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/logo-reciclando-sonrisas.png"
                  alt="Fundación Reciclando Sonrisas"
                  className="h-10 w-auto object-contain"
                />
                <div className="border-l border-[#E1EAE0] pl-3">
                  <p className="text-xs font-semibold text-[#0F291E]">Sonrisa Verde · RENOVA</p>
                  <p className="text-[11px] text-[#4C6155]">Comprobante de Escrow Verificable</p>
                </div>
              </div>
              <span className="rounded-full bg-[#EAF2E7] px-3 py-1 font-mono text-xs font-semibold text-[#0F291E]">
                {activeCert.donation.certificate_folio}
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E563B]">
                  <CheckCircle2 className="h-4 w-4" />
                  Aporte custodiado por hitos sobre Stellar
                </p>
                <h3 className="text-lg font-semibold text-[#0F1F17]">
                  Fundación Reciclando Sonrisas — Barranquilla, Atlántico
                </h3>
                <p className="text-xs leading-relaxed text-[#4C6155]">
                  Constancia de aporte destinado a la iniciativa{" "}
                  <strong className="text-[#0F1F17]">{activeCert.campaign.title}</strong> de la
                  organización habilitada{" "}
                  <span className="font-mono font-medium text-[#1E563B]">
                    {activeCert.campaign.organization?.anon_id}
                  </span>
                  .
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E1EAE0] bg-[#F7FAF6] p-4 text-xs">
                <div>
                  <dt className="text-[#4C6155]">Titularidad del aportante</dt>
                  <dd className="mt-0.5 font-semibold text-[#0F1F17]">
                    {activeCert.donation.donor_alias || "Aportante protegido (Ley 1581 · Cero PII)"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#4C6155]">Valor resguardado en Escrow</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#0F291E]">
                    {formatCOP(activeCert.donation.amount_cop)} ({activeCert.donation.amount_usdc}{" "}
                    USDC)
                  </dd>
                </div>
                <div className="col-span-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#E1EAE0] pt-3.5">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <dt className="text-[#4C6155]">Transacción en Stellar Testnet</dt>
                    <dd>
                      {isRealStellarHash(activeCert.donation.tx_hash) ? (
                        <a
                          href={stellarExpertTxUrl(activeCert.donation.tx_hash)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono font-medium text-[#1E563B] hover:underline"
                        >
                          {shortHash(activeCert.donation.tx_hash, 16, 10)}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="font-mono text-[#4C6155]">
                          Registro local · {shortHash(activeCert.donation.tx_hash)}
                        </span>
                      )}
                    </dd>
                    <p className="text-[11px] text-[#4C6155]">
                      Escanea el código QR para auditar el contrato y la transacción en Stellar Expert.
                    </p>

                    {isRealStellarHash(activeCert.donation.tx_hash) && (
                      <div className="no-print pt-1">
                        <button
                          type="button"
                          disabled={certHorizonState.loading}
                          onClick={() => void handleVerifyCertHorizon(activeCert.donation.tx_hash)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#E1EAE0] bg-white px-3 py-1 text-[11px] font-semibold text-[#0F291E] hover:bg-[#EAF2E7] disabled:opacity-50"
                        >
                          <Radio className="h-3 w-3 text-[#1E563B]" />
                          {certHorizonState.loading
                            ? "Consultando Horizon Testnet…"
                            : "Verificar en Stellar Horizon (en vivo)"}
                        </button>
                      </div>
                    )}

                    {certHorizonState.result && (
                      <p
                        className={`text-[11px] font-semibold ${
                          certHorizonState.result.successful ? "text-[#1E563B]" : "text-amber-700"
                        }`}
                      >
                        {certHorizonState.result.successful
                          ? `Confirmada en vivo en Horizon (${certHorizonState.result.network})`
                          : "Transacción pendiente de confirmación en Horizon Testnet."}
                      </p>
                    )}
                    {certHorizonState.error && (
                      <p className="text-[11px] text-red-700">{certHorizonState.error}</p>
                    )}
                  </div>

                  <QrCodeSvg
                    value={
                      isRealStellarHash(activeCert.donation.tx_hash)
                        ? stellarExpertTxUrl(activeCert.donation.tx_hash)
                        : stellarExpertContractUrl(contractId)
                    }
                    size={96}
                    label="QR de verificación en Stellar Expert Testnet"
                  />
                </div>
              </dl>

              <p className="text-[11px] text-[#4C6155]">
                Nota legal: comprobante demostrativo emitido sobre la red de pruebas Stellar Testnet sin
                movimiento de dinero real ni efectos tributarios ante la DIAN.
              </p>
            </div>

            <div className="no-print mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0F291E] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E563B]"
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
                className="rounded-full border border-[#E1EAE0] px-4 py-2 text-xs font-semibold text-[#4C6155] hover:bg-[#F7FAF6]"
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
