import { randomUUID } from "node:crypto";
import { ensureSchema, expireDue, insertGrant, listGrants } from "../../../db/store";
import { expiryFrom } from "../../lib/lifecycle";
import { identityFromRequest } from "../../lib/identity";
import { evaluateRequest } from "../../lib/policy";
import { getTarget } from "../../lib/targets";
import type { Grant, GrantRequest } from "../../lib/types";

export async function GET(request: Request) {
  const identity = identityFromRequest(request);
  if (!identity) {
    return Response.json({ error: "authentication_required" }, { status: 401 });
  }
  await ensureSchema();
  const now = new Date().toISOString();
  await expireDue(now);
  return Response.json({
    identity,
    grants: await listGrants(identity.email),
    serverTime: now,
  });
}

export async function POST(request: Request) {
  const identity = identityFromRequest(request);
  if (!identity) {
    return Response.json({ error: "authentication_required" }, { status: 401 });
  }

  let input: GrantRequest;
  try {
    input = (await request.json()) as GrantRequest;
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const decision = evaluateRequest(input);
  if (!decision.allow) {
    return Response.json(
      { error: "policy_denied", reasons: decision.reasons, risk: decision.risk },
      { status: 403 },
    );
  }

  const now = new Date().toISOString();
  const target = getTarget(decision.normalized.targetId)!;
  const grant: Grant = {
    id: `gr_${randomUUID().replaceAll("-", "").slice(0, 16)}`,
    requesterEmail: identity.email,
    targetId: target.id,
    targetLabel: target.label,
    action: decision.normalized.action,
    justification: decision.normalized.justification,
    ticketRef: decision.normalized.ticketRef ?? null,
    durationMinutes: decision.normalized.durationMinutes,
    requestedAt: now,
    expiresAt: expiryFrom(now, decision.normalized.durationMinutes),
    status: "active",
    risk: decision.risk,
    revokedAt: null,
    revocationReason: null,
  };

  await ensureSchema();
  await insertGrant(grant);
  return Response.json({ grant, identity }, { status: 201 });
}
