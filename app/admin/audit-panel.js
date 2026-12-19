"use client";

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-UG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function shortId(value) {
  return value ? `${value.slice(0, 10)}…${value.slice(-4)}` : "—";
}

function metadataText(metadata) {
  let text = "{}";
  try {
    text = JSON.stringify(metadata || {});
  } catch {
    text = "{}";
  }
  return text && text !== "{}" ? text : "—";
}

export default function AuditPanel({ events }) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading">
        <div><p className="admin-eyebrow">ADMIN AUDIT LOG</p><h2>Recent administrative actions</h2></div>
        <span className="readiness-count">{events.length}</span>
      </div>
      <p className="admin-table-note">Recorded admin actions include treasury transfer attempts and support case updates. Only the admin role can view this log.</p>
      {events.length ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Time</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
            <tbody>{events.map((event) => {
              const details = metadataText(event.metadata);
              return (
                <tr key={event.eventId}>
                  <td>{formatDate(event.createdAt)}</td>
                  <td><code title={event.actorUserId}>{shortId(event.actorUserId)}</code></td>
                  <td>{event.actorRole}</td>
                  <td><code>{event.action}</code></td>
                  <td>{event.targetType ? `${event.targetType}${event.targetId ? ` #${event.targetId.slice(0, 8)}` : ""}` : "—"}</td>
                  <td><code title={details}>{details.length > 90 ? `${details.slice(0, 87)}…` : details}</code></td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      ) : <div className="admin-empty">No admin actions have been recorded yet.</div>}
    </section>
  );
}
