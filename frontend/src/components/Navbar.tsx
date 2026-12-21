import { ExternalLink, LogIn, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { shortHash, stellarExpertContractUrl } from "../lib/format";
import type { AppRole } from "../lib/types";
import type { UserSession } from "./LoginModal";
import { SonrisaVerdeLogo } from "./SonrisaVerdeLogo";

interface NavbarProps {
  view: AppRole;
  session: UserSession | null;
  mode: "local" | "testnet";
  contractId: string | null;
  apiLive: boolean;
  onChangeView: (view: AppRole) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function Navbar({
  view,
  session,
  mode,
  contractId,
  apiLive,
  onChangeView,
  onOpenLogin,
  onLogout,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const isHomeDark = view === "home";
  const isOverlayHero = isHomeDark && !scrolled;

  const roleLabel =
    session?.role === "organization"
      ? session.displayName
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
    <header
      className={`no-print z-40 transition-all duration-300 ${
        isHomeDark ? "fixed inset-x-0 top-0" : "sticky top-0"
      } ${
        isOverlayHero
          ? "border-b border-white/10 bg-gradient-to-b from-[#06140E]/70 to-transparent backdrop-blur-[2px]"
          : isHomeDark
            ? "border-b border-white/12 bg-[#06140E]/82 backdrop-blur-xl shadow-lg"
            : "border-b border-[#E1EAE0]/85 bg-[#F7FAF6]/90 backdrop-blur-xl shadow-2xs"
      }`}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => onChangeView("home")}
          className="flex items-center gap-3 text-left transition-opacity hover:opacity-90"
        >
          <SonrisaVerdeLogo inverted={isHomeDark} />
        </button>

        {/* Navegación limpia y consistente */}
        {!session ? (
          <nav
            className={`flex flex-wrap items-center gap-0.5 rounded-full p-1 transition-all ${
              isHomeDark
                ? "border border-white/15 bg-white/10 backdrop-blur-md"
                : "border border-[#E1EAE0] bg-white/95 shadow-2xs"
            }`}
            aria-label="Navegación pública"
          >
            <button
              type="button"
              onClick={() => onChangeView("home")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                view === "home"
                  ? isHomeDark
                    ? "bg-white text-[#06140E] shadow-2xs"
                    : "bg-[#0F291E] text-white shadow-2xs"
                  : isHomeDark
                    ? "text-white/85 hover:bg-white/15 hover:text-white"
                    : "text-[#4C6155] hover:bg-[#EAF2E7] hover:text-[#0F291E]"
              }`}
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("campanas")}
              className={`hidden rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors md:inline-block ${
                isHomeDark
                  ? "text-white/85 hover:bg-white/15 hover:text-white"
                  : "text-[#4C6155] hover:bg-[#EAF2E7] hover:text-[#0F291E]"
              }`}
            >
              Campañas
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("fundacion")}
              className={`hidden rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors md:inline-block ${
                isHomeDark
                  ? "text-white/85 hover:bg-white/15 hover:text-white"
                  : "text-[#4C6155] hover:bg-[#EAF2E7] hover:text-[#0F291E]"
              }`}
            >
              Fundación
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink("comunidad")}
              className={`hidden rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors lg:inline-block ${
                isHomeDark
                  ? "text-white/85 hover:bg-white/15 hover:text-white"
                  : "text-[#4C6155] hover:bg-[#EAF2E7] hover:text-[#0F291E]"
              }`}
            >
              Comunidad
            </button>
            <button
              type="button"
              onClick={() => onChangeView("transparency")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                view === "transparency"
                  ? "bg-[#0F291E] text-white shadow-2xs"
                  : isHomeDark
                    ? "text-white/85 hover:bg-white/15 hover:text-white"
                    : "text-[#4C6155] hover:bg-[#EAF2E7] hover:text-[#0F291E]"
              }`}
            >
              Transparencia
            </button>
          </nav>
        ) : (
          <nav
            className={`flex flex-wrap items-center gap-0.5 rounded-full p-1 transition-all ${
              isHomeDark
                ? "border border-white/15 bg-white/10 backdrop-blur-md"
                : "border border-[#E1EAE0] bg-white/95 shadow-2xs"
            }`}
            aria-label="Navegación de sesión"
          >
            <button
              type="button"
              onClick={() => onChangeView(session.role)}
              className={`max-w-48 truncate rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                view === session.role
                  ? "bg-[#0F291E] text-white shadow-2xs"
                  : isHomeDark
                    ? "text-white/85 hover:bg-white/15 hover:text-white"
                    : "text-[#4C6155] hover:bg-[#EAF2E7] hover:text-[#0F291E]"
              }`}
            >
              {roleLabel}
            </button>
            {session.role !== "donor" && (
              <button
                type="button"
                onClick={() => onChangeView("donor")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  view === "donor"
                    ? "bg-[#0F291E] text-white shadow-2xs"
                    : isHomeDark
                      ? "text-white/85 hover:bg-white/15 hover:text-white"
                      : "text-[#4C6155] hover:bg-[#EAF2E7] hover:text-[#0F291E]"
                }`}
              >
                Campañas
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeView("transparency")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                view === "transparency"
                  ? "bg-[#0F291E] text-white shadow-2xs"
                  : isHomeDark
                    ? "text-white/85 hover:bg-white/15 hover:text-white"
                    : "text-[#4C6155] hover:bg-[#EAF2E7] hover:text-[#0F291E]"
              }`}
            >
              Transparencia
            </button>
          </nav>
        )}

        {/* Acciones limpias */}
        <div className="flex items-center gap-2">
          {!isOverlayHero && apiLive && mode === "testnet" && contractId && (
            <a
              href={stellarExpertContractUrl(contractId)}
              target="_blank"
              rel="noreferrer"
              title="Ver contrato Soroban desplegado en Stellar Expert Testnet"
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors xl:inline-flex ${
                isHomeDark
                  ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
                  : "border-[#8CB87E]/70 bg-white text-[#0F291E] hover:bg-[#EAF2E7]"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
              <span>Testnet</span>
              <span className={`font-mono ${isHomeDark ? "text-white/75" : "text-[#4C6155]"}`}>
                {shortHash(contractId, 4, 4)}
              </span>
              <ExternalLink className={`h-3 w-3 ${isHomeDark ? "text-[#8CE0A7]" : "text-[#1E563B]"}`} />
            </a>
          )}

          {!session ? (
            <>
              <button
                type="button"
                onClick={() => onChangeView("donor")}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                  view === "donor"
                    ? "border-[#0F291E] bg-[#0F291E] text-white"
                    : isHomeDark
                      ? "border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
                      : "border-[#0F291E]/20 bg-white text-[#0F291E] hover:bg-[#EAF2E7]"
                }`}
              >
                Donar
              </button>
              <button
                type="button"
                onClick={onOpenLogin}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  isHomeDark
                    ? "bg-white text-[#06140E] shadow-sm hover:bg-[#EAF5EC]"
                    : "bg-[#0F291E] text-white hover:bg-[#1E563B]"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                Ingresar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              title={`Cerrar sesión (${session.displayName})`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isHomeDark
                  ? "border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white/20"
                  : "border-[#E1EAE0] bg-white text-[#4C6155] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              }`}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Salir</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
