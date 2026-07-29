import assert from "node:assert/strict";
import test from "node:test";
import { identityFromRequest } from "../app/lib/identity.ts";

test("uses the trusted forwarded identity when present", () => {
  const request = new Request("https://jit.example.test/api/grants", {
    headers: { "oai-authenticated-user-email": "Alice@Example.com " },
  });
  assert.deepEqual(identityFromRequest(request), {
    email: "alice@example.com",
    source: "workspace",
  });
});

test("permits a conspicuous fixed identity only on localhost", () => {
  assert.deepEqual(
    identityFromRequest(new Request("http://localhost:3000/api/grants")),
    {
      email: "local.operator@jitforge.test",
      source: "local-simulation",
    },
  );
});

test("rejects unauthenticated non-local requests", () => {
  assert.equal(
    identityFromRequest(new Request("https://jit.example.test/api/grants")),
    null,
  );
});
