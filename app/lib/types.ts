export type Risk = "low" | "medium" | "high";
export type GrantStatus = "active" | "revoked" | "expired";

export type Target = {
  id: string;
  kind: "s3" | "secretsmanager";
  label: string;
  resourceArn: string;
  classification: "internal" | "confidential" | "restricted";
  actions: string[];
};

export type Grant = {
  id: string;
  requesterEmail: string;
  targetId: string;
  targetLabel: string;
  action: string;
  justification: string;
  ticketRef: string | null;
  durationMinutes: number;
  requestedAt: string;
  expiresAt: string;
  status: GrantStatus;
  risk: Risk;
  revokedAt: string | null;
  revocationReason: string | null;
};

export type GrantRequest = {
  targetId: string;
  action: string;
  justification: string;
  ticketRef?: string;
  durationMinutes: number;
};

export type PolicyDecision =
  | { allow: true; risk: Risk; normalized: GrantRequest }
  | { allow: false; risk: Risk; reasons: string[] };
