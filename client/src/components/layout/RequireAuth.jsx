import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { Button } from '../ui/Button.jsx';
import { EmptyState } from '../ui/Chip.jsx';
import { PageSkeleton } from '../ui/Skeleton.jsx';

export function RequireAuth({ children, admin = false }) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageSkeleton />;
  if (status !== 'authed' || !user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (admin && user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-24">
        <EmptyState
          icon={ShieldAlert}
          title="Admins only"
          description="This area is for Retryout admins. Your account doesn't have access."
          action={<Button to="/dashboard">Back to dashboard</Button>}
        />
      </div>
    );
  }
  return children;
}

/** For login/signup: bounce already-authenticated users to where they were going. */
export function GuestOnly({ children }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageSkeleton />;
  if (status === 'authed') {
    const next = new URLSearchParams(location.search).get('next');
    return <Navigate to={next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'} replace />;
  }
  return children;
}
