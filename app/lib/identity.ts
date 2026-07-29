export type RequestIdentity = {
  email: string;
  source: "workspace" | "local-simulation";
};

export function identityFromRequest(request: Request): RequestIdentity | null {
  const forwarded = request.headers
    .get("oai-authenticated-user-email")
    ?.trim()
    .toLowerCase();
  if (forwarded) return { email: forwarded, source: "workspace" };

  const url = new URL(request.url);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
    return {
      email: "local.operator@jitforge.test",
      source: "local-simulation",
    };
  }
  return null;
}
