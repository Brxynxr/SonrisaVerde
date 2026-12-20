import { useEffect, useRef, useState } from "react";
import { LoginModal, type UserSession } from "./components/LoginModal";
import { Navbar } from "./components/Navbar";
import { getDashboard, requestJson, setAccess } from "./lib/api";
import { SEED_CAMPAIGNS, SEED_ORGANIZATIONS, SEED_REGULATIONS } from "./lib/seedFallback";
import { connectStellarWallet, fundWithFriendbot, type WalletState } from "./lib/stellar";
import type {
  AppRole,
  Campaign,
  CampaignDraftResponse,
  Donation,
  Organization,
  RegulationDocument,
} from "./lib/types";
import { DonorPage } from "./pages/DonorPage";
import { FoundationPage } from "./pages/FoundationPage";
import { HomePage } from "./pages/HomePage";
import { OrganizationPage } from "./pages/OrganizationPage";
import { TransparencyPage } from "./pages/TransparencyPage";

const INITIAL_WALLET: WalletState = {
  installed: false,
  connected: false,
  publicKey: null,
  network: null,
  isTestnet: false,
  balanceXlm: null,
  error: null,
  demoMode: false,
};

export function App() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [view, setView] = useState<AppRole>("home");
  const [loginOpen, setLoginOpen] = useState(false);

  const [orgs, setOrgs] = useState<Organization[]>(SEED_ORGANIZATIONS);
  const [campaigns, setCampaigns] = useState<Campaign[]>(SEED_CAMPAIGNS);
  const [regulations, setRegulations] = useState<RegulationDocument[]>(SEED_REGULATIONS);
  const [apiLive, setApiLive] = useState(false);
  const [wallet, setWallet] = useState<WalletState>(INITIAL_WALLET);
  const [friendbotMsg, setFriendbotMsg] = useState<string | null>(null);

  const [mode, setMode] = useState<"local" | "testnet">("local");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const version = useRef(0);

  async function refresh() {
    const id = ++version.current;
    const next = await getDashboard();
    if (id !== version.current) return;
    setMode(next.mode);
    setOrgs(next.orgs.filter((o) => !o.other_mode));
    setCampaigns(next.campaigns);
    setRegulations(next.regulations);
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
      if (nextSession.role !== "donor" && auth.role !== nextSession.role)
        throw new Error("Clave incorrecta.");
      await refresh();
    } catch (err) {
      setAccess();
      throw err;
    }
    setNotice("");
    setSession(nextSession);
    setLoginOpen(false);
    setView(nextSession.role);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLogout() {
    if (pending.current) return;
    setAccess();
    setSession(null);
    setNotice("");
    setOrgs(SEED_ORGANIZATIONS);
    setCampaigns(SEED_CAMPAIGNS);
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

  async function handleConnectWallet() {
    setFriendbotMsg(null);
    const next = await connectStellarWallet();
    setWallet(next);
  }

  function handleEnableDemoWallet() {
    setFriendbotMsg("Modo Demo Testnet activado.");
    setWallet({
      installed: false,
      connected: true,
      publicKey: "GBDEMORENOVATRUSTTESTNETWALLET00000000000000000000000001",
      network: "TESTNET",
      isTestnet: true,
      balanceXlm: "10000.00",
      error: null,
      demoMode: true,
    });
  }

  async function handleFundFriendbot() {
    if (!wallet.publicKey) return;
    const res = await fundWithFriendbot(wallet.publicKey);
    setFriendbotMsg(res.message);
  }

  // GUARDAR ANTES DE ACTUALIZAR LAS VISTAS
  async function save<T>(path: string, data = {} as object, method = "POST"): Promise<T | null> {
    if (pending.current) return null;
    if (!apiLive) {
      setNotice("Sin conexión. Inicia la API y vuelve a cargar los datos antes de guardar.");
      return null;
    }
    pending.current = true;
    setSaving(true);
    setNotice("");
    try {
      const value = await requestJson<T>("/api" + path, { method, body: JSON.stringify(data) });
      try {
        await refresh();
      } catch {
        setApiLive(false);
        setNotice("El servidor guardó el cambio. Actualiza los datos para verlo.");
      }
      return value;
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "No se pudo guardar.");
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
    );
  const handleRequestSello = (id: number) => save(`/orgs/${id}/sello/request`);
  const handleIssueSello = (id: number) => save(`/orgs/${id}/sello/issue`);
  const handleRevokeSello = (id: number) => save(`/orgs/${id}/sello/revoke`);
  const handlePublishCampaign = (org_id: number, draft: CampaignDraftResponse) =>
    save("/campaigns", { org_id, ...draft });
  const handleSubmitEvidence = (
    id: number,
    file_name: string,
    reported_amount_cop: number,
    description: string,
    file_base64?: string,
  ) => save(`/milestones/${id}/evidence`, { file_name, reported_amount_cop, description, file_base64 });
  const handleApproveMilestone = (id: number, foundation_notes?: string) =>
    save(`/milestones/${id}/approve`, { foundation_notes });
  const handleRequestChanges = (id: number, foundation_notes: string) =>
    save(`/milestones/${id}/request-changes`, { foundation_notes });
  const handleDonate = (
    id: number,
    donor_alias: string,
    donor_type: string,
    amount_cop: number,
    request_id: string,
  ) =>
    save<Donation>(`/campaigns/${id}/donations`, { donor_alias, donor_type, amount_cop, request_id });

  return (
    <div className="min-h-screen bg-[#FAFBF8] text-[#132219]">
      <Navbar
        view={view}
        session={session}
        onChangeView={handleNavigate}
        onOpenLogin={() => setLoginOpen(true)}
        onLogout={handleLogout}
        wallet={wallet}
        apiLive={apiLive}
        onConnectWallet={handleConnectWallet}
        onEnableDemoWallet={handleEnableDemoWallet}
        onFundFriendbot={handleFundFriendbot}
        friendbotMsg={friendbotMsg}
      />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#eef4eb] px-4 py-2 text-xs text-[#1b4332]">
          <span>
            {!apiLive
              ? "Sin conexión · Vista de ejemplo de solo lectura"
              : mode === "local"
                ? "Demo local · Aportes simulados guardados en PostgreSQL"
                : "Stellar Testnet · Solo XLM de prueba. USDC es una referencia visual."}
          </span>
          <button
            disabled={saving}
            className="font-semibold underline"
            onClick={() =>
              refresh()
                .then(() => setNotice(""))
                .catch(() => setApiLive(false))
            }
          >
            Actualizar datos
          </button>
        </div>
        {(notice || saving) && (
          <div
            role="status"
            className="no-print fixed bottom-6 left-1/2 z-50 w-[90%] max-w-lg -translate-x-1/2 rounded-xl bg-[#143326] p-4 text-sm text-white shadow-lg"
          >
            {saving ? "Guardando y comprobando la operación…" : notice}
            {!saving && (
              <button className="ml-4 underline" onClick={() => setNotice("")}>
                Cerrar
              </button>
            )}
          </div>
        )}
        {view === "home" && (
          <HomePage
            orgs={orgs}
            campaigns={campaigns}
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
            foundation={session?.role === "foundation"}
            campaigns={campaigns}
            onDonate={handleDonate}
          />
        )}
        {view === "transparency" && <TransparencyPage orgs={orgs} campaigns={campaigns} />}
      </main>

      {loginOpen && (
        <LoginModal
          open={loginOpen}
          orgs={orgs}
          onClose={() => setLoginOpen(false)}
          onLogin={handleLogin}
        />
      )}

      <footer className="no-print mt-12 border-t border-[#E3E9DF] bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[#4B5D52] sm:px-6">
          <p>
            Sonrisa Verde — Plataforma RENOVA de Fundación Reciclando Sonrisas (Barranquilla, Atlántico)
          </p>
          <p className="font-mono">Laboratorio RENOVA · Solo datos de prueba</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
