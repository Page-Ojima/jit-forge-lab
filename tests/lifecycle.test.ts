import assert from "node:assert/strict";
import test from "node:test";
import {
  effectiveStatus,
  expiryFrom,
  withEffectiveStatus,
} from "../app/lib/lifecycle.ts";
import type { Grant } from "../app/lib/types.ts";

test("computes a deterministic expiry", () => {
  assert.equal(
    expiryFrom("2026-07-29T10:00:00.000Z", 15),
    "2026-07-29T10:15:00.000Z",
  );
});

test("active grants expire at the boundary", () => {
  assert.equal(
    effectiveStatus(
      "active",
      "2026-07-29T10:15:00.000Z",
      new Date("2026-07-29T10:15:00.000Z"),
    ),
    "expired",
  );
});

test("revoked grants remain revoked after their original expiry", () => {
  assert.equal(
    effectiveStatus(
      "revoked",
      "2026-07-29T10:15:00.000Z",
      new Date("2026-07-29T11:00:00.000Z"),
    ),
    "revoked",
  );
});

test("expiry writes an auditable reason and timestamp", () => {
  const grant: Grant = {
    id: "gr_test",
    requesterEmail: "alice@example.com",
    targetId: "finance-exports",
    targetLabel: "Finance exports",
    action: "s3:GetObject",
    justification: "Investigating reconciliation discrepancy in INC-2048",
    ticketRef: "INC-2048",
    durationMinutes: 15,
    requestedAt: "2026-07-29T10:00:00.000Z",
    expiresAt: "2026-07-29T10:15:00.000Z",
    status: "active",
    risk: "low",
    revokedAt: null,
    revocationReason: null,
  };
  const result = withEffectiveStatus(
    grant,
    new Date("2026-07-29T10:15:01.000Z"),
  );
  assert.equal(result.status, "expired");
  assert.equal(result.revocationReason, "expired");
  assert.equal(result.revokedAt, "2026-07-29T10:15:01.000Z");
});
