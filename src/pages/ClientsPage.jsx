import { useEffect, useMemo, useState } from 'react';
import { apiClient } from '../api/client';

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/clients');
      setClients(response.data);
    } catch (err) {
      setError('Impossible de charger les clients.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function deactivate(client) {
    if (!confirm(`Désactiver le compte de ${client.name || client.email} ? Il sera supprimé définitivement dans 30 jours si non réactivé.`)) return;
    try {
      await apiClient.patch(`/clients/${client.id}/deactivate`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la désactivation.');
    }
  }

  async function requestDeletion(client) {
    if (!confirm(`Demander la suppression du compte de ${client.name || client.email} ? Il sera désactivé immédiatement et supprimé définitivement dans 14 jours si non réactivé.`)) return;
    try {
      await apiClient.patch(`/clients/${client.id}/request-deletion`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la demande de suppression.');
    }
  }

  async function reactivate(client) {
    try {
      await apiClient.patch(`/clients/${client.id}/reactivate`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la réactivation.');
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [c.name, c.email, c.phone].some((field) => field?.toLowerCase().includes(q))
    );
  }, [clients, search]);

  return (
    <div>
      <div className="page-header">
        <h1>Clients</h1>
        <span className="result-count">{filtered.length} / {clients.length}</span>
      </div>

      <input
        className="search-input"
        type="search"
        placeholder="Rechercher par nom, email ou téléphone…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading && <div className="page-loading">Chargement…</div>}
      {error && <div className="error-text">{error}</div>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Email</th>
              <th>Téléphone</th>
              <th>Véhicules</th>
              <th>Compte</th>
              <th>Inscrit le</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((client) => (
              <tr key={client.id}>
                <td>{client.name || '—'}</td>
                <td>{client.email}</td>
                <td>{client.phone || '—'}</td>
                <td>{client.vehicleCount}</td>
                <td>
                  {client.isActive ? (
                    <span className="badge badge-approved">Actif</span>
                  ) : (
                    <div>
                      <span className="badge badge-rejected">Désactivé</span>
                      {client.scheduledDeletionAt && (
                        <div className="deletion-note">
                          Suppression le {formatDate(client.scheduledDeletionAt)}
                        </div>
                      )}
                    </div>
                  )}
                </td>
                <td>{formatDate(client.createdAt)}</td>
                <td className="actions-cell">
                  {client.isActive ? (
                    <>
                      <button className="secondary" onClick={() => deactivate(client)}>Désactiver</button>
                      <button className="danger" onClick={() => requestDeletion(client)}>Demander la suppression</button>
                    </>
                  ) : (
                    <button onClick={() => reactivate(client)}>Réactiver</button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="empty-row">
                  {clients.length === 0 ? 'Aucun client.' : 'Aucun résultat pour cette recherche.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
