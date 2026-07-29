# Testing and evidence

## Automated verification

Run:

```bash
npm run test
npm run lint
npm run build
```

The unit suite exercises pure policy, lifecycle, identity, and AWS session
policy behavior. The production build compiles the browser application, server
routes, and Cloudflare Worker output.

## Local API smoke test

With `npm run dev` running:

```bash
curl http://localhost:3000/api/targets

curl -X POST http://localhost:3000/api/grants \
  -H "content-type: application/json" \
  -d '{
    "targetId": "finance-exports",
    "action": "s3:GetObject",
    "durationMinutes": 5,
    "justification": "Investigating reconciliation discrepancy in INC-2048",
    "ticketRef": "INC-2048"
  }'
```

Use the returned ID:

```bash
curl -X POST http://localhost:3000/api/grants/<grant-id>/revoke
```

Expected results:

- target catalogue returns two targets and the local simulation identity;
- allowed read returns HTTP 201;
- GET ledger contains the active grant;
- revoke returns `{"status":"revoked"}`;
- an `s3:PutObject` request returns HTTP 403 with
  `write_access_requires_human_approval`.

## What “works” means here

Proven locally:

- the application compiles;
- server policy rules behave as specified;
- a durable local D1 grant can be created, listed, and revoked;
- denied operations never create a grant;
- session policies contain exact actions/resources and no wildcard.

Not proven without user-owned cloud credentials:

- Okta login and MFA claims;
- AWS STS credential vending;
- real S3/Secrets Manager authorization;
- CloudTrail attribution;
- GitHub-to-AWS deployment.

Those require the sandbox integration tests listed in
[`PRODUCTION.md`](PRODUCTION.md).
