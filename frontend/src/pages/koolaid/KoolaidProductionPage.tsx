import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { Plus, FlaskConical } from 'lucide-react';
import { format } from 'date-fns';

interface OutputEntry { configId: string; quantity: number; }

export default function KoolaidProductionPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [flavourId, setFlavourId] = useState('');
  const [productionDate, setProductionDate] = useState(new Date().toISOString().slice(0, 10));
  const [packetsUsed, setPacketsUsed] = useState(1);
  const [waterCost, setWaterCost] = useState('');
  const [packagingCost, setPackagingCost] = useState('');
  const [damagedOutput, setDamagedOutput] = useState(0);
  const [notes, setNotes] = useState('');
  const [outputs, setOutputs] = useState<OutputEntry[]>([{ configId: '', quantity: 0 }]);

  const { data: productions, isLoading } = useQuery({
    queryKey: queryKeys.koolaid.productions({}),
    queryFn: () => api.get('/koolaid/productions').then(r => r.data),
  });

  const { data: flavours } = useQuery({ queryKey: queryKeys.koolaid.flavours, queryFn: () => api.get('/koolaid/flavours').then(r => r.data) });
  const { data: configs } = useQuery({ queryKey: queryKeys.koolaid.configs, queryFn: () => api.get('/koolaid/configs').then(r => r.data) });
  const { data: rawInv } = useQuery({ queryKey: queryKeys.koolaid.rawInventory, queryFn: () => api.get('/koolaid/raw-inventory').then(r => r.data) });

  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/koolaid/productions', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['koolaid'] });
      setOpen(false);
      toast.success('Production batch recorded!');
    },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const selectedRawInv = rawInv?.find((r: { flavour: { id: string }; packetsOnHand: number }) => r.flavour?.id === flavourId);

  function submit() {
    const validOutputs = outputs.filter(o => o.configId && o.quantity > 0);
    if (validOutputs.length === 0) { toast.error('Add at least one output'); return; }
    mutation.mutate({ flavourId, productionDate, packetsUsed, waterCost: waterCost || undefined, packagingCost: packagingCost || undefined, damagedOutput, notes, outputs: validOutputs });
  }

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Kool-Aid Production</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />Record Batch</button>
      </div>

      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Batch #</th><th>Date</th><th>Flavour</th><th>Packets Used</th><th>Outputs</th><th>Total Cost</th><th>Damaged</th></tr></thead>
            <tbody>
              {productions?.productions?.map((p: { id: string; batchNumber: string; productionDate: string; flavour: { name: string }; packetsUsed: number; outputs: Array<{ config: { name: string }; quantity: number }>; totalCost: string; damagedOutput: number }) => (
                <tr key={p.id}>
                  <td className="font-mono text-xs text-brand-600">{p.batchNumber}</td>
                  <td>{format(new Date(p.productionDate), 'MMM d, yyyy')}</td>
                  <td className="font-medium">{p.flavour?.name}</td>
                  <td>{p.packetsUsed}</td>
                  <td className="text-sm">
                    {p.outputs?.map(o => `${o.quantity} × ${o.config?.name}`).join(', ')}
                  </td>
                  <td>L$ {Number(p.totalCost).toLocaleString()}</td>
                  <td className={p.damagedOutput > 0 ? 'text-red-500 font-semibold' : ''}>{p.damagedOutput}</td>
                </tr>
              ))}
              {!productions?.productions?.length && <tr><td colSpan={7} className="text-center py-8 text-slate-400">No production batches yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record Production Batch" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Flavour *</label>
              <select className="select" value={flavourId} onChange={e => setFlavourId(e.target.value)}>
                <option value="">Select flavour</option>
                {flavours?.map((f: { id: string; name: string }) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              {selectedRawInv && (
                <p className="text-xs text-brand-600 mt-1">Available: {selectedRawInv.packetsOnHand} packets</p>
              )}
            </div>
            <div>
              <label className="label">Production Date *</label>
              <input type="date" className="input" value={productionDate} onChange={e => setProductionDate(e.target.value)} />
            </div>
            <div>
              <label className="label">Packets Used *</label>
              <input type="number" min="1" className="input" value={packetsUsed} onChange={e => setPacketsUsed(parseInt(e.target.value))} />
            </div>
            <div>
              <label className="label">Water Cost (optional)</label>
              <input type="number" step="0.01" className="input" value={waterCost} onChange={e => setWaterCost(e.target.value)} placeholder="L$ 0.00" />
            </div>
            <div>
              <label className="label">Packaging Cost (optional)</label>
              <input type="number" step="0.01" className="input" value={packagingCost} onChange={e => setPackagingCost(e.target.value)} placeholder="L$ 0.00" />
            </div>
            <div>
              <label className="label">Damaged Output</label>
              <input type="number" min="0" className="input" value={damagedOutput} onChange={e => setDamagedOutput(parseInt(e.target.value))} />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Outputs (Bottles / Sachets)</label>
              <button onClick={() => setOutputs(o => [...o, { configId: '', quantity: 0 }])} className="text-xs text-brand-500 hover:text-brand-600 font-medium">
                + Add Output
              </button>
            </div>
            <div className="space-y-2">
              {outputs.map((out, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select className="select flex-1" value={out.configId} onChange={e => setOutputs(o => o.map((x, j) => j === i ? { ...x, configId: e.target.value } : x))}>
                    <option value="">Select config</option>
                    {configs?.map((c: { id: string; name: string; type: string }) => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
                  </select>
                  <input type="number" min="0" placeholder="Qty" className="input w-24" value={out.quantity || ''} onChange={e => setOutputs(o => o.map((x, j) => j === i ? { ...x, quantity: parseInt(e.target.value) || 0 } : x))} />
                  {outputs.length > 1 && (
                    <button onClick={() => setOutputs(o => o.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-500 px-2">×</button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea className="input" rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={submit} disabled={!flavourId || mutation.isPending} className="btn-primary">
              <FlaskConical size={16} />
              {mutation.isPending ? 'Recording...' : 'Record Batch'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
