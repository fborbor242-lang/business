import { Link } from 'react-router-dom';
import { useMeta } from '../lib/useMeta';
import { Home, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  useMeta({
    title: 'Page Not Found',
    description: 'The page you are looking for does not exist.',
    noIndex: true,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 via-navy-900 to-cyan-900 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="text-8xl font-black text-white/10 mb-4 select-none">404</div>
        <h1 className="text-3xl font-bold text-white mb-3">Page not found</h1>
        <p className="text-brand-200 text-lg mb-10 max-w-sm mx-auto">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            <Home size={18} /> Go to Home
          </Link>
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3 rounded-xl transition-colors"
          >
            <ArrowLeft size={18} /> Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
