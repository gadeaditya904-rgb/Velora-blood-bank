import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Database,
  Droplets,
  FlaskConical,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldAlert,
  Stethoscope,
  Sun,
  UserCircle2,
  Users,
  X,
  UsersRound,
  ChevronDown,
} from 'lucide-react';
import { useVelora } from '../context/VeloraContext';
import ToastContainer from './ToastContainer';
import RouteTransition from './RouteTransition';
import BrandMark from './BrandMark';

const SIDEBAR_GROUPS = [
  {
    title: 'Main',
    items: [
      { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/donors', label: 'Donors', icon: UsersRound },
      { to: '/inventory', label: 'Blood Inventory', icon: Droplets },
      { to: '/donations', label: 'Screening Lab', icon: FlaskConical },
      { to: '/hospitals', label: 'Hospitals', icon: Building2 },
      { to: '/requests', label: 'Hospital Requests', icon: ClipboardList },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/team', label: 'Doctors & Staff', icon: Stethoscope },
      { to: '/api-config', label: 'API Configuration', icon: Database },
    ],
  },
];

const PAGE_LABELS = {
  '/': 'Network Overview',
  '/learn-more': 'Blood Donation Guide',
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
  const [isDark, setIsDark] = useState(() => {
    try { return localStorage.getItem('velora_theme') !== 'light'; } catch { return true; }
  });
  const reduceMotion = useReducedMotion();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const sidebarId = useId();
  const [isCompactNav, setIsCompactNav] = useState(() => typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(max-width: 1024px)').matches);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const {
    isAuthenticated,
    user,
    logout,
    authAlert,
    dismissAuthAlert,
    overview,
  } = useVelora();
  const pendingRequestCount = overview.requests.filter((request) => request.request_status === 'Pending').length;

  useEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    try { localStorage.setItem('velora_theme', isDark ? 'dark' : 'light'); } catch { /* optional preference */ }
  }, [isDark]);

  useEffect(() => {
    const query = window.matchMedia?.('(max-width: 1024px)');
    const updateCompactNav = () => {
      if (query) setIsCompactNav(query.matches);
    };
    query?.addEventListener?.('change', updateCompactNav);
    window.addEventListener('resize', updateCompactNav, { passive: true });
    return () => {
      query?.removeEventListener?.('change', updateCompactNav);
      window.removeEventListener('resize', updateCompactNav);
    };
  }, []);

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
              <span className="brand-mark" aria-hidden="true"><BrandMark /></span>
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
                <a className="nav-item" href="/#features">Features</a>
                <a className="nav-item" href="/#how-it-works">How it works</a>
                <a className="nav-item" href="/#contact">Contact</a>
                <NavLink
                  to="/learn-more"
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  Learn More
                </NavLink>
              </nav>

              <Link to="/login" className="btn btn-primary btn-sm btn-shine">
                <LogIn size={14} aria-hidden="true" />
                Sign In
              </Link>
              <button type="button" className="theme-toggle" onClick={() => setIsDark((value) => !value)} aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`} title={`Switch to ${isDark ? 'light' : 'dark'} mode`}>
                {isDark ? <Sun size={17} /> : <Moon size={17} />}
              </button>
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
          <RouteTransition />
        </main>

        <footer id="contact" className="footer">
          <div className="footer-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={15} style={{ color: 'var(--crimson)' }} aria-hidden="true" />
              <span>
                <strong>Velora</strong> — Blood Bank Management System
              </span>
            </div>
            <small className="photo-credit">Photography: local project assets; original creators and licenses were not documented.</small>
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
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="sidebar-backdrop"
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>

      {/* Left Sidebar Navigation */}
      <aside
        id={sidebarId}
        className={`portal-sidebar ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Sidebar Navigation"
      >
        <div className="sidebar-brand-row">
          <NavLink to="/dashboard" className="brand-link sidebar-brand" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark" aria-hidden="true"><BrandMark /></span>
            <span className="sidebar-label">
              Velora
              <span className="brand-sub">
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
                    onClick={() => { setMobileOpen(false); if (!isCompactNav) setSidebarHidden(true); }}
                  >
                    {({ isActive }) => (
                      <>
                        <Icon size={18} strokeWidth={1.6} className="sidebar-link-icon" aria-hidden="true" />
                        <span className="sidebar-label">{label}</span>
                        {isActive && (
                          <motion.span
                            className="sidebar-active-indicator"
                            layoutId="sidebar-active-indicator"
                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                            aria-hidden="true"
                          />
                        )}
                      </>
                    )}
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
                if (isCompactNav) setMobileOpen((v) => !v);
                else setSidebarHidden((v) => !v);
              }}
              aria-expanded={isCompactNav ? mobileOpen : !sidebarHidden}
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
          </div>
          <div className="portal-topbar-actions">
            <button type="button" className="quick-nav-trigger" onClick={() => setQuickNavOpen(true)} aria-label="Search pages" title="Search pages (Ctrl+K)">
              <Search size={16} aria-hidden="true" /><span>Search</span><kbd>Ctrl K</kbd>
            </button>
            <Link to="/requests" className={`notification-link ${pendingRequestCount ? 'has-notifications' : ''}`} aria-label={`${pendingRequestCount} pending hospital requests`} title="Pending hospital requests">
              <Bell size={18} aria-hidden="true" />
              {pendingRequestCount > 0 && <span className="notification-count">{pendingRequestCount}</span>}
            </Link>
            <button type="button" className="theme-toggle" onClick={() => setIsDark((value) => !value)} aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`} title={`Switch to ${isDark ? 'light' : 'dark'} mode`}>
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <div className="topbar-profile-wrap">
              <button type="button" className="topbar-profile-button" onClick={() => setProfileMenuOpen((open) => !open)} aria-expanded={profileMenuOpen} aria-label="Open user menu">
                <span className="topbar-avatar">{(user?.name || 'A').trim().charAt(0).toUpperCase()}</span>
                <span className="topbar-profile-copy"><strong>{user?.name || 'Admin'}</strong><small>{user?.role || 'Administrator'}</small></span>
                <ChevronDown size={15} aria-hidden="true" />
              </button>
              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    className="topbar-profile-menu"
                    role="menu"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: reduceMotion ? 0.01 : 0.18, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div><strong>{user?.name || 'Admin'}</strong><small>{user?.email || 'Velora account'}</small></div>
                    <button type="button" role="menuitem" onClick={handleLogout}><LogOut size={15} /> Sign out</button>
                  </motion.div>
                )}
              </AnimatePresence>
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

        <main id="main-content" tabIndex={-1} className="portal-content">
          <RouteTransition />
        </main>

        <footer id="contact" className="footer">
          <div className="footer-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users size={15} style={{ color: 'var(--crimson)' }} aria-hidden="true" />
              <span>
                <strong>Velora</strong> — Blood Bank Management System
              </span>
            </div>
            <small className="photo-credit">Photography: local project assets; original creators and licenses were not documented.</small>
          </div>
        </footer>
      </div>

      <AnimatePresence>
      {quickNavOpen && (
        <motion.div className="quick-nav-backdrop" onMouseDown={() => setQuickNavOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0.01 : 0.18 }}>
          <motion.section
            className="quick-nav-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-nav-title"
            onMouseDown={(event) => event.stopPropagation()}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.99 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.2, ease: [0.22, 1, 0.36, 1] }}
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
                  onClick={() => { setQuickNavOpen(false); if (!isCompactNav) setSidebarHidden(true); }}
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
          </motion.section>
        </motion.div>
      )}
      </AnimatePresence>
      <ToastContainer />
    </div>
  );
}
