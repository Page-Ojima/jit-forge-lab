# Architecture

## Running lab

```mermaid
flowchart LR
  User["Authenticated workspace user\nor fixed localhost identity"] --> UI["JIT Forge portal"]
  UI --> API["Server API"]
  API --> Identity["Trusted identity derivation"]
  API --> Policy["Pure policy engine"]
  Policy -->|allow| D1["D1 grant ledger"]
  Policy -->|deny| Denial["403 with reasons"]
  D1 --> Expiry["Expiry transition on ledger read"]
  API -->|owner-only conditional update| Revoke["Early revoke"]
  Session["AWS session-policy builder"] -. tested production boundary .-> API
```

The browser cannot set `requesterEmail`. The server derives ownership from the
trusted forwarded header. A fixed test identity exists only when the request
hostname is `localhost` or `127.0.0.1`.

## Request sequence

```mermaid
sequenceDiagram
  actor User
  participant UI as Portal
  participant API as Grant API
  participant ID as Identity boundary
  participant P as Policy engine
  participant DB as D1 ledger

  User->>UI: Select allowlisted target/action and justify
  UI->>API: POST request (no requester field)
  API->>ID: Derive caller from trusted request context
  ID-->>API: Canonical email
  API->>P: Evaluate target, action, duration, ticket, justification
  alt denied
    P-->>API: Structured denial reasons
    API-->>UI: 403 policy_denied
  else allowed
    P-->>API: Normalized request + risk
    API->>DB: Insert active grant owned by caller
    DB-->>API: Durable record
    API-->>UI: 201 grant
  end
```

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> Active: allowed request
  Active --> Revoked: owner requests early revoke
  Active --> Expired: expires_at <= server time
  Revoked --> [*]
  Expired --> [*]
```

Only `active` rows can transition. Early revoke includes both grant ID and
requester email in the update predicate, preventing cross-user revocation.

## Policy rules

| Rule | Behavior |
|---|---|
| Unknown target | Deny |
| Action absent from target allowlist | Deny |
| Duration other than 5, 15, or 30 minutes | Deny |
| Justification shorter than 20 or longer than 500 characters | Deny |
| `s3:PutObject` or `secretsmanager:PutSecretValue` | Deny pending a real two-person approval system |
| Restricted secret read without ticket | Deny |
| Restricted secret read longer than 15 minutes | Deny |

## Why STS session policies in production

The audited repository modifies whole S3/Secrets Manager policies for each
grant. Concurrent read-modify-write operations can overwrite each other, and a
failed ledger/schedule write can leave orphan access.

The production design instead:

1. authenticates the caller;
2. evaluates policy;
3. creates a session policy containing one action and one resource;
4. calls `AssumeRole` with a short duration, `SourceIdentity`, and session tags;
5. records the returned session metadata without persisting secret credentials;
6. lets STS enforce expiry.

This removes shared policy mutation and makes the time limit cryptographic.
Early revocation remains limited for already-issued STS credentials, so
production windows should be short and sensitive actions should require
approval.
