import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import toast from 'react-hot-toast';
import { Search, ShoppingCart, Trash2, Plus, Minus, Printer, X, ChevronDown } from 'lucide-react';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { format } from 'date-fns';
import { useAuthStore } from '../../store/auth.store';

interface Product {
  id: string;
  name: string;
  code?: string;
  retailPrice: string;
  wholesalePrice: string;
  stockQuantity: string;
  currency: 'LRD' | 'USD';
  unit: string;
  isWater: boolean;
  plasticPrice?: string;
  coldSackPrice?: string;
  hotSackPrice?: string;
  plasticsPerSack?: number;
  productType: string;
  category?: { name: string };
}

interface CartItem {
  productId: string;
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountAmount: number;
  lineTotal: number;
  currency: string;
  saleType: 'RETAIL' | 'WHOLESALE';
  waterTemperature?: 'COLD' | 'HOT';
}

interface Customer {
  id: string;
  name: string;
  phone?: string;
  totalDebtLRD: string;
  totalDebtUSD: string;
}

export default function POSPage() {
  const user = useAuthStore(s => s.user);
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [currency, setCurrency] = useState<'LRD' | 'USD'>('LRD');
  const [saleType, setSaleType] = useState<'RETAIL' | 'WHOLESALE'>('RETAIL');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'MOBILE_MONEY'>('CASH');
  const [amountPaid, setAmountPaid] = useState('');
  const [isCredit, setIsCredit] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [discount, setDiscount] = useState('0');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [lastSale, setLastSale] = useState<Record<string, unknown> | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');

  // Water modal
  const [waterModalOpen, setWaterModalOpen] = useState(false);
  const [selectedWater, setSelectedWater] = useState<Product | null>(null);
  const [waterMode, setWaterMode] = useState<'PLASTIC' | 'SACK'>('PLASTIC');
  const [waterTemp, setWaterTemp] = useState<'COLD' | 'HOT'>('COLD');
  const [waterQty, setWaterQty] = useState(1);

  const { data: productsData, isLoading } = useQuery({
    queryKey: queryKeys.products.all({ search, limit: 100 }),
    queryFn: () => api.get('/products', { params: { search, limit: 100, isActive: true } }).then(r => r.data),
  });

  const { data: customersData } = useQuery({
    queryKey: queryKeys.customers({ search: customerSearch, limit: 20 }),
    queryFn: () => api.get('/customers', { params: { search: customerSearch, limit: 20 } }).then(r => r.data),
    enabled: customerSearch.length >= 2,
  });

  const { data: activeShift } = useQuery({
    queryKey: ['active-shift'],
    queryFn: () => api.get('/shifts').then(r => {
      const shifts = r.data;
      return shifts.find((s: { status: string; cashierId: string }) => s.status === 'OPEN' && s.cashierId === user?.id) || null;
    }),
  });

  const products: Product[] = productsData?.products || [];

  const subtotal = cart.reduce((sum, i) => sum + i.lineTotal, 0);
  const discountNum = parseFloat(discount) || 0;
  const total = Math.max(0, subtotal - discountNum);
  const paid = parseFloat(amountPaid) || 0;
  const change = Math.max(0, paid - total);
  const balance = Math.max(0, total - paid);

  function addWaterToCart() {
    if (!selectedWater) return;
    let unitPrice = 0;
    let unit = '';
    let temp: 'COLD' | 'HOT' | undefined;

    if (waterMode === 'PLASTIC') {
      unitPrice = parseFloat(selectedWater.plasticPrice || selectedWater.retailPrice);
      unit = 'PLASTIC';
    } else {
      temp = waterTemp;
      unitPrice = temp === 'COLD'
        ? parseFloat(selectedWater.coldSackPrice || selectedWater.wholesalePrice)
        : parseFloat(selectedWater.hotSackPrice || selectedWater.wholesalePrice);
      unit = 'SACK';
    }

    const lineTotal = waterQty * unitPrice;
    const item: CartItem = {
      productId: selectedWater.id,
      name: `${selectedWater.name} (${waterMode === 'PLASTIC' ? 'Plastic' : `${temp} Sack`})`,
      quantity: waterQty,
      unit,
      unitPrice,
      discountAmount: 0,
      lineTotal,
      currency,
      saleType: waterMode === 'SACK' ? 'WHOLESALE' : 'RETAIL',
      waterTemperature: temp,
    };

    setCart(c => [...c, item]);
    setWaterModalOpen(false);
    setWaterQty(1);
  }

  function addToCart(product: Product) {
    if (product.isWater) {
      setSelectedWater(product);
      setWaterModalOpen(true);
      return;
    }

    const unitPrice = saleType === 'WHOLESALE'
      ? parseFloat(product.wholesalePrice)
      : parseFloat(product.retailPrice);

    const existing = cart.findIndex(i => i.productId === product.id && i.unit === product.unit);
    if (existing >= 0) {
      setCart(c => c.map((i, idx) => idx === existing
        ? { ...i, quantity: i.quantity + 1, lineTotal: (i.quantity + 1) * i.unitPrice }
        : i
      ));
    } else {
      setCart(c => [...c, {
        productId: product.id,
        name: product.name,
        quantity: 1,
        unit: product.unit,
        unitPrice,
        discountAmount: 0,
        lineTotal: unitPrice,
        currency: product.currency,
        saleType,
      }]);
    }
  }

  function updateQty(idx: number, qty: number) {
    if (qty <= 0) {
      setCart(c => c.filter((_, i) => i !== idx));
    } else {
      setCart(c => c.map((i, ci) => ci === idx
        ? { ...i, quantity: qty, lineTotal: qty * i.unitPrice - i.discountAmount }
        : i
      ));
    }
  }

  const saleMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/sales', data).then(r => r.data),
    onSuccess: (sale) => {
      setLastSale(sale);
      setCart([]);
      setAmountPaid('');
      setDiscount('0');
      setCustomerId('');
      setIsCredit(false);
      setCheckoutOpen(false);
      setReceiptOpen(true);
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(`Sale ${sale.saleNumber} completed!`);
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      toast.error(err.response?.data?.error || 'Sale failed');
    },
  });

  function completeSale() {
    if (cart.length === 0) { toast.error('Cart is empty'); return; }
    if (!isCredit && paid < total && paid > 0) {
      // partial payment only allowed if credit
    }

    saleMutation.mutate({
      customerId: customerId || undefined,
      saleType,
      currency,
      paymentMethod,
      amountPaid: isCredit ? paid : total,
      isCredit,
      discountAmount: discountNum,
      taxAmount: 0,
      shiftId: activeShift?.id,
      items: cart.map(i => ({
        productId: i.productId,
        quantity: i.quantity,
        unit: i.unit,
        unitPrice: i.unitPrice,
        discountAmount: i.discountAmount,
        saleType: i.saleType,
        waterTemperature: i.waterTemperature,
      })),
    });
  }

  const selectedCustomer = customersData?.customers?.find((c: Customer) => c.id === customerId);

  return (
    <div className="flex gap-4 h-full" style={{ minHeight: 'calc(100vh - 7rem)' }}>
      {/* Product browser */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Search + filters */}
        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="select w-32" value={saleType} onChange={e => setSaleType(e.target.value as 'RETAIL' | 'WHOLESALE')}>
            <option value="RETAIL">Retail</option>
            <option value="WHOLESALE">Wholesale</option>
          </select>
          <select className="select w-24" value={currency} onChange={e => setCurrency(e.target.value as 'LRD' | 'USD')}>
            <option value="LRD">LRD</option>
            <option value="USD">USD</option>
          </select>
        </div>

        {/* Product grid */}
        {isLoading ? <PageLoader /> : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 overflow-y-auto">
            {products.map(product => {
              const price = saleType === 'WHOLESALE' ? product.wholesalePrice : product.retailPrice;
              const stock = parseFloat(product.stockQuantity);
              const isOOS = stock <= 0;
              return (
                <button
                  key={product.id}
                  onClick={() => !isOOS && addToCart(product)}
                  disabled={isOOS}
                  className={`card p-3 text-left transition-all hover:shadow-md hover:border-brand-300 active:scale-95 ${
                    isOOS ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-800 leading-tight mb-1">{product.name}</div>
                  {product.category && (
                    <div className="text-xs text-slate-400 mb-2">{product.category.name}</div>
                  )}
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="text-brand-600 font-bold text-sm">
                        {product.currency === 'LRD' ? 'L$' : '$'} {Number(price).toLocaleString()}
                      </div>
                      <div className={`text-xs ${isOOS ? 'text-red-500' : 'text-slate-400'}`}>
                        {isOOS ? 'Out of stock' : `${stock.toFixed(0)} ${product.unit}`}
                      </div>
                    </div>
                    {!isOOS && (
                      <div className="w-7 h-7 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center">
                        <Plus size={14} />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
            {products.length === 0 && (
              <div className="col-span-4 text-center text-slate-400 py-12">No products found</div>
            )}
          </div>
        )}
      </div>

      {/* Cart */}
      <div className="w-80 flex-shrink-0 flex flex-col card overflow-hidden">
        <div style={{ backgroundColor: '#06B6D4' }} className="px-4 py-3 flex items-center justify-between rounded-t-xl">
          <div className="flex items-center gap-2">
            <ShoppingCart size={18} className="text-white" />
            <h3 className="text-white font-semibold">Cart ({cart.length})</h3>
          </div>
          {cart.length > 0 && (
            <button onClick={() => setCart([])} className="text-xs text-white hover:text-cyan-100 font-medium">Clear</button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-slate-400">
              <ShoppingCart size={32} className="mb-2 opacity-30" />
              <span className="text-sm">Cart is empty</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {cart.map((item, idx) => (
                <div key={idx} className="p-3">
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium text-slate-800 flex-1 pr-2 leading-tight">{item.name}</span>
                    <button onClick={() => updateQty(idx, 0)} className="text-slate-300 hover:text-red-400">
                      <X size={14} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateQty(idx, item.quantity - 1)}
                        className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(idx, item.quantity + 1)}
                        className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 flex items-center justify-center"
                      >
                        <Plus size={12} />
                      </button>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400">@ {currency === 'LRD' ? 'L$' : '$'}{item.unitPrice.toLocaleString()}</div>
                      <div className="text-sm font-bold text-brand-600">
                        {currency === 'LRD' ? 'L$' : '$'}{item.lineTotal.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Totals */}
        <div style={{ backgroundColor: '#ecfeff', borderTop: '1px solid #a5f3fc' }} className="p-3 space-y-2">
          <div className="flex justify-between text-sm text-slate-600">
            <span>Subtotal</span>
            <span className="font-medium">{currency === 'LRD' ? 'L$' : '$'} {subtotal.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600 w-20">Discount</span>
            <input
              type="number"
              min="0"
              value={discount}
              onChange={e => setDiscount(e.target.value)}
              className="input text-sm py-1 px-2"
            />
          </div>
          <div style={{ borderTop: '1px solid #a5f3fc' }} className="flex justify-between font-bold text-lg pt-2">
            <span style={{ color: '#0e7490' }}>Total</span>
            <span style={{ color: '#06B6D4' }}>{currency === 'LRD' ? 'L$' : '$'} {total.toLocaleString()}</span>
          </div>
          <button
            onClick={() => setCheckoutOpen(true)}
            disabled={cart.length === 0}
            style={{ backgroundColor: '#06B6D4' }}
            className="w-full py-2 rounded-lg text-white font-medium text-sm disabled:opacity-50 hover:opacity-90 transition-opacity"
          >
            Checkout
          </button>
        </div>
      </div>

      {/* Water modal */}
      <Modal open={waterModalOpen} onClose={() => setWaterModalOpen(false)} title="Add Water" size="sm">
        <div className="space-y-4">
          <div>
            <label className="label">Water Type</label>
            <div className="grid grid-cols-2 gap-2">
              {(['PLASTIC', 'SACK'] as const).map(m => (
                <button
                  key={m}
                  onClick={() => setWaterMode(m)}
                  className={`p-3 rounded-lg border-2 text-sm font-medium transition-colors ${
                    waterMode === m ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {m === 'PLASTIC' ? '🧴 Plastic (Retail)' : '📦 Sack (Wholesale)'}
                </button>
              ))}
            </div>
          </div>
          {waterMode === 'SACK' && (
            <div>
              <label className="label">Temperature</label>
              <div className="grid grid-cols-2 gap-2">
                {(['COLD', 'HOT'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setWaterTemp(t)}
                    className={`p-3 rounded-lg border-2 text-sm font-medium ${
                      waterTemp === t ? 'border-cyan-500 bg-cyan-50 text-cyan-700' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {t === 'COLD' ? '❄️ Cold' : '🔥 Hot'}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <label className="label">Quantity</label>
            <div className="flex items-center gap-3">
              <button onClick={() => setWaterQty(q => Math.max(1, q - 1))} className="btn-secondary px-3">
                <Minus size={16} />
              </button>
              <input
                type="number"
                min="1"
                value={waterQty}
                onChange={e => setWaterQty(parseInt(e.target.value) || 1)}
                className="input text-center w-20"
              />
              <button onClick={() => setWaterQty(q => q + 1)} className="btn-secondary px-3">
                <Plus size={16} />
              </button>
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg p-3 text-sm">
            <div className="text-slate-600">Price: <span className="font-bold">
              L$ {selectedWater && waterMode === 'PLASTIC'
                ? parseFloat(selectedWater.plasticPrice || selectedWater.retailPrice).toLocaleString()
                : selectedWater && waterTemp === 'COLD'
                  ? parseFloat(selectedWater.coldSackPrice || selectedWater.wholesalePrice).toLocaleString()
                  : selectedWater
                    ? parseFloat(selectedWater.hotSackPrice || selectedWater.wholesalePrice).toLocaleString()
                    : 0
              } per {waterMode === 'PLASTIC' ? 'plastic' : 'sack'}
            </span></div>
          </div>
          <button onClick={addWaterToCart} className="btn-primary w-full">Add to Cart</button>
        </div>
      </Modal>

      {/* Checkout modal */}
      <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="Complete Sale" size="md">
        <div className="space-y-4">
          {/* Customer selection */}
          <div>
            <label className="label">Customer (optional)</label>
            <input
              className="input mb-2"
              placeholder="Search customers..."
              value={customerSearch}
              onChange={e => setCustomerSearch(e.target.value)}
            />
            {customersData?.customers?.length > 0 && !customerId && (
              <div className="border border-slate-200 rounded-lg max-h-32 overflow-y-auto">
                {customersData.customers.map((c: Customer) => (
                  <button
                    key={c.id}
                    onClick={() => { setCustomerId(c.id); setCustomerSearch(c.name); }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm"
                  >
                    {c.name} {c.phone && `— ${c.phone}`}
                  </button>
                ))}
              </div>
            )}
            {selectedCustomer && (
              <div className="flex items-center justify-between p-2 bg-brand-50 rounded-lg text-sm">
                <span className="font-medium text-brand-700">{selectedCustomer.name}</span>
                <button onClick={() => { setCustomerId(''); setCustomerSearch(''); }} className="text-slate-400 hover:text-red-400">
                  <X size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Payment Method</label>
              <select className="select" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value as 'CASH' | 'MOBILE_MONEY')}>
                <option value="CASH">Cash</option>
                <option value="MOBILE_MONEY">Mobile Money</option>
              </select>
            </div>
            <div>
              <label className="label">Currency</label>
              <select className="select" value={currency} onChange={e => setCurrency(e.target.value as 'LRD' | 'USD')}>
                <option value="LRD">LRD (L$)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="credit"
              checked={isCredit}
              onChange={e => setIsCredit(e.target.checked)}
              className="rounded"
            />
            <label htmlFor="credit" className="text-sm text-slate-700">Credit sale (customer owes)</label>
          </div>

          <div>
            <label className="label">Amount Paid ({currency === 'LRD' ? 'L$' : '$'})</label>
            <input
              type="number"
              min="0"
              value={amountPaid}
              onChange={e => setAmountPaid(e.target.value)}
              className="input text-lg font-bold"
              placeholder={`${total.toLocaleString()}`}
            />
          </div>

          <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-600">Subtotal</span>
              <span>{currency === 'LRD' ? 'L$' : '$'} {subtotal.toLocaleString()}</span>
            </div>
            {discountNum > 0 && (
              <div className="flex justify-between text-red-500">
                <span>Discount</span>
                <span>- {currency === 'LRD' ? 'L$' : '$'} {discountNum.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base border-t pt-2">
              <span>Total</span>
              <span className="text-brand-600">{currency === 'LRD' ? 'L$' : '$'} {total.toLocaleString()}</span>
            </div>
            {paid > 0 && (
              <>
                <div className="flex justify-between">
                  <span>Paid</span>
                  <span>{currency === 'LRD' ? 'L$' : '$'} {paid.toLocaleString()}</span>
                </div>
                {change > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Change</span>
                    <span>{currency === 'LRD' ? 'L$' : '$'} {change.toLocaleString()}</span>
                  </div>
                )}
                {balance > 0 && (
                  <div className="flex justify-between text-amber-600 font-semibold">
                    <span>Balance Due</span>
                    <span>{currency === 'LRD' ? 'L$' : '$'} {balance.toLocaleString()}</span>
                  </div>
                )}
              </>
            )}
          </div>

          <button
            onClick={completeSale}
            disabled={saleMutation.isPending || cart.length === 0}
            className="btn-primary w-full text-base py-3"
          >
            {saleMutation.isPending ? 'Processing...' : `Complete Sale — ${currency === 'LRD' ? 'L$' : '$'} ${total.toLocaleString()}`}
          </button>
        </div>
      </Modal>

      {/* Receipt modal */}
      {lastSale && (
        <Modal open={receiptOpen} onClose={() => setReceiptOpen(false)} title="Receipt" size="sm">
          <div id="receipt" className="font-mono text-sm">
            <div className="text-center mb-4">
              <div className="font-bold text-base">HAMAZALO ENTERPRISE</div>
              <div className="text-xs text-slate-500">Neezoe Chinese Cold Storage Junction</div>
              <div className="text-xs text-slate-500">+231886369536</div>
              <div className="border-t border-dashed mt-3 pt-3">
                <div>Receipt: <span className="font-bold">{lastSale.saleNumber as string}</span></div>
                <div>Date: {format(new Date(lastSale.createdAt as string), 'MMM d, yyyy h:mm a')}</div>
                <div>Cashier: {(lastSale.cashier as { firstName: string; lastName: string })?.firstName} {(lastSale.cashier as { firstName: string; lastName: string })?.lastName}</div>
              </div>
            </div>
            <div className="border-t border-dashed py-2 space-y-1">
              {(lastSale.items as Array<{ id: string; product: { name: string }; quantity: string; unit: string; unitPrice: string; lineTotal: string }>).map((item) => (
                <div key={item.id} className="flex justify-between text-xs">
                  <div>
                    <div>{item.product?.name}</div>
                    <div className="text-slate-400">{item.quantity} × {lastSale.currency === 'LRD' ? 'L$' : '$'}{Number(item.unitPrice).toLocaleString()}</div>
                  </div>
                  <div className="font-semibold">{lastSale.currency === 'LRD' ? 'L$' : '$'}{Number(item.lineTotal).toLocaleString()}</div>
                </div>
              ))}
            </div>
            <div className="border-t border-dashed pt-2 space-y-1 text-xs">
              <div className="flex justify-between font-bold text-sm">
                <span>TOTAL</span>
                <span>{lastSale.currency === 'LRD' ? 'L$' : '$'} {Number(lastSale.total as string).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Paid</span>
                <span>{Number(lastSale.amountPaid as string).toLocaleString()}</span>
              </div>
              {Number(lastSale.balance as string) > 0 && (
                <div className="flex justify-between text-amber-600 font-bold">
                  <span>Balance</span>
                  <span>{Number(lastSale.balance as string).toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Payment</span>
                <span>{(lastSale.paymentMethod as string)?.replace('_', ' ')}</span>
              </div>
            </div>
            <div className="text-center text-xs text-slate-400 mt-3 border-t border-dashed pt-2">
              Thank you for your business!
            </div>
          </div>
          <div className="flex gap-2 mt-4 no-print">
            <button onClick={() => window.print()} className="btn-secondary flex-1">
              <Printer size={16} />
              Print
            </button>
            <button onClick={() => setReceiptOpen(false)} className="btn-primary flex-1">New Sale</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
