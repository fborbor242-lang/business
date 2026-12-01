import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import { Save } from 'lucide-react';

export default function StockAdjustPage() {
  const qc = useQueryClient();
  const [productId, setProductId] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [adjustmentType, setAdjustmentType] = useState('CORRECTION');

  const { data: productsData } = useQuery({
    queryKey: queryKeys.products.all({}),
    queryFn: () => api.get('/products', { params: { limit: 200 } }).then(r => r.data),
  });

  const mutation = useMutation({
    mutationFn: () => api.post('/stock/adjust', { productId, newQuantity: parseFloat(newQuantity), reason, adjustmentType }).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success('Stock adjusted successfully');
      setProductId(''); setNewQuantity(''); setReason('');
    },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Adjustment failed'),
  });

  const products = productsData?.products || [];
  const selectedProduct = products.find((p: { id: string }) => p.id === productId);

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <h1 className="page-title">Stock Adjustment</h1>
      <div className="card p-6 space-y-4">
        <div>
          <label className="label">Product *</label>
          <select className="select" value={productId} onChange={e => setProductId(e.target.value)}>
            <option value="">— Select product —</option>
            {products.map((p: { id: string; name: string; stockQuantity: string; unit: string }) => (
              <option key={p.id} value={p.id}>{p.name} (current: {Number(p.stockQuantity).toFixed(2)} {p.unit})</option>
            ))}
          </select>
        </div>
        {selectedProduct && (
          <div className="bg-brand-50 rounded-lg p-3 text-sm">
            Current stock: <span className="font-bold text-brand-700">{Number(selectedProduct.stockQuantity).toFixed(2)} {selectedProduct.unit}</span>
          </div>
        )}
        <div>
          <label className="label">New Quantity *</label>
          <input type="number" step="0.01" min="0" className="input" value={newQuantity} onChange={e => setNewQuantity(e.target.value)} />
        </div>
        <div>
          <label className="label">Adjustment Type</label>
          <select className="select" value={adjustmentType} onChange={e => setAdjustmentType(e.target.value)}>
            <option value="COUNT">Stock Count</option>
            <option value="DAMAGED">Damaged Goods</option>
            <option value="EXPIRED">Expired Goods</option>
            <option value="CORRECTION">Correction</option>
          </select>
        </div>
        <div>
          <label className="label">Reason *</label>
          <textarea className="input" rows={2} value={reason} onChange={e => setReason(e.target.value)} placeholder="Explain the reason for this adjustment" />
        </div>
        <button
          onClick={() => mutation.mutate()}
          disabled={!productId || !newQuantity || !reason || mutation.isPending}
          className="btn-primary w-full"
        >
          <Save size={16} />
          {mutation.isPending ? 'Saving...' : 'Apply Adjustment'}
        </button>
      </div>
    </div>
  );
}
