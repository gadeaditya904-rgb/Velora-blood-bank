import { useEffect, useId, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  RotateCcw,
  Search,
  ShieldAlert,
  Stethoscope,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useVelora } from '../context/VeloraContext';
import ToastContainer from './ToastContainer';

const SIDEBAR_GROUPS = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/', label: 'Public Home', icon: Home, end: true },
    ],
  },
  {
    title: 'Blood Operations',
    items: [
      { to: '/donors', label: 'Donors & Slots', icon: HeartHandshake },
      { to: '/inventory', label: 'Banks & Stock', icon: Droplets },
      { to: '/donations', label: 'Donations & Labs', icon: FlaskConical },
      { to: '/hospitals', label: 'Hospitals', icon: Building2 },
      { to: '/requests', label: 'Requests & Ledger', icon: ClipboardList },
    ],
  },
  {
    title: 'Clinical & System',
    items: [
      { to: '/team', label: 'Doctors & Staff', icon: Stethoscope },
      { to: '/api-config', label: 'API & Schema', icon: Database },
    ],
  },
];

const PAGE_LABELS = {
  '/': 'Network Overview',
  '/login': 'Sign In',
  '/dashboard': 'Operations Dashboard',
  '/donors': 'Donors & Appointments',
  '/inventory': 'Blood Banks & Stock',
  '/donations': 'Donations & Lab Screening',
  '/hospitals': 'Hospitals & Recipients',
  '/requests': 'Requests & Ledger',
  '/team': 'Doctors & Staff',
  '/api-config': 'API & Schema Configuration',
};

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [quickNavOpen, setQuickNavOpen] = useState(false);
  const [quickNavQuery, setQuickNavQuery] = useState('');
  const sidebarId = useId();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const {
    isAuthenticated,
    user,
    logout,
    useMock,
    toggleMockMode,
    resetDemoData,
    authAlert,
    dismissAuthAlert,
  } = useVelora();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onGlobalKeyDown(event) {
      const target = event.target;
      const isTyping = target instanceof HTMLElement && (
        target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      );
      if (isAuthenticated && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setQuickNavOpen(true);
      } else if (isAuthenticated && event.key === '/' && !isTyping) {
        event.preventDefault();
        setQuickNavOpen(true);
      } else if (event.key === 'Escape') {
        setQuickNavOpen(false);
      }
    }
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!quickNavOpen) setQuickNavQuery('');
  }, [quickNavOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  async function handleLogout() {
    setMobileOpen(false);
    await logout();
    navigate('/', { replace: true });
  }

  const currentPageLabel = PAGE_LABELS[pathname] || 'Velora Portal';
  const quickNavItems = SIDEBAR_GROUPS.flatMap((group) =>
    group.items.map((item) => ({ ...item, group: group.title }))
  ).filter((item) =>
    `${item.label} ${item.group}`.toLowerCase().includes(quickNavQuery.trim().toLowerCase())
  );

  // Public clean layout when not signed in (Landing Page & Login Page)
  if (!isAuthenticated) {
    return (
      <div className="app-shell">
        <a href="#main-content" className="skip-link visually-hidden">
          Skip to main content
        </a>

        <header className="topbar">
          <div className="topbar-inner">
            <NavLink to="/" className="brand-link">
              <span className="brand-mark" aria-hidden="true">
                <Droplets size={20} />
              </span>
              <span>
                Velora
                <span className="brand-sub">Blood Network</span>
              </span>
            </NavLink>

            <div className="topbar-actions">
              <nav className="public-nav" aria-label="Primary">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <Home size={15} aria-hidden="true" />
                  Home
                </NavLink>
              </nav>

              <button
                type="button"
                className={`mode-pill ${useMock ? 'mock' : 'live'}`}
                onClick={() => toggleMockMode(!useMock)}
                aria-pressed={useMock}
                title="Toggle between local SQL seed store and live backend API"
              >
                <Activity size={13} aria-hidden="true" />
                <span className="mode-pill-text">{useMock ? 'Seed Data' : 'Live API'}</span>
              </button>

              <Link to="/login" className="btn btn-primary btn-sm btn-shine">
                <LogIn size={14} aria-hidden="true" />
                Sign In
              </Link>
            </div>
          </div>
        </header>

        {authAlert && (
          <div className="auth-alert-banner" role="alert">
            <div className="auth-alert-inner">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldAlert size={17} aria-hidden="true" />
                {authAlert}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={dismissAuthAlert}
                aria-label="Dismiss authentication alert"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <main id="main-content" tabIndex={-1} className="main-container">
          <Outlet />
        </main>

        <footer className="footer">
          <div className="footer-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={15} style={{ color: 'var(--crimson)' }} aria-hidden="true" />
              <span>
                <strong>Velora</strong> — Blood Bank Management System (12 SQL Tables · 4 Stored
                Procedures)
              </span>
            </div>
            <div className="mono" style={{ fontSize: '0.76rem' }}>
              Mode: {useMock ? 'Seed Data Store (localStorage)' : 'Live REST API'}
            </div>
          </div>
        </footer>

        <ToastContainer />
      </div>
    );
  }

  // Authenticated Sidebar + Workspace Layout
  return (
    <div className={`portal-shell ${sidebarCollapsed ? 'is-collapsed' : ''} ${sidebarHidden ? 'is-sidebar-hidden' : ''}`}>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        id={sidebarId}
        className={`portal-sidebar ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Sidebar Navigation"
      >
        <div className="sidebar-brand-row">
          <NavLink to="/dashboard" className="brand-link sidebar-brand" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark" aria-hidden="true">
              <Droplets size={20} />
            </span>
            <span className="sidebar-label">
              Velora
              <span className="brand-sub" style={{ color: '#94a3b8' }}>
                Blood Network
              </span>
            </span>
          </NavLink>

          <button
            type="button"
            className="sidebar-collapse-btn desktop-only"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight size={16} aria-hidden="true" />
            ) : (
              <ChevronLeft size={16} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            className="sidebar-collapse-btn mobile-only"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation sidebar"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.title} className="sidebar-group">
              <div className="sidebar-group-title sidebar-label">{group.title}</div>
              <div className="sidebar-group-links">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    title={sidebarCollapsed ? label : undefined}
                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    onClick={() => { setMobileOpen(false); setSidebarHidden(true); }}
                  >
                    <Icon size={18} className="sidebar-link-icon" aria-hidden="true" />
                    <span className="sidebar-label">{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user-card" title={user?.email || 'Authenticated User'}>
            <div className="sidebar-user-avatar" aria-hidden="true">
              <UserCircle2 size={20} />
            </div>
            <div className="sidebar-label" style={{ minWidth: 0 }}>
              <div className="sidebar-user-name">{user?.name || 'Admin'}</div>
              <div className="sidebar-user-role">{user?.role || 'Coordinator'}</div>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
            aria-label="Sign out"
            title="Logout"
          >
            <LogOut size={17} aria-hidden="true" />
            <span className="sidebar-label">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="portal-main-wrap">
        <header className="portal-topbar">
          <div className="portal-topbar-left">
            <button
              type="button"
              className={`mobile-menu-btn ${sidebarHidden ? 'sidebar-reopen-btn' : ''}`}
              onClick={() => {
                if (window.matchMedia('(max-width: 1024px)').matches) setMobileOpen((v) => !v);
                else setSidebarHidden((v) => !v);
              }}
              aria-expanded={window.matchMedia('(max-width: 1024px)').matches ? mobileOpen : !sidebarHidden}
              aria-controls={sidebarId}
              aria-label={sidebarHidden ? 'Show navigation menu' : mobileOpen ? 'Close navigation menu' : 'Hide navigation menu'}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <div className="portal-breadcrumb">
              <span className="portal-breadcrumb-root">Velora Portal</span>
              <span aria-hidden="true">/</span>
              <span className="portal-breadcrumb-current">{currentPageLabel}</span>
            </div>
            <button
              type="button"
              className="quick-nav-trigger"
              onClick={() => setQuickNavOpen(true)}
              aria-label="Search pages"
              title="Search pages (Ctrl+K)"
            >
              <Search size={16} aria-hidden="true" />
              <span>Search pages</span>
              <kbd>Ctrl K</kbd>
            </button>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className={`mode-pill ${useMock ? 'mock' : 'live'}`}
              onClick={() => toggleMockMode(!useMock)}
              aria-pressed={useMock}
              title="Toggle between local SQL seed store and live backend API"
            >
              <Activity size={13} aria-hidden="true" />
              <span className="mode-pill-text">{useMock ? 'Seed Data' : 'Live API'}</span>
            </button>

            {useMock && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={resetDemoData}
                aria-label="Reset local seed database"
                title="Reset local seed database to initial SQL rows"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span className="hide-xs">Reset Seed</span>
              </button>
            )}
          </div>
        </header>

        {authAlert && (
          <div className="auth-alert-banner" role="alert">
            <div className="auth-alert-inner">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <ShieldAlert size={17} aria-hidden="true" />
                {authAlert}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={dismissAuthAlert}
                aria-label="Dismiss authentication alert"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <main id="main-content" tabIndex={-1} className="portal-content">
          <Outlet />
        </main>

        <footer className="footer">
          <div className="footer-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={15} style={{ color: 'var(--crimson)' }} aria-hidden="true" />
              <span>
                <strong>Velora</strong> — Blood Bank Management System
              </span>
            </div>
            <div className="mono" style={{ fontSize: '0.76rem' }}>
              Mode: {useMock ? 'Seed Data Store (localStorage)' : 'Live REST API'}
            </div>
          </div>
        </footer>
      </div>

      {quickNavOpen && (
        <div className="quick-nav-backdrop" onMouseDown={() => setQuickNavOpen(false)}>
          <section
            className="quick-nav-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-nav-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="quick-nav-search-row">
              <Search size={19} aria-hidden="true" />
              <input
                autoFocus
                type="search"
                value={quickNavQuery}
                onChange={(event) => setQuickNavQuery(event.target.value)}
                placeholder="Search dashboard, inventory, donors..."
                aria-label="Search pages"
              />
              <button type="button" onClick={() => setQuickNavOpen(false)} aria-label="Close page search">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <h2 id="quick-nav-title" className="quick-nav-heading">Jump to a page</h2>
            <div className="quick-nav-results">
              {quickNavItems.length ? quickNavItems.map(({ to, label, icon: Icon, group }) => (
                <Link
                  key={to}
                  to={to}
                  className="quick-nav-result"
                  onClick={() => { setQuickNavOpen(false); setSidebarHidden(true); }}
                >
                  <span className="quick-nav-result-icon"><Icon size={17} aria-hidden="true" /></span>
                  <span className="quick-nav-result-label">{label}</span>
                  <span className="quick-nav-result-group">{group}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              )) : (
                <p className="quick-nav-empty">No pages match ?{quickNavQuery}?. Try another search.</p>
              )}
            </div>
            <div className="quick-nav-hint"><kbd>Esc</kbd> to close</div>
          </section>
        </div>
      )}
      <ToastContainer />
    </div>
  );
}
