import { Link, Navigate, useLocation } from 'react-router-dom';
import { useVelora } from '../context/VeloraContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useVelora();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles?.length) {
    const role = String(user?.role || '').trim().toLowerCase();
    const permissions = Array.isArray(user?.permissions) ? user.permissions.map((permission) => String(permission).toLowerCase()) : [];
    const hasAccess = allowedRoles.some((allowedRole) => role === allowedRole.toLowerCase())
      || permissions.includes('manage_api_configuration');
    if (!hasAccess) {
      return (
        <section className="page-container access-denied" role="alert">
          <span className="section-eyebrow">Restricted workspace</span>
          <h1 className="page-title">Administrator access required</h1>
          <p className="page-subtitle">Your account does not have permission to change API or database connection settings.</p>
          <Link className="btn btn-secondary" to="/dashboard">Return to dashboard</Link>
        </section>
      );
    }
  }

  return children;
}
