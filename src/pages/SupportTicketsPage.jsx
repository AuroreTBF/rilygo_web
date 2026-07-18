import { Fragment, useEffect, useState } from 'react';
import { apiClient } from '../api/client';

const STATUS_LABELS = {
  OPEN: 'Ouvert',
  IN_PROGRESS: 'En cours',
  RESOLVED: 'Résolu',
};

const STATUS_BADGE = {
  OPEN: 'badge-pending',
  IN_PROGRESS: 'badge-suspended',
  RESOLVED: 'badge-approved',
};

export function SupportTicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  async function load({ silent = false } = {}) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/support/tickets', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setTickets(response.data);
    } catch (err) {
      if (!silent) setError('Impossible de charger les tickets.');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(() => load({ silent: true }), 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  function toggleExpand(ticket) {
    setExpandedId((prev) => (prev === ticket.id ? null : ticket.id));
    setReplyText('');
  }

  async function sendReply(ticketId) {
    if (!replyText.trim()) {
      alert('Le message est obligatoire.');
      return;
    }
    setSending(true);
    try {
      await apiClient.post(`/support/tickets/${ticketId}/messages`, {
        content: replyText,
      });
      setReplyText('');
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? "Échec de l'envoi de la réponse.");
    } finally {
      setSending(false);
    }
  }

  async function setStatus(ticketId, status) {
    try {
      await apiClient.patch(`/support/tickets/${ticketId}/status`, { status });
      load();
    } catch (err) {
      alert('Échec de la mise à jour du statut.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Support client</h1>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Tous les statuts</option>
          <option value="OPEN">Ouvert</option>
          <option value="IN_PROGRESS">En cours</option>
          <option value="RESOLVED">Résolu</option>
        </select>
      </div>

      {loading && <div className="page-loading">Chargement…</div>}
      {error && <div className="error-text">{error}</div>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Utilisateur</th>
              <th>Sujet</th>
              <th>Dernier message</th>
              <th>Statut</th>
              <th>Reçu le</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => {
              const messages = ticket.messages ?? [];
              const lastMessage = messages[messages.length - 1];
              const isResolved = ticket.status === 'RESOLVED';
              const isExpanded = expandedId === ticket.id;

              return (
                <Fragment key={ticket.id}>
                  <tr>
                    <td>{ticket.userName || ticket.userEmail || '—'}</td>
                    <td>{ticket.subject}</td>
                    <td>{lastMessage?.content ?? '—'}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[ticket.status] ?? 'badge-pending'}`}>
                        {STATUS_LABELS[ticket.status] ?? ticket.status}
                      </span>
                    </td>
                    <td>{ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : '—'}</td>
                    <td className="actions-cell">
                      <button onClick={() => toggleExpand(ticket)}>
                        {isExpanded ? 'Masquer' : 'Voir la conversation'}
                      </button>
                    </td>
                  </tr>
                  {isExpanded && (
                    <tr className="documents-row">
                      <td colSpan={6}>
                        <div className="form-card">
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
                            {messages.map((m) => (
                              <div
                                key={m.id}
                                style={{
                                  alignSelf: m.fromAdmin ? 'flex-end' : 'flex-start',
                                  maxWidth: '70%',
                                  background: m.fromAdmin ? 'var(--primary)' : 'var(--surface-2, #f2efe8)',
                                  color: m.fromAdmin ? '#fff' : 'inherit',
                                  borderRadius: 12,
                                  padding: '8px 12px',
                                }}
                              >
                                <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 2 }}>
                                  {m.fromAdmin ? 'Admin' : ticket.userName || ticket.userEmail}
                                  {' · '}
                                  {m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}
                                </div>
                                <div>{m.content}</div>
                              </div>
                            ))}
                          </div>

                          {isResolved ? (
                            <div className="deletion-note">
                              Ce ticket est résolu — la conversation est close. Réactivez-le pour continuer à échanger.
                            </div>
                          ) : (
                            <>
                              <label>
                                Répondre
                                <textarea
                                  rows={3}
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                />
                              </label>
                              <div className="form-actions">
                                <button disabled={sending} onClick={() => sendReply(ticket.id)}>
                                  Envoyer
                                </button>
                                <button
                                  className="secondary"
                                  onClick={() => setStatus(ticket.id, 'RESOLVED')}
                                >
                                  Marquer résolu
                                </button>
                              </div>
                            </>
                          )}

                          {isResolved && (
                            <div className="form-actions" style={{ marginTop: 10 }}>
                              <button onClick={() => setStatus(ticket.id, 'IN_PROGRESS')}>
                                Rouvrir la conversation
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {tickets.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">Aucun ticket de support.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
