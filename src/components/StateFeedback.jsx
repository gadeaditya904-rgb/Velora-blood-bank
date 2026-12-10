import { Link } from 'react-router-dom';
import { AlertCircle, Database, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading records...' }) {
  return (
    <div className="card state-box loading-state" role="status" aria-live="polite">
      <Loader2 size={24} className="spin" style={{ color: 'var(--crimson)' }} aria-hidden="true" />
      <p style={{ margin: 0, fontWeight: 600, color: 'var(--text-muted)' }}>{label}</p>
      <span className="loading-skeleton" aria-hidden="true" />
    </div>
  );
}

export function EmptyState({
  title = 'No records available',
  description = 'There are no records to display yet.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="state-box empty-inline">
      <div className="state-icon neutral">
        <Inbox size={22} aria-hidden="true" />
      </div>
      <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700 }}>{title}</h4>
      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-soft)', maxWidth: '46ch' }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data from backend',
  message,
  onRetry,
  showConfigLink = true,
}) {
  return (
    <div className="card state-box error-banner" role="alert">
      <div className="state-icon danger">
        <AlertCircle size={22} aria-hidden="true" />
      </div>
      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>{title}</h3>
      <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)', maxWidth: '58ch' }}>
        {message || 'The backend server is unreachable or returned an unexpected error.'}
      </p>
      <div className="state-actions">
        {onRetry && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
            <RefreshCw size={14} aria-hidden="true" />
            Retry Request
          </button>
        )}
        {showConfigLink && (
          <Link to="/api-config" className="btn btn-secondary btn-sm">
            <Database size={14} aria-hidden="true" />
            Configure API / Seed Mode
          </Link>
        )}
      </div>
    </div>
  );
}
