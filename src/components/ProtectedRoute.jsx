import { Navigate, useLocation } from 'react-router-dom';
import { useVelora } from '../context/VeloraContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated } = useVelora();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
