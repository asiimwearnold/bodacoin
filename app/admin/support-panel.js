"use client";

import { useState } from "react";
import constants from "../../lib/constants.json";

const STATUS_LABELS = { OPEN: "Open", IN_PROGRESS: "In progress", RESOLVED: "Resolved" };

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-UG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function shortId(value) {
  return value ? `${value.slice(0, 10)}…${value.slice(-4)}` : "—";
}

export default function SupportPanel({ cases, role, onRefresh }) {
  const [filter, setFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState("");
  const [status, setStatus] = useState("OPEN");
  const [priority, setPriority] = useState("normal");
  const [assignedTo, setAssignedTo] = useState("");
  const [resolution, setResolution] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);

  const canManage = role === "admin" || role === "support";
  const visibleCases = filter === "ALL" ? cases : cases.filter((item) => item.status === filter);
  const selectedCase = cases.find((item) => item.caseId === selectedId) || null;

  function selectCase(item) {
    setSelectedId(item.caseId);
    setStatus(item.status);
    setPriority(item.priority);
    setAssignedTo(item.assignedTo || "");
    setResolution(item.resolution || "");
    setMessage("");
    setMessageError(false);
  }

  async function saveCase(event) {
    event.preventDefault();
    if (!selectedCase) return;
    setBusy(true);
    setMessageError(false);
    try {
      const response = await fetch(`/api/admin/support-cases/${encodeURIComponent(selectedCase.caseId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, priority, resolution, assignedTo }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Could not update the support case.");
      setMessage(`Case #${body.caseId.slice(0, 8)} updated to ${(STATUS_LABELS[body.status] || body.status).toLowerCase()}.`);
      setSelectedId("");
      if (onRefresh) await onRefresh();
    } catch (error) {
      setMessageError(true);
      setMessage(error?.message || "Could not update the support case.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div><p className="admin-eyebrow">SUPPORT QUEUE</p><h2>{cases.length} support {cases.length === 1 ? "case" : "cases"}</h2></div>
        <select className="admin-search" aria-label="Filter support cases by status" onChange={(event) => setFilter(event.target.value)} value={filter}>
          <option value="ALL">All statuses</option>
          {constants.SUPPORT_STATUSES.map((entry) => <option key={entry} value={entry}>{STATUS_LABELS[entry]}</option>)}
        </select>
      </div>
      <p className="admin-table-note">Signed-in users can open cases from Account settings. {canManage ? "Support and admin roles can update status, priority, assignment, and resolution." : "Your viewer role can read cases but cannot edit them."}</p>
      {visibleCases.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Created</th><th>Account</th><th>Subject</th><th>Category</th><th>Status</th><th>Priority</th><th>Assigned</th><th /></tr></thead>
            <tbody>{visibleCases.map((item) => (
              <tr key={item.caseId}>
                <td>{formatDate(item.createdAt)}</td>
                <td><code title={item.userId}>{shortId(item.userId)}</code></td>
                <td>{item.subject}</td>
                <td>{item.category}</td>
                <td><span className={`admin-status ${item.status === "RESOLVED" ? "complete" : "waiting"}`}>{STATUS_LABELS[item.status] || item.status}</span></td>
                <td>{item.priority}</td>
                <td>{item.assignedTo ? shortId(item.assignedTo) : "—"}</td>
                <td>{canManage && <button className="admin-link-button" type="button" onClick={() => selectCase(item)}>{selectedId === item.caseId ? "Editing" : "Manage"}</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="admin-empty">No support cases match this filter.</div>}
      {selectedCase && canManage && (
        <form className="support-admin-form" onSubmit={saveCase}>
          <div className="support-wide">
            <p className="admin-table-note">Case #{selectedCase.caseId.slice(0, 8)} from <code>{shortId(selectedCase.userId)}</code>: {selectedCase.subject}</p>
            <p className="support-case-message">{selectedCase.message}</p>
          </div>
          <div><label htmlFor="support-status">Status</label><select id="support-status" onChange={(event) => setStatus(event.target.value)} value={status}>{constants.SUPPORT_STATUSES.map((entry) => <option key={entry} value={entry}>{STATUS_LABELS[entry]}</option>)}</select></div>
          <div><label htmlFor="support-priority">Priority</label><select id="support-priority" onChange={(event) => setPriority(event.target.value)} value={priority}>{constants.SUPPORT_PRIORITIES.map((entry) => <option key={entry} value={entry}>{entry}</option>)}</select></div>
          <div><label htmlFor="support-assigned">Assigned to</label><input id="support-assigned" onChange={(event) => setAssignedTo(event.target.value)} placeholder="Support owner or Privy ID" type="text" value={assignedTo} /></div>
          <div className="support-wide"><label htmlFor="support-resolution">Resolution</label><textarea id="support-resolution" onChange={(event) => setResolution(event.target.value)} placeholder="Resolution notes" rows={3} value={resolution} /></div>
          <div className="support-wide support-actions">
            <button className="button button-primary" disabled={busy} type="submit">{busy ? "Saving…" : "Save case"}</button>
            <button className="admin-button-secondary" disabled={busy} onClick={() => setSelectedId("")} type="button">Cancel</button>
          </div>
        </form>
      )}
      {message && <p className="admin-table-note" data-kind={messageError ? "error" : ""} role="status">{message}</p>}
    </section>
  );
}
