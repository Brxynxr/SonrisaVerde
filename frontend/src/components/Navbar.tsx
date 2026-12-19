import { CheckCircle2, Coins, LogIn, LogOut, ShieldCheck, Wallet } from "lucide-react";
import { shortHash } from "../lib/format";
import type { WalletState } from "../lib/stellar";
import type { AppRole } from "../lib/types";
import type { UserSession } from "./LoginModal";
import { SonrisaVerdeLogo } from "./SonrisaVerdeLogo";

interface NavbarProps {
  view: AppRole;
  session: UserSession | null;
  onChangeView: (view: AppRole) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
  wallet: WalletState;
  apiLive: boolean;
  onConnectWallet: () => void;
  onEnableDemoWallet: () => void;
  onFundFriendbot: () => void;
  friendbotMsg: string | null;
}

export function Navbar({
  view,
  session,
  onChangeView,
  onOpenLogin,
  onLogout,
  wallet,
  apiLive,
  onConnectWallet,
  onEnableDemoWallet,
  onFundFriendbot,
  friendbotMsg,
}: NavbarProps) {
  const roleLabel =
    session?.role === "organization"
      ? "Organización"
      : session?.role === "foundation"
      ? "Fundación"
      : session?.role === "donor"
      ? "Donante"
      : "";

  function handleSectionLink(sectionId: string) {
    if (view !== "home") {
      onChangeView("home");
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#E3E9DF] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onChangeView("home")}
          className="flex items-center gap-3 text-left"
        >
          <SonrisaVerdeLogo />
        </button>

        {/* Navegación contextual: Landing pública vs Sesión autenticada */}
        {!session ? (
          <nav className="flex flex-wrap items-center gap-1" aria-label="Navegación pública">
            <button
              type="button"
              onClick={() => onChangeView("home")}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                view === "home"
                  ? "bg-[#EEF4EB] text-[#1B4332]"
                  : "text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332]"
              }`}
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("fundacion")}
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332] md:inline-block"
            >
              Fundación
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("blockchain")}
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332] md:inline-block"
            >
              Blockchain
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("comunidad")}
              className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332] lg:inline-block"
            >
              Comunidad
            </button>
            <button
              type="button"
              onClick={() => onChangeView("transparency")}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                view === "transparency"
                  ? "bg-[#EEF4EB] text-[#1B4332]"
                  : "text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332]"
              }`}
            >
              Transparencia
            </button>
          </nav>
        ) : (
          <nav className="flex flex-wrap items-center gap-1" aria-label="Navegación de sesión">
            <button
              type="button"
              onClick={() => onChangeView(session.role)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                view === session.role
                  ? "bg-[#1B4332] text-white"
                  : "text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332]"
              }`}
            >
              Mi Espacio ({roleLabel})
            </button>
            <button
              type="button"
              onClick={() => onChangeView("donor")}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                view === "donor" && session.role !== "donor"
                  ? "bg-[#1B4332] text-white"
                  : session.role === "donor"
                  ? "hidden"
                  : "text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332]"
              }`}
            >
              Campañas
            </button>
            <button
              type="button"
              onClick={() => onChangeView("transparency")}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                view === "transparency"
                  ? "bg-[#1B4332] text-white"
                  : "text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#1B4332]"
              }`}
            >
              Transparencia
            </button>
          </nav>
        )}

        {/* Acciones derechas: Donar + Ingresar (público) o Wallet + Salir (autenticado) */}
        <div className="flex items-center gap-2">
          {!session ? (
            <>
              <button
                type="button"
                onClick={() => onChangeView("donor")}
                className="rounded-lg border border-[#1B4332]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#EEF4EB]"
              >
                Donar
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B4332] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2D6A4F]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Ingresar
              </button>
            </>
          ) : (
            <>
              <span
                title={apiLive ? "Conectado a FastAPI + PostgreSQL" : "Modo resiliente local"}
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium xl:inline-flex ${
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
                <div className="flex items-center gap-1.5 rounded-lg border border-[#8CB87E]/70 bg-[#EEF4EB] px-2.5 py-1.5 text-xs text-[#1B4332]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#2D6A4F]" />
                  <span className="font-mono">{shortHash(wallet.publicKey, 4, 4)}</span>
                  {!wallet.demoMode && (
                    <button
                      type="button"
                      onClick={onFundFriendbot}
                      className="ml-1 inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-[#1B4332]"
                    >
                      <Coins className="h-3 w-3" />
                      Friendbot
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onConnectWallet}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#2D6A4F] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#1B4332]"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Varial
                  </button>
                  <button
                    type="button"
                    onClick={onEnableDemoWallet}
                    className="hidden rounded-lg border border-[#E3E9DF] bg-white px-2 py-1.5 text-[11px] font-medium text-[#4B5D52] hover:bg-[#EEF4EB] sm:inline-block"
                  >
                    Demo
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onLogout}
                title={`Cerrar sesión (${session.displayName})`}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E3E9DF] px-2.5 py-1.5 text-xs font-medium text-[#4B5D52] hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </>
          )}
        </div>
      </div>

      {(wallet.error || friendbotMsg) && session && (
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
