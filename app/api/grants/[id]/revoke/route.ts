import { ensureSchema, revokeGrant } from "../../../../../db/store";
import { identityFromRequest } from "../../../../lib/identity";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const identity = identityFromRequest(request);
  if (!identity) {
    return Response.json({ error: "authentication_required" }, { status: 401 });
  }
  const { id } = await context.params;
  await ensureSchema();
  const revoked = await revokeGrant(id, identity.email, new Date().toISOString());
  if (!revoked) {
    return Response.json(
      { error: "grant_not_active_or_not_owned" },
      { status: 409 },
    );
  }
  return Response.json({ id, status: "revoked" });
}
