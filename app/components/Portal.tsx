"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { Grant, Target } from "../lib/types";

type Identity = { email: string; source: "workspace" | "local-simulation" };
type Notice = { tone: "good" | "bad" | "info"; text: string } | null;

const reasonLabels: Record<string, string> = {
  unknown_target: "The selected target is not registered.",
  action_not_allowed_for_target: "That action is not permitted for this target.",
  invalid_duration: "Choose an approved duration.",
  justification_too_short: "Add a justification of at least 20 characters.",
  justification_too_long: "Keep the justification under 500 characters.",
  write_access_requires_human_approval:
    "Write access is intentionally blocked in this self-approval lab.",
  ticket_required: "Restricted data requires a ticket reference.",
  restricted_resource_max_15_minutes:
    "Restricted data is limited to 15 minutes.",
};

function relativeExpiry(expiresAt: string) {
  const seconds = Math.max(
    0,
    Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000),
  );
  if (seconds < 60) return `${seconds}s`;
  return `${Math.ceil(seconds / 60)}m`;
}

export function Portal() {
  const [targets, setTargets] = useState<Target[]>([]);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [targetId, setTargetId] = useState("");
  const [action, setAction] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [justification, setJustification] = useState("");
  const [ticketRef, setTicketRef] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [, setClock] = useState(0);

  const selectedTarget = useMemo(
    () => targets.find((target) => target.id === targetId),
    [targets, targetId],
  );
  const active = grants.filter((grant) => grant.status === "active");

  async function load() {
    const [targetResponse, grantResponse] = await Promise.all([
      fetch("/api/targets", { cache: "no-store" }),
      fetch("/api/grants", { cache: "no-store" }),
    ]);
    if (!targetResponse.ok || !grantResponse.ok) {
      throw new Error("The secure workspace identity is unavailable.");
    }
    const targetPayload = (await targetResponse.json()) as {
      targets: Target[];
      identity: Identity;
    };
    const grantPayload = (await grantResponse.json()) as {
      grants: Grant[];
      identity: Identity;
    };
    setTargets(targetPayload.targets);
    setIdentity(grantPayload.identity);
    setGrants(grantPayload.grants);
    if (!targetId && targetPayload.targets[0]) {
      setTargetId(targetPayload.targets[0].id);
      setAction(targetPayload.targets[0].actions[0]);
    }
  }

  useEffect(() => {
    // Loading remote state is the effect's synchronization boundary.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
      .catch((error: Error) => setNotice({ tone: "bad", text: error.message }))
      .finally(() => setLoading(false));
    const timer = window.setInterval(() => setClock((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
    // The initial load intentionally runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function chooseTarget(id: string) {
    setTargetId(id);
    const target = targets.find((item) => item.id === id);
    setAction(target?.actions[0] ?? "");
    setNotice(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setNotice(null);
    try {
      const response = await fetch("/api/grants", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          targetId,
          action,
          durationMinutes,
          justification,
          ticketRef,
        }),
      });
      const payload = (await response.json()) as {
        grant?: Grant;
        reasons?: string[];
        error?: string;
      };
      if (!response.ok) {
        const explanation = payload.reasons
          ?.map((reason) => reasonLabels[reason] ?? reason)
          .join(" ");
        throw new Error(explanation || payload.error || "Request denied.");
      }
      setJustification("");
      setTicketRef("");
      setNotice({
        tone: "good",
        text: `Grant ${payload.grant!.id} is active and will expire automatically.`,
      });
      await load();
    } catch (error) {
      setNotice({
        tone: "bad",
        text: error instanceof Error ? error.message : "Request failed.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function revoke(id: string) {
    setNotice(null);
    const response = await fetch(`/api/grants/${id}/revoke`, { method: "POST" });
    if (!response.ok) {
      setNotice({ tone: "bad", text: "The grant could not be revoked." });
      return;
    }
    setNotice({ tone: "good", text: `Grant ${id} was revoked.` });
    await load();
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="JIT Forge Lab home">
          <span className="brand-mark" aria-hidden="true">JF</span>
          <span>
            <strong>JIT Forge</strong>
            <small>Access lab</small>
          </span>
        </a>
        <div className="identity">
          <span className="presence" aria-hidden="true" />
          <span>
            <small>{identity?.source === "local-simulation" ? "Local simulation" : "Verified workspace identity"}</small>
            <strong>{identity?.email ?? "Connecting…"}</strong>
          </span>
        </div>
      </header>

      <section className="hero" id="top">
        <div>
          <p className="eyebrow">Least privilege, measured in minutes</p>
          <h1>Request only the access the job needs.</h1>
          <p className="hero-copy">
            Every allowed request is scoped, attributed, recorded, and
            automatically expired. High-risk writes are denied in this
            self-approval reference implementation.
          </p>
        </div>
        <div className="hero-stats" aria-label="Current access summary">
          <div><span>{active.length}</span><small>active grants</small></div>
          <div><span>{targets.length}</span><small>guarded targets</small></div>
          <div><span>30m</span><small>maximum window</small></div>
        </div>
      </section>

      {notice && (
        <div className={`notice ${notice.tone}`} role="status">
          <span aria-hidden="true">{notice.tone === "good" ? "✓" : notice.tone === "bad" ? "!" : "i"}</span>
          {notice.text}
        </div>
      )}

      <section className="workspace" aria-busy={loading}>
        <form className="request-panel" onSubmit={submit}>
          <div className="section-heading">
            <div>
              <p className="step">New request</p>
              <h2>Shape the grant</h2>
            </div>
            <span className="policy-chip">Policy evaluated server-side</span>
          </div>

          <label>
            Target
            <select value={targetId} onChange={(event) => chooseTarget(event.target.value)} required>
              {targets.map((target) => (
                <option key={target.id} value={target.id}>
                  {target.label} · {target.classification}
                </option>
              ))}
            </select>
          </label>

          <div className="field-grid">
            <label>
              Action
              <select value={action} onChange={(event) => setAction(event.target.value)} required>
                {selectedTarget?.actions.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
            <label>
              Duration
              <select
                value={durationMinutes}
                onChange={(event) => setDurationMinutes(Number(event.target.value))}
              >
                <option value={5}>5 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
              </select>
            </label>
          </div>

          <label>
            Justification
            <textarea
              value={justification}
              onChange={(event) => setJustification(event.target.value)}
              placeholder="Describe the exact task and why this resource is required."
              maxLength={500}
              required
            />
            <small className={justification.trim().length > 0 && justification.trim().length < 20 ? "field-warning" : ""}>
              {justification.trim().length}/500 · minimum 20 characters
            </small>
          </label>

          <label>
            Ticket reference <span className="optional">required for restricted secrets</span>
            <input
              value={ticketRef}
              onChange={(event) => setTicketRef(event.target.value)}
              placeholder="INC-2048"
              maxLength={80}
            />
          </label>

          <button className="primary-button" disabled={submitting || loading}>
            {submitting ? "Evaluating…" : "Evaluate and request access"}
            <span aria-hidden="true">→</span>
          </button>
        </form>

        <aside className="guardrails">
          <p className="step">Decision boundary</p>
          <h2>Guardrails in force</h2>
          <ul>
            <li><span>01</span><div><strong>Identity is server-derived</strong><small>The request body cannot choose its owner.</small></div></li>
            <li><span>02</span><div><strong>Targets and actions are allowlisted</strong><small>Unknown resources never reach the grant path.</small></div></li>
            <li><span>03</span><div><strong>Restricted reads need a ticket</strong><small>Secret reads are capped at 15 minutes.</small></div></li>
            <li><span>04</span><div><strong>Writes require another human</strong><small>Self-approved write actions are denied.</small></div></li>
          </ul>
          <div className="target-detail">
            <span>{selectedTarget?.kind === "s3" ? "S3" : "Secrets Manager"}</span>
            <strong>{selectedTarget?.label ?? "Select a target"}</strong>
            <code>{selectedTarget?.resourceArn}</code>
          </div>
        </aside>
      </section>

      <section className="access-section">
        <div className="section-heading">
          <div>
            <p className="step">Live state</p>
            <h2>Active access</h2>
          </div>
          <button className="text-button" onClick={() => load()}>Refresh ledger</button>
        </div>
        {active.length === 0 ? (
          <div className="empty-state">
            <span aria-hidden="true">00:00</span>
            <div><strong>No standing access</strong><p>This is the desired default state.</p></div>
          </div>
        ) : (
          <div className="grant-grid">
            {active.map((grant) => (
              <article className="grant-card" key={grant.id}>
                <div>
                  <span className={`risk ${grant.risk}`}>{grant.risk} risk</span>
                  <code>{grant.id}</code>
                </div>
                <h3>{grant.targetLabel}</h3>
                <p>{grant.action}</p>
                <div className="expiry">
                  <span>{relativeExpiry(grant.expiresAt)}</span>
                  <small>until automatic expiry</small>
                </div>
                <button onClick={() => revoke(grant.id)}>Revoke now</button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="ledger-section">
        <div className="section-heading">
          <div>
            <p className="step">Immutable narrative</p>
            <h2>Request ledger</h2>
          </div>
          <span className="record-count">{grants.length} records</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Grant</th><th>Target</th><th>Action</th><th>Window</th><th>Status</th></tr>
            </thead>
            <tbody>
              {grants.map((grant) => (
                <tr key={grant.id}>
                  <td><code>{grant.id}</code><small>{new Date(grant.requestedAt).toLocaleString()}</small></td>
                  <td>{grant.targetLabel}<small>{grant.ticketRef || "No ticket"}</small></td>
                  <td><code>{grant.action}</code></td>
                  <td>{grant.durationMinutes}m</td>
                  <td><span className={`status ${grant.status}`}>{grant.status}</span></td>
                </tr>
              ))}
              {!grants.length && (
                <tr><td colSpan={5} className="empty-row">No requests have been recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer>
        <span>JIT Forge Lab</span>
        <p>Simulation mode never changes AWS resources. Production adapters are documented separately.</p>
      </footer>
    </main>
  );
}
