import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api';
import { PageLoader } from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import toast from 'react-hot-toast';
import { Plus, Edit } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { format } from 'date-fns';

export default function UsersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset } = useForm({ defaultValues: { firstName: '', lastName: '', username: '', email: '', password: '', role: 'CASHIER', phone: '' } });

  const { data: users, isLoading } = useQuery({ queryKey: ['users'], queryFn: () => api.get('/users').then(r => r.data) });

  const mutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => api.post('/users', data).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setOpen(false); reset(); toast.success('User created!'); },
    onError: (err: { response?: { data?: { error?: string } } }) => toast.error(err.response?.data?.error || 'Failed'),
  });

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-5">
      <div className="page-header">
        <h1 className="page-title">Users</h1>
        <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />New User</button>
      </div>
      <div className="card">
        <div className="table-container">
          <table>
            <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Last Login</th><th>Status</th></tr></thead>
            <tbody>
              {users?.map((u: { id: string; firstName: string; lastName: string; username: string; email: string; role: string; lastLoginAt?: string; isActive: boolean }) => (
                <tr key={u.id}>
                  <td className="font-medium">{u.firstName} {u.lastName}</td>
                  <td className="font-mono text-sm">{u.username}</td>
                  <td>{u.email}</td>
                  <td><span className={`badge ${u.role === 'ADMIN' ? 'badge-blue' : 'badge-gray'}`}>{u.role}</span></td>
                  <td>{u.lastLoginAt ? format(new Date(u.lastLoginAt), 'MMM d, h:mm a') : '—'}</td>
                  <td><span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New User" size="md">
        <form onSubmit={handleSubmit(d => mutation.mutate(d as Record<string, unknown>))} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">First Name *</label><input {...register('firstName')} className="input" required /></div>
            <div><label className="label">Last Name *</label><input {...register('lastName')} className="input" required /></div>
            <div><label className="label">Username *</label><input {...register('username')} className="input" required /></div>
            <div><label className="label">Email *</label><input {...register('email')} type="email" className="input" required /></div>
            <div><label className="label">Password *</label><input {...register('password')} type="password" className="input" required minLength={8} /></div>
            <div><label className="label">Role</label><select {...register('role')} className="select"><option value="CASHIER">Cashier</option><option value="ADMIN">Admin</option></select></div>
            <div><label className="label">Phone</label><input {...register('phone')} className="input" /></div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary">Create User</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
