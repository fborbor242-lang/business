import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { Plus, Package } from 'lucide-react';
import { format } from 'date-fns';

export default function PurchasesPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState<Record<string, unknown> | null>(null);
  const limit = 20;

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.purchases({ page, limit }),
    queryFn: () => api.get('/purchases', { params: { page, limit } }).then(r => r.data),
  });

  const { data: products } = useQuery({ queryKey: queryKeys.products.all({}), queryFn: () => api.get('/products', { params: { limit: 200 } }).then(r => r.data) });
  const { data: suppliers } = useQuery({ queryKey: queryKeys.suppliers, queryFn: () => api.get('/suppliers').then(r => r.data) });

  const [items, setItems] = useState<Array<{ productId: string; orderedQty: number; unitCost: number }>>([{ productId: '', orderedQty: 1, unitCost: 0 }]);
  const [supplierId, setSupplierId] = useState('');
  const [currency, setCurrency] = useState('LRD');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));

  const createMutation = useMutation({
    mutationFn: () => api.post('/purchases', { supplierId, currency, purchaseDate, items: items.filter(i => i.productId) }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['purchases'] }); setOpen(false); toast.success('Purchase created!'); },
    onError: () => toast.error('Failed'),
  });

  const receiveMutation = useMutation({
    mutationFn: (data: { purchaseId: string; receivedItems: Array<{ itemId: string; receivedQty: number }> }) =>
      api.post(`/purchases/${data.purchaseId}/receive`, { receivedItems: data.receivedItems }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['purchases'] }); setReceiveOpen(false); toast.success('Goods received!'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  if (isLoading) return <PageLoader />;
  const purchases = data?.purchases || [];

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Purchases</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />New Purchase</button>
      </div>
      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>PO #</th><th>Date</th><th>Supplier</th><th>Total</th><th>Paid</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {purchases.map((p: { id: string; purchaseNumber: string; purchaseDate: string; supplier?: { name: string }; total: string; amountPaid: string; currency: string; status: string }) => (
                <tr key={p.id}>
                  <td className="font-mono text-xs text-brand-600">{p.purchaseNumber}</td>
                  <td>{format(new Date(p.purchaseDate), 'MMM d, yyyy')}</td>
                  <td>{p.supplier?.name || '—'}</td>
                  <td>{p.currency === 'LRD' ? 'L$' : '$'} {Number(p.total).toLocaleString()}</td>
                  <td>{Number(p.amountPaid).toLocaleString()}</td>
                  <td><span className={`badge ${p.status === 'RECEIVED' ? 'badge-green' : p.status === 'PARTIAL' ? 'badge-yellow' : 'badge-blue'}`}>{p.status}</span></td>
                  <td>
                    {p.status !== 'RECEIVED' && (
                      <button onClick={() => { setSelectedPurchase(p as unknown as Record<string, unknown>); setReceiveOpen(true); }} className="text-xs btn-secondary py-1 px-2">
                        <Package size={12} />Receive
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!purchases.length && <tr><td colSpan={7} className="text-center py-8 text-slate-400">No purchases yet</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={data?.total || 0} limit={limit} onPageChange={setPage} />
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New Purchase Order" size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Supplier</label>
              <select className="select" value={supplierId} onChange={e => setSupplierId(e.target.value)}>
                <option value="">— None —</option>
                {suppliers?.map((s: { id: string; name: string }) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Currency</label>
              <select className="select" value={currency} onChange={e => setCurrency(e.target.value)}>
                <option value="LRD">LRD</option><option value="USD">USD</option>
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input type="date" className="input" value={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-2">
              <label className="label mb-0">Items</label>
              <button onClick={() => setItems(i => [...i, { productId: '', orderedQty: 1, unitCost: 0 }])} className="text-xs text-brand-500 font-medium">+ Add Item</button>
            </div>
            <div className="space-y-2">
              {items.map((item, i) => (
                <div key={i} className="grid grid-cols-5 gap-2 items-center">
                  <div className="col-span-2">
                    <select className="select text-sm" value={item.productId} onChange={e => setItems(it => it.map((x, j) => j === i ? { ...x, productId: e.target.value } : x))}>
                      <option value="">Product</option>
                      {products?.products?.map((p: { id: string; name: string }) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <input type="number" min="0.01" step="0.01" placeholder="Qty" className="input text-sm" value={item.orderedQty} onChange={e => setItems(it => it.map((x, j) => j === i ? { ...x, orderedQty: parseFloat(e.target.value) } : x))} />
                  <input type="number" min="0" step="0.01" placeholder="Unit Cost" className="input text-sm" value={item.unitCost} onChange={e => setItems(it => it.map((x, j) => j === i ? { ...x, unitCost: parseFloat(e.target.value) } : x))} />
                  <button onClick={() => setItems(it => it.filter((_, j) => j !== i))} className="text-red-400 text-sm">Remove</button>
                </div>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={() => createMutation.mutate()} disabled={createMutation.isPending} className="btn-primary">Create PO</button>
          </div>
        </div>
      </Modal>

      {selectedPurchase && (
        <Modal open={receiveOpen} onClose={() => setReceiveOpen(false)} title="Receive Goods" size="md">
          <ReceiveForm
            purchase={selectedPurchase}
            onReceive={(receivedItems) => receiveMutation.mutate({ purchaseId: selectedPurchase.id as string, receivedItems })}
            isLoading={receiveMutation.isPending}
          />
        </Modal>
      )}
    </div>
  );
}

function ReceiveForm({ purchase, onReceive, isLoading }: {
  purchase: Record<string, unknown>;
  onReceive: (items: Array<{ itemId: string; receivedQty: number }>) => void;
  isLoading: boolean;
}) {
  const items = (purchase.items as Array<{ id: string; product: { name: string }; orderedQty: string; receivedQty: string }>) || [];
  const [qtys, setQtys] = useState<Record<string, number>>(
    Object.fromEntries(items.map(i => [i.id, Number(i.orderedQty) - Number(i.receivedQty)]))
  );

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {items.map(item => (
          <div key={item.id} className="flex items-center gap-3">
            <span className="flex-1 text-sm">{item.product?.name}</span>
            <span className="text-xs text-slate-500">Ordered: {item.orderedQty} | Received: {item.receivedQty}</span>
            <input
              type="number"
              min="0"
              step="0.01"
              className="input w-24 text-sm"
              value={qtys[item.id] || 0}
              onChange={e => setQtys(q => ({ ...q, [item.id]: parseFloat(e.target.value) || 0 }))}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <button
          onClick={() => onReceive(Object.entries(qtys).filter(([, qty]) => qty > 0).map(([itemId, receivedQty]) => ({ itemId, receivedQty })))}
          disabled={isLoading}
          className="btn-primary"
        >
          {isLoading ? 'Receiving...' : 'Confirm Receipt'}
        </button>
      </div>
    </div>
  );
}
