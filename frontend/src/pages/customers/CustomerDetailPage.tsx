import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { ArrowLeft, DollarSign } from 'lucide-react';
import { format } from 'date-fns';
import { useState } from 'react';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [payOpen, setPayOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('LRD');
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [saleId, setSaleId] = useState('');
  const [notes, setNotes] = useState('');

  const { data: customer, isLoading } = useQuery({
    queryKey: queryKeys.customer(id!),
    queryFn: () => api.get(`/customers/${id}`).then(r => r.data),
  });

  const payMutation = useMutation({
    mutationFn: () => api.post('/customers/payments', { customerId: id, saleId: saleId || undefined, amount: parseFloat(amount), currency, paymentMethod, notes }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.customer(id!) }); setPayOpen(false); setAmount(''); toast.success('Payment recorded!'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  if (isLoading) return <PageLoader />;
  if (!customer) return <div className="text-red-500 p-4">Customer not found</div>;

  const unpaidSales = customer.sales?.filter((s: { paymentStatus: string }) => s.paymentStatus !== 'PAID') || [];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/customers')} className="btn-secondary"><ArrowLeft size={16} />Back</button>
        <h1 className="page-title">{customer.name}</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="stat-label">Debt (LRD)</div>
          <div className="stat-value text-amber-600">L$ {Number(customer.totalDebtLRD).toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Debt (USD)</div>
          <div className="stat-value text-amber-600">$ {Number(customer.totalDebtUSD).toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Paid (LRD)</div>
          <div className="stat-value text-emerald-600">L$ {Number(customer.totalPaidLRD).toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Credit Limit</div>
          <div className="stat-value">L$ {Number(customer.creditLimit).toLocaleString()}</div>
        </div>
      </div>

      <div className="card p-4 grid grid-cols-2 gap-3 text-sm">
        <div><span className="text-slate-500">Phone:</span> {customer.phone || '—'}</div>
        <div><span className="text-slate-500">Email:</span> {customer.email || '—'}</div>
        <div><span className="text-slate-500">Address:</span> {customer.address || '—'}</div>
        <div><span className="text-slate-500">Notes:</span> {customer.notes || '—'}</div>
      </div>

      {Number(customer.totalDebtLRD) > 0 || Number(customer.totalDebtUSD) > 0 ? (
        <div className="flex justify-end">
          <button onClick={() => setPayOpen(true)} className="btn-primary">
            <DollarSign size={16} />Record Payment
          </button>
        </div>
      ) : null}

      <div className="card">
        <div className="card-header"><h3>Recent Sales</h3></div>
        <div className="table-container">
          <table>
            <thead><tr><th>Sale #</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr></thead>
            <tbody>
              {customer.sales?.slice(0, 10).map((s: { id: string; saleNumber: string; saleDate: string; total: string; amountPaid: string; balance: string; currency: string; paymentStatus: string }) => (
                <tr key={s.id}>
                  <td className="font-mono text-xs text-brand-600">{s.saleNumber}</td>
                  <td>{format(new Date(s.saleDate), 'MMM d, yyyy')}</td>
                  <td>{s.currency === 'LRD' ? 'L$' : '$'} {Number(s.total).toLocaleString()}</td>
                  <td>{Number(s.amountPaid).toLocaleString()}</td>
                  <td className={Number(s.balance) > 0 ? 'text-amber-600 font-semibold' : ''}>{Number(s.balance).toLocaleString()}</td>
                  <td><span className={`badge ${s.paymentStatus === 'PAID' ? 'badge-green' : 'badge-yellow'}`}>{s.paymentStatus}</span></td>
                </tr>
              ))}
              {!customer.sales?.length && <tr><td colSpan={6} className="text-center py-6 text-slate-400">No sales yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>Recent Payments</h3></div>
        <div className="table-container">
          <table>
            <thead><tr><th>Date</th><th>Amount</th><th>Currency</th><th>Method</th><th>Notes</th></tr></thead>
            <tbody>
              {customer.payments?.slice(0, 10).map((p: { id: string; paidAt: string; amount: string; currency: string; paymentMethod: string; notes?: string }) => (
                <tr key={p.id}>
                  <td>{format(new Date(p.paidAt), 'MMM d, yyyy')}</td>
                  <td className="font-semibold text-emerald-600">{p.currency === 'LRD' ? 'L$' : '$'} {Number(p.amount).toLocaleString()}</td>
                  <td>{p.currency}</td>
                  <td>{p.paymentMethod.replace('_', ' ')}</td>
                  <td className="text-slate-500">{p.notes || '—'}</td>
                </tr>
              ))}
              {!customer.payments?.length && <tr><td colSpan={5} className="text-center py-6 text-slate-400">No payments yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record Payment" size="sm">
        <div className="space-y-4">
          <div>
            <label className="label">Link to Sale (optional)</label>
            <select className="select" value={saleId} onChange={e => setSaleId(e.target.value)}>
              <option value="">— General payment —</option>
              {unpaidSales.map((s: { id: string; saleNumber: string; balance: string; currency: string }) => (
                <option key={s.id} value={s.id}>{s.saleNumber} — Balance: {s.currency === 'LRD' ? 'L$' : '$'} {Number(s.balance).toLocaleString()}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Amount *</label>
              <input type="number" step="0.01" min="0" className="input" value={amount} onChange={e => setAmount(e.target.value)} />
            </div>
            <div>
              <label className="label">Currency</label>
              <select className="select" value={currency} onChange={e => setCurrency(e.target.value)}>
                <option value="LRD">LRD</option><option value="USD">USD</option>
              </select>
            </div>
            <div>
              <label className="label">Method</label>
              <select className="select" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                <option value="CASH">Cash</option><option value="MOBILE_MONEY">Mobile Money</option>
              </select>
            </div>
            <div>
              <label className="label">Notes</label>
              <input className="input" value={notes} onChange={e => setNotes(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setPayOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={() => payMutation.mutate()} disabled={!amount || payMutation.isPending} className="btn-primary">Record Payment</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
