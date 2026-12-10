import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Droplets, Home, LayoutDashboard } from 'lucide-react';

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <section className="state-page" aria-labelledby="not-found-title">
      <div className="state-card">
        <div className="not-found-badge mono">
          <Droplets size={16} aria-hidden="true" />
          ERROR 404
        </div>
        <h1 id="not-found-title" className="state-title">
          Page Not Found
        </h1>
        <p className="state-desc">
          The Velora route you requested does not exist or may have been moved. Use the options
          below to return to the network home or continue from your previous view.
        </p>
        <div className="state-actions">
          <Link to="/" className="btn btn-primary">
            <Home size={16} aria-hidden="true" />
            Return to Homepage
          </Link>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={16} aria-hidden="true" />
            Go Back
          </button>
          <Link to="/dashboard" className="btn btn-ghost">
            <LayoutDashboard size={16} aria-hidden="true" />
            Operations Dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}
