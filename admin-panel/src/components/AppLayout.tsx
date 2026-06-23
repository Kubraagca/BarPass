import { NavLink, Outlet } from 'react-router-dom';

import { useAuth } from '../providers/AuthProvider';

const navItems = [
  { to: '/dashboard', label: 'Panel', roles: ['SUPER_ADMIN', 'COMPANY_ADMIN', 'EMPLOYEE'] },
  { to: '/my-company-secrets', label: 'Şirket Şifrelerim', roles: ['EMPLOYEE'] },
  { to: '/private-vault', label: 'Private Vault', roles: ['EMPLOYEE'] },
  { to: '/companies', label: 'Şirketler', roles: ['SUPER_ADMIN'] },
  { to: '/company-applications', label: 'Şirket Başvuruları', roles: ['SUPER_ADMIN'] },
  { to: '/pending-users', label: 'Onay Bekleyenler', roles: ['COMPANY_ADMIN'] },
  { to: '/users', label: 'Kullanıcılar', roles: ['COMPANY_ADMIN'] },
  { to: '/users/new', label: 'Kullanıcı Ekle', roles: ['COMPANY_ADMIN'] },
  { to: '/company-secrets', label: 'Şirket Şifreleri', roles: ['COMPANY_ADMIN'] },
  { to: '/access-logs', label: 'Erişim Kayıtları', roles: ['SUPER_ADMIN', 'COMPANY_ADMIN'] }
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const visibleNavItems = navItems.filter((item) => !item.roles || item.roles.includes(user?.role ?? ''));

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand-card">
            <div className="brand-mark">V</div>
            <div>
              <h1>BarPass</h1>
              <p className="muted">Yönetim Paneli</p>
            </div>
          </div>

          <div className="user-chip">
            <span className="eyebrow">Aktif Oturum</span>
            <strong>{user?.fullName ?? 'Kullanıcı'}</strong>
            <span className="muted">{user?.email}</span>
          </div>
        </div>

        <nav className="nav">
          {visibleNavItems.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button className="secondary-button logout-button" onClick={logout}>
          Çıkış Yap
        </button>
      </aside>

      <main className="content">
        <div className="content-shell">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
