# JIT Forge Lab

JIT Forge Lab is a runnable reference implementation for time-bounded cloud
access. It fixes the central problems found in the audited Okta-JIT-POC:

- request ownership is derived by the server, never selected in the browser;
- targets and actions are allowlisted;
- restricted reads require a ticket and a shorter window;
- self-approved writes are denied;
- lifecycle state is durable in D1;
- revocation is conditional on ownership and active status;
- the production design uses scoped STS session policies rather than racing
  read-modify-write resource-policy updates.

The hosted lab is deliberately a **simulation**. It proves the request,
decision, persistence, expiry, denial, and revoke paths without changing AWS
resources. The production integration boundary is documented in
[`docs/PRODUCTION.md`](docs/PRODUCTION.md).

## Quick start

Requirements: Node.js 22 or newer.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

Local requests use the conspicuous fixed identity
`local.operator@jitforge.test`. Non-local requests without the platform's
trusted authenticated-user header are rejected.

## Test

```bash
npm run test
npm run lint
npm run build
```

The tests cover:

- trusted identity derivation and non-local rejection;
- target/action allowlisting;
- write denial;
- ticket and duration rules for restricted secrets;
- automatic expiry boundaries;
- audit fields on expiry;
- exact AWS STS session-policy resource scoping;
- rejection of wildcard/non-allowlisted actions.

## Routes

| Route | Method | Purpose |
|---|---|---|
| `/` | GET | Access request, active grant, and ledger interface |
| `/api/targets` | GET | Authenticated target catalogue |
| `/api/grants` | GET | Current identity's ledger; expires due rows first |
| `/api/grants` | POST | Evaluate and create an allowed simulated grant |
| `/api/grants/:id/revoke` | POST | Revoke one active grant owned by the caller |

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — components and lifecycle
- [`docs/PRODUCTION.md`](docs/PRODUCTION.md) — Okta and AWS integration
- [`docs/SECURITY.md`](docs/SECURITY.md) — threat model and controls
- [`docs/TESTING.md`](docs/TESTING.md) — test evidence and limitations

## Important boundary

This code must not be represented as a live AWS access broker until the
production adapter is implemented, reviewed, and integration-tested in a
sandbox AWS account with a real Okta tenant. The UI explicitly states that
simulation mode never changes AWS.
