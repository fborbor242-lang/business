import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';

export default function SuppliersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset } = useForm({ defaultValues: { name: '', contactName: '', phone: '', email: '', address: '', notes: '' } });

  const { data: suppliers, isLoading } = useQuery({ queryKey: queryKeys.suppliers, queryFn: () => api.get('/suppliers').then(r => r.data) });

  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/suppliers', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.suppliers }); setOpen(false); reset(); toast.success('Supplier created!'); },
    onError: () => toast.error('Failed'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Suppliers</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />New Supplier</button>
      </div>
      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th>Balance LRD</th><th>Balance USD</th></tr></thead>
            <tbody>
              {suppliers?.map((s: { id: string; name: string; contactName?: string; phone?: string; email?: string; balanceLRD: string; balanceUSD: string }) => (
                <tr key={s.id}>
                  <td className="font-medium">{s.name}</td>
                  <td>{s.contactName || '—'}</td>
                  <td>{s.phone || '—'}</td>
                  <td>{s.email || '—'}</td>
                  <td>{Number(s.balanceLRD) > 0 ? `L$ ${Number(s.balanceLRD).toLocaleString()}` : '—'}</td>
                  <td>{Number(s.balanceUSD) > 0 ? `$ ${Number(s.balanceUSD).toLocaleString()}` : '—'}</td>
                </tr>
              ))}
              {!suppliers?.length && <tr><td colSpan={6} className="text-center py-8 text-slate-400">No suppliers yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New Supplier" size="md">
        <form onSubmit={handleSubmit(d => mutation.mutate(d as Record<string, unknown>))} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><label className="label">Name *</label><input {...register('name')} className="input" required /></div>
            <div><label className="label">Contact Name</label><input {...register('contactName')} className="input" /></div>
            <div><label className="label">Phone</label><input {...register('phone')} className="input" /></div>
            <div><label className="label">Email</label><input {...register('email')} type="email" className="input" /></div>
            <div><label className="label">Address</label><input {...register('address')} className="input" /></div>
            <div className="col-span-2"><label className="label">Notes</label><textarea {...register('notes')} className="input" rows={2} /></div>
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
