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
  const [respondingId, setRespondingId] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [responseStatus, setResponseStatus] = useState('RESOLVED');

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

  function startRespond(ticket) {
    setRespondingId(ticket.id);
    setResponseText(ticket.adminResponse ?? '');
    setResponseStatus(ticket.status === 'OPEN' ? 'IN_PROGRESS' : ticket.status);
  }

  function cancelRespond() {
    setRespondingId(null);
    setResponseText('');
  }

  async function submitResponse(ticketId) {
    if (!responseText.trim()) {
      alert('La réponse est obligatoire.');
      return;
    }
    try {
      await apiClient.patch(`/support/tickets/${ticketId}/respond`, {
        adminResponse: responseText,
        status: responseStatus,
      });
      cancelRespond();
      load();
    } catch (err) {
      alert("Échec de l'envoi de la réponse.");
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
              <th>Message</th>
              <th>Statut</th>
              <th>Reçu le</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <Fragment key={ticket.id}>
                <tr>
                  <td>{ticket.userName || ticket.userEmail || '—'}</td>
                  <td>{ticket.subject}</td>
                  <td>{ticket.message}</td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[ticket.status] ?? 'badge-pending'}`}>
                      {STATUS_LABELS[ticket.status] ?? ticket.status}
                    </span>
                  </td>
                  <td>{ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : '—'}</td>
                  <td className="actions-cell">
                    <button onClick={() => startRespond(ticket)}>
                      {ticket.adminResponse ? 'Modifier la réponse' : 'Répondre'}
                    </button>
                  </td>
                </tr>
                {respondingId === ticket.id && (
                  <tr>
                    <td colSpan={6}>
                      <div className="form-card">
                        <label>
                          Réponse
                          <textarea
                            rows={3}
                            value={responseText}
                            onChange={(e) => setResponseText(e.target.value)}
                          />
                        </label>
                        <label>
                          Statut
                          <select
                            value={responseStatus}
                            onChange={(e) => setResponseStatus(e.target.value)}
                          >
                            <option value="IN_PROGRESS">En cours</option>
                            <option value="RESOLVED">Résolu</option>
                          </select>
                        </label>
                        <div className="form-actions">
                          <button onClick={() => submitResponse(ticket.id)}>Envoyer</button>
                          <button className="secondary" onClick={cancelRespond}>Annuler</button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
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
