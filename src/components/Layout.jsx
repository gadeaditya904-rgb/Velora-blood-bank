import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Building2,
  ClipboardList,
  Database,
  Droplets,
  FlaskConical,
  HeartHandshake,
  Home,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useVelora } from '../context/VeloraContext';
import ToastContainer from './ToastContainer';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/donors', label: 'Donors', icon: HeartHandshake },
  { to: '/inventory', label: 'Banks & Stock', icon: Droplets },
  { to: '/donations', label: 'Donations & Labs', icon: FlaskConical },
  { to: '/hospitals', label: 'Hospitals', icon: Building2 },
  { to: '/requests', label: 'Requests & Ledger', icon: ClipboardList },
  { to: '/team', label: 'Doctors & Staff', icon: Stethoscope },
  { to: '/api-config', label: 'API & Schema', icon: Database },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { useMock, toggleMockMode, resetDemoData } = useVelora();

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand-link" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark">
              <Droplets size={20} />
            </span>
            <span>
              Velora
              <span className="brand-sub">Blood Network</span>
            </span>
          </NavLink>

          <nav className="nav-links" aria-label="Primary Navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={15} />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className={`mode-pill ${useMock ? 'mock' : 'live'}`}
              onClick={() => toggleMockMode(!useMock)}
              title="Toggle between local SQL seed mock store and live backend API"
            >
              <Activity size={13} />
              <span className="mode-pill-text">{useMock ? 'Mock DB' : 'Live API'}</span>
            </button>

            {useMock && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetDemoData}
                title="Reset local demo database to initial SQL rows"
              >
                <RotateCcw size={14} />
              </button>
            )}

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </div>
      </header>

      <main className="main-container">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={15} style={{ color: 'var(--crimson)' }} />
            <span>
              <strong>Velora</strong> — Blood Bank Management System (12 SQL Tables · 4 Stored Procedures)
            </span>
          </div>
          <div className="mono" style={{ fontSize: '0.76rem' }}>
            Mode: {useMock ? 'Mock Seed Store (localStorage)' : 'Live REST API'}
          </div>
        </div>
      </footer>

      <ToastContainer />
    </div>
  );
}
