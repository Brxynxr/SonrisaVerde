import { AlertCircle, CheckCircle2, Loader2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LoginModal, type UserSession } from "./components/LoginModal";
import { Navbar } from "./components/Navbar";
import { getDashboard, requestJson, setAccess } from "./lib/api";
import { SEED_CAMPAIGNS, SEED_ORGANIZATIONS, SEED_REGULATIONS } from "./lib/seedFallback";
import { shortHash, stellarExpertContractUrl } from "./lib/format";
import type {
  AppRole,
  Campaign,
  CampaignDraftResponse,
  Donation,
  Organization,
  RegulationDocument,
  TransparencySummary,
} from "./lib/types";
import { DonorPage } from "./pages/DonorPage";
import { FoundationPage } from "./pages/FoundationPage";
import { HomePage } from "./pages/HomePage";
import { OrganizationPage } from "./pages/OrganizationPage";
import { TransparencyPage } from "./pages/TransparencyPage";

interface ToastMessage {
  kind: "info" | "error" | "success";
  text: string;
}

export function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [view, setView] = useState<AppRole>("home");
  const [loginOpen, setLoginOpen] = useState(false);

  const [orgs, setOrgs] = useState<Organization[]>(SEED_ORGANIZATIONS);
  const [campaigns, setCampaigns] = useState<Campaign[]>(SEED_CAMPAIGNS);
  const [regulations, setRegulations] = useState<RegulationDocument[]>(SEED_REGULATIONS);
  const [transparency, setTransparency] = useState<TransparencySummary | null>(null);
  const [apiLive, setApiLive] = useState(false);

  const [mode, setMode] = useState<"local" | "testnet">("local");
  const [contractId, setContractId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const version = useRef(0);

  function showToast(kind: ToastMessage["kind"], text: string) {
    setToast({ kind, text });
  }

  useEffect(() => {
    if (!toast || toast.kind === "error") return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function refresh() {
    const id = ++version.current;
    const next = await getDashboard();
    if (id !== version.current) return;
    setMode(next.mode);
    setContractId(next.contractId);
    setOrgs(next.orgs.filter((o) => !o.other_mode));
    setCampaigns(next.campaigns);
    setRegulations(next.regulations);
    setTransparency(next.transparency);
    setApiLive(true);
  }

  useEffect(() => {
    const load = () => {
      if (!pending.current) refresh().catch(() => setApiLive(false));
    };
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, []);

  async function handleLogin(nextSession: UserSession, key: string) {
    setAccess(key, nextSession.orgId);
    try {
      const auth = await requestJson<{ role: string }>("/api/session");
      if (nextSession.role !== "donor" && auth.role !== nextSession.role) {
        throw new Error("Clave incorrecta para este perfil.");
      }
      await refresh();
    } catch (err) {
      setAccess();
      throw err;
    }
    setToast(null);
    setSession(nextSession);
    setLoginOpen(false);
    setView(nextSession.role);
    showToast("success", `Sesión iniciada como ${nextSession.displayName}.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLogout() {
    if (pending.current) return;
    setAccess();
    setSession(null);
    setToast(null);
    setView("home");
    refresh().catch(() => setApiLive(false));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleNavigate(nextView: AppRole) {
    if ((nextView === "organization" || nextView === "foundation") && !session) {
      setLoginOpen(true);
      return;
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save<T>(
    path: string,
    data = {} as object,
    method = "POST",
    successMsg?: string,
  ): Promise<T | null> {
    if (pending.current) return null;
    if (!apiLive) {
      showToast("error", "Sin conexión con la API. Verifica que el backend esté activo.");
      return null;
    }
    pending.current = true;
    setSaving(true);
    try {
      const value = await requestJson<T>("/api" + path, { method, body: JSON.stringify(data) });
      try {
        await refresh();
      } catch {
        setApiLive(false);
        showToast("info", "Cambio guardado. Recarga para actualizar los datos.");
      }
      if (successMsg) showToast("success", successMsg);
      return value;
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "No se pudo completar la operación.");
      return null;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  const handleCompleteModule = (id: number, key: string, summary: string) =>
    save<Organization>(
      `/orgs/${id}/modules/${key}`,
      { completed: true, artifact_summary: summary },
      "PATCH",
      "Módulo RENOVA registrado correctamente.",
    );
  const handleRequestSello = (id: number) =>
    save(`/orgs/${id}/sello/request`, {}, "POST", "Solicitud de Sello Renova enviada a la Fundación.");
  const handleIssueSello = (id: number) =>
    save(
      `/orgs/${id}/sello/issue`,
      {},
      "POST",
      mode === "testnet"
        ? "Sello Renova emitido y confirmado en Stellar Testnet."
        : "Sello Renova emitido.",
    );
  const handleRevokeSello = (id: number) =>
    save(`/orgs/${id}/sello/revoke`, {}, "POST", "Sello Renova revocado.");
  const handlePublishCampaign = (org_id: number, draft: CampaignDraftResponse) =>
    save(
      "/campaigns",
      { org_id, ...draft },
      "POST",
      mode === "testnet"
        ? "Campaña abierta en el contrato Soroban de Stellar Testnet."
        : "Campaña publicada con presupuesto por hitos.",
    );
  const handleSubmitEvidence = (
    id: number,
    file_name: string,
    reported_amount_cop: number,
    description: string,
    file_base64?: string,
  ) =>
    save(
      `/milestones/${id}/evidence`,
      { file_name, reported_amount_cop, description, file_base64 },
      "POST",
      "Soporte registrado con huella SHA-256 y evaluado por el Auditor IA.",
    );
  const handleApproveMilestone = (id: number, foundation_notes?: string) =>
    save(
      `/milestones/${id}/approve`,
      { foundation_notes },
      "POST",
      mode === "testnet"
        ? "Hito aprobado y fondos liberados en el contrato Soroban Testnet."
        : "Hito aprobado y desembolso liberado.",
    );
  const handleRequestChanges = (id: number, foundation_notes: string) =>
    save(
      `/milestones/${id}/request-changes`,
      { foundation_notes },
      "POST",
      "Observación enviada a la organización.",
    );
  const handleDonate = (
    id: number,
    donor_alias: string,
    donor_type: string,
    amount_cop: number,
    request_id: string,
  ) =>
    save<Donation>(
      `/campaigns/${id}/donations`,
      { donor_alias, donor_type, amount_cop, request_id },
      "POST",
      "Aporte protegido en Escrow y comprobante emitido.",
    );

  return (
    <div className="min-h-screen bg-[#F7FAF6] text-[#0F1F17]">
      <Navbar
        view={view}
        session={session}
        mode={mode}
        contractId={contractId}
        apiLive={apiLive}
        onChangeView={handleNavigate}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
      />

      <main
        key={view}
        className={
          view === "home"
            ? "w-full"
            : "animate-view-enter mx-auto max-w-6xl px-4 py-8 sm:px-6"
        }
      >
        {view === "home" && (
          <HomePage
            orgs={orgs}
            campaigns={campaigns}
            contractId={contractId}
            onNavigate={handleNavigate}
            onOpenLogin={() => setLoginOpen(true)}
          />
        )}
        {view === "organization" && session?.role === "organization" && (
          <OrganizationPage
            orgs={orgs.filter((o) => o.id === session.orgId)}
            campaigns={campaigns}
            initialOrgId={session.orgId}
            onCompleteModule={handleCompleteModule}
            onRequestSello={handleRequestSello}
            onPublishCampaign={handlePublishCampaign}
            onSubmitEvidence={handleSubmitEvidence}
          />
        )}
        {view === "foundation" && session?.role === "foundation" && (
          <FoundationPage
            orgs={orgs}
            campaigns={campaigns}
            regulations={regulations}
            onIssueSello={handleIssueSello}
            onRevokeSello={handleRevokeSello}
            onApproveMilestone={handleApproveMilestone}
            onRequestChanges={handleRequestChanges}
            onAddRegulation={(doc) =>
              setRegulations((prev) => [doc, ...prev.filter((d) => d.slug !== doc.slug)])
            }
          />
        )}
        {view === "donor" && (
          <DonorPage
            mode={mode}
            contractId={contractId}
            foundation={session?.role === "foundation"}
            campaigns={campaigns}
            onDonate={handleDonate}
            onOpenLogin={() => setLoginOpen(true)}
          />
        )}
        {view === "transparency" && (
          <TransparencyPage
            orgs={orgs}
            campaigns={campaigns}
            summary={transparency}
            contractId={contractId}
          />
        )}
      </main>

      {/* Toast minimalista flotante */}
      {(saving || toast) && (
        <div
          role="status"
          className="no-print fixed bottom-5 right-5 z-50 flex max-w-md items-center gap-3 rounded-2xl border border-[#E1EAE0] bg-white/95 px-4 py-3.5 text-xs shadow-xl backdrop-blur-md"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#1E563B]" />
              <span className="font-medium text-[#0F1F17]">
                {mode === "testnet"
                  ? "Confirmando operación en Stellar Testnet…"
                  : "Procesando solicitud…"}
              </span>
            </>
          ) : toast ? (
            <>
              {toast.kind === "error" ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1E563B]" />
              )}
              <span
                className={`font-medium ${
                  toast.kind === "error" ? "text-red-800" : "text-[#0F1F17]"
                }`}
              >
                {toast.text}
              </span>
              <button
                type="button"
                aria-label="Cerrar notificación"
                onClick={() => setToast(null)}
                className="ml-1 rounded-full p-1 text-[#4C6155] hover:bg-[#EAF2E7]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : null}
        </div>
      )}

      {loginOpen && (
        <LoginModal
          open={loginOpen}
          orgs={orgs}
          onClose={() => setLoginOpen(false)}
          onLogin={handleLogin}
        />
      )}

      <footer
        className={`no-print relative z-10 py-7 ${
          view === "home"
            ? "border-t border-white/12 bg-[#05110C]/90 text-white/70 backdrop-blur-xl"
            : "mt-16 border-t border-[#E1EAE0] bg-white text-[#4C6155]"
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs sm:px-6">
          <p>
            <strong className={`font-semibold ${view === "home" ? "text-white" : "text-[#0F291E]"}`}>
              Sonrisa Verde
            </strong>{" "}
            · Plataforma RENOVA de Fundación Reciclando Sonrisas (Barranquilla, Atlántico)
          </p>
          <div className="flex items-center gap-3 font-mono text-[11px]">
            <span>Stellar Testnet · Cero PII en cadena</span>
            {contractId && (
              <a
                href={stellarExpertContractUrl(contractId)}
                target="_blank"
                rel="noreferrer"
                className={view === "home" ? "text-[#8CE0A7] hover:underline" : "text-[#1E563B] hover:underline"}
              >
                Contrato {shortHash(contractId, 4, 4)}
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
