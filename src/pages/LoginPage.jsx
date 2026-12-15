import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import LoginCodeField from '../components/LoginCodeField';
import {
  ArrowLeft,
  Droplets,
  Eye,
  EyeOff,
  ClipboardCheck,
  LogIn,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useVelora } from '../context/VeloraContext';
import BrandMark from '../components/BrandMark';
import { GOOGLE_CLIENT_ID } from '../api/config';

export default function LoginPage() {
  const { isAuthenticated, login, loginWithGoogle, register } = useVelora();
  const reduceMotion = useReducedMotion();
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
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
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

  async function handleGoogleSuccess(response) {
    if (!response?.credential) {
      setError('Google did not return a sign-in credential. Please try again.');
      return;
    }

    setError('');
    setGoogleSubmitting(true);
    try {
      await loginWithGoogle(response.credential);
      navigate(targetRoute, { replace: true });
    } catch (err) {
      setError(err.message || 'Google sign-in failed. Please try again.');
    } finally {
      setGoogleSubmitting(false);
    }
  }

  function handleGoogleError() {
    setError('Google sign-in could not start or was cancelled. Please try again.');
  }

  function toggleAccountMode() {
    const nextMode = !isRegistering;
    setIsRegistering(nextMode);
    setError('');
    setConfirmPassword('');
    setFullName('');
    setEmail('');
    setPassword('');
  }

  return (
    <section className="auth-page" aria-labelledby="login-heading">
      <div className="auth-split card">
        {/* Left Animated Brand Showcase */}
        <aside className="auth-showcase" aria-hidden="true">
          <LoginCodeField reduceMotion={reduceMotion} />
          <div className="auth-showcase-content">
            <div className="hero-eyebrow" style={{ marginBottom: '1.25rem' }}>
              <ShieldCheck size={14} />
              Velora Operations Network
            </div>

            <h2 className="auth-showcase-title">
              Real-time blood inventory, screening &amp; hospital dispatch.
            </h2>
            <p className="auth-showcase-desc">
              A clear workspace for blood banks, donor services, screening teams and hospital requests.
            </p>

            <div className="auth-showcase-facts">
              <span><Droplets size={17} /> Inventory visibility</span>
              <span><ClipboardCheck size={17} /> Screening workflow</span>
              <span><LogIn size={17} /> Staff access</span>
            </div>
            <svg className="auth-showcase-ecg" viewBox="0 0 520 58" aria-hidden="true">
              <path d="M0 30h110l18-1 12-15 15 31 14-26 11 11h76l13-1 13-13 14 26 15-22 12 9h90l14-1 11-13 15 26 14-22 14 11h49" />
            </svg>
          </div>
        </aside>

        {/* Right Sign-In Form */}
        <div className="auth-panel">
          <div className="auth-header">
            <div className="brand-mark auth-brand-pulse" aria-hidden="true"><BrandMark /></div>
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
                placeholder="you@organization.com"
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
              disabled={submitting || googleSubmitting}
            >
              {isRegistering ? <UserPlus size={16} aria-hidden="true" /> : <LogIn size={16} aria-hidden="true" />}
              {submitting
                ? isRegistering ? 'Creating Account...' : 'Signing In...'
                : isRegistering ? 'Create Account' : 'Sign In & Open Dashboard'}
            </button>
          </form>

          <div className="auth-google-section">
            <div className="auth-google-divider"><span>or continue with</span></div>
            {googleSubmitting ? (
              <div className="auth-google-pending" role="status" aria-live="polite">
                <span className="auth-google-spinner" aria-hidden="true" />
                Verifying your Google account…
              </div>
            ) : GOOGLE_CLIENT_ID ? (
              <div className="auth-google-button">
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={handleGoogleError}
                  text="continue_with"
                  theme="outline"
                  size="large"
                  shape="rectangular"
                  width="320"
                />
              </div>
            ) : (
              <div className="auth-google-unconfigured">
                <button className="auth-google-disabled" type="button" disabled>
                  <span className="auth-google-g" aria-hidden="true">G</span>
                  Continue with Google
                </button>
                <p>Set VITE_GOOGLE_CLIENT_ID in .env and restart Vite to enable Google sign-in.</p>
              </div>
            )}
          </div>

          <div className="auth-account-switch">
            <span>{isRegistering ? 'Already have an account?' : 'New to Velora?'}</span>
            <button type="button" onClick={toggleAccountMode}>
              {isRegistering ? 'Sign in' : 'Create an account'}
            </button>
          </div>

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
