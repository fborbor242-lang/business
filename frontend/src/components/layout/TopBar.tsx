import { Menu, Bell } from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';

interface TopBarProps {
  onMenuToggle: () => void;
}

export default function TopBar({ onMenuToggle }: TopBarProps) {
  const user = useAuthStore(s => s.user);

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 flex-shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <Menu size={20} />
        </button>
        <div className="hidden lg:block">
          <span className="text-sm text-slate-500">
            Hamazalo Enterprise — Neezoe Chinese Cold Storage Junction
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-sm text-slate-600 hidden sm:block">
          {user?.firstName} {user?.lastName}
          <span className="ml-1.5 badge badge-blue">{user?.role}</span>
        </span>
      </div>
    </header>
  );
}
