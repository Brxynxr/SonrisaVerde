import { SEED_REGULATIONS } from "./seedFallback";
import type {
  Campaign,
  CampaignDraftResponse,
  Organization,
  RagQueryResponse,
  RegulationDocument,
  TransparencySummary,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

let access: Record<string, string> = {};
export function setAccess(key = "", orgId?: number) {
  access = key ? { "X-Renova-Key": key } : {};
  if (orgId !== undefined) access["X-Org-Id"] = String(orgId);
}

export async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API_BASE + path, {
    ...init,
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...access, ...init?.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const detail = Array.isArray(body.detail)
      ? body.detail
          .map((d: { loc: string[]; msg: string }) => d.loc.slice(1).join(".") + " · " + d.msg)
          .join(" / ")
      : body.detail;
    throw new Error(detail || "Error HTTP " + res.status);
  }
  return res.json() as Promise<T>;
}

export async function getDashboard() {
  const [health, orgs, campaigns, regulations, transparency] = await Promise.all([
    requestJson<{
      status: string;
      mode: "local" | "testnet";
      contract_id?: string | null;
    }>("/api/health"),
    requestJson<Organization[]>("/api/orgs"),
    requestJson<Campaign[]>("/api/campaigns"),
    requestJson<RegulationDocument[]>("/api/rag/documents"),
    requestJson<TransparencySummary>("/api/transparency"),
  ]);
  if (health.status !== "ok") throw new Error("PostgreSQL no está disponible.");
  return {
    orgs,
    campaigns,
    regulations,
    transparency,
    mode: health.mode,
    contractId: health.contract_id ?? null,
  };
}

export interface DemoAccessHints {
  enabled: boolean;
  foundation_key: string | null;
  org_keys: Record<string, string>;
}

export async function fetchDemoAccessApi(): Promise<DemoAccessHints> {
  try {
    return await requestJson<DemoAccessHints>("/api/demo-access");
  } catch {
    return { enabled: false, foundation_key: null, org_keys: {} };
  }
}

export async function downloadSupport(id: number, name: string) {
  const res = await fetch(API_BASE + "/api/evidences/" + id + "/file", { headers: access });
  if (!res.ok) throw new Error("No se pudo descargar el soporte.");
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function formulateCampaignAi(payload: {
  need_description: string;
  goal_cop: number;
  municipality: string;
  thematic_line?: string;
  milestones_count: number;
}): Promise<CampaignDraftResponse> {
  return requestJson<CampaignDraftResponse>("/api/ai/formulate-campaign", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function queryRagApi(
  question: string,
  role: "organization" | "foundation" | "donor" | "public",
): Promise<RagQueryResponse> {
  try {
    return await requestJson<RagQueryResponse>("/api/rag/query", {
      method: "POST",
      body: JSON.stringify({ question, role, top_k: 2 }),
    });
  } catch {
    const q = question.toLowerCase();
    const matched = SEED_REGULATIONS.filter(
      (r) =>
        (q.includes("niñ") || q.includes("foto") || q.includes("dato")
          ? r.slug === "habeas-data-menores-ley-1581"
          : false) ||
        (q.includes("dian") || q.includes("certific") ? r.slug === "dian-donaciones-esal" : false) ||
        (q.includes("factur") || q.includes("hito") || q.includes("soporte")
          ? r.slug === "soportes-contables-hitos"
          : false),
    );
    const chosen = matched.length ? matched : [SEED_REGULATIONS[1], SEED_REGULATIONS[2]];
    return {
      answer: chosen.map((c) => `• ${c.title}: ${c.content}`).join("\n"),
      citations: chosen.map((c) => ({ ...c, excerpt: c.content, score: 1 })),
      provider_used: "fallback",
      disclaimer:
        "Orientación informativa basada en los reglamentos cargados por Reciclando Sonrisas; no reemplaza concepto jurídico ni contable oficial.",
      pii_warnings: [],
    };
  }
}

export async function uploadRegulationApi(doc: RegulationDocument): Promise<RegulationDocument> {
  return requestJson<RegulationDocument>("/api/rag/documents", {
    method: "POST",
    body: JSON.stringify(doc),
  });
}

export interface HorizonVerifyResult {
  network: string;
  successful: boolean;
}

export async function verifyStellarTxApi(txHash: string): Promise<HorizonVerifyResult> {
  return requestJson<HorizonVerifyResult>(
    `/api/stellar/transactions/${encodeURIComponent(txHash.trim())}`,
  );
}
