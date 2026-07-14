import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function ProtectedRoute({ children }) {
  const { firebaseUser, isAdmin, loading } = useAuth();

  if (loading) {
    return <div className="page-loading">Chargement…</div>;
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="page-loading">
        Ce compte n'a pas les droits administrateur.
      </div>
    );
  }

  return children;
}
