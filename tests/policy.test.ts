import assert from "node:assert/strict";
import test from "node:test";
import { evaluateRequest } from "../app/lib/policy.ts";

test("allows a scoped S3 read with a strong justification", () => {
  const result = evaluateRequest({
    targetId: "finance-exports",
    action: "s3:GetObject",
    durationMinutes: 15,
    justification: "Investigating reconciliation discrepancy in INC-2048",
  });
  assert.equal(result.allow, true);
  assert.equal(result.risk, "low");
});

test("denies unknown targets and actions", () => {
  const result = evaluateRequest({
    targetId: "unregistered-bucket",
    action: "s3:DeleteBucket",
    durationMinutes: 15,
    justification: "This should never reach a cloud mutation adapter",
  });
  assert.equal(result.allow, false);
  if (!result.allow) {
    assert.ok(result.reasons.includes("unknown_target"));
    assert.ok(result.reasons.includes("action_not_allowed_for_target"));
  }
});

test("denies self-approved write access", () => {
  const result = evaluateRequest({
    targetId: "finance-exports",
    action: "s3:PutObject",
    durationMinutes: 5,
    justification: "Uploading corrected finance export for incident INC-2048",
    ticketRef: "INC-2048",
  });
  assert.equal(result.allow, false);
  if (!result.allow) {
    assert.ok(result.reasons.includes("write_access_requires_human_approval"));
  }
});

test("restricted reads require a ticket and short window", () => {
  const result = evaluateRequest({
    targetId: "payments-api-key",
    action: "secretsmanager:GetSecretValue",
    durationMinutes: 30,
    justification: "Diagnosing payment authorization failures in production",
  });
  assert.equal(result.allow, false);
  if (!result.allow) {
    assert.deepEqual(
      result.reasons.sort(),
      ["restricted_resource_max_15_minutes", "ticket_required"].sort(),
    );
  }
});

test("allows a ticketed restricted read for fifteen minutes", () => {
  const result = evaluateRequest({
    targetId: "payments-api-key",
    action: "secretsmanager:GetSecretValue",
    durationMinutes: 15,
    justification: "Diagnosing payment authorization failures in production",
    ticketRef: "INC-2048",
  });
  assert.equal(result.allow, true);
  assert.equal(result.risk, "medium");
});
