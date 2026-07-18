import { Fragment, useEffect, useState } from 'react';
import { apiClient } from '../api/client';

const STATUSES = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'];

const STATUS_LABELS_FR = {
  ALL: 'Tous',
  PENDING: 'En attente',
  APPROVED: 'Approuvé',
  REJECTED: 'Rejeté',
  SUSPENDED: 'Suspendu',
};

function statusLabel(status) {
  return STATUS_LABELS_FR[status] ?? status;
}

function formatDate(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function GaragesPage() {
  const [garages, setGarages] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [commissionDrafts, setCommissionDrafts] = useState({});
  const [expandedGarageId, setExpandedGarageId] = useState(null);
  const [documentsByGarage, setDocumentsByGarage] = useState({});
  const [documentsLoading, setDocumentsLoading] = useState(false);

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

  async function deactivateGarage(garageId) {
    if (!confirm('Désactiver ce garage ? Il sera supprimé définitivement dans 30 jours si non réactivé.')) return;
    try {
      await apiClient.patch(`/garages/${garageId}/deactivate`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la désactivation.');
    }
  }

  async function requestDeletion(garageId) {
    if (!confirm('Demander la suppression de ce garage ? Il sera désactivé immédiatement et supprimé définitivement dans 14 jours si non réactivé.')) return;
    try {
      await apiClient.patch(`/garages/${garageId}/request-deletion`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la demande de suppression.');
    }
  }

  async function reactivateGarage(garageId) {
    try {
      await apiClient.patch(`/garages/${garageId}/reactivate`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la réactivation.');
    }
  }

  async function toggleDocuments(garageId) {
    if (expandedGarageId === garageId) {
      setExpandedGarageId(null);
      return;
    }
    setExpandedGarageId(garageId);
    if (!documentsByGarage[garageId]) {
      setDocumentsLoading(true);
      try {
        const response = await apiClient.get(`/documents/garage/${garageId}`);
        setDocumentsByGarage((prev) => ({ ...prev, [garageId]: response.data }));
      } catch (err) {
        setDocumentsByGarage((prev) => ({ ...prev, [garageId]: [] }));
      } finally {
        setDocumentsLoading(false);
      }
    }
  }

  async function reloadDocuments(garageId) {
    try {
      const response = await apiClient.get(`/documents/garage/${garageId}`);
      setDocumentsByGarage((prev) => ({ ...prev, [garageId]: response.data }));
    } catch (err) {
      // le tableau garde son ancien contenu en cas d'échec du rechargement
    }
  }

  async function reviewDocument(garageId, documentId, status) {
    let rejectionReason = null;
    if (status === 'REJECTED') {
      rejectionReason = prompt('Motif du rejet :') || '';
    }
    try {
      await apiClient.patch(`/documents/${documentId}/review`, { status, rejectionReason });
      reloadDocuments(garageId);
    } catch (err) {
      alert("Échec de la validation du document.");
    }
  }

  async function viewDocumentFile(fileUrl) {
    try {
      const response = await apiClient.get(fileUrl, { responseType: 'blob' });
      const objectUrl = URL.createObjectURL(response.data);
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      alert("Impossible d'ouvrir le fichier.");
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
            {statusLabel(status)}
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
              <th>Compte</th>
              <th>Commission</th>
              <th>Services</th>
              <th>Documents</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {garages.map((garage) => (
              <Fragment key={garage.id}>
                <tr>
                  <td>{garage.garageName}</td>
                  <td>{garage.ville}</td>
                  <td>
                    <span className={`badge badge-${garage.status?.toLowerCase()}`}>
                      {statusLabel(garage.status)}
                    </span>
                  </td>
                  <td>
                    {garage.isActive ? (
                      <span className="badge badge-approved">Actif</span>
                    ) : (
                      <div>
                        <span className="badge badge-rejected">Désactivé</span>
                        {garage.scheduledDeletionAt && (
                          <div className="deletion-note">
                            Suppression le {formatDate(garage.scheduledDeletionAt)}
                          </div>
                        )}
                      </div>
                    )}
                  </td>
                  <td>{garage.commissionRate ?? '—'}</td>
                  <td>{garage.serviceCount}</td>
                  <td>
                    <button className="link-button" onClick={() => toggleDocuments(garage.id)}>
                      {expandedGarageId === garage.id ? 'Masquer' : `Voir (${garage.documentCount ?? 0})`}
                    </button>
                  </td>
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
                      <button onClick={() => updateStatus(garage.id, 'APPROVED')}>Réactiver le statut</button>
                    )}
                    {garage.isActive ? (
                      <>
                        <button className="secondary" onClick={() => deactivateGarage(garage.id)}>
                          Désactiver
                        </button>
                        <button className="danger" onClick={() => requestDeletion(garage.id)}>
                          Demander la suppression
                        </button>
                      </>
                    ) : (
                      <button onClick={() => reactivateGarage(garage.id)}>Réactiver le compte</button>
                    )}
                  </td>
                </tr>
                {expandedGarageId === garage.id && (
                  <tr className="documents-row">
                    <td colSpan={8}>
                      {documentsLoading && !documentsByGarage[garage.id] && (
                        <div className="page-loading">Chargement des documents…</div>
                      )}
                      {documentsByGarage[garage.id]?.length === 0 && (
                        <div className="empty-row">Aucun document envoyé par ce garage.</div>
                      )}
                      {documentsByGarage[garage.id]?.length > 0 && (
                        <table className="data-table nested-table">
                          <thead>
                            <tr>
                              <th>Type</th>
                              <th>Statut</th>
                              <th>Fichier</th>
                              <th>Déposé le</th>
                              <th>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {documentsByGarage[garage.id].map((doc) => (
                              <tr key={doc.id}>
                                <td>{doc.type}</td>
                                <td>
                                  <span className={`badge badge-${doc.status?.toLowerCase()}`}>
                                    {statusLabel(doc.status)}
                                  </span>
                                </td>
                                <td>
                                  <button className="link-button" onClick={() => viewDocumentFile(doc.fileUrl)}>
                                    Voir le fichier
                                  </button>
                                </td>
                                <td>{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '—'}</td>
                                <td className="actions-cell">
                                  {doc.status === 'PENDING' && (
                                    <>
                                      <button onClick={() => reviewDocument(garage.id, doc.id, 'APPROVED')}>
                                        Approuver
                                      </button>
                                      <button
                                        className="danger"
                                        onClick={() => reviewDocument(garage.id, doc.id, 'REJECTED')}
                                      >
                                        Rejeter
                                      </button>
                                    </>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {garages.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-row">Aucun garage pour ce filtre.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
