import {
  ArrowRight,
  Award,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  HeartHandshake,
  KeyRound,
  ShieldCheck,
  Sparkles,
  Sprout,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { fetchDemoAccessApi, requestJson, type DemoAccessHints } from "../lib/api";
import type { Organization } from "../lib/types";
import { SonrisaVerdeLogo } from "./SonrisaVerdeLogo";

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

const ROLE_CONTEXT = {
  organization: {
    eyebrow: "Espacio Comunitario RENOVA",
    headline: "Fortalece tu colectivo y lleva tus proyectos al escrow.",
    bullets: [
      "Completa los 3 módulos prácticos RENOVA",
      "Formula campañas por hitos con Copiloto IA",
      "Sube facturas con huella SHA-256 verificable",
    ],
  },
  register: {
    eyebrow: "Nuevo Colectivo · Atlántico",
    headline: "Súmate a la red RENOVA con privacidad garantizada.",
    bullets: [
      "Recibe tu código anónimo RENOVA-ORG-XXX",
      "Solo roles adultos responsables (cero PII)",
      "Acceso inmediato a formación y asistente RAG",
    ],
  },
  foundation: {
    eyebrow: "Entidad Vigilada · Gobernanza",
    headline: "Emisión de Sellos y auditoría humana asistida por IA.",
    bullets: [
      "Habilita o revoca Sellos Renova en Soroban",
      "Revisa pre-auditorías IA y libera desembolsos",
      "Publica circulares y reglamentos en el RAG",
    ],
  },
  donor: {
    eyebrow: "Aporte Protegido · Stellar Testnet",
    headline: "Cada peso protegido por hitos y auditable en vivo.",
    bullets: [
      "Apoya causas con Sello Renova verificado",
      "Genera tu comprobante imprimible con QR",
      "Comprueba transacciones directo en Horizon",
    ],
  },
} as const;

export function LoginModal({ open, orgs, onClose, onLogin }: LoginModalProps) {
  const [selectedRole, setSelectedRole] = useState<"organization" | "foundation" | "donor">(
    "organization",
  );
  const [selectedOrgId, setSelectedOrgId] = useState<number>(orgs[0]?.id ?? 1);
  const [key, setKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [error, setError] = useState("");
  const [register, setRegister] = useState(false);
  const [created, setCreated] = useState<(Organization & { demo_access_code: string }) | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [hints, setHints] = useState<DemoAccessHints>({
    enabled: false,
    foundation_key: null,
    org_keys: {},
  });

  useEffect(() => {
    if (!open) return;
    fetchDemoAccessApi().then((data) => {
      setHints(data);
      if (data.enabled) {
        const defaultOrgId = orgs[0]?.id ?? 1;
        setSelectedOrgId(defaultOrgId);
        setKey(data.org_keys[String(defaultOrgId)] ?? "");
      }
    });
  }, [open, orgs]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onClose]);

  if (!open) return null;

  const contextKey = register ? "register" : selectedRole;
  const ctx = ROLE_CONTEXT[contextKey];

  function applyHintForSelection(
    role: "organization" | "foundation" | "donor",
    orgId: number,
  ) {
    if (!hints.enabled) {
      setKey("");
      return;
    }
    if (role === "foundation") {
      setKey(hints.foundation_key ?? "");
    } else if (role === "organization") {
      setKey(hints.org_keys[String(orgId)] ?? "");
    } else {
      setKey("");
    }
  }

  function handleRolePick(role: "organization" | "foundation" | "donor") {
    setSelectedRole(role);
    setRegister(false);
    setCreated(null);
    setError("");
    applyHintForSelection(role, selectedOrgId);
  }

  function handleOrgChange(nextOrgId: number) {
    setSelectedOrgId(nextOrgId);
    setError("");
    applyHintForSelection("organization", nextOrgId);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030C08]/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="animate-view-enter grid max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-[2rem] border border-white/15 bg-[#06160F] text-white shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] lg:min-h-[560px] lg:grid-cols-12">
        {/* COLUMNA IZQUIERDA: Visual cinematográfico del manglar + contexto dinámico */}
        <div className="relative hidden flex-col justify-between gap-8 overflow-hidden p-8 lg:col-span-5 lg:flex">
          <img
            src="/community/hero-manglar-caribe.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(165deg, rgba(5,20,14,0.92) 0%, rgba(7,28,20,0.84) 55%, rgba(5,18,12,0.95) 100%)",
            }}
          />

          <div className="relative z-10">
            <SonrisaVerdeLogo inverted />
          </div>

          <div className="relative z-10 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#8CE0A7]/30 bg-[#8CE0A7]/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C6F6D5] backdrop-blur-md">
              <Sparkles className="h-3 w-3 text-[#8CE0A7]" />
              {ctx.eyebrow}
            </span>

            <h3 className="text-2xl font-semibold leading-tight tracking-[-0.02em] text-white">
              {ctx.headline}
            </h3>

            <ul className="space-y-2.5 pt-1 text-xs text-white/80">
              {ctx.bullets.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8CE0A7]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative z-10 flex items-center gap-2 rounded-xl border border-white/12 bg-black/30 px-3.5 py-2.5 text-[11px] text-white/75 backdrop-blur-md">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#8CE0A7]" />
            <span>Stellar Soroban Testnet · Ley 1581 · Cero PII en cadena</span>
          </div>
        </div>

        {/* COLUMNA DERECHA: Acceso limpio en cristal oscuro */}
        <div className="flex max-h-[92vh] flex-col overflow-y-auto bg-[#071A12]/95 p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="login-modal-title"
                className="text-xl font-semibold tracking-[-0.015em] text-white"
              >
                {register ? "Registrar organización comunitaria" : "Ingresar a Sonrisa Verde"}
              </h2>
              <p className="mt-0.5 text-xs text-white/65">
                {register
                  ? "Crea un perfil en RENOVA (solo roles adultos responsables, cero datos personales)."
                  : "Selecciona tu rol para acceder al espacio correspondiente."}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              aria-label="Cerrar"
              className="rounded-full border border-white/12 bg-white/5 p-2 text-white/75 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-1 flex-col justify-between space-y-5">
            <div className="space-y-5">
              {/* Selector de rol en cápsula segmentada */}
              {!register && (
                <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/12 bg-black/30 p-1.5">
                  {[
                    { id: "organization" as const, icon: Sprout, title: "Organización" },
                    { id: "foundation" as const, icon: Building2, title: "Fundación" },
                    { id: "donor" as const, icon: HeartHandshake, title: "Donante" },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = selectedRole === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleRolePick(item.id)}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                          active
                            ? "bg-[#EAF5EC] text-[#06140E] shadow-sm"
                            : "text-white/75 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{item.title}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Tarjetas interactivas de Organizaciones (reemplaza el <select> nativo) */}
              {selectedRole === "organization" && !register && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-white/75">
                      Elige tu organización comunitaria
                    </span>
                    <span className="font-mono text-[11px] text-[#8CE0A7]">
                      {orgs.length} activas
                    </span>
                  </div>
                  <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                    {orgs.map((o) => {
                      const active = selectedOrgId === o.id;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => handleOrgChange(o.id)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                            active
                              ? "border-[#8CE0A7]/60 bg-[#123827]/75 shadow-sm"
                              : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.07]"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-xs font-semibold text-white">{o.name}</p>
                              <span className="font-mono text-[10px] text-[#8CE0A7]">
                                {o.anon_id}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-white/60">
                              {o.municipality} · {o.completed_modules}/3 módulos RENOVA
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                o.sello_status === "active"
                                  ? "border border-[#8CE0A7]/35 bg-[#8CE0A7]/15 text-[#C6F6D5]"
                                  : o.sello_status === "pending"
                                    ? "bg-amber-400/15 text-amber-200"
                                    : "border border-white/15 bg-white/5 text-white/65"
                              }`}
                            >
                              <Award className="h-3 w-3" />
                              {o.sello_status === "active"
                                ? "Sello Activo"
                                : o.sello_status === "pending"
                                  ? "Pendiente"
                                  : "En formación"}
                            </span>
                            {active && (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#8CE0A7] text-[#06140E]">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Vista informativa limpia para Donante */}
              {selectedRole === "donor" && !register && (
                <div className="rounded-2xl border border-[#8CE0A7]/25 bg-[#0C261B]/70 p-5 text-xs leading-relaxed text-white/80">
                  <p className="font-semibold text-[#C6F6D5]">Acceso inmediato sin contraseña</p>
                  <p className="mt-1.5 text-white/70">
                    Explora las campañas verificadas con Sello Renova, protege aportes en el escrow
                    Soroban y descarga tu comprobante con código QR verificable en Stellar Horizon.
                  </p>
                </div>
              )}

              {/* Formulario de registro o tarjeta de éxito */}
              {register &&
                (created ? (
                  <div className="space-y-3 rounded-2xl border border-[#8CE0A7]/40 bg-[#0F2E20]/80 p-5 text-xs">
                    <p className="text-sm font-semibold text-white">
                      {created.name} ·{" "}
                      <span className="font-mono text-[#8CE0A7]">{created.anon_id}</span>
                    </p>
                    <p className="text-white/75">
                      Tu perfil quedó creado. Guarda este código de acceso (ya está listo para entrar
                      en 1 clic):
                    </p>
                    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5">
                      <code className="font-mono text-xs font-semibold text-[#C6F6D5] select-all">
                        {created.demo_access_code}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(created.demo_access_code);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                      >
                        {copied ? <Check className="h-3 w-3 text-[#8CE0A7]" /> : <Copy className="h-3 w-3" />}
                        {copied ? "Copiado" : "Copiar"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1">
                        <span className="font-medium text-white/75">Nombre del colectivo</span>
                        <input
                          name="name"
                          required
                          minLength={3}
                          maxLength={160}
                          placeholder="Ej. Ecovida Las Flores"
                          className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:border-[#8CE0A7] focus:outline-none"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-white/75">Municipio</span>
                        <input
                          name="town"
                          required
                          minLength={3}
                          maxLength={100}
                          placeholder="Ej. Soledad, Atlántico"
                          className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 focus:border-[#8CE0A7] focus:outline-none"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="font-medium text-white/75">Línea temática RENOVA</span>
                      <select
                        name="topic"
                        className="w-full rounded-xl border border-white/15 bg-[#06140E] px-3.5 py-2.5 text-xs text-white focus:border-[#8CE0A7] focus:outline-none"
                      >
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

                    <label className="block space-y-1">
                      <span className="font-medium text-white/75">
                        Propósito e historia comunitaria (sin datos personales)
                      </span>
                      <textarea
                        name="story"
                        rows={2}
                        required
                        minLength={15}
                        maxLength={1500}
                        placeholder="Describe la labor ambiental del colectivo en su territorio…"
                        className="w-full rounded-xl border border-white/15 bg-black/30 p-3 text-xs text-white placeholder:text-white/35 focus:border-[#8CE0A7] focus:outline-none"
                      />
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1">
                        <span className="font-medium text-white/75">Rol adulto responsable</span>
                        <input
                          name="role"
                          required
                          minLength={3}
                          maxLength={100}
                          defaultValue="Coordinación General"
                          className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-white focus:border-[#8CE0A7] focus:outline-none"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-medium text-white/75">Responsabilidad</span>
                        <input
                          name="task"
                          required
                          minLength={5}
                          maxLength={240}
                          defaultValue="Seguimiento de módulos y soportes"
                          className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-white focus:border-[#8CE0A7] focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                ))}

              {/* Clave de acceso con botón mostrar/ocultar */}
              {selectedRole !== "donor" && !register && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-white/75">
                      <KeyRound className="h-3.5 w-3.5 text-[#8CE0A7]" />
                      Clave de acceso
                    </label>
                    {hints.enabled && key && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#8CE0A7]/30 bg-[#8CE0A7]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#C6F6D5]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                        Acceso demo listo
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      type={showKey ? "text" : "password"}
                      required
                      autoComplete="off"
                      value={key}
                      onChange={(e) => setKey(e.target.value)}
                      placeholder="Clave del perfil"
                      className="w-full rounded-xl border border-white/15 bg-black/35 py-2.5 pl-3.5 pr-10 font-mono text-xs text-white placeholder:text-white/35 focus:border-[#8CE0A7] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      aria-label={showKey ? "Ocultar clave" : "Mostrar clave"}
                      className="absolute right-2.5 top-2 rounded-lg p-1 text-white/55 hover:bg-white/10 hover:text-white"
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-400/30 bg-red-500/15 px-3.5 py-2.5 text-xs font-medium text-red-200"
                >
                  {error}
                </p>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <button
                disabled={busy}
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#EAF5EC] py-3 text-sm font-semibold text-[#06140E] shadow-lg transition-all hover:bg-white disabled:opacity-50"
              >
                <span>
                  {busy
                    ? "Ingresando…"
                    : register && !created
                      ? "Crear organización"
                      : selectedRole === "donor"
                        ? "Explorar campañas verificadas"
                        : "Entrar a mi espacio"}
                </span>
                {!busy && <ArrowRight className="h-4 w-4" />}
              </button>

              {selectedRole === "organization" && !created && (
                <button
                  type="button"
                  disabled={busy}
                  className="block w-full text-center text-xs font-medium text-[#8CE0A7] transition-colors hover:text-[#C6F6D5]"
                  onClick={() => {
                    setRegister(!register);
                    setError("");
                  }}
                >
                  {register
                    ? "← Volver al ingreso con organización existente"
                    : "+ Registrar una nueva organización comunitaria"}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
