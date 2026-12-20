export type AppRole = "home" | "organization" | "foundation" | "donor" | "transparency";

export type SelloStatus = "none" | "pending" | "active" | "revoked";
export type MilestoneStatus = "locked" | "evidence_submitted" | "changes_requested" | "released";

export interface OrgMember {
  id: number;
  role_title: string;
  responsibility: string;
}

export interface RenovaModule {
  module_key: "portfolio" | "projects" | "finance";
  completed: boolean;
  artifact_summary: string;
  completed_at?: string | null;
}

export interface Organization {
  id: number;
  anon_id: string;
  name: string;
  municipality: string;
  thematic_line: string;
  ods: string[];
  story: string;
  leader_role?: string;
  beneficiaries_count: number;
  has_rut?: boolean;
  has_chamber_commerce?: boolean;
  stellar_public_key?: string | null;
  sello_status: SelloStatus;
  sello_tx_hash?: string | null;
  members: OrgMember[];
  modules: RenovaModule[];
  completed_modules: number;
  other_mode?: boolean;
}

export interface EvidenceItem {
  id: number;
  milestone_id: number;
  description: string;
  reported_amount_cop: number;
  file_name: string;
  has_file?: boolean;
  file_sha256: string;
  pii_clean: boolean;
  pii_warnings: string[];
  ai_recommendation: "approve" | "request_changes" | "review";
  ai_notes: string;
  foundation_notes: string;
  created_at?: string;
}

export interface Milestone {
  id: number;
  campaign_id: number;
  order_index: number;
  title: string;
  deliverable: string;
  amount_cop: number;
  amount_usdc: number;
  status: MilestoneStatus;
  evidence_sha256?: string | null;
  release_tx_hash?: string | null;
  evidences: EvidenceItem[];
}

export interface Donation {
  id: number;
  campaign_id: number;
  donor_alias?: string;
  donor_type?: "external" | "foundation";
  amount_cop: number;
  amount_usdc: number;
  aml_verified?: boolean;
  tx_hash: string;
  certificate_folio: string;
  created_at?: string;
}

export interface Campaign {
  id: number;
  org_id: number;
  title: string;
  description: string;
  thematic_line: string;
  goal_cop: number;
  goal_usdc: number;
  escrow_contract_id?: string | null;
  status: "draft" | "active" | "funded" | "completed";
  organization?: {
    id: number;
    anon_id: string;
    name: string;
    municipality: string;
    sello_status: SelloStatus;
    sello_tx_hash?: string | null;
  };
  milestones: Milestone[];
  donations: Donation[];
  total_donated_cop: number;
  total_released_cop: number;
  escrow_balance_cop: number;
}

export interface CampaignDraftResponse {
  title: string;
  description: string;
  thematic_line: string;
  suggested_ods: string[];
  goal_cop: number;
  goal_usdc: number;
  milestones: {
    order_index: number;
    title: string;
    deliverable: string;
    amount_cop: number;
    amount_usdc: number;
  }[];
  pii_clean: boolean;
  pii_warnings: string[];
  provider_used: "groq" | "fallback";
  requires_human_confirmation: boolean;
}

export interface RagCitation {
  slug: string;
  title: string;
  category: string;
  source_label: string;
  excerpt: string;
  score: number;
}

export interface RagQueryResponse {
  answer: string;
  citations: RagCitation[];
  provider_used: "groq" | "fallback";
  disclaimer: string;
  pii_warnings: string[];
}

export interface RegulationDocument {
  slug: string;
  title: string;
  category: string;
  source_label: string;
  content: string;
}

export interface TransparencySummary {
  total_organizations: number;
  active_sellos_renova: number;
  total_donated_cop: number;
  total_released_cop: number;
  escrow_protected_cop: number;
  milestones_audit: {
    milestone_id: number;
    milestone_title: string;
    amount_cop: number;
    amount_usdc: number;
    status: MilestoneStatus;
    evidence_sha256?: string | null;
    release_tx_hash?: string | null;
    campaign_title: string;
    anon_id: string;
    org_name: string;
    municipality: string;
  }[];
}
