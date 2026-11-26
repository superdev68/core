import { Navigate } from '../lib/router';

function ProtectedRoute({ user, adminOnly = false, children }: any) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default ProtectedRoute;
