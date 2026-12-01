import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';

export default function ExpensesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.expenses({ page, limit }),
    queryFn: () => api.get('/expenses', { params: { page, limit } }).then(r => r.data),
  });

  const { data: categories } = useQuery({
    queryKey: queryKeys.expenseCategories,
    queryFn: () => api.get('/expenses/categories').then(r => r.data),
  });

  const { register, handleSubmit, reset } = useForm({
    defaultValues: { categoryId: '', description: '', amount: 0, currency: 'LRD', paymentMethod: 'CASH', expenseDate: new Date().toISOString().slice(0, 10), reference: '', notes: '' },
  });

  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/expenses', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['expenses'] }); setOpen(false); reset(); toast.success('Expense recorded!'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  if (isLoading) return <PageLoader />;
  const expenses = data?.expenses || [];

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Expenses</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />Record Expense</button>
      </div>
      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Amount</th><th>Method</th><th>Reference</th></tr></thead>
            <tbody>
              {expenses.map((e: { id: string; expenseDate: string; category: { name: string }; description: string; amount: string; currency: string; paymentMethod: string; reference?: string }) => (
                <tr key={e.id}>
                  <td>{format(new Date(e.expenseDate), 'MMM d, yyyy')}</td>
                  <td><span className="badge badge-blue">{e.category?.name}</span></td>
                  <td>{e.description}</td>
                  <td className="font-semibold">{e.currency === 'LRD' ? 'L$' : '$'} {Number(e.amount).toLocaleString()}</td>
                  <td>{e.paymentMethod.replace('_', ' ')}</td>
                  <td className="text-slate-500 text-xs">{e.reference || '—'}</td>
                </tr>
              ))}
              {!expenses.length && <tr><td colSpan={6} className="text-center py-8 text-slate-400">No expenses yet</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={data?.total || 0} limit={limit} onPageChange={setPage} />
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Record Expense" size="md">
        <form onSubmit={handleSubmit(d => mutation.mutate(d as Record<string, unknown>))} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Category *</label>
              <select {...register('categoryId')} className="select" required>
                <option value="">Select category</option>
                {categories?.map((c: { id: string; name: string }) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Date *</label>
              <input {...register('expenseDate')} type="date" className="input" required />
            </div>
            <div className="col-span-2">
              <label className="label">Description *</label>
              <input {...register('description')} className="input" required />
            </div>
            <div>
              <label className="label">Amount *</label>
              <input {...register('amount')} type="number" step="0.01" min="0" className="input" required />
            </div>
            <div>
              <label className="label">Currency</label>
              <select {...register('currency')} className="select"><option value="LRD">LRD</option><option value="USD">USD</option></select>
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select {...register('paymentMethod')} className="select"><option value="CASH">Cash</option><option value="MOBILE_MONEY">Mobile Money</option></select>
            </div>
            <div>
              <label className="label">Reference</label>
              <input {...register('reference')} className="input" />
            </div>
            <div className="col-span-2">
              <label className="label">Notes</label>
              <textarea {...register('notes')} className="input" rows={2} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
