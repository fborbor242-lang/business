import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../lib/queryKeys';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';

export default function CategoriesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const { data: categories, isLoading } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.get('/categories').then(r => r.data),
  });

  const mutation = useMutation({
    mutationFn: () => api.post('/categories', { name, description }).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: queryKeys.categories }); setOpen(false); setName(''); toast.success('Category created!'); },
    onError: () => toast.error('Failed to create category'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Categories</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />New Category</button>
      </div>
      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Name</th><th>Description</th><th>Status</th></tr></thead>
            <tbody>
              {categories?.map((c: { id: string; name: string; description?: string; isActive: boolean }) => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td>
                  <td className="text-slate-500">{c.description || '—'}</td>
                  <td><span className={`badge ${c.isActive ? 'badge-green' : 'badge-gray'}`}>{c.isActive ? 'Active' : 'Inactive'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New Category" size="sm">
        <div className="space-y-4">
          <div><label className="label">Name *</label><input className="input" value={name} onChange={e => setName(e.target.value)} /></div>
          <div><label className="label">Description</label><input className="input" value={description} onChange={e => setDescription(e.target.value)} /></div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button onClick={() => mutation.mutate()} disabled={!name || mutation.isPending} className="btn-primary">Create</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
