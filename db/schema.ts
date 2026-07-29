import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const grants = sqliteTable(
  "grants",
  {
    id: text("id").primaryKey(),
    requesterEmail: text("requester_email").notNull(),
    targetId: text("target_id").notNull(),
    targetLabel: text("target_label").notNull(),
    action: text("action").notNull(),
    justification: text("justification").notNull(),
    ticketRef: text("ticket_ref"),
    durationMinutes: integer("duration_minutes").notNull(),
    requestedAt: text("requested_at").notNull(),
    expiresAt: text("expires_at").notNull(),
    status: text("status").notNull(),
    risk: text("risk").notNull(),
    revokedAt: text("revoked_at"),
    revocationReason: text("revocation_reason"),
  },
  (table) => [
    index("grants_requester_requested_idx").on(
      table.requesterEmail,
      table.requestedAt,
    ),
  ],
);
