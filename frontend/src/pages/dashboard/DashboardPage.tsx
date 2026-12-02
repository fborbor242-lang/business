import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { useState } from 'react';
import StatCard from '../../components/ui/StatCard';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import {
  ShoppingCart, DollarSign, TrendingUp, TrendingDown, Users, Package,
  AlertTriangle, Clock, RotateCcw, Droplets
} from 'lucide-react';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';

type Period = 'today' | 'week' | 'month' | 'year';

const COLORS = ['#38BDF8', '#06B6D4', '#0EA5E9', '#7DD3FC'];

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>('today');

  const { data, isLoading, error } = useQuery({
    queryKey: queryKeys.dashboard(period),
    queryFn: () => api.get(`/dashboard?period=${period}`).then(r => r.data),
  });

  if (isLoading) return <PageLoader />;
  if (error) return <div className="text-red-500 p-4">Failed to load dashboard</div>;

  const salesByPayment = (data?.salesByPayment || []).map((s: { paymentMethod: string; currency: string; _sum: { total: string }; _count: number }) => ({
    name: `${s.paymentMethod} (${s.currency})`,
    total: parseFloat(s._sum?.total || '0'),
    count: s._count,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="text-sm text-slate-500">Hamazalo Enterprise — Live Business Overview</p>
        </div>
        <div className="flex gap-2">
          {(['today', 'week', 'month', 'year'] as Period[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                period === p ? 'bg-brand-500 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Sales stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Sales (LRD)"
          value={`L$ ${Number(data?.sales?.totalLRD || 0).toLocaleString()}`}
          sub={`${data?.sales?.countLRD || 0} transactions`}
          icon={<ShoppingCart size={20} />}
          color="blue"
        />
        <StatCard
          label="Sales (USD)"
          value={`$ ${Number(data?.sales?.totalUSD || 0).toLocaleString()}`}
          sub={`${data?.sales?.countUSD || 0} transactions`}
          icon={<DollarSign size={20} />}
          color="cyan"
        />
        <StatCard
          label="Net Profit (LRD)"
          value={`L$ ${Number(data?.netProfitLRD || 0).toLocaleString()}`}
          icon={<TrendingUp size={20} />}
          color="green"
        />
        <StatCard
          label="Expenses (LRD)"
          value={`L$ ${Number(data?.expenses?.totalLRD || 0).toLocaleString()}`}
          icon={<TrendingDown size={20} />}
          color="red"
        />
      </div>

      {/* Second row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Customer Debt (LRD)"
          value={`L$ ${Number(data?.customers?.totalDebtLRD || 0).toLocaleString()}`}
          icon={<Users size={20} />}
          color="yellow"
        />
        <StatCard
          label="Customer Debt (USD)"
          value={`$ ${Number(data?.customers?.totalDebtUSD || 0).toLocaleString()}`}
          icon={<Users size={20} />}
          color="yellow"
        />
        <StatCard
          label="Low Stock Items"
          value={data?.inventory?.lowStockCount || 0}
          icon={<AlertTriangle size={20} />}
          color="red"
        />
        <StatCard
          label="Pending Refunds"
          value={data?.pendingRefunds || 0}
          icon={<RotateCcw size={20} />}
          color="yellow"
        />
      </div>

      {/* Charts + Kool-Aid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales by payment */}
        <div className="card lg:col-span-2">
          <div className="card-header">
            <h3>Sales by Payment Method</h3>
          </div>
          <div className="card-body">
            {salesByPayment.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={salesByPayment}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => v.toLocaleString()} />
                  <Bar dataKey="total" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-48 text-slate-400 text-sm">No sales data for this period</div>
            )}
          </div>
        </div>

        {/* Kool-Aid raw inventory */}
        <div className="card">
          <div className="card-header flex items-center gap-2">
            <Droplets size={18} className="text-cyan-500" />
            <h3>Kool-Aid Raw Inventory</h3>
          </div>
          <div className="card-body">
            {data?.koolaid?.rawInventory?.length > 0 ? (
              <div className="space-y-3">
                {data.koolaid.rawInventory.map((inv: { flavour: { name: string }; packetsOnHand: number; totalReceived: number }) => (
                  <div key={inv.flavour.name} className="flex justify-between items-center p-2 bg-slate-50 rounded-lg">
                    <span className="text-sm font-medium text-slate-700">{inv.flavour.name}</span>
                    <div className="text-right">
                      <div className="text-sm font-bold text-brand-600">{inv.packetsOnHand} pkts</div>
                      <div className="text-xs text-slate-400">of {inv.totalReceived} received</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-400 text-center py-4">No raw inventory recorded</div>
            )}
          </div>
        </div>
      </div>

      {/* Recent sales */}
      <div className="card">
        <div className="bg-cyan-500 px-6 py-4 rounded-t-xl flex items-center justify-between">
          <h3 className="font-semibold text-white text-base">Recent Transactions</h3>
          <span className="text-xs text-cyan-100 font-normal">Last 10 transactions</span>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Sale #</th>
                <th>Date</th>
                <th>Cashier</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Method</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.recentSales?.length > 0 ? data.recentSales.map((sale: {
                id: string; saleNumber: string; saleDate: string;
                cashier: { firstName: string; lastName: string };
                customer?: { name: string };
                total: string; currency: string; paymentMethod: string; paymentStatus: string;
              }) => (
                <tr key={sale.id}>
                  <td className="font-mono text-xs text-brand-600">{sale.saleNumber}</td>
                  <td>{format(new Date(sale.saleDate), 'MMM d, h:mm a')}</td>
                  <td>{sale.cashier.firstName} {sale.cashier.lastName}</td>
                  <td>{sale.customer?.name || <span className="text-slate-400">Walk-in</span>}</td>
                  <td className="font-semibold">
                    {sale.currency === 'LRD' ? 'L$' : '$'} {Number(sale.total).toLocaleString()}
                  </td>
                  <td>{sale.paymentMethod.replace('_', ' ')}</td>
                  <td>
                    <span className={`badge ${sale.paymentStatus === 'PAID' ? 'badge-green' : 'badge-yellow'}`}>
                      {sale.paymentStatus}
                    </span>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="text-center text-slate-400 py-6">No transactions yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top products */}
      {data?.topProducts?.length > 0 && (
        <div className="card">
          <div className="card-header"><h3>Top Products</h3></div>
          <div className="card-body">
            <div className="space-y-2">
              {data.topProducts.map((item: { productId: string; product?: { name: string }; _sum: { lineTotal: string; quantity: string } }, i: number) => (
                <div key={item.productId} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-sm text-slate-700">{item.product?.name || 'Unknown'}</span>
                  <span className="text-sm font-semibold text-slate-900">L$ {Number(item._sum.lineTotal).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Active shifts alert */}
      {data?.activeShifts?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-2 text-amber-700 font-medium mb-2">
            <Clock size={18} />
            <span>Active Shifts ({data.activeShifts.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.activeShifts.map((s: { id: string; cashier: { firstName: string; lastName: string }; openedAt: string }) => (
              <span key={s.id} className="badge badge-yellow">
                {s.cashier.firstName} {s.cashier.lastName} — since {format(new Date(s.openedAt), 'h:mm a')}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
