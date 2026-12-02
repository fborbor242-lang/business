import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import StatCard from '../../components/ui/StatCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingUp, TrendingDown, Package } from 'lucide-react';

type ReportType = 'sales' | 'inventory' | 'expenses' | 'profit' | 'koolaid' | 'customer-debts' | 'cashier-performance';

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>('sales');
  const [startDate, setStartDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(new Date().toISOString().slice(0, 10));

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.reports[reportType.replace('-', '') as keyof typeof queryKeys.reports] instanceof Function
      ? (queryKeys.reports[reportType.replace('-', '') as keyof typeof queryKeys.reports] as (p: object) => unknown[])({ startDate, endDate })
      : [reportType, startDate, endDate],
    queryFn: () => api.get(`/reports/${reportType}`, { params: { startDate, endDate } }).then(r => r.data),
  });

  const reports: Array<{ id: ReportType; label: string }> = [
    { id: 'sales', label: 'Sales Report' },
    { id: 'inventory', label: 'Inventory Valuation' },
    { id: 'expenses', label: 'Expenses' },
    { id: 'profit', label: 'Profit & Loss' },
    { id: 'koolaid', label: 'Kool-Aid Report' },
    { id: 'customer-debts', label: 'Customer Debts' },
    { id: 'cashier-performance', label: 'Cashier Performance' },
  ];

  return (
    <div className="space-y-5">
      <h1 className="page-title">Reports</h1>

      <div className="flex flex-wrap gap-2">
        {reports.map(r => (
          <button
            key={r.id}
            onClick={() => setReportType(r.id)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              reportType === r.id ? 'bg-brand-500 text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {reportType !== 'inventory' && reportType !== 'customer-debts' && (
        <div className="flex gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600 whitespace-nowrap">From:</label>
            <input type="date" className="input w-40" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-600 whitespace-nowrap">To:</label>
            <input type="date" className="input w-40" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
        </div>
      )}

      {isLoading ? <PageLoader /> : <ReportContent type={reportType} data={data} />}
    </div>
  );
}

function ReportContent({ type, data }: { type: ReportType; data: Record<string, unknown> }) {
  if (!data) return null;

  if (type === 'sales') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Sales (LRD)" value={`L$ ${Number(data.summary?.totalRevenueLRD as string || 0).toLocaleString()}`} icon={<DollarSign size={20} />} color="blue" />
          <StatCard label="Total Sales (USD)" value={`$ ${Number(data.summary?.totalRevenueUSD as string || 0).toLocaleString()}`} icon={<DollarSign size={20} />} color="cyan" />
          <StatCard label="Outstanding (LRD)" value={`L$ ${Number(data.summary?.creditLRD as string || 0).toLocaleString()}`} icon={<TrendingDown size={20} />} color="yellow" />
          <StatCard label="Transactions" value={data.summary?.totalSales as number || 0} icon={<Package size={20} />} color="green" />
        </div>
        <SalesTable sales={data.sales as Record<string, unknown>[]} />
      </div>
    );
  }

  if (type === 'profit') {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <StatCard label="Gross Profit (LRD)" value={`L$ ${Number(data.grossProfitLRD as string || 0).toLocaleString()}`} icon={<TrendingUp size={20} />} color="green" />
        <StatCard label="Gross Profit (USD)" value={`$ ${Number(data.grossProfitUSD as string || 0).toLocaleString()}`} icon={<TrendingUp size={20} />} color="green" />
        <StatCard label="Expenses (LRD)" value={`L$ ${Number(data.expensesLRD as string || 0).toLocaleString()}`} icon={<TrendingDown size={20} />} color="red" />
        <StatCard label="Expenses (USD)" value={`$ ${Number(data.expensesUSD as string || 0).toLocaleString()}`} icon={<TrendingDown size={20} />} color="red" />
        <StatCard label="Net Profit (LRD)" value={`L$ ${Number(data.netProfitLRD as string || 0).toLocaleString()}`} icon={<TrendingUp size={20} />} color="blue" />
        <StatCard label="Net Profit (USD)" value={`$ ${Number(data.netProfitUSD as string || 0).toLocaleString()}`} icon={<TrendingUp size={20} />} color="blue" />
      </div>
    );
  }

  if (type === 'inventory') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Inventory Value (LRD)" value={`L$ ${Number(data.valuationLRD as string || 0).toLocaleString()}`} icon={<Package size={20} />} color="blue" />
          <StatCard label="Inventory Value (USD)" value={`$ ${Number(data.valuationUSD as string || 0).toLocaleString()}`} icon={<Package size={20} />} color="cyan" />
        </div>
        <div className="card">
          <div className="table-container">
            <table>
              <thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Unit Cost</th><th>Total Value</th><th>Currency</th></tr></thead>
              <tbody>
                {(data.products as Array<{ id: string; name: string; category?: { name: string }; stockQuantity: string; averageCost: string; currency: string; unit: string }>)?.map(p => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.name}</td>
                    <td>{p.category?.name || '—'}</td>
                    <td>{Number(p.stockQuantity).toFixed(2)} {p.unit}</td>
                    <td>{p.currency === 'LRD' ? 'L$' : '$'} {Number(p.averageCost).toFixed(2)}</td>
                    <td className="font-semibold">{p.currency === 'LRD' ? 'L$' : '$'} {(Number(p.stockQuantity) * Number(p.averageCost)).toLocaleString()}</td>
                    <td>{p.currency}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'customer-debts') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Total Debt (LRD)" value={`L$ ${Number(data.totalDebtLRD as string || 0).toLocaleString()}`} icon={<TrendingDown size={20} />} color="red" />
          <StatCard label="Total Debt (USD)" value={`$ ${Number(data.totalDebtUSD as string || 0).toLocaleString()}`} icon={<TrendingDown size={20} />} color="red" />
        </div>
        <div className="card">
          <div className="table-container">
            <table>
              <thead><tr><th>Customer</th><th>Phone</th><th>Debt (LRD)</th><th>Debt (USD)</th><th>Paid (LRD)</th></tr></thead>
              <tbody>
                {(data.customers as Array<{ id: string; name: string; phone?: string; totalDebtLRD: string; totalDebtUSD: string; totalPaidLRD: string }>)?.map(c => (
                  <tr key={c.id}>
                    <td className="font-medium">{c.name}</td>
                    <td>{c.phone || '—'}</td>
                    <td className="text-amber-600 font-semibold">L$ {Number(c.totalDebtLRD).toLocaleString()}</td>
                    <td className="text-amber-600 font-semibold">$ {Number(c.totalDebtUSD).toLocaleString()}</td>
                    <td className="text-emerald-600">L$ {Number(c.totalPaidLRD).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'koolaid') {
    const summary = data.summary as Record<string, unknown>;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard label="Cartons Purchased" value={summary?.totalCartons as number || 0} color="blue" />
          <StatCard label="Packets Received" value={summary?.totalPacketsReceived as number || 0} color="cyan" />
          <StatCard label="Packets Used" value={summary?.totalPacketsUsed as number || 0} color="yellow" />
          <StatCard label="Production Batches" value={summary?.batchCount as number || 0} color="green" />
          <StatCard label="Production Cost" value={`L$ ${Number(summary?.totalProductionCost as string || 0).toLocaleString()}`} color="purple" />
          <StatCard label="Damaged Output" value={summary?.totalDamaged as number || 0} color="red" />
        </div>
        <div className="card">
          <div className="card-header"><h3>Raw Inventory</h3></div>
          <div className="table-container">
            <table>
              <thead><tr><th>Flavour</th><th>On Hand</th><th>Received</th><th>Consumed</th></tr></thead>
              <tbody>
                {(data.rawInventory as Array<{ flavour: { id: string; name: string }; packetsOnHand: number; totalReceived: number; totalConsumed: number }>)?.map(inv => (
                  <tr key={inv.flavour.id}>
                    <td>{inv.flavour.name}</td>
                    <td className="font-bold text-brand-600">{inv.packetsOnHand}</td>
                    <td>{inv.totalReceived}</td>
                    <td>{inv.totalConsumed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'expenses') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <StatCard label="Total Expenses (LRD)" value={`L$ ${Number(data.totalLRD as string || 0).toLocaleString()}`} icon={<TrendingDown size={20} />} color="red" />
          <StatCard label="Total Expenses (USD)" value={`$ ${Number(data.totalUSD as string || 0).toLocaleString()}`} icon={<TrendingDown size={20} />} color="red" />
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="font-semibold text-slate-700">Expense Records</h3>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Currency</th>
                  <th>Method</th>
                  <th>Reference</th>
                </tr>
              </thead>
              <tbody>
                {(data.expenses as Array<{ id: string; expenseDate: string; category: { name: string }; description: string; amount: string; currency: string; paymentMethod: string; reference?: string }>)?.length > 0
                  ? (data.expenses as Array<{ id: string; expenseDate: string; category: { name: string }; description: string; amount: string; currency: string; paymentMethod: string; reference?: string }>).map(e => (
                    <tr key={e.id}>
                      <td>{new Date(e.expenseDate).toLocaleDateString()}</td>
                      <td><span className="badge badge-blue">{e.category?.name}</span></td>
                      <td>{e.description}</td>
                      <td className="font-semibold">{e.currency === 'LRD' ? 'L$' : '$'} {Number(e.amount).toLocaleString()}</td>
                      <td>{e.currency}</td>
                      <td>{e.paymentMethod?.replace('_', ' ')}</td>
                      <td className="text-slate-500 text-xs">{e.reference || '—'}</td>
                    </tr>
                  ))
                  : <tr><td colSpan={7} className="text-center py-8 text-slate-400">No expenses in this period</td></tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'cashier-performance') {
    return (
      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-slate-700">Cashier Performance</h3>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Cashier</th>
                <th>Transactions</th>
                <th>Total Sales</th>
              </tr>
            </thead>
            <tbody>
              {(data as Array<{ cashierId: string; cashier?: { firstName: string; lastName: string }; _count: number; _sum: { total: string } }>)?.length > 0
                ? (data as Array<{ cashierId: string; cashier?: { firstName: string; lastName: string }; _count: number; _sum: { total: string } }>).map(p => (
                  <tr key={p.cashierId}>
                    <td className="font-medium">{p.cashier?.firstName} {p.cashier?.lastName}</td>
                    <td>{p._count}</td>
                    <td className="font-semibold">L$ {Number(p._sum?.total || 0).toLocaleString()}</td>
                  </tr>
                ))
                : <tr><td colSpan={3} className="text-center py-8 text-slate-400">No data in this period</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    );
  }



  return null;
}({ sales }: { sales: Record<string, unknown>[] }) {
  if (!sales?.length) return <div className="text-center text-slate-400 py-8">No sales in this period</div>;
  return (
    <div className="card">
      <div className="table-container">
        <table>
          <thead><tr><th>Sale #</th><th>Date</th><th>Cashier</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {sales.slice(0, 50).map((s) => (
              <tr key={s.id as string}>
                <td className="font-mono text-xs text-brand-600">{s.saleNumber as string}</td>
                <td>{new Date(s.saleDate as string).toLocaleDateString()}</td>
                <td>{(s.cashier as { firstName: string })?.firstName} {(s.cashier as { lastName: string })?.lastName}</td>
                <td>{(s.items as unknown[])?.length}</td>
                <td>{s.currency === 'LRD' ? 'L$' : '$'} {Number(s.total).toLocaleString()}</td>
                <td><span className={`badge ${s.paymentStatus === 'PAID' ? 'badge-green' : 'badge-yellow'}`}>{s.paymentStatus as string}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SalesTable({ sales }: { sales: Record<string, unknown>[] }) {
  if (!sales?.length) return <div className="text-center text-slate-400 py-8">No sales in this period</div>;
  return (
    <div className="card">
      <div className="table-container">
        <table>
          <thead><tr><th>Sale #</th><th>Date</th><th>Cashier</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {sales.slice(0, 50).map((s) => (
              <tr key={s.id as string}>
                <td className="font-mono text-xs text-brand-600">{s.saleNumber as string}</td>
                <td>{new Date(s.saleDate as string).toLocaleDateString()}</td>
                <td>{(s.cashier as { firstName: string })?.firstName} {(s.cashier as { lastName: string })?.lastName}</td>
                <td>{(s.items as unknown[])?.length}</td>
                <td>{s.currency === 'LRD' ? 'L$' : '$'} {Number(s.total).toLocaleString()}</td>
                <td><span className={`badge ${s.paymentStatus === 'PAID' ? 'badge-green' : 'badge-yellow'}`}>{s.paymentStatus as string}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
