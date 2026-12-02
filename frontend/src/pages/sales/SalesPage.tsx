import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Pagination from '../../components/ui/Pagination';
import { Search, Eye, FileText } from 'lucide-react';
import { format } from 'date-fns';

export default function SalesPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const limit = 20;

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.sales({ page, search, startDate, endDate, limit }),
    queryFn: () => api.get('/sales', { params: { page, search, startDate, endDate, limit } }).then(r => r.data),
  });

  if (isLoading) return <PageLoader />;

  const sales = data?.sales || [];
  const total = data?.total || 0;

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Sales History</h1>
      </div>

      <div className="card" style={{ border: '2px solid #06B6D4' }}>
        <div className="card-header" style={{ borderBottom: '2px solid #06B6D4', backgroundColor: '#ecfeff' }}>
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder="Search by sale number..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <input type="date" className="input w-40" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder="From" />
            <input type="date" className="input w-40" value={endDate} onChange={e => setEndDate(e.target.value)} placeholder="To" />
          </div>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Sale #</th>
                <th>Date</th>
                <th>Cashier</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Method</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sales.map((sale: {
                id: string; saleNumber: string; saleDate: string;
                cashier: { firstName: string; lastName: string };
                customer?: { name: string };
                items: unknown[];
                total: string; amountPaid: string; balance: string;
                currency: string; paymentMethod: string; paymentStatus: string;
              }) => (
                <tr key={sale.id}>
                  <td className="font-mono text-xs text-brand-600">{sale.saleNumber}</td>
                  <td>{format(new Date(sale.saleDate), 'MMM d, h:mm a')}</td>
                  <td>{sale.cashier?.firstName} {sale.cashier?.lastName}</td>
                  <td>{sale.customer?.name || <span className="text-slate-400">Walk-in</span>}</td>
                  <td>{sale.items?.length}</td>
                  <td className="font-semibold">
                    {sale.currency === 'LRD' ? 'L$' : '$'} {Number(sale.total).toLocaleString()}
                  </td>
                  <td>{sale.currency === 'LRD' ? 'L$' : '$'} {Number(sale.amountPaid).toLocaleString()}</td>
                  <td>{sale.paymentMethod.replace('_', ' ')}</td>
                  <td>
                    <span className={`badge ${sale.paymentStatus === 'PAID' ? 'badge-green' : sale.paymentStatus === 'PARTIAL' ? 'badge-yellow' : 'badge-gray'}`}>
                      {sale.paymentStatus}
                    </span>
                  </td>
                  <td>
                    <button onClick={() => navigate(`/sales/${sale.id}`)} className="p-1.5 text-slate-400 hover:text-brand-500">
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {sales.length === 0 && (
                <tr><td colSpan={10} className="text-center py-8 text-slate-400">No sales found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={total} limit={limit} onPageChange={setPage} />
      </div>
    </div>
  );
}
