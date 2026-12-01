import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Pagination from '../../components/ui/Pagination';
import { format } from 'date-fns';

export default function StockMovementsPage() {
  const [page, setPage] = useState(1);
  const limit = 25;

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.stockMovements({ page, limit }),
    queryFn: () => api.get('/stock/movements', { params: { page, limit } }).then(r => r.data),
  });

  if (isLoading) return <PageLoader />;

  const movements = data?.movements || [];

  return (
    <div className="space-y-5">
      <h1 className="page-title">Stock Movements</h1>
      <div className="card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Product</th>
                <th>Type</th>
                <th>Quantity</th>
                <th>Before</th>
                <th>After</th>
                <th>Reference</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m: { id: string; createdAt: string; product: { name: string }; movementType: string; quantity: string; balanceBefore: string; balanceAfter: string; referenceType?: string }) => (
                <tr key={m.id}>
                  <td>{format(new Date(m.createdAt), 'MMM d, h:mm a')}</td>
                  <td className="font-medium">{m.product?.name}</td>
                  <td><span className="badge badge-blue text-xs">{m.movementType.replace('_', ' ')}</span></td>
                  <td className={Number(m.quantity) >= 0 ? 'text-emerald-600 font-semibold' : 'text-red-500 font-semibold'}>
                    {Number(m.quantity) >= 0 ? '+' : ''}{Number(m.quantity).toFixed(2)}
                  </td>
                  <td>{Number(m.balanceBefore).toFixed(2)}</td>
                  <td>{Number(m.balanceAfter).toFixed(2)}</td>
                  <td className="text-xs text-slate-500">{m.referenceType || '—'}</td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr><td colSpan={7} className="text-center py-8 text-slate-400">No movements found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={data?.total || 0} limit={limit} onPageChange={setPage} />
      </div>
    </div>
  );
}
