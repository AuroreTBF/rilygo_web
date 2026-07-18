import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';

const emptyForm = { nameFr: '', nameAr: '', nameEn: '', iconUrl: '', sortOrder: 0, isActive: true };

export function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/categories/all');
      setCategories(response.data);
    } catch (err) {
      setError('Impossible de charger les catégories.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function startEdit(category) {
    setEditingId(category.id);
    setForm({
      nameFr: category.nameFr,
      nameAr: category.nameAr,
      nameEn: category.nameEn,
      iconUrl: category.iconUrl ?? '',
      sortOrder: category.sortOrder ?? 0,
      isActive: category.isActive,
    });
  }

  function startCreate() {
    setEditingId('new');
    setForm(emptyForm);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function save() {
    try {
      if (editingId === 'new') {
        await apiClient.post('/categories', form);
      } else {
        await apiClient.put(`/categories/${editingId}`, form);
      }
      cancelEdit();
      load();
    } catch (err) {
      alert("Échec de l'enregistrement de la catégorie.");
    }
  }

  async function remove(id) {
    if (!confirm('Supprimer cette catégorie ?')) return;
    try {
      await apiClient.delete(`/categories/${id}`);
      load();
    } catch (err) {
      alert(err.response?.data?.message ?? 'Échec de la suppression.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Catégories</h1>
        <button onClick={startCreate}>Nouvelle catégorie</button>
      </div>

      {editingId && (
        <div className="form-card">
          <label>
            Nom (FR)
            <input value={form.nameFr} onChange={(e) => setForm({ ...form, nameFr: e.target.value })} />
          </label>
          <label>
            Nom (AR)
            <input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          </label>
          <label>
            Nom (EN)
            <input value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          </label>
          <label>
            Icône (URL)
            <input value={form.iconUrl} onChange={(e) => setForm({ ...form, iconUrl: e.target.value })} />
          </label>
          <label>
            Ordre d'affichage
            <input
              type="number"
              value={form.sortOrder}
              onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
            />
          </label>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active
          </label>
          <div className="form-actions">
            <button onClick={save}>Enregistrer</button>
            <button className="secondary" onClick={cancelEdit}>Annuler</button>
          </div>
        </div>
      )}

      {loading && <div className="page-loading">Chargement…</div>}
      {error && <div className="error-text">{error}</div>}

      {!loading && !error && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Nom (FR)</th>
              <th>Ordre</th>
              <th>Services</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category.id}>
                <td>{category.nameFr}</td>
                <td>{category.sortOrder}</td>
                <td>{category.serviceCount}</td>
                <td>
                  <span className={`badge badge-${category.isActive ? 'approved' : 'rejected'}`}>
                    {category.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="actions-cell">
                  <button onClick={() => startEdit(category)}>Modifier</button>
                  <button className="danger" onClick={() => remove(category.id)}>Supprimer</button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-row">Aucune catégorie.</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
