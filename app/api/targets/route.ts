import { identityFromRequest } from "../../lib/identity";
import { TARGETS } from "../../lib/targets";

export async function GET(request: Request) {
  const identity = identityFromRequest(request);
  if (!identity) {
    return Response.json({ error: "authentication_required" }, { status: 401 });
  }
  return Response.json({ identity, targets: TARGETS });
}
