import { useEffect, useMemo, useState } from 'react';
import { apiClient } from '../api/client';

const STATUS_LABELS = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  ARRIVED: 'Arrivée',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
  REFUSED: 'Refusée',
  AWAITING_CLIENT_CONFIRMATION: 'Attente client',
};

function formatMad(amount) {
  const n = Number(amount ?? 0);
  return `${n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} MAD`;
}

function formatDayLabel(isoDate) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
}

export function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await apiClient.get('/admin/dashboard');
        if (!cancelled) setStats(response.data);
      } catch (err) {
        if (!cancelled) setError('Impossible de charger les statistiques.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const trendMax = useMemo(() => {
    if (!stats?.reservationsTrend?.length) return 1;
    return Math.max(1, ...stats.reservationsTrend.map((p) => p.count));
  }, [stats]);

  const statusTotal = useMemo(() => {
    if (!stats?.reservationsByStatus) return 0;
    return Object.values(stats.reservationsByStatus).reduce((sum, v) => sum + v, 0);
  }, [stats]);

  if (loading) return <div className="page-loading">Chargement…</div>;
  if (error) return <div className="error-text">{error}</div>;
  if (!stats) return null;

  return (
    <div>
      <div className="page-header">
        <h1>Tableau de bord</h1>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Clients</span>
          <span className="stat-value">{stats.totalClients}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Garages</span>
          <span className="stat-value">{stats.totalGarages}</span>
          {stats.pendingGarages > 0 && (
            <span className="badge badge-pending stat-sub">{stats.pendingGarages} en attente</span>
          )}
        </div>
        <div className="stat-card">
          <span className="stat-label">Employés</span>
          <span className="stat-value">{stats.totalEmployees}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Réservations aujourd'hui</span>
          <span className="stat-value">{stats.reservationsToday}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Réservations (7 jours)</span>
          <span className="stat-value">{stats.reservationsThisWeek}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Réservations (ce mois)</span>
          <span className="stat-value">{stats.reservationsThisMonth}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Revenu total</span>
          <span className="stat-value">{formatMad(stats.revenueTotal)}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Revenu (ce mois)</span>
          <span className="stat-value">{formatMad(stats.revenueThisMonth)}</span>
        </div>
      </div>

      <div className="dash-grid">
        <div className="panel">
          <h2>Réservations — 14 derniers jours</h2>
          <div className="trend-chart">
            {stats.reservationsTrend.map((point) => (
              <div className="trend-col" key={point.date}>
                <div className="trend-bar-track">
                  <div
                    className="trend-bar"
                    style={{ height: `${(point.count / trendMax) * 100}%` }}
                    title={`${point.count} réservation(s)`}
                  />
                </div>
                <span className="trend-label">{formatDayLabel(point.date)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h2>Réservations par statut</h2>
          <div className="status-breakdown">
            {Object.entries(stats.reservationsByStatus)
              .filter(([, count]) => count > 0)
              .sort(([, a], [, b]) => b - a)
              .map(([status, count]) => (
                <div className="status-row" key={status}>
                  <span className="status-row-label">{STATUS_LABELS[status] ?? status}</span>
                  <div className="status-row-track">
                    <div
                      className="status-row-fill"
                      style={{ width: `${statusTotal ? (count / statusTotal) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="status-row-count">{count}</span>
                </div>
              ))}
            {statusTotal === 0 && <div className="empty-row">Aucune réservation.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
