import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';

const STATUSES = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'];

export function GaragesPage() {
  const [garages, setGarages] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commissionDrafts, setCommissionDrafts] = useState({});

  async function load({ silent = false } = {}) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const params = statusFilter === 'ALL' ? {} : { status: statusFilter };
      const response = await apiClient.get('/garages', { params });
      setGarages(response.data);
    } catch (err) {
      if (!silent) setError("Impossible de charger les garages.");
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

  async function updateStatus(garageId, status) {
    const commissionRate = commissionDrafts[garageId];
    try {
      await apiClient.patch(`/garages/${garageId}/status`, {
        status,
        commissionRate: status === 'APPROVED' && commissionRate ? Number(commissionRate) : null,
      });
      load();
    } catch (err) {
      alert("Échec de la mise à jour du statut.");
    }
  }

  async function removeGarage(garageId) {
    if (!confirm('Supprimer définitivement ce garage ?')) return;
    try {
      await apiClient.delete(`/garages/${garageId}`);
      load();
    } catch (err) {
      alert('Échec de la suppression.');
    }
  }

  return (
    <div>
      <h1>Garages</h1>

      <div className="tabs">
        {STATUSES.map((status) => (
          <button
            key={status}
            className={statusFilter === status ? 'tab active' : 'tab'}
            onClick={() => setStatusFilter(status)}
          >
            {status}
          </button>
        ))}
      </div>

      {loading && <div className="page-loading">Chargement…</div>}
      {error && <div className="error-text">{error}</div>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Ville</th>
              <th>Statut</th>
              <th>Commission</th>
              <th>Services</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {garages.map((garage) => (
              <tr key={garage.id}>
                <td>{garage.garageName}</td>
                <td>{garage.ville}</td>
                <td>
                  <span className={`badge badge-${garage.status?.toLowerCase()}`}>
                    {garage.status}
                  </span>
                </td>
                <td>{garage.commissionRate ?? '—'}</td>
                <td>{garage.serviceCount}</td>
                <td className="actions-cell">
                  {garage.status === 'PENDING' && (
                    <>
                      <input
                        type="number"
                        placeholder="Taux %"
                        className="commission-input"
                        value={commissionDrafts[garage.id] ?? ''}
                        onChange={(e) =>
                          setCommissionDrafts((prev) => ({ ...prev, [garage.id]: e.target.value }))
                        }
                      />
                      <button onClick={() => updateStatus(garage.id, 'APPROVED')}>Approuver</button>
                      <button onClick={() => updateStatus(garage.id, 'REJECTED')}>Rejeter</button>
                    </>
                  )}
                  {garage.status === 'APPROVED' && (
                    <button onClick={() => updateStatus(garage.id, 'SUSPENDED')}>Suspendre</button>
                  )}
                  {garage.status === 'SUSPENDED' && (
                    <button onClick={() => updateStatus(garage.id, 'APPROVED')}>Réactiver</button>
                  )}
                  <button className="danger" onClick={() => removeGarage(garage.id)}>
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
            {garages.length === 0 && (
              <tr>
                <td colSpan={6} className="empty-row">Aucun garage pour ce filtre.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
