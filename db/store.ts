import { env } from "cloudflare:workers";
import type { Grant } from "../app/lib/types";

const CREATE_GRANTS = `
CREATE TABLE IF NOT EXISTS grants (
  id TEXT PRIMARY KEY,
  requester_email TEXT NOT NULL,
  target_id TEXT NOT NULL,
  target_label TEXT NOT NULL,
  action TEXT NOT NULL,
  justification TEXT NOT NULL,
  ticket_ref TEXT,
  duration_minutes INTEGER NOT NULL,
  requested_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active', 'revoked', 'expired')),
  risk TEXT NOT NULL CHECK(risk IN ('low', 'medium', 'high')),
  revoked_at TEXT,
  revocation_reason TEXT
)`;

const CREATE_INDEX =
  "CREATE INDEX IF NOT EXISTS grants_requester_requested_idx ON grants(requester_email, requested_at DESC)";

type GrantRow = {
  id: string;
  requester_email: string;
  target_id: string;
  target_label: string;
  action: string;
  justification: string;
  ticket_ref: string | null;
  duration_minutes: number;
  requested_at: string;
  expires_at: string;
  status: Grant["status"];
  risk: Grant["risk"];
  revoked_at: string | null;
  revocation_reason: string | null;
};

function db() {
  if (!env.DB) throw new Error("D1 binding DB is unavailable");
  return env.DB;
}

export async function ensureSchema() {
  const database = db();
  await database.batch([
    database.prepare(CREATE_GRANTS),
    database.prepare(CREATE_INDEX),
  ]);
}

function fromRow(row: GrantRow): Grant {
  return {
    id: row.id,
    requesterEmail: row.requester_email,
    targetId: row.target_id,
    targetLabel: row.target_label,
    action: row.action,
    justification: row.justification,
    ticketRef: row.ticket_ref,
    durationMinutes: row.duration_minutes,
    requestedAt: row.requested_at,
    expiresAt: row.expires_at,
    status: row.status,
    risk: row.risk,
    revokedAt: row.revoked_at,
    revocationReason: row.revocation_reason,
  };
}

export async function expireDue(now: string) {
  await db()
    .prepare(
      `UPDATE grants
       SET status = 'expired', revoked_at = ?, revocation_reason = 'expired'
       WHERE status = 'active' AND expires_at <= ?`,
    )
    .bind(now, now)
    .run();
}

export async function listGrants(email: string): Promise<Grant[]> {
  const result = await db()
    .prepare(
      `SELECT * FROM grants
       WHERE requester_email = ?
       ORDER BY requested_at DESC
       LIMIT 50`,
    )
    .bind(email)
    .all<GrantRow>();
  return result.results.map(fromRow);
}

export async function insertGrant(grant: Grant) {
  await db()
    .prepare(
      `INSERT INTO grants (
        id, requester_email, target_id, target_label, action, justification,
        ticket_ref, duration_minutes, requested_at, expires_at, status, risk,
        revoked_at, revocation_reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      grant.id,
      grant.requesterEmail,
      grant.targetId,
      grant.targetLabel,
      grant.action,
      grant.justification,
      grant.ticketRef,
      grant.durationMinutes,
      grant.requestedAt,
      grant.expiresAt,
      grant.status,
      grant.risk,
      grant.revokedAt,
      grant.revocationReason,
    )
    .run();
}

export async function revokeGrant(id: string, email: string, now: string) {
  const result = await db()
    .prepare(
      `UPDATE grants
       SET status = 'revoked', revoked_at = ?, revocation_reason = 'user_requested'
       WHERE id = ? AND requester_email = ? AND status = 'active'`,
    )
    .bind(now, id, email)
    .run();
  return Number(result.meta.changes ?? 0) === 1;
}
