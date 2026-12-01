import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { queryKeys } from '../../lib/queryKeys';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import { ArrowLeft, Save } from 'lucide-react';
import { useEffect } from 'react';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  code: z.string().optional(),
  barcode: z.string().optional(),
  productType: z.enum(['WATER', 'KOOLAID_FINISHED', 'KOOLAID_RAW', 'OTHER']),
  categoryId: z.string().optional(),
  description: z.string().optional(),
  retailPrice: z.coerce.number().min(0),
  wholesalePrice: z.coerce.number().min(0),
  purchasePrice: z.coerce.number().min(0),
  currency: z.enum(['LRD', 'USD']),
  stockQuantity: z.coerce.number().min(0),
  minStockLevel: z.coerce.number().min(0),
  unit: z.string().min(1),
  isActive: z.boolean(),
  isWater: z.boolean(),
  plasticPrice: z.coerce.number().optional(),
  coldSackPrice: z.coerce.number().optional(),
  hotSackPrice: z.coerce.number().optional(),
  plasticsPerSack: z.coerce.number().optional(),
});
type FormData = z.infer<typeof schema>;

export default function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isEdit = !!id;

  const { data: product, isLoading: productLoading } = useQuery({
    queryKey: queryKeys.products.one(id!),
    queryFn: () => api.get(`/products/${id}`).then(r => r.data),
    enabled: isEdit,
  });

  const { data: categories } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.get('/categories').then(r => r.data),
  });

  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      productType: 'OTHER',
      currency: 'LRD',
      isActive: true,
      isWater: false,
      stockQuantity: 0,
      minStockLevel: 0,
      retailPrice: 0,
      wholesalePrice: 0,
      purchasePrice: 0,
      unit: 'unit',
    },
  });

  useEffect(() => {
    if (product) reset(product);
  }, [product, reset]);

  const isWater = watch('isWater');

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      isEdit ? api.put(`/products/${id}`, data).then(r => r.data) : api.post('/products', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success(isEdit ? 'Product updated!' : 'Product created!');
      navigate('/products');
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      toast.error(err.response?.data?.error || 'Failed to save product');
    },
  });

  if (isEdit && productLoading) return <PageLoader />;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/products')} className="btn-secondary"><ArrowLeft size={16} />Back</button>
        <h1 className="page-title">{isEdit ? 'Edit Product' : 'New Product'}</h1>
      </div>

      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="card p-6 space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Product Name *</label>
            <input {...register('name')} className="input" />
            {errors.name && <p className="form-error">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label">Product Code</label>
            <input {...register('code')} className="input" placeholder="SKU-001" />
          </div>
          <div>
            <label className="label">Barcode</label>
            <input {...register('barcode')} className="input" />
          </div>
          <div>
            <label className="label">Product Type</label>
            <select {...register('productType')} className="select">
              <option value="OTHER">Other</option>
              <option value="WATER">Water</option>
              <option value="KOOLAID_FINISHED">Kool-Aid Finished</option>
              <option value="KOOLAID_RAW">Kool-Aid Raw</option>
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <select {...register('categoryId')} className="select">
              <option value="">— None —</option>
              {categories?.map((c: { id: string; name: string }) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Unit</label>
            <input {...register('unit')} className="input" placeholder="unit / bottle / sack" />
          </div>
          <div>
            <label className="label">Currency</label>
            <select {...register('currency')} className="select">
              <option value="LRD">LRD (L$)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <div>
            <label className="label">Retail Price</label>
            <input {...register('retailPrice')} type="number" step="0.01" min="0" className="input" />
          </div>
          <div>
            <label className="label">Wholesale Price</label>
            <input {...register('wholesalePrice')} type="number" step="0.01" min="0" className="input" />
          </div>
          <div>
            <label className="label">Purchase/Cost Price</label>
            <input {...register('purchasePrice')} type="number" step="0.01" min="0" className="input" />
          </div>
          <div>
            <label className="label">Stock Quantity</label>
            <input {...register('stockQuantity')} type="number" step="0.01" min="0" className="input" />
          </div>
          <div>
            <label className="label">Minimum Stock Level</label>
            <input {...register('minStockLevel')} type="number" step="0.01" min="0" className="input" />
          </div>
          <div className="col-span-2">
            <label className="label">Description</label>
            <textarea {...register('description')} className="input" rows={2} />
          </div>

          <div className="col-span-2 flex gap-6">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input {...register('isWater')} type="checkbox" className="rounded" />
              This is a water product
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input {...register('isActive')} type="checkbox" className="rounded" />
              Active
            </label>
          </div>

          {isWater && (
            <>
              <div>
                <label className="label">Plastic Price (per unit)</label>
                <input {...register('plasticPrice')} type="number" step="0.01" className="input" />
              </div>
              <div>
                <label className="label">Cold Sack Price</label>
                <input {...register('coldSackPrice')} type="number" step="0.01" className="input" />
              </div>
              <div>
                <label className="label">Hot Sack Price</label>
                <input {...register('hotSackPrice')} type="number" step="0.01" className="input" />
              </div>
              <div>
                <label className="label">Plastics per Sack</label>
                <input {...register('plasticsPerSack')} type="number" min="1" className="input" />
              </div>
            </>
          )}
        </div>

        <div className="flex gap-3 justify-end border-t pt-4">
          <button type="button" onClick={() => navigate('/products')} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={mutation.isPending} className="btn-primary">
            <Save size={16} />
            {mutation.isPending ? 'Saving...' : 'Save Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
