import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../lib/api';
import { UserPlus } from 'lucide-react';

const schema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  username: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export default function SetupAdminPage() {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) => api.post('/auth/setup-admin', data).then(r => r.data),
    onSuccess: () => {
      toast.success('Administrator created! Please sign in.');
      navigate('/login');
    },
    onError: (err: { response?: { data?: { error?: string } } }) => {
      toast.error(err.response?.data?.error || 'Setup failed');
    },
  });

  return (
    <div className="card p-8 shadow-2xl">
      <h2 className="text-xl font-bold text-navy-900 mb-2">Create Administrator</h2>
      <p className="text-sm text-slate-500 mb-6">Set up the first administrator account.</p>
      <form onSubmit={handleSubmit(d => mutation.mutate(d))} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">First Name</label>
            <input {...register('firstName')} className="input" />
            {errors.firstName && <p className="form-error">Required</p>}
          </div>
          <div>
            <label className="label">Last Name</label>
            <input {...register('lastName')} className="input" />
            {errors.lastName && <p className="form-error">Required</p>}
          </div>
        </div>
        <div>
          <label className="label">Username</label>
          <input {...register('username')} className="input" />
          {errors.username && <p className="form-error">{errors.username.message}</p>}
        </div>
        <div>
          <label className="label">Email</label>
          <input {...register('email')} type="email" className="input" />
          {errors.email && <p className="form-error">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label">Password</label>
          <input {...register('password')} type="password" className="input" />
          {errors.password && <p className="form-error">{errors.password.message}</p>}
        </div>
        <div>
          <label className="label">Phone (optional)</label>
          <input {...register('phone')} className="input" />
        </div>
        <button type="submit" disabled={mutation.isPending} className="btn-primary w-full">
          <UserPlus size={18} />
          {mutation.isPending ? 'Creating...' : 'Create Administrator'}
        </button>
      </form>
      <p className="text-center text-sm text-slate-500 mt-4">
        Already have an account?{' '}
        <Link to="/login" className="text-brand-600 hover:underline font-medium">Sign in</Link>
      </p>
    </div>
  );
}
