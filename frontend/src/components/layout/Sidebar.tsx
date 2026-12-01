import { NavLink } from 'react-router-dom';
import { useAuthStore } from '../../store/auth.store';
import {
  LayoutDashboard, ShoppingCart, Package, Layers, Truck, DollarSign,
  Users, BarChart2, Settings, LogOut, ChevronDown, ChevronRight,
  Droplets, FlaskConical, RotateCcw, Clock, FileText, Shield, Database,
  ArrowLeftRight, Tag
} from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';

interface NavItemProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  end?: boolean;
}

function NavItem({ to, icon, label, end }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => clsx('sidebar-link', isActive && 'active')}
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );
}

function NavGroup({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="sidebar-link w-full text-left"
      >
        {icon}
        <span className="flex-1">{label}</span>
        {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {open && <div className="pl-8 mt-1 space-y-0.5">{children}</div>}
    </div>
  );
}

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuthStore();
  const isAdmin = user?.role === 'ADMIN';

  return (
    <aside
      className={clsx(
        'fixed lg:relative z-30 flex flex-col w-64 h-full bg-navy-900 text-white transition-transform duration-300',
        open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-700">
        <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-brand-500 flex items-center justify-center">
          <span className="text-white font-bold text-sm">HE</span>
        </div>
        <div>
          <div className="text-sm font-bold text-white leading-tight">Hamazalo</div>
          <div className="text-xs text-slate-400">Enterprise</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {/* Override sidebar-link for dark bg */}
        <style>{`.sidebar-link{color:#94a3b8}.sidebar-link:hover{background:#1e3a5f;color:#38bdf8}.sidebar-link.active{background:#1e3a5f;color:#38bdf8}`}</style>

        {isAdmin && <NavItem to="/dashboard" icon={<LayoutDashboard size={18} />} label="Dashboard" />}
        <NavItem to="/pos" icon={<ShoppingCart size={18} />} label="Point of Sale" />
        <NavItem to="/sales" icon={<FileText size={18} />} label="Sales" />

        {isAdmin && (
          <>
            <div className="pt-3 pb-1 px-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Inventory</span>
            </div>
            <NavItem to="/products" icon={<Package size={18} />} label="Products" />
            <NavItem to="/categories" icon={<Tag size={18} />} label="Categories" />
            <NavItem to="/inventory/movements" icon={<ArrowLeftRight size={18} />} label="Stock Movements" />
            <NavItem to="/inventory/adjust" icon={<Database size={18} />} label="Stock Adjustment" />

            <div className="pt-3 pb-1 px-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Kool-Aid</span>
            </div>
            <NavItem to="/koolaid/purchases" icon={<Droplets size={18} />} label="Carton Purchases" />
            <NavItem to="/koolaid/production" icon={<FlaskConical size={18} />} label="Production" />
            <NavItem to="/koolaid/inventory" icon={<Layers size={18} />} label="Raw Inventory" />

            <div className="pt-3 pb-1 px-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Finance</span>
            </div>
            <NavItem to="/suppliers" icon={<Truck size={18} />} label="Suppliers" />
            <NavItem to="/purchases" icon={<Package size={18} />} label="Purchases" />
            <NavItem to="/expenses" icon={<DollarSign size={18} />} label="Expenses" />
          </>
        )}

        <div className="pt-3 pb-1 px-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Operations</span>
        </div>
        <NavItem to="/customers" icon={<Users size={18} />} label="Customers" />
        <NavItem to="/refunds" icon={<RotateCcw size={18} />} label="Refunds" />
        <NavItem to="/shifts" icon={<Clock size={18} />} label="Shifts" />

        {isAdmin && (
          <>
            <div className="pt-3 pb-1 px-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Admin</span>
            </div>
            <NavItem to="/reports" icon={<BarChart2 size={18} />} label="Reports" />
            <NavItem to="/users" icon={<Users size={18} />} label="Users" />
            <NavItem to="/audit" icon={<Shield size={18} />} label="Audit Log" />
            <NavItem to="/settings" icon={<Settings size={18} />} label="Settings" />
          </>
        )}
      </nav>

      {/* User info + logout */}
      <div className="px-3 py-4 border-t border-slate-700">
        <div className="flex items-center gap-3 px-2 py-2 mb-2">
          <div className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center text-white text-sm font-bold">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">{user?.firstName} {user?.lastName}</div>
            <div className="text-xs text-slate-400">{user?.role}</div>
          </div>
        </div>
        <button
          onClick={logout}
          className="sidebar-link w-full text-left text-red-400 hover:text-red-300"
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
