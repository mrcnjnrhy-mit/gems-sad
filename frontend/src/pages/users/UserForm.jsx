import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { userService } from '../../services/userService';
import toast from 'react-hot-toast';

const createSchema = z.object({
  username: z.string().min(3, 'Min 3 characters').max(50),
  email: z.string().email('Invalid email'),
  password: z.string().min(8, 'Min 8 characters'),
  role: z.string().min(1, 'Role is required'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  college: z.string().optional(),
});

const editSchema = createSchema.omit({ password: true });

const ROLES = [
  { value: 'super_admin', label: 'Super Administrator' },
  { value: 'gad_coordinator', label: 'GAD Coordinator' },
  { value: 'office_encoder', label: 'Office Encoder' },
  { value: 'dean_admin', label: 'Dean / Admin' },
  { value: 'research_viewer', label: 'Research Viewer' },
];

export default function UserForm({ mode, initialData, onSuccess, onCancel }) {
  const schema = mode === 'create' ? createSchema : editSchema;

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialData || { role: 'office_encoder' },
  });

  const onSubmit = async (data) => {
    try {
      if (mode === 'create') {
        await userService.create(data);
        toast.success('User created successfully');
      } else {
        await userService.update(initialData._id, data);
        toast.success('User updated successfully');
      }
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">First Name</label>
          <input {...register('firstName')} className="input" placeholder="First Name" />
        </div>
        <div>
          <label className="label">Last Name</label>
          <input {...register('lastName')} className="input" placeholder="Last Name" />
        </div>
        <div>
          <label className="label">Username <span className="text-red-500">*</span></label>
          <input {...register('username')} className={`input ${errors.username ? 'input-error' : ''}`} placeholder="username" />
          {errors.username && <p className="form-error">{errors.username.message}</p>}
        </div>
        <div>
          <label className="label">Email <span className="text-red-500">*</span></label>
          <input {...register('email')} type="email" className={`input ${errors.email ? 'input-error' : ''}`} placeholder="email@gems.edu.ph" />
          {errors.email && <p className="form-error">{errors.email.message}</p>}
        </div>
        {mode === 'create' && (
          <div className="col-span-2">
            <label className="label">Password <span className="text-red-500">*</span></label>
            <input {...register('password')} type="password" className={`input ${errors.password ? 'input-error' : ''}`} placeholder="Min 8 characters" />
            {errors.password && <p className="form-error">{errors.password.message}</p>}
          </div>
        )}
        <div>
          <label className="label">Role <span className="text-red-500">*</span></label>
          <select {...register('role')} className={`select ${errors.role ? 'input-error' : ''}`}>
            <option value="">Select role</option>
            {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          {errors.role && <p className="form-error">{errors.role.message}</p>}
        </div>
        <div>
          <label className="label">College (for Dean role)</label>
          <input {...register('college')} className="input" placeholder="College name" />
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create User' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
