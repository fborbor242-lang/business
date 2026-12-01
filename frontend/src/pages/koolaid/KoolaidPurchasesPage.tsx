import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import { format } from 'date-fns';
import { useForm } from 'react-hook-form';

export default function KoolaidPurchasesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, watch, reset } = useForm({
    defaultValues: { flavourId: '', supplierId: '', numberOfCartons: 1, packetsPerCarton: 12, purchasePrice: 0, currency: 'LRD', purchaseDate: new Date().toISOString().slice(0, 10), notes: '' },
  });
  const numberOfCartons = watch('numberOfCartons');
  const packetsPerCarton = watch('packetsPerCarton');

  const { data: purchases, isLoading } = useQuery({
    queryKey: queryKeys.koolaid.cartonPurchases,
    queryFn: () => api.get('/koolaid/purchases').then(r => r.data),
  });

  const { data: flavours } = useQuery({
    queryKey: queryKeys.koolaid.flavours,
    queryFn: () => api.get('/koolaid/flavours').then(r => r.data),
  });

  const { data: suppliers } = useQuery({
    queryKey: queryKeys.suppliers,
    queryFn: () => api.get('/suppliers').then(r => r.data),
  });

  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/koolaid/purchases', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.koolaid.cartonPurchases }); qc.invalidateQueries({ queryKey: queryKeys.koolaid.rawInventory }); setOpen(false); reset(); toast.success('Purchase recorded!'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Kool-Aid Carton Purchases</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />Record Purchase</button>
      </div>
      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Date</th><th>Flavour</th><th>Cartons</th><th>Pkts/Carton</th><th>Total Pkts</th><th>Price</th><th>Currency</th><th>Supplier</th></tr></thead>
            <tbody>
              {purchases?.map((p: { id: string; purchaseDate: string; flavour: { name: string }; numberOfCartons: number; packetsPerCarton: number; totalPackets: number; purchasePrice: string; currency: string; supplier?: { name: string } }) => (
                <tr key={p.id}>
                  <td>{format(new Date(p.purchaseDate), 'MMM d, yyyy')}</td>
                  <td className="font-medium">{p.flavour?.name}</td>
                  <td>{p.numberOfCartons}</td>
                  <td>{p.packetsPerCarton}</td>
                  <td className="font-bold text-brand-600">{p.totalPackets}</td>
                  <td>{p.currency === 'LRD' ? 'L$' : '$'} {Number(p.purchasePrice).toLocaleString()}</td>
                  <td>{p.currency}</td>
                  <td>{p.supplier?.name || '—'}</td>
                </tr>
              ))}
              {!purchases?.length && <tr><td colSpan={8} className="text-center py-8 text-slate-400">No purchases yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record Carton Purchase" size="lg">
        <form onSubmit={handleSubmit(d => mutation.mutate(d as Record<string, unknown>))} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Flavour *</label>
              <select {...register('flavourId')} className="select">
                <option value="">Select flavour</option>
                {flavours?.map((f: { id: string; name: string }) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Supplier</label>
              <select {...register('supplierId')} className="select">
                <option value="">— None —</option>
                {suppliers?.map((s: { id: string; name: string }) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Number of Cartons *</label>
              <input {...register('numberOfCartons')} type="number" min="1" className="input" />
            </div>
            <div>
              <label className="label">Packets per Carton *</label>
              <input {...register('packetsPerCarton')} type="number" min="1" className="input" />
            </div>
            <div className="col-span-2 bg-brand-50 rounded-lg p-3 text-sm">
              Total packets: <span className="font-bold text-brand-700">{(numberOfCartons || 0) * (packetsPerCarton || 0)}</span>
            </div>
            <div>
              <label className="label">Purchase Price</label>
              <input {...register('purchasePrice')} type="number" step="0.01" min="0" className="input" />
            </div>
            <div>
              <label className="label">Currency</label>
              <select {...register('currency')} className="select"><option value="LRD">LRD</option><option value="USD">USD</option></select>
            </div>
            <div>
              <label className="label">Purchase Date *</label>
              <input {...register('purchaseDate')} type="date" className="input" />
            </div>
            <div>
              <label className="label">Notes</label>
              <input {...register('notes')} className="input" />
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
