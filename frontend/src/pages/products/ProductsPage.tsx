import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Pagination from '../../components/ui/Pagination';
import { Search, Plus, Edit, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProductsPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const limit = 25;

  const { data, isLoading } = useQuery({
    queryKey: queryKeys.products.all({ page, search, limit }),
    queryFn: () => api.get('/products', { params: { page, search, limit } }).then(r => r.data),
  });

  if (isLoading) return <PageLoader />;

  const products = data?.products || [];

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Products</h1>
        <button onClick={() => navigate('/products/new')} className="btn-primary">
          <Plus size={16} />Add Product
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="relative max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Search products..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Category</th>
                <th>Retail Price</th>
                <th>Wholesale Price</th>
                <th>Stock</th>
                <th>Min Stock</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p: {
                id: string; name: string; code?: string;
                category?: { name: string };
                retailPrice: string; wholesalePrice: string;
                stockQuantity: string; minStockLevel: string;
                unit: string; currency: string; isActive: boolean;
              }) => {
                const stock = Number(p.stockQuantity);
                const minStock = Number(p.minStockLevel);
                const isLow = stock <= minStock && stock > 0;
                const isOOS = stock <= 0;
                return (
                  <tr key={p.id}>
                    <td className="font-medium">{p.name}</td>
                    <td className="font-mono text-xs text-slate-500">{p.code || '—'}</td>
                    <td>{p.category?.name || '—'}</td>
                    <td>{p.currency === 'LRD' ? 'L$' : '$'} {Number(p.retailPrice).toLocaleString()}</td>
                    <td>{p.currency === 'LRD' ? 'L$' : '$'} {Number(p.wholesalePrice).toLocaleString()}</td>
                    <td>
                      <span className={isOOS ? 'text-red-500 font-bold' : isLow ? 'text-amber-500 font-semibold' : ''}>
                        {stock.toLocaleString()} {p.unit}
                        {isLow && <AlertTriangle size={12} className="inline ml-1" />}
                      </span>
                    </td>
                    <td>{minStock.toLocaleString()}</td>
                    <td>
                      <span className={`badge ${p.isActive ? 'badge-green' : 'badge-gray'}`}>
                        {p.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button onClick={() => navigate(`/products/${p.id}/edit`)} className="p-1.5 text-slate-400 hover:text-brand-500">
                        <Edit size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr><td colSpan={9} className="text-center py-8 text-slate-400">No products found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={data?.total || 0} limit={limit} onPageChange={setPage} />
      </div>
    </div>
  );
}
