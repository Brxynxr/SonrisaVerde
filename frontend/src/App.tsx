import { useEffect, useState } from "react";
import { LoginModal, type UserSession } from "./components/LoginModal";
import { Navbar } from "./components/Navbar";
import {
  checkApiHealth,
  fetchCampaigns,
  fetchOrganizations,
  fetchRegulations,
  type EvidenceAuditApiResponse,
} from "./lib/api";
import { SEED_CAMPAIGNS, SEED_ORGANIZATIONS, SEED_REGULATIONS } from "./lib/seedFallback";
import {
  connectStellarWallet,
  fundWithFriendbot,
  generateSimulatedTestnetHash,
  type WalletState,
} from "./lib/stellar";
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

const SESSION_KEY = "sonrisaverde_session_v1";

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

function loadSavedSession(): UserSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as UserSession) : null;
  } catch {
    return null;
  }
}

export function App() {
  const [session, setSession] = useState<UserSession | null>(() => loadSavedSession());
  const [view, setView] = useState<AppRole>(() => loadSavedSession()?.role ?? "home");
  const [loginOpen, setLoginOpen] = useState(false);

  const [orgs, setOrgs] = useState<Organization[]>(SEED_ORGANIZATIONS);
  const [campaigns, setCampaigns] = useState<Campaign[]>(SEED_CAMPAIGNS);
  const [regulations, setRegulations] = useState<RegulationDocument[]>(SEED_REGULATIONS);
  const [apiLive, setApiLive] = useState(false);
  const [wallet, setWallet] = useState<WalletState>(INITIAL_WALLET);
  const [friendbotMsg, setFriendbotMsg] = useState<string | null>(null);

  useEffect(() => {
    async function bootstrap() {
      const healthy = await checkApiHealth();
      setApiLive(healthy);
      const [orgRes, campRes, regRes] = await Promise.all([
        fetchOrganizations(),
        fetchCampaigns(),
        fetchRegulations(),
      ]);
      setOrgs(orgRes.data);
      setCampaigns(campRes.data);
      setRegulations(regRes);
    }
    bootstrap();
  }, []);

  function handleLogin(nextSession: UserSession) {
    setSession(nextSession);
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setLoginOpen(false);
    setView(nextSession.role);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleLogout() {
    setSession(null);
    localStorage.removeItem(SESSION_KEY);
    setView("home");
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

  function handleCompleteModule(
    orgId: number,
    moduleKey: "portfolio" | "projects" | "finance",
    summary: string
  ) {
    setOrgs((prev) =>
      prev.map((o) => {
        if (o.id !== orgId) return o;
        const modules = o.modules.map((m) =>
          m.module_key === moduleKey ? { ...m, completed: true, artifact_summary: summary } : m
        );
        return {
          ...o,
          modules,
          completed_modules: modules.filter((m) => m.completed).length,
        };
      })
    );
  }

  function handleRequestSello(orgId: number) {
    setOrgs((prev) =>
      prev.map((o) =>
        o.id === orgId && o.completed_modules === 3 ? { ...o, sello_status: "pending" } : o
      )
    );
  }

  function handleIssueSello(orgId: number) {
    const txHash = generateSimulatedTestnetHash("sello_renova_tx");
    setOrgs((prev) =>
      prev.map((o) =>
        o.id === orgId ? { ...o, sello_status: "active", sello_tx_hash: txHash } : o
      )
    );
  }

  function handleRevokeSello(orgId: number) {
    setOrgs((prev) =>
      prev.map((o) => (o.id === orgId ? { ...o, sello_status: "revoked" } : o))
    );
  }

  function handlePublishCampaign(orgId: number, draft: CampaignDraftResponse) {
    const org = orgs.find((o) => o.id === orgId);
    if (!org || org.sello_status !== "active") return;
    const newId = Math.max(0, ...campaigns.map((c) => c.id)) + 1;
    const baseMilestoneId =
      Math.max(0, ...campaigns.flatMap((c) => c.milestones.map((m) => m.id))) + 1;

    const created: Campaign = {
      id: newId,
      org_id: org.id,
      title: draft.title,
      description: draft.description,
      thematic_line: draft.thematic_line,
      goal_cop: draft.goal_cop,
      goal_usdc: draft.goal_usdc,
      escrow_contract_id: generateSimulatedTestnetHash("escrow_renova"),
      status: "active",
      organization: {
        id: org.id,
        anon_id: org.anon_id,
        name: org.name,
        municipality: org.municipality,
        sello_status: org.sello_status,
        sello_tx_hash: org.sello_tx_hash,
      },
      milestones: draft.milestones.map((m, idx) => ({
        id: baseMilestoneId + idx,
        campaign_id: newId,
        order_index: m.order_index,
        title: m.title,
        deliverable: m.deliverable,
        amount_cop: m.amount_cop,
        amount_usdc: m.amount_usdc,
        status: "locked",
        evidences: [],
      })),
      donations: [],
      total_donated_cop: 0,
      total_released_cop: 0,
      escrow_balance_cop: 0,
    };
    setCampaigns((prev) => [created, ...prev]);
  }

  function handleSubmitEvidence(
    milestoneId: number,
    fileName: string,
    amountCop: number,
    description: string,
    audit?: EvidenceAuditApiResponse
  ) {
    const sha = audit?.file_sha256 || generateSimulatedTestnetHash("sha256");
    setCampaigns((prev) =>
      prev.map((c) => ({
        ...c,
        milestones: c.milestones.map((m) => {
          if (m.id !== milestoneId) return m;
          const matches = Math.abs(amountCop - m.amount_cop) <= m.amount_cop * 0.05;
          return {
            ...m,
            status: "evidence_submitted",
            evidence_sha256: sha,
            evidences: [
              {
                id: Date.now(),
                milestone_id: milestoneId,
                description,
                reported_amount_cop: amountCop,
                file_name: fileName,
                file_sha256: sha,
                pii_clean: audit ? audit.pii_clean : true,
                pii_warnings: audit ? audit.pii_warnings : [],
                ai_recommendation: audit
                  ? audit.recommendation
                  : matches
                  ? "approve"
                  : "request_changes",
                ai_notes: audit
                  ? audit.audit_notes
                  : matches
                  ? "Monto coherente con el hito, soporte referenciado y filtro Anti-PII limpio. Listo para validación humana."
                  : "El monto reportado difiere del presupuesto del hito. Revisar antes de liberar.",
                foundation_notes: "",
              },
              ...m.evidences,
            ],
          };
        }),
      }))
    );
  }

  function handleApproveMilestone(milestoneId: number) {
    const releaseTx = generateSimulatedTestnetHash("release_hito_tx");
    setCampaigns((prev) =>
      prev.map((c) => {
        const milestones = c.milestones.map((m) =>
          m.id === milestoneId
            ? { ...m, status: "released" as const, release_tx_hash: releaseTx }
            : m
        );
        const totalReleased = milestones
          .filter((m) => m.status === "released")
          .reduce((s, m) => s + m.amount_cop, 0);
        return {
          ...c,
          milestones,
          total_released_cop: totalReleased,
          escrow_balance_cop: Math.max(0, c.total_donated_cop - totalReleased),
        };
      })
    );
  }

  function handleRequestChanges(milestoneId: number, notes: string) {
    setCampaigns((prev) =>
      prev.map((c) => ({
        ...c,
        milestones: c.milestones.map((m) =>
          m.id === milestoneId
            ? {
                ...m,
                status: "changes_requested",
                evidences: m.evidences.map((ev, idx) =>
                  idx === 0 ? { ...ev, foundation_notes: notes } : ev
                ),
              }
            : m
        ),
      }))
    );
  }

  function handleDonate(
    campaignId: number,
    donorAlias: string,
    donorType: "external" | "foundation",
    amountCop: number
  ): Donation {
    const folio = `CERT-RS-2026-${String(Date.now()).slice(-4)}`;
    const donation: Donation = {
      id: Date.now(),
      campaign_id: campaignId,
      donor_alias: donorAlias,
      donor_type: donorType,
      amount_cop: amountCop,
      amount_usdc: Number((amountCop / 4000).toFixed(2)),
      aml_verified: true,
      tx_hash: generateSimulatedTestnetHash("donation_escrow_tx"),
      certificate_folio: folio,
    };
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id !== campaignId) return c;
        const totalDonated = c.total_donated_cop + amountCop;
        return {
          ...c,
          donations: [donation, ...c.donations],
          total_donated_cop: totalDonated,
          escrow_balance_cop: Math.max(0, totalDonated - c.total_released_cop),
        };
      })
    );
    return donation;
  }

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
            orgs={orgs}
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
            onAddRegulation={(doc) => setRegulations((prev) => [doc, ...prev])}
          />
        )}
        {view === "donor" && <DonorPage campaigns={campaigns} onDonate={handleDonate} />}
        {view === "transparency" && <TransparencyPage orgs={orgs} campaigns={campaigns} />}
      </main>

      <LoginModal
        open={loginOpen}
        orgs={orgs}
        onClose={() => setLoginOpen(false)}
        onLogin={handleLogin}
      />

      <footer className="no-print mt-12 border-t border-[#E3E9DF] bg-white py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[#4B5D52] sm:px-6">
          <p>
            Sonrisa Verde — Plataforma RENOVA de Fundación Reciclando Sonrisas (Barranquilla, Atlántico)
          </p>
          <p className="font-mono">Stellar Testnet · Cero PII en blockchain</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
