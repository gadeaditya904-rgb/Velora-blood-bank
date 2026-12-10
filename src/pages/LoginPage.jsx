import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Droplets,
  Eye,
  EyeOff,
  HeartPulse,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useVelora } from '../context/VeloraContext';

const FLOATING_GROUPS = ['A+', 'O+', 'B+', 'AB+', 'O-'];

export default function LoginPage() {
  const { isAuthenticated, login, register, useMock, toggleMockMode } = useVelora();
  const navigate = useNavigate();
  const location = useLocation();
  const targetRoute = location.state?.from || '/dashboard';

  const [isRegistering, setIsRegistering] = useState(false);
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('admin@velora.org');
  const [password, setPassword] = useState('velora123');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to={targetRoute} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegistering) {
        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        await register({ name: fullName, email, password });
      } else {
        await login({ email, password });
      }
      navigate(targetRoute, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign-in failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  function toggleAccountMode() {
    const nextMode = !isRegistering;
    setIsRegistering(nextMode);
    setError('');
    setConfirmPassword('');
    setFullName('');
    if (nextMode) {
      setEmail('');
      setPassword('');
    } else {
      fillDemoCredentials();
    }
  }

  function fillDemoCredentials() {
    setEmail('admin@velora.org');
    setPassword('velora123');
    setError('');
  }

  function handleSwitchToSeedAndClear() {
    toggleMockMode(true);
    setError('');
    fillDemoCredentials();
  }

  return (
    <section className="auth-page" aria-labelledby="login-heading">
      <div className="auth-split card">
        {/* Left Animated Brand Showcase */}
        <aside className="auth-showcase" aria-hidden="true">
          <div className="auth-showcase-bg" />
          <div className="auth-showcase-content">
            <div className="hero-eyebrow" style={{ marginBottom: '1.25rem' }}>
              <span className="pulse-dot" />
              <Sparkles size={13} />
              Velora Clinical Command
            </div>

            <h2 className="auth-showcase-title">
              Real-time blood inventory, screening &amp; hospital dispatch.
            </h2>
            <p className="auth-showcase-desc">
              Sign in to access live stock levels across certified banks, donor appointments, lab
              screening alerts, and SQL stored procedures.
            </p>

            {/* Animated ECG Pulse Wave */}
            <div className="ecg-card">
              <div className="ecg-header">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <HeartPulse size={15} className="heartbeat-icon" />
                  Network Pulse · Active
                </span>
                <span className="mono" style={{ fontSize: '0.72rem', color: '#8bd6cc' }}>
                  99.9% Traceability
                </span>
              </div>
              <svg
                className="ecg-svg"
                viewBox="0 0 360 64"
                fill="none"
                preserveAspectRatio="none"
              >
                <path
                  className="ecg-track"
                  d="M0 36 H65 L80 36 L90 16 L102 54 L114 8 L126 48 L136 36 H210 L225 36 L235 18 L246 52 L258 10 L270 46 L280 36 H360"
                />
                <path
                  className="ecg-line"
                  d="M0 36 H65 L80 36 L90 16 L102 54 L114 8 L126 48 L136 36 H210 L225 36 L235 18 L246 52 L258 10 L270 46 L280 36 H360"
                />
              </svg>
            </div>

            {/* Floating Blood Group Pills */}
            <div className="floating-pills-row">
              {FLOATING_GROUPS.map((grp, idx) => (
                <span
                  key={grp}
                  className="floating-blood-pill mono"
                  style={{ animationDelay: `${idx * 0.35}s` }}
                >
                  {grp}
                </span>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Sign-In Form */}
        <div className="auth-panel">
          <div className="auth-header">
            <div className="brand-mark auth-brand-pulse" aria-hidden="true">
              <Droplets size={22} />
            </div>
            <div>
              <h1 id="login-heading" className="auth-title">
                {isRegistering ? 'Create your Velora account' : 'Sign In to Velora'}
              </h1>
              <p className="auth-subtitle">
                {isRegistering
                  ? 'Create an account to access the Velora Operations Dashboard.'
                  : 'Enter your credentials to open your Operations Dashboard.'}
              </p>
            </div>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              <p style={{ margin: 0 }}>{error}</p>
              {!useMock && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ marginTop: '0.6rem' }}
                  onClick={handleSwitchToSeedAndClear}
                >
                  <Activity size={14} aria-hidden="true" />
                  Switch to Seed Data Mode &amp; Retry
                </button>
              )}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegistering && (
              <div className="form-field">
                <label className="form-label" htmlFor="register-name">Full name *</label>
                <input
                  id="register-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  className="form-control"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="form-field">
              <label className="form-label" htmlFor="login-email">
                Work Email *
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete={isRegistering ? 'email' : 'username'}
                spellCheck={false}
                enterKeyHint="next"
                className="form-control"
                placeholder="admin@velora.org"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="current-password">
                Password *
              </label>
              <div className="password-field-wrap">
                <input
                  id="current-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  enterKeyHint="done"
                  minLength={isRegistering ? 8 : 4}
                  className="form-control"
                  placeholder={isRegistering ? 'At least 8 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? (
                    <EyeOff size={17} aria-hidden="true" />
                  ) : (
                    <Eye size={17} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isRegistering && (
              <div className="form-field">
                <label className="form-label" htmlFor="confirm-password">Confirm password *</label>
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className="form-control"
                  placeholder="Enter the password again"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-shine auth-submit-btn"
              disabled={submitting}
            >
              {isRegistering ? <UserPlus size={16} aria-hidden="true" /> : <LogIn size={16} aria-hidden="true" />}
              {submitting
                ? isRegistering ? 'Creating Account...' : 'Signing In...'
                : isRegistering ? 'Create Account' : 'Sign In & Open Dashboard'}
            </button>
          </form>

          <div className="auth-account-switch">
            <span>{isRegistering ? 'Already have an account?' : 'New to Velora?'}</span>
            <button type="button" onClick={toggleAccountMode}>
              {isRegistering ? 'Sign in' : 'Create an account'}
            </button>
          </div>

          {useMock ? (
            <div className="auth-demo-box">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                }}
              >
                <ShieldCheck size={15} style={{ color: 'var(--emerald)' }} aria-hidden="true" />
                {isRegistering ? 'Local Demo Account' : 'Seed Data Mode Demo Login'}
              </div>
              <p style={{ margin: '0.3rem 0 0.6rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {isRegistering
                  ? 'Demo accounts are saved only in this browser. Use the demo administrator account for shared access.'
                  : <>Demo credentials: <code className="mono">admin@velora.org</code> /{' '}
                    <code className="mono">velora123</code> (pre-filled for instant access).</>}
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={fillDemoCredentials}
              >
                Reset Demo Credentials
              </button>
            </div>
          ) : (
            <div className="auth-demo-box">
              <p style={{ margin: '0 0 0.5rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                <strong>Live API Mode active</strong> — authenticates via{' '}
                <code className="mono">POST /auth/login</code>. No backend running yet?
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleSwitchToSeedAndClear}
              >
                <Activity size={14} aria-hidden="true" />
                Switch to Seed Data Mode (Demo)
              </button>
            </div>
          )}

          <div className="auth-footer-links">
            <Link to="/" className="btn btn-ghost btn-sm">
              <ArrowLeft size={14} aria-hidden="true" />
              Back to Landing Page
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
