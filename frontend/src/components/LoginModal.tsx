import { Building2, HeartHandshake, ShieldCheck, Sprout, X } from "lucide-react";
import { useState } from "react";
import { requestJson } from "../lib/api";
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
  onLogin: (session: UserSession, key: string) => Promise<void>;
}

export function LoginModal({ open, orgs, onClose, onLogin }: LoginModalProps) {
  const [selectedRole, setSelectedRole] = useState<"organization" | "foundation" | "donor">(
    "organization",
  );
  const [selectedOrgId, setSelectedOrgId] = useState<number>(orgs[0]?.id ?? 1);
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [register, setRegister] = useState(false);
  const [created, setCreated] = useState<(Organization & { demo_access_code: string }) | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  function handleRolePick(role: "organization" | "foundation" | "donor") {
    setSelectedRole(role);
    setRegister(false);
    setKey("");
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (register) {
      if (created) {
        setBusy(true);
        try {
          await onLogin(
            { role: "organization", orgId: created.id, displayName: created.name },
            created.demo_access_code,
          );
        } catch (err) {
          setError(err instanceof Error ? err.message : "No se pudo ingresar.");
        } finally {
          setBusy(false);
        }
        return;
      }
      const fields = new FormData(e.currentTarget);
      const data = {
        name: fields.get("name"),
        municipality: fields.get("town"),
        thematic_line: fields.get("topic"),
        story: fields.get("story"),
        members: [{ role_title: fields.get("role"), responsibility: fields.get("task") }],
      };
      setBusy(true);
      try {
        setCreated(
          await requestJson<Organization & { demo_access_code: string }>("/api/orgs", {
            method: "POST",
            body: JSON.stringify(data),
          }),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo registrar.");
      } finally {
        setBusy(false);
      }
      return;
    }
    const org = orgs.find((o) => o.id === selectedOrgId) ?? orgs[0];
    setBusy(true);
    try {
      await onLogin(
        {
          role: selectedRole,
          orgId: selectedRole === "organization" ? org?.id : undefined,
          displayName:
            selectedRole === "organization"
              ? (org?.name ?? "Organización")
              : selectedRole === "foundation"
                ? "Reciclando Sonrisas"
                : "Donante",
        },
        key.trim(),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar la sesión.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#132219]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E3E9DF] bg-white p-6 shadow-xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logo-sonrisa-verde.svg" alt="Sonrisa Verde" className="h-10 w-10 rounded-xl" />
            <div>
              <h2 id="login-modal-title" className="text-lg font-semibold text-[#132219]">
                Ingresar a Sonrisa Verde
              </h2>
              <p className="text-xs text-[#4B5D52]">
                Selecciona tu perfil para acceder a tu espacio de trabajo.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-[#4B5D52] hover:bg-[#EEF4EB] hover:text-[#132219]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {!register && (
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
          )}

          {register &&
            (created ? (
              <div className="space-y-2 rounded-xl bg-[#eef4eb] p-4 text-sm">
                <strong>
                  {created.name} · {created.anon_id}
                </strong>
                <p>Guarda la clave de tu organización de prueba.</p>
                <code className="select-all">{created.demo_access_code}</code>
              </div>
            ) : (
              <div className="grid gap-3 text-sm [&_input]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-[#d1ddd0] [&_input]:p-2">
                <strong>Nueva organización de prueba</strong>
                <p className="text-xs">
                  Usa datos ficticios y roles de adultos. Omite nombres de personas y datos de contacto.
                </p>
                <label>
                  Organización
                  <input name="name" required minLength={3} maxLength={160} />
                </label>
                <label>
                  Municipio
                  <input name="town" required minLength={3} maxLength={100} />
                </label>
                <label>
                  Línea de trabajo
                  <select name="topic" className="w-full rounded-lg border border-[#d1ddd0] p-2">
                    {[
                      "Economía Circular",
                      "Conservación",
                      "Turismo Sostenible",
                      "Desarrollo Territorial",
                    ].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Historia del colectivo
                  <textarea
                    name="story"
                    required
                    minLength={15}
                    maxLength={1500}
                    className="w-full rounded-lg border border-[#d1ddd0] p-2"
                  />
                </label>
                <label>
                  Rol adulto responsable
                  <input
                    name="role"
                    required
                    minLength={3}
                    maxLength={100}
                    defaultValue="Coordinación"
                  />
                </label>
                <label>
                  Responsabilidad
                  <input
                    name="task"
                    required
                    minLength={5}
                    maxLength={240}
                    defaultValue="Acompañar los talleres comunitarios"
                  />
                </label>
              </div>
            ))}
          {selectedRole === "organization" && !register && (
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

          {selectedRole !== "donor" && !register && (
            <label className="block text-xs font-medium text-[#4B5D52]">
              Clave de demostración
              <input
                type="password"
                required
                autoComplete="off"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E3E9DF] px-3 py-2 text-sm"
              />
              <span className="mt-1 block font-normal">
                Usa el código que muestra la terminal para este perfil.
              </span>
            </label>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-800">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            type="submit"
            className="w-full rounded-lg bg-[#1B4332] py-2.5 text-sm font-medium text-white hover:bg-[#2D6A4F]"
          >
            {busy
              ? "Procesando…"
              : register && !created
                ? "Registrar organización"
                : "Entrar a mi espacio"}
          </button>
          {selectedRole === "organization" && !created && (
            <button
              type="button"
              disabled={busy}
              className="block w-full text-center text-sm font-semibold text-[#1b4332] underline"
              onClick={() => {
                setRegister(!register);
                setError("");
                setKey("");
              }}
            >
              {register ? "Volver al ingreso" : "Registrar una organización de prueba"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
