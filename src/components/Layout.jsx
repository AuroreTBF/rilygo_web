import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Layout() {
  const { whoAmI, logout } = useAuth();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src="/logo.png" alt="RilyGo" />
          <span>RilyGo Admin</span>
        </div>
        <nav>
          <NavLink to="/garages" className={({ isActive }) => (isActive ? 'active' : '')}>
            Garages
          </NavLink>
          <NavLink to="/documents" className={({ isActive }) => (isActive ? 'active' : '')}>
            Documents
          </NavLink>
          <NavLink to="/categories" className={({ isActive }) => (isActive ? 'active' : '')}>
            Catégories
          </NavLink>
          <NavLink to="/admins" className={({ isActive }) => (isActive ? 'active' : '')}>
            Administrateurs
          </NavLink>
          <NavLink to="/support" className={({ isActive }) => (isActive ? 'active' : '')}>
            Support client
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-user">{whoAmI?.email}</div>
          <button onClick={logout}>Se déconnecter</button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
