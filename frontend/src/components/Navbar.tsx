import { CheckCircle2, Coins, ShieldCheck, Wallet } from "lucide-react";
import { shortHash } from "../lib/format";
import type { WalletState } from "../lib/stellar";
import type { AppRole } from "../lib/types";

interface NavbarProps {
  role: AppRole;
  onChangeRole: (role: AppRole) => void;
  wallet: WalletState;
  apiLive: boolean;
  onConnectWallet: () => void;
  onEnableDemoWallet: () => void;
  onFundFriendbot: () => void;
  friendbotMsg: string | null;
}

const NAV_ITEMS: { id: AppRole; label: string }[] = [
  { id: "home", label: "Inicio" },
  { id: "organization", label: "Organización" },
  { id: "foundation", label: "Fundación" },
  { id: "donor", label: "Donante" },
  { id: "transparency", label: "Transparencia" },
];

export function Navbar({
  role,
  onChangeRole,
  wallet,
  apiLive,
  onConnectWallet,
  onEnableDemoWallet,
  onFundFriendbot,
  friendbotMsg,
}: NavbarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#E3E9DF] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onChangeRole("home")}
          className="flex items-center gap-3 text-left"
        >
          <img
            src="/logo-reciclando-sonrisas.png"
            alt="Fundación Reciclando Sonrisas"
            className="h-9 w-auto object-contain"
          />
          <div className="border-l border-[#E3E9DF] pl-3">
            <p className="text-sm font-semibold tracking-tight text-[#1B4332]">
              Renova Trust
            </p>
            <p className="text-xs text-[#4B5D52]">Stellar Testnet</p>
          </div>
        </button>

        <nav className="flex flex-wrap items-center gap-1" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const active = role === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeRole(item.id)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#1B4332] text-white"
                    : "text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span
            title={apiLive ? "Conectado a FastAPI + PostgreSQL" : "Modo resiliente local"}
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium sm:inline-flex ${
              apiLive
                ? "border-[#8CB87E]/60 bg-[#EEF4EB] text-[#1B4332]"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${apiLive ? "bg-[#2D6A4F]" : "bg-amber-500"}`}
            />
            {apiLive ? "API en vivo" : "Seed local"}
          </span>

          {wallet.connected ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#8CB87E]/70 bg-[#EEF4EB] px-3 py-1.5 text-xs text-[#1B4332]">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F]" />
              <span className="font-mono">{shortHash(wallet.publicKey, 5, 4)}</span>
              {wallet.balanceXlm && (
                <span className="hidden font-mono text-[#4B5D52] md:inline">
                  {wallet.balanceXlm} XLM
                </span>
              )}
              {!wallet.demoMode && (
                <button
                  type="button"
                  onClick={onFundFriendbot}
                  className="ml-1 inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#1B4332] hover:bg-[#FAFBF8]"
                >
                  <Coins className="h-3 w-3" />
                  Friendbot
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onConnectWallet}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6A4F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1B4332]"
              >
                <Wallet className="h-3.5 w-3.5" />
                Conectar Varial
              </button>
              <button
                type="button"
                onClick={onEnableDemoWallet}
                className="rounded-lg border border-[#E3E9DF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4B5D52] hover:bg-[#EEF4EB]"
              >
                Demo Testnet
              </button>
            </div>
          )}
        </div>
      </div>

      {(wallet.error || friendbotMsg) && (
        <div className="border-t border-[#E3E9DF] bg-[#FAFBF8] px-4 py-2 text-xs">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            {wallet.error && (
              <p className="flex items-center gap-2 text-amber-800">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{wallet.error}</span>
                <a
                  href="https://varialwallet.com"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold underline"
                >
                  varialwallet.com
                </a>
              </p>
            )}
            {friendbotMsg && <p className="text-[#1B4332]">{friendbotMsg}</p>}
          </div>
        </div>
      )}
    </header>
  );
}
