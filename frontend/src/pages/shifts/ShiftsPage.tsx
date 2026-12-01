import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { Clock, Play, StopCircle, CheckSquare } from 'lucide-react';
import { format } from 'date-fns';
import { useAuthStore } from '../../store/auth.store';

export default function ShiftsPage() {
  const qc = useQueryClient();
  const user = useAuthStore(s => s.user);
  const isAdmin = user?.role === 'ADMIN';
  const [openShiftModal, setOpenShiftModal] = useState(false);
  const [closeShiftModal, setCloseShiftModal] = useState(false);
  const [selectedShift, setSelectedShift] = useState<Record<string, unknown> | null>(null);
  const [openingCashLRD, setOpeningCashLRD] = useState('0');
  const [openingCashUSD, setOpeningCashUSD] = useState('0');
  const [actualClosingLRD, setActualClosingLRD] = useState('0');
  const [actualClosingUSD, setActualClosingUSD] = useState('0');
  const [notes, setNotes] = useState('');

  const { data: shifts, isLoading } = useQuery({ queryKey: queryKeys.shifts, queryFn: () => api.get('/shifts').then(r => r.data) });

  const openMutation = useMutation({
    mutationFn: () => api.post('/shifts', { openingCashLRD: parseFloat(openingCashLRD), openingCashUSD: parseFloat(openingCashUSD) }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.shifts }); setOpenShiftModal(false); toast.success('Shift opened!'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const closeMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/shifts/${id}/close`, { actualClosingLRD: parseFloat(actualClosingLRD), actualClosingUSD: parseFloat(actualClosingUSD), notes }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.shifts }); setCloseShiftModal(false); toast.success('Shift closed!'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  const reviewMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/shifts/${id}/review`).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.shifts }); toast.success('Shift reviewed!'); },
    onError: () => toast.error('Failed'),
  });

  const myOpenShift = shifts?.find((s: { status: string; cashierId: string }) => s.status === 'OPEN' && s.cashierId === user?.id);

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Cashier Shifts</h1>
        <div className="flex gap-2">
          {!myOpenShift && <button onClick={() => setOpenShiftModal(true)} className="btn-primary"><Play size={16} />Open Shift</button>}
          {myOpenShift && (
            <button onClick={() => { setSelectedShift(myOpenShift as unknown as Record<string, unknown>); setCloseShiftModal(true); }} className="btn-danger">
              <StopCircle size={16} />Close My Shift
            </button>
          )}
        </div>
      </div>

      {myOpenShift && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
          <Clock size={20} className="text-green-600" />
          <div>
            <div className="font-semibold text-green-800">Your shift is open</div>
            <div className="text-sm text-green-600">Opened at {format(new Date(myOpenShift.openedAt), 'h:mm a')}</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Cashier</th><th>Opened</th><th>Closed</th><th>Opening LRD</th><th>Expected Close LRD</th><th>Actual Close LRD</th><th>Difference</th><th>Status</th>{isAdmin && <th></th>}</tr></thead>
            <tbody>
              {shifts?.map((s: { id: string; cashier: { firstName: string; lastName: string }; openedAt: string; closedAt?: string; openingCashLRD: string; expectedClosingLRD: string; actualClosingLRD: string; differenceLRD: string; status: string }) => (
                <tr key={s.id}>
                  <td>{s.cashier?.firstName} {s.cashier?.lastName}</td>
                  <td>{format(new Date(s.openedAt), 'MMM d, h:mm a')}</td>
                  <td>{s.closedAt ? format(new Date(s.closedAt), 'MMM d, h:mm a') : '—'}</td>
                  <td>L$ {Number(s.openingCashLRD).toLocaleString()}</td>
                  <td>L$ {Number(s.expectedClosingLRD).toLocaleString()}</td>
                  <td>L$ {Number(s.actualClosingLRD).toLocaleString()}</td>
                  <td className={Number(s.differenceLRD) !== 0 ? (Number(s.differenceLRD) < 0 ? 'text-red-500 font-semibold' : 'text-emerald-600 font-semibold') : ''}>
                    {Number(s.differenceLRD) !== 0 ? `L$ ${Number(s.differenceLRD).toLocaleString()}` : '—'}
                  </td>
                  <td><span className={`badge ${s.status === 'OPEN' ? 'badge-green' : s.status === 'REVIEWED' ? 'badge-blue' : 'badge-gray'}`}>{s.status}</span></td>
                  {isAdmin && (
                    <td>
                      {s.status === 'CLOSED' && (
                        <button onClick={() => reviewMutation.mutate(s.id)} className="text-xs btn-secondary py-1 px-2">
                          <CheckSquare size={12} />Review
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
              {!shifts?.length && <tr><td colSpan={isAdmin ? 9 : 8} className="text-center py-8 text-slate-400">No shifts yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={openShiftModal} onClose={() => setOpenShiftModal(false)} title="Open Shift" size="sm">
        <div className="space-y-4">
          <div><label className="label">Opening Cash (LRD)</label><input type="number" step="0.01" className="input" value={openingCashLRD} onChange={e => setOpeningCashLRD(e.target.value)} /></div>
          <div><label className="label">Opening Cash (USD)</label><input type="number" step="0.01" className="input" value={openingCashUSD} onChange={e => setOpeningCashUSD(e.target.value)} /></div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpenShiftModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={() => openMutation.mutate()} disabled={openMutation.isPending} className="btn-primary"><Play size={16} />Open Shift</button>
          </div>
        </div>
      </Modal>

      <Modal open={closeShiftModal} onClose={() => setCloseShiftModal(false)} title="Close Shift" size="sm">
        <div className="space-y-4">
          <div><label className="label">Actual Cash on Hand (LRD)</label><input type="number" step="0.01" className="input" value={actualClosingLRD} onChange={e => setActualClosingLRD(e.target.value)} /></div>
          <div><label className="label">Actual Cash on Hand (USD)</label><input type="number" step="0.01" className="input" value={actualClosingUSD} onChange={e => setActualClosingUSD(e.target.value)} /></div>
          <div><label className="label">Notes</label><textarea className="input" rows={2} value={notes} onChange={e => setNotes(e.target.value)} /></div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setCloseShiftModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={() => selectedShift && closeMutation.mutate(selectedShift.id as string)} disabled={closeMutation.isPending} className="btn-danger"><StopCircle size={16} />Close Shift</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
