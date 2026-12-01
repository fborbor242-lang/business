import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import toast from 'react-hot-toast';
import { Plus, Search, Eye } from 'lucide-react';
import { useForm } from 'react-hook-form';

export default function CustomersPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const limit = 20;

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.customers({ page, search, limit }),
    queryFn: () => api.get('/customers', { params: { page, search, limit } }).then(r => r.data),
  });

  const { register, handleSubmit, reset } = useForm({ defaultValues: { name: '', phone: '', email: '', address: '', creditLimit: 0, notes: '' } });

  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/customers', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['customers'] }); setOpen(false); reset(); toast.success('Customer created!'); },
    onError: () => toast.error('Failed to create customer'),
  });

  if (isLoading) return <PageLoader />;
  const customers = data?.customers || [];

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Customers</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />New Customer</button>
      </div>
      <div className="card">
        <div className="card-header">
          <div className="relative max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Search customers..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>
        <div className="table-container">
          <table>
            <thead><tr><th>Name</th><th>Phone</th><th>Debt (LRD)</th><th>Debt (USD)</th><th>Paid (LRD)</th><th>Credit Limit</th><th></th></tr></thead>
            <tbody>
              {customers.map((c: { id: string; name: string; phone?: string; totalDebtLRD: string; totalDebtUSD: string; totalPaidLRD: string; creditLimit: string }) => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td>
                  <td>{c.phone || '—'}</td>
                  <td className={Number(c.totalDebtLRD) > 0 ? 'text-amber-600 font-semibold' : ''}>
                    {Number(c.totalDebtLRD) > 0 ? `L$ ${Number(c.totalDebtLRD).toLocaleString()}` : '—'}
                  </td>
                  <td className={Number(c.totalDebtUSD) > 0 ? 'text-amber-600 font-semibold' : ''}>
                    {Number(c.totalDebtUSD) > 0 ? `$ ${Number(c.totalDebtUSD).toLocaleString()}` : '—'}
                  </td>
                  <td>L$ {Number(c.totalPaidLRD).toLocaleString()}</td>
                  <td>{Number(c.creditLimit) > 0 ? `L$ ${Number(c.creditLimit).toLocaleString()}` : '—'}</td>
                  <td><button onClick={() => navigate(`/customers/${c.id}`)} className="p-1.5 text-slate-400 hover:text-brand-500"><Eye size={16} /></button></td>
                </tr>
              ))}
              {!customers.length && <tr><td colSpan={7} className="text-center py-8 text-slate-400">No customers yet</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={data?.total || 0} limit={limit} onPageChange={setPage} />
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New Customer" size="md">
        <form onSubmit={handleSubmit(d => mutation.mutate(d as Record<string, unknown>))} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><label className="label">Name *</label><input {...register('name')} className="input" required /></div>
            <div><label className="label">Phone</label><input {...register('phone')} className="input" /></div>
            <div><label className="label">Email</label><input {...register('email')} type="email" className="input" /></div>
            <div className="col-span-2"><label className="label">Address</label><input {...register('address')} className="input" /></div>
            <div><label className="label">Credit Limit (LRD)</label><input {...register('creditLimit')} type="number" min="0" className="input" /></div>
            <div><label className="label">Notes</label><input {...register('notes')} className="input" /></div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
