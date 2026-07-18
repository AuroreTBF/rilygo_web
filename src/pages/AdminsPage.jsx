import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';

const emptyForm = { email: '', name: '', phone: '', permissions: '' };

export function AdminsPage() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/admins');
      setAdmins(response.data);
    } catch (err) {
      setError('Impossible de charger les administrateurs.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function create() {
    try {
      await apiClient.post('/admins', {
        email: form.email,
        name: form.name,
        phone: form.phone,
        permissions: form.permissions
          ? form.permissions.split(',').map((p) => p.trim()).filter(Boolean)
          : [],
      });
      setCreating(false);
      setForm(emptyForm);
      load();
    } catch (err) {
      alert("Échec de la création de l'administrateur.");
    }
  }

  async function deactivate(id) {
    if (!confirm('Désactiver cet administrateur ?')) return;
    try {
      await apiClient.patch(`/admins/${id}/deactivate`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la désactivation.');
    }
  }

  async function remove(id) {
    if (!confirm('Supprimer définitivement cet administrateur ?')) return;
    try {
      await apiClient.delete(`/admins/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la suppression.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Administrateurs</h1>
        <button onClick={() => setCreating(true)}>Nouvel administrateur</button>
      </div>

      {creating && (
        <div className="form-card">
          <label>
            Email
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label>
            Nom
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>
            Téléphone
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </label>
          <label>
            Permissions (séparées par des virgules)
            <input
              placeholder="MANAGE_GARAGES, MANAGE_USERS"
              value={form.permissions}
              onChange={(e) => setForm({ ...form, permissions: e.target.value })}
            />
          </label>
          <div className="form-actions">
            <button onClick={create}>Créer</button>
            <button className="secondary" onClick={() => setCreating(false)}>Annuler</button>
          </div>
        </div>
      )}

      {loading && <div className="page-loading">Chargement…</div>}
      {error && <div className="error-text">{error}</div>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Nom</th>
              <th>Email</th>
              <th>Permissions</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((admin) => (
              <tr key={admin.id}>
                <td>{admin.name || '—'}</td>
                <td>{admin.email}</td>
                <td>{(admin.permissions || []).join(', ') || '—'}</td>
                <td>
                  <span className={`badge badge-${admin.isActive ? 'approved' : 'rejected'}`}>
                    {admin.isActive ? 'Actif' : 'Inactif'}
                  </span>
                </td>
                <td className="actions-cell">
                  <button onClick={() => deactivate(admin.id)}>Désactiver</button>
                  <button className="danger" onClick={() => remove(admin.id)}>Supprimer</button>
                </td>
              </tr>
            ))}
            {admins.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-row">Aucun administrateur.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
