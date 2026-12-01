import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { Check, X, Plus, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import { useAuthStore } from '../../store/auth.store';

export default function RefundsPage() {
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const isAdmin = user?.role === 'ADMIN';
  const [open, setOpen] = useState(false);
  const [saleId, setSaleId] = useState('');
  const [reason, setReason] = useState('');
  const [refundAmount, setRefundAmount] = useState('');
  const [currency, setCurrency] = useState('LRD');
  const [isResellable, setIsResellable] = useState(false);
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.refunds({}),
    queryFn: () => api.get('/refunds').then(r => r.data),
  });

  const requestMutation = useMutation({
    mutationFn: () => api.post('/refunds', { saleId, reason, refundAmount: parseFloat(refundAmount), currency, isResellable, notes, items: [] }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['refunds'] }); setOpen(false); toast.success('Refund request submitted'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'APPROVE' | 'REJECT' }) =>
      api.patch(`/refunds/${id}/review`, { action }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['refunds'] }); toast.success('Refund reviewed!'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  if (isLoading) return <PageLoader />;
  const refunds = data?.refunds || [];

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Refunds</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />Request Refund</button>
      </div>
      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Refund #</th><th>Sale</th><th>Amount</th><th>Reason</th><th>Requested</th><th>Status</th>{isAdmin && <th>Actions</th>}</tr></thead>
            <tbody>
              {refunds.map((r: { id: string; refundNumber: string; sale: { saleNumber: string }; refundAmount: string; currency: string; reason: string; requestedAt: string; status: string }) => (
                <tr key={r.id}>
                  <td className="font-mono text-xs text-brand-600">{r.refundNumber}</td>
                  <td className="text-xs">{r.sale?.saleNumber}</td>
                  <td className="font-semibold">{r.currency === 'LRD' ? 'L$' : '$'} {Number(r.refundAmount).toLocaleString()}</td>
                  <td className="text-sm text-slate-600 max-w-32 truncate">{r.reason}</td>
                  <td>{format(new Date(r.requestedAt), 'MMM d')}</td>
                  <td><span className={`badge ${r.status === 'APPROVED' ? 'badge-green' : r.status === 'REJECTED' ? 'badge-red' : 'badge-yellow'}`}>{r.status}</span></td>
                  {isAdmin && (
                    <td>
                      {r.status === 'PENDING' && (
                        <div className="flex gap-1">
                          <button onClick={() => reviewMutation.mutate({ id: r.id, action: 'APPROVE' })} className="p-1.5 text-emerald-500 hover:bg-emerald-50 rounded">
                            <Check size={14} />
                          </button>
                          <button onClick={() => reviewMutation.mutate({ id: r.id, action: 'REJECT' })} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                            <X size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {!refunds.length && <tr><td colSpan={isAdmin ? 7 : 6} className="text-center py-8 text-slate-400">No refunds yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Request Refund" size="sm">
        <div className="space-y-4">
          <div>
            <label className="label">Sale ID *</label>
            <input className="input" value={saleId} onChange={e => setSaleId(e.target.value)} placeholder="Enter sale ID" />
          </div>
          <div>
            <label className="label">Reason *</label>
            <textarea className="input" rows={2} value={reason} onChange={e => setReason(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Amount *</label>
              <input type="number" step="0.01" min="0" className="input" value={refundAmount} onChange={e => setRefundAmount(e.target.value)} />
            </div>
            <div>
              <label className="label">Currency</label>
              <select className="select" value={currency} onChange={e => setCurrency(e.target.value)}>
                <option value="LRD">LRD</option><option value="USD">USD</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={isResellable} onChange={e => setIsResellable(e.target.checked)} className="rounded" />
            Product is resellable (restock)
          </label>
          <div>
            <label className="label">Notes</label>
            <input className="input" value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={() => requestMutation.mutate()} disabled={!saleId || !reason || !refundAmount || requestMutation.isPending} className="btn-primary">
              <RotateCcw size={16} />Submit Request
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
