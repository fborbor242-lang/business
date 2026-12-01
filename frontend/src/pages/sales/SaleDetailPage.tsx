import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { ArrowLeft, Printer } from 'lucide-react';
import { format } from 'date-fns';

export default function SaleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: sale, isLoading } = useQuery({
    queryKey: queryKeys.sale(id!),
    queryFn: () => api.get(`/sales/${id}`).then(r => r.data),
  });

  if (isLoading) return <PageLoader />;
  if (!sale) return <div className="p-4 text-red-500">Sale not found</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/sales')} className="btn-secondary">
          <ArrowLeft size={16} />Back
        </button>
        <h1 className="page-title">Sale {sale.saleNumber}</h1>
      </div>

      <div className="card p-6 print-only" id="sale-receipt">
        <div className="text-center border-b pb-4 mb-4">
          <div className="text-xl font-bold">HAMAZALO ENTERPRISE</div>
          <div className="text-sm text-slate-500">Neezoe Chinese Cold Storage Junction</div>
          <div className="text-sm text-slate-500">+231886369536</div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div>
            <div className="text-slate-500">Receipt #</div>
            <div className="font-bold">{sale.saleNumber}</div>
          </div>
          <div>
            <div className="text-slate-500">Date</div>
            <div>{format(new Date(sale.saleDate), 'MMM d, yyyy h:mm a')}</div>
          </div>
          <div>
            <div className="text-slate-500">Cashier</div>
            <div>{sale.cashier?.firstName} {sale.cashier?.lastName}</div>
          </div>
          <div>
            <div className="text-slate-500">Customer</div>
            <div>{sale.customer?.name || 'Walk-in'}</div>
          </div>
          <div>
            <div className="text-slate-500">Payment Method</div>
            <div>{sale.paymentMethod?.replace('_', ' ')}</div>
          </div>
          <div>
            <div className="text-slate-500">Status</div>
            <div>
              <span className={`badge ${sale.paymentStatus === 'PAID' ? 'badge-green' : 'badge-yellow'}`}>
                {sale.paymentStatus}
              </span>
            </div>
          </div>
        </div>

        <div className="table-container mb-4">
          <table>
            <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Total</th></tr></thead>
            <tbody>
              {sale.items?.map((item: { id: string; product: { name: string }; quantity: string; unit: string; unitPrice: string; discountAmount: string; lineTotal: string }) => (
                <tr key={item.id}>
                  <td>{item.product?.name}</td>
                  <td>{item.quantity} {item.unit}</td>
                  <td>{sale.currency === 'LRD' ? 'L$' : '$'} {Number(item.unitPrice).toLocaleString()}</td>
                  <td className="font-semibold">{sale.currency === 'LRD' ? 'L$' : '$'} {Number(item.lineTotal).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t pt-4 space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Subtotal</span>
            <span>{sale.currency === 'LRD' ? 'L$' : '$'} {Number(sale.subtotal).toLocaleString()}</span>
          </div>
          {Number(sale.discountAmount) > 0 && (
            <div className="flex justify-between text-red-500">
              <span>Discount</span>
              <span>- {Number(sale.discountAmount).toLocaleString()}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-base">
            <span>Total</span>
            <span>{sale.currency === 'LRD' ? 'L$' : '$'} {Number(sale.total).toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Amount Paid</span>
            <span>{Number(sale.amountPaid).toLocaleString()}</span>
          </div>
          {Number(sale.balance) > 0 && (
            <div className="flex justify-between text-amber-600 font-semibold">
              <span>Outstanding Balance</span>
              <span>{Number(sale.balance).toLocaleString()}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-3 no-print">
        <button onClick={() => window.print()} className="btn-secondary">
          <Printer size={16} />Print Receipt
        </button>
      </div>
    </div>
  );
}
