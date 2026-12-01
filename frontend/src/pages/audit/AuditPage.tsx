import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Pagination from '../../components/ui/Pagination';
import { format } from 'date-fns';

export default function AuditPage() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState('');
  const limit = 25;

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.audit({ page, entity, limit }),
    queryFn: () => api.get('/audit', { params: { page, entity: entity || undefined, limit } }).then(r => r.data),
  });

  if (isLoading) return <PageLoader />;
  const logs = data?.logs || [];

  const entities = ['Sale', 'Product', 'User', 'KoolaidProduction', 'KoolaidCartonPurchase', 'Purchase', 'Refund', 'Expense', 'CompanySettings', 'ExchangeRate', 'DebtPayment'];

  return (
    <div className="space-y-5">
      <h1 className="page-title">Audit Log</h1>
      <div className="card">
        <div className="card-header">
          <select className="select w-48" value={entity} onChange={e => { setEntity(e.target.value); setPage(1); }}>
            <option value="">All entities</option>
            {entities.map(e => <option key={e} value={e}>{e}</option>)}
          </select>
        </div>
        <div className="table-container">
          <table>
            <thead><tr><th>Date</th><th>User</th><th>Action</th><th>Entity</th><th>Entity ID</th><th>Details</th></tr></thead>
            <tbody>
              {logs.map((log: { id: string; createdAt: string; user: { username: string }; action: string; entity: string; entityId?: string; newValue?: Record<string, unknown>; reason?: string }) => (
                <tr key={log.id}>
                  <td className="text-xs">{format(new Date(log.createdAt), 'MMM d, h:mm:ss a')}</td>
                  <td className="font-mono text-xs">{log.user?.username}</td>
                  <td><span className={`badge ${log.action === 'CREATE' ? 'badge-green' : log.action === 'DELETE' ? 'badge-red' : log.action === 'LOGIN' ? 'badge-blue' : 'badge-gray'}`}>{log.action}</span></td>
                  <td className="text-sm">{log.entity}</td>
                  <td className="font-mono text-xs text-slate-400">{log.entityId?.slice(0, 8)}...</td>
                  <td className="text-xs text-slate-500 max-w-48 truncate">{log.reason || (log.newValue ? JSON.stringify(log.newValue).slice(0, 60) : '—')}</td>
                </tr>
              ))}
              {!logs.length && <tr><td colSpan={6} className="text-center py-8 text-slate-400">No audit logs</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={data?.total || 0} limit={limit} onPageChange={setPage} />
      </div>
    </div>
  );
}
