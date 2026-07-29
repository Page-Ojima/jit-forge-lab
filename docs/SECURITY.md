# Security model

## Assets

- verified user identity and authentication assurance;
- allowlisted cloud target catalogue;
- decision and approval records;
- short-lived AWS credentials;
- audit ledger;
- broker and vending roles.

## Trust boundaries

1. Browser input is untrusted.
2. Forwarded identity headers are trusted only when injected by the hosting
   platform or authenticated reverse proxy; strip incoming copies at the edge.
3. Policy decisions occur only on the server.
4. AWS credentials exist only in the response channel to the authenticated
   caller and are never stored.
5. CloudTrail is the authoritative record of AWS API use; the grant ledger is
   the authoritative record of intent and approval.

## Controls implemented in the lab

- server-derived requester;
- localhost-only fixed simulation identity;
- non-local unauthenticated rejection;
- prepared D1 statements;
- owner-bound conditional revoke;
- finite target/action/duration allowlists;
- denial of self-approved writes;
- short limits for restricted reads;
- no AWS SDK or cloud credentials in the hosted lab;
- pure policy/session-policy functions with automated tests;
- CI permissions limited to repository read.

## Controls required for production

- Okta Authorization Code + PKCE and current-session MFA;
- CSRF/state/nonce/session hardening;
- rate limiting and request deduplication;
- independent approvals for high-risk access;
- KMS-backed application secrets;
- private ingress or identity-aware proxy;
- WAF and abuse monitoring;
- least-privilege broker/vending roles and permission boundary;
- credential redaction;
- CloudTrail data events and alerting;
- durable reconciliation between grant ledger and session/audit events;
- tested incident revoke and break-glass paths;
- dependency, secret, SAST, IaC, image, and provenance checks.

## Known limitations of the lab

- It simulates grants; it does not vend AWS credentials.
- Expiry is reconciled when the ledger is read, not by an independent timer.
- It has no approval inbox, so writes are denied rather than pending.
- The hosted identity source is the platform's authenticated-user header, not
  Okta.
- D1 rows are mutable lifecycle records, not a cryptographically immutable
  audit log. Production should export append-only events to a separate sink.
