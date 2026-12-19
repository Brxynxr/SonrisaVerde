import { Building2, HeartHandshake, ShieldCheck, Sprout, X } from "lucide-react";
import { useState } from "react";
import type { Organization } from "../lib/types";

export interface UserSession {
  role: "organization" | "foundation" | "donor";
  displayName: string;
  orgId?: number;
}

interface LoginModalProps {
  open: boolean;
  orgs: Organization[];
  onClose: () => void;
  onLogin: (session: UserSession) => void;
}

export function LoginModal({ open, orgs, onClose, onLogin }: LoginModalProps) {
  const [selectedRole, setSelectedRole] = useState<"organization" | "foundation" | "donor">(
    "organization"
  );
  const [selectedOrgId, setSelectedOrgId] = useState<number>(orgs[0]?.id ?? 1);
  const [email, setEmail] = useState("lider@tamboresverdes.org");

  if (!open) return null;

  function handleRolePick(role: "organization" | "foundation" | "donor") {
    setSelectedRole(role);
    if (role === "organization") setEmail("lider@tamboresverdes.org");
    if (role === "foundation") setEmail("renova@reciclandosonrisas.org");
    if (role === "donor") setEmail("aliado@donante.org");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedRole === "organization") {
      const org = orgs.find((o) => o.id === selectedOrgId) ?? orgs[0];
      onLogin({
        role: "organization",
        displayName: org ? org.name : "Organización Comunitaria",
        orgId: org?.id ?? 1,
      });
      return;
    }
    if (selectedRole === "foundation") {
      onLogin({
        role: "foundation",
        displayName: "Fundación Reciclando Sonrisas",
      });
      return;
    }
    onLogin({
      role: "donor",
      displayName: email.split("@")[0] || "Donante Solidario",
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#132219]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E3E9DF] bg-white p-6 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/favicon.png"
              alt="Reciclando Sonrisas"
              className="h-9 w-9 rounded-lg border border-[#E3E9DF] object-contain p-1"
            />
            <div>
              <h2 id="login-modal-title" className="text-lg font-semibold text-[#132219]">
                Ingresar a Renova Trust
              </h2>
              <p className="text-xs text-[#4B5D52]">
                Selecciona tu perfil para acceder a tu espacio de trabajo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#132219]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => handleRolePick("organization")}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                selectedRole === "organization"
                  ? "border-[#1B4332] bg-[#EEF4EB] text-[#1B4332]"
                  : "border-[#E3E9DF] bg-[#FAFBF8] text-[#4B5D52] hover:border-[#8CB87E]"
              }`}
            >
              <Sprout className="h-4 w-4" />
              <p className="mt-2 text-xs font-semibold">Organización</p>
              <p className="mt-0.5 text-[11px] opacity-80">Módulos, IA y hitos</p>
            </button>

            <button
              type="button"
              onClick={() => handleRolePick("foundation")}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                selectedRole === "foundation"
                  ? "border-[#1B4332] bg-[#EEF4EB] text-[#1B4332]"
                  : "border-[#E3E9DF] bg-[#FAFBF8] text-[#4B5D52] hover:border-[#8CB87E]"
              }`}
            >
              <Building2 className="h-4 w-4" />
              <p className="mt-2 text-xs font-semibold">Fundación</p>
              <p className="mt-0.5 text-[11px] opacity-80">Sellos y auditoría</p>
            </button>

            <button
              type="button"
              onClick={() => handleRolePick("donor")}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                selectedRole === "donor"
                  ? "border-[#1B4332] bg-[#EEF4EB] text-[#1B4332]"
                  : "border-[#E3E9DF] bg-[#FAFBF8] text-[#4B5D52] hover:border-[#8CB87E]"
              }`}
            >
              <HeartHandshake className="h-4 w-4" />
              <p className="mt-2 text-xs font-semibold">Donante</p>
              <p className="mt-0.5 text-[11px] opacity-80">Escrow y certificados</p>
            </button>
          </div>

          {selectedRole === "organization" && (
            <div>
              <label className="text-xs font-medium text-[#4B5D52]">
                Organización comunitaria (escenario de prueba)
              </label>
              <select
                value={selectedOrgId}
                onChange={(e) => setSelectedOrgId(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] px-3 py-2 text-sm text-[#132219] focus:border-[#2D6A4F] focus:bg-white focus:outline-none"
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.completed_modules}/3 módulos · Sello: {o.sello_status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-[#4B5D52]">Correo de acceso (off-chain)</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E3E9DF] bg-[#FAFBF8] px-3 py-2 text-sm text-[#132219] focus:border-[#2D6A4F] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-[#FAFBF8] px-3 py-2 text-[11px] text-[#4B5D52]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#2D6A4F]" />
            <span>
              Tus credenciales son exclusivamente off-chain. Ningún dato personal se envía a Stellar Testnet.
            </span>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-[#1B4332] py-2.5 text-sm font-medium text-white hover:bg-[#2D6A4F]"
          >
            Entrar a mi espacio
          </button>
        </form>
      </div>
    </div>
  );
}
