import type { Grant, GrantStatus } from "./types";

export function expiryFrom(requestedAt: string, durationMinutes: number) {
  return new Date(
    new Date(requestedAt).getTime() + durationMinutes * 60_000,
  ).toISOString();
}

export function effectiveStatus(
  status: GrantStatus,
  expiresAt: string,
  now = new Date(),
): GrantStatus {
  if (status === "active" && new Date(expiresAt).getTime() <= now.getTime()) {
    return "expired";
  }
  return status;
}

export function withEffectiveStatus(grant: Grant, now = new Date()): Grant {
  const status = effectiveStatus(grant.status, grant.expiresAt, now);
  if (status !== "expired" || grant.status === "expired") return grant;
  return {
    ...grant,
    status,
    revokedAt: now.toISOString(),
    revocationReason: "expired",
  };
}
