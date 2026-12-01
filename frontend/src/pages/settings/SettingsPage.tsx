import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import toast from 'react-hot-toast';
import { Save, Plus } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function SettingsPage() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useQuery({ queryKey: queryKeys.settings, queryFn: () => api.get('/settings').then(r => r.data) });
  const { data: rates } = useQuery({ queryKey: queryKeys.exchangeRates, queryFn: () => api.get('/settings/exchange-rates').then(r => r.data) });

  const [form, setForm] = useState({ businessName: '', location: '', phone: '', country: '', receiptHeader: '', receiptFooter: '', taxEnabled: false, taxRate: '0' });
  const [newRate, setNewRate] = useState({ fromCurrency: 'USD', toCurrency: 'LRD', rate: '', notes: '' });
  const [rateOpen, setRateOpen] = useState(false);

  useEffect(() => {
    if (settings) setForm({ businessName: settings.businessName, location: settings.location, phone: settings.phone, country: settings.country, receiptHeader: settings.receiptHeader || '', receiptFooter: settings.receiptFooter || '', taxEnabled: settings.taxEnabled, taxRate: settings.taxRate?.toString() || '0' });
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () => api.put('/settings', form).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.settings }); toast.success('Settings saved!'); },
    onError: () => toast.error('Failed to save'),
  });

  const rateMutation = useMutation({
    mutationFn: () => api.post('/settings/exchange-rates', newRate).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.exchangeRates }); setRateOpen(false); toast.success('Exchange rate added!'); },
    onError: () => toast.error('Failed'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="page-title">Company Settings</h1>
      <div className="card p-6 space-y-4">
        <h3 className="font-semibold text-slate-700">Business Information</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2"><label className="label">Business Name</label><input className="input" value={form.businessName} onChange={e => setForm(f => ({ ...f, businessName: e.target.value }))} /></div>
          <div className="col-span-2"><label className="label">Location / Address</label><input className="input" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
          <div><label className="label">Country</label><input className="input" value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} /></div>
          <div className="col-span-2"><label className="label">Receipt Header</label><textarea className="input" rows={2} value={form.receiptHeader} onChange={e => setForm(f => ({ ...f, receiptHeader: e.target.value }))} /></div>
          <div className="col-span-2"><label className="label">Receipt Footer</label><textarea className="input" rows={2} value={form.receiptFooter} onChange={e => setForm(f => ({ ...f, receiptFooter: e.target.value }))} /></div>
          <div className="flex items-center gap-2 col-span-2">
            <input type="checkbox" id="taxEnabled" checked={form.taxEnabled} onChange={e => setForm(f => ({ ...f, taxEnabled: e.target.checked }))} className="rounded" />
            <label htmlFor="taxEnabled" className="text-sm text-slate-700">Enable Tax</label>
            {form.taxEnabled && (
              <input type="number" step="0.01" min="0" max="100" className="input w-24 ml-3" placeholder="Tax %" value={form.taxRate} onChange={e => setForm(f => ({ ...f, taxRate: e.target.value }))} />
            )}
          </div>
        </div>
        <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="btn-primary">
          <Save size={16} />{saveMutation.isPending ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-700">Exchange Rates</h3>
          <button onClick={() => setRateOpen(true)} className="btn-secondary text-sm"><Plus size={14} />Add Rate</button>
        </div>
        <div className="table-container">
          <table>
            <thead><tr><th>From</th><th>To</th><th>Rate</th><th>Date</th></tr></thead>
            <tbody>
              {rates?.slice(0, 10).map((r: { id: string; fromCurrency: string; toCurrency: string; rate: string; effectiveAt: string }) => (
                <tr key={r.id}>
                  <td>{r.fromCurrency}</td>
                  <td>{r.toCurrency}</td>
                  <td className="font-semibold">{Number(r.rate).toLocaleString()}</td>
                  <td>{new Date(r.effectiveAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {!rates?.length && <tr><td colSpan={4} className="text-center py-4 text-slate-400">No rates set</td></tr>}
            </tbody>
          </table>
        </div>
        {rateOpen && (
          <div className="border rounded-xl p-4 space-y-3">
            <h4 className="font-medium">New Exchange Rate</h4>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="label">From</label>
                <select className="select" value={newRate.fromCurrency} onChange={e => setNewRate(r => ({ ...r, fromCurrency: e.target.value }))}>
                  <option value="USD">USD</option><option value="LRD">LRD</option>
                </select>
              </div>
              <div>
                <label className="label">To</label>
                <select className="select" value={newRate.toCurrency} onChange={e => setNewRate(r => ({ ...r, toCurrency: e.target.value }))}>
                  <option value="LRD">LRD</option><option value="USD">USD</option>
                </select>
              </div>
              <div>
                <label className="label">Rate *</label>
                <input type="number" step="0.0001" min="0" className="input" value={newRate.rate} onChange={e => setNewRate(r => ({ ...r, rate: e.target.value }))} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setRateOpen(false)} className="btn-secondary">Cancel</button>
              <button onClick={() => rateMutation.mutate()} disabled={!newRate.rate || rateMutation.isPending} className="btn-primary">Save Rate</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
