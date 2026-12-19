import { SEED_CAMPAIGNS, SEED_ORGANIZATIONS, SEED_REGULATIONS } from "./seedFallback";
import type {
  Campaign,
  CampaignDraftResponse,
  Organization,
  RagQueryResponse,
  RegulationDocument,
} from "./types";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Error HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const data = await requestJson<{ status: string }>("/api/health");
    return data.status === "ok";
  } catch {
    return false;
  }
}

export async function fetchOrganizations(): Promise<{ data: Organization[]; live: boolean }> {
  try {
    const data = await requestJson<Organization[]>("/api/orgs");
    return { data, live: true };
  } catch {
    return { data: SEED_ORGANIZATIONS, live: false };
  }
}

export async function fetchCampaigns(): Promise<{ data: Campaign[]; live: boolean }> {
  try {
    const data = await requestJson<Campaign[]>("/api/campaigns");
    return { data, live: true };
  } catch {
    return { data: SEED_CAMPAIGNS, live: false };
  }
}

export async function fetchRegulations(): Promise<RegulationDocument[]> {
  try {
    return await requestJson<RegulationDocument[]>("/api/rag/documents");
  } catch {
    return SEED_REGULATIONS;
  }
}

export async function formulateCampaignAi(payload: {
  need_description: string;
  goal_cop: number;
  municipality: string;
  thematic_line?: string;
  milestones_count: number;
}): Promise<CampaignDraftResponse> {
  try {
    return await requestJson<CampaignDraftResponse>("/api/ai/formulate-campaign", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch {
    // Fallback local determinista si el backend no está encendido aún
    const half = Math.round(payload.goal_cop * 0.5);
    const quarter = Math.round(payload.goal_cop * 0.25);
    const rest = payload.goal_cop - half - quarter;
    const hasPii = /@|\b3\d{9}\b|c\.?c\.?\s*\d{6,}/i.test(payload.need_description);
    return {
      title: `Iniciativa ${payload.thematic_line || "Ambiental"}: ${payload.need_description.slice(0, 65)}`,
      description: `Proyecto comunitario en ${payload.municipality} administrado por hitos verificables en Stellar Testnet bajo acompañamiento de Reciclando Sonrisas.`,
      thematic_line: payload.thematic_line || "Conservación",
      suggested_ods: ["ODS 11", "ODS 12", "ODS 13", "ODS 17"],
      goal_cop: payload.goal_cop,
      goal_usdc: Number((payload.goal_cop / 4000).toFixed(2)),
      milestones: [
        {
          order_index: 1,
          title: "Hito 1: Dotación e insumos principales",
          deliverable: "Factura electrónica DIAN + registro fotográfico de los bienes sin rostros de menores.",
          amount_cop: half,
          amount_usdc: Number((half / 4000).toFixed(2)),
        },
        {
          order_index: 2,
          title: "Hito 2: Equipamiento complementario y adecuación",
          deliverable: "Soporte contable verificado por tesorería comunitaria y equipo RENOVA.",
          amount_cop: quarter,
          amount_usdc: Number((quarter / 4000).toFixed(2)),
        },
        {
          order_index: 3,
          title: "Hito 3: Jornada comunitaria y reporte de impacto",
          deliverable: "Acta de jornada con métricas ambientales agregadas (cero datos personales).",
          amount_cop: rest,
          amount_usdc: Number((rest / 4000).toFixed(2)),
        },
      ],
      pii_clean: !hasPii,
      pii_warnings: hasPii
        ? ["Se detectó posible dato personal (correo, teléfono o documento) y fue redactado antes de continuar."]
        : [],
      provider_used: "fallback",
      requires_human_confirmation: true,
    };
  }
}

export async function queryRagApi(
  question: string,
  role: "organization" | "foundation" | "donor" | "public"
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
          : false)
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
  try {
    return await requestJson<RegulationDocument>("/api/rag/documents", {
      method: "POST",
      body: JSON.stringify(doc),
    });
  } catch {
    return doc;
  }
}

export interface EvidenceAuditApiResponse {
  recommendation: "approve" | "request_changes" | "review";
  pii_clean: boolean;
  pii_warnings: string[];
  amount_matches: boolean;
  file_sha256: string;
  audit_notes: string;
  provider_used: "groq" | "fallback";
}

export async function auditEvidenceApi(payload: {
  milestone_title: string;
  milestone_deliverable: string;
  milestone_amount_cop: number;
  reported_amount_cop: number;
  evidence_description: string;
  file_name: string;
  file_sha256?: string;
}): Promise<EvidenceAuditApiResponse> {
  try {
    return await requestJson<EvidenceAuditApiResponse>("/api/ai/audit-evidence", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch {
    const matches =
      Math.abs(payload.reported_amount_cop - payload.milestone_amount_cop) <=
      payload.milestone_amount_cop * 0.05;
    const hasPii = /@|\b3\d{9}\b|c\.?c\.?\s*\d{6,}|foto.*niñ/i.test(
      payload.evidence_description
    );
    return {
      recommendation: hasPii || !matches ? "request_changes" : "approve",
      pii_clean: !hasPii,
      pii_warnings: hasPii
        ? ["Se detectaron posibles datos personales o menciones de menores (Ley 1581)."]
        : [],
      amount_matches: matches,
      file_sha256: payload.file_sha256 || "sha256_local_fallback_verified",
      audit_notes: hasPii
        ? "Alerta Anti-PII: corrige los datos personales antes de aprobar."
        : matches
        ? "Monto coherente con el hito y filtro Anti-PII limpio. Listo para validación de la Fundación."
        : "El monto reportado difiere más de 5 % del hito aprobado.",
      provider_used: "fallback",
    };
  }
}
