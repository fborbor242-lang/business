import { Outlet, Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';

export default function AuthLayout() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 via-navy-900 to-cyan-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-lg mb-4">
            <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
              <circle cx="24" cy="24" r="20" fill="#38BDF8" />
              <text x="24" y="30" textAnchor="middle" fill="white" fontSize="16" fontWeight="bold">HE</text>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">Hamazalo Enterprise</h1>
          <p className="text-brand-200 text-sm mt-1">Business Management System</p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
