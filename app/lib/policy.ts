import { getTarget } from "./targets.ts";
import type { GrantRequest, PolicyDecision, Risk } from "./types";

const READ_ACTIONS = new Set(["s3:GetObject", "s3:ListBucket"]);
const WRITE_ACTIONS = new Set([
  "s3:PutObject",
  "secretsmanager:PutSecretValue",
]);
const ALLOWED_DURATIONS = new Set([5, 15, 30]);

export function evaluateRequest(input: GrantRequest): PolicyDecision {
  const reasons: string[] = [];
  const target = getTarget(input.targetId);
  const action = input.action?.trim();
  const justification = input.justification?.trim() ?? "";
  const ticketRef = input.ticketRef?.trim() || undefined;
  const durationMinutes = Number(input.durationMinutes);
  let risk: Risk = "low";

  if (!target) reasons.push("unknown_target");
  if (!target?.actions.includes(action)) reasons.push("action_not_allowed_for_target");
  if (!ALLOWED_DURATIONS.has(durationMinutes)) reasons.push("invalid_duration");
  if (justification.length < 20) reasons.push("justification_too_short");
  if (justification.length > 500) reasons.push("justification_too_long");

  if (WRITE_ACTIONS.has(action)) {
    risk = "high";
    reasons.push("write_access_requires_human_approval");
  } else if (action === "secretsmanager:GetSecretValue") {
    risk = "medium";
    if (!ticketRef || ticketRef.length < 4) reasons.push("ticket_required");
    if (durationMinutes > 15) reasons.push("restricted_resource_max_15_minutes");
  } else if (!READ_ACTIONS.has(action)) {
    risk = "high";
  }

  if (reasons.length) return { allow: false, risk, reasons };

  return {
    allow: true,
    risk,
    normalized: {
      targetId: target!.id,
      action,
      justification,
      ticketRef,
      durationMinutes,
    },
  };
}
