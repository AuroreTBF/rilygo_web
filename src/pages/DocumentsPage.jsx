import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';

export function DocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function load({ silent = false } = {}) {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/documents/pending');
      setDocuments(response.data);
    } catch (err) {
      if (!silent) setError('Impossible de charger les documents.');
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(() => load({ silent: true }), 5000);
    return () => clearInterval(interval);
  }, []);

  async function review(documentId, status) {
    let rejectionReason = null;
    if (status === 'REJECTED') {
      rejectionReason = prompt('Motif du rejet :') || '';
    }
    try {
      await apiClient.patch(`/documents/${documentId}/review`, { status, rejectionReason });
      load();
    } catch (err) {
      alert("Échec de la validation du document.");
    }
  }

  return (
    <div>
      <h1>Documents en attente</h1>

      {loading && <div className="page-loading">Chargement…</div>}
      {error && <div className="error-text">{error}</div>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Garage</th>
              <th>Type</th>
              <th>Fichier</th>
              <th>Déposé le</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc) => (
              <tr key={doc.id}>
                <td>{doc.garageName}</td>
                <td>{doc.type}</td>
                <td>
                  <a href={doc.fileUrl} target="_blank" rel="noreferrer">
                    Voir le fichier
                  </a>
                </td>
                <td>{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : '—'}</td>
                <td className="actions-cell">
                  <button onClick={() => review(doc.id, 'APPROVED')}>Approuver</button>
                  <button className="danger" onClick={() => review(doc.id, 'REJECTED')}>
                    Rejeter
                  </button>
                </td>
              </tr>
            ))}
            {documents.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-row">Aucun document en attente.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
