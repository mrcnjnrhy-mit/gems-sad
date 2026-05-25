import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { beneficiaryService } from '../../services/beneficiaryService';
import toast from 'react-hot-toast';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  sex: z.enum(['Male', 'Female', 'Prefer not to say']),
  age: z.union([z.number(), z.string().transform(Number)]).optional(),
  sector: z.string().min(1, 'Sector is required'),
  college_or_office: z.string().optional(),
  academic_year: z.string().optional(),
  notes: z.string().optional(),
});

export default function BeneficiaryForm({ mode, initialData, onSuccess, onCancel }) {
  const isView = mode === 'view';
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialData || { sex: 'Female', sector: 'Student' },
  });

  const onSubmit = async (data) => {
    try {
      const payload = { ...data, age: data.age ? Number(data.age) : undefined };
      if (mode === 'create') {
        await beneficiaryService.create(payload);
        toast.success('Beneficiary created');
      } else {
        await beneficiaryService.update(initialData._id, payload);
        toast.success('Beneficiary updated');
      }
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="label">Full Name <span className="text-red-500">*</span></label>
          <input type="text" disabled={isView} {...register('name')} className={`input ${errors.name ? 'input-error' : ''}`} placeholder="Full Name" />
          {errors.name && <p className="form-error">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label">Sex <span className="text-red-500">*</span></label>
          <select disabled={isView} {...register('sex')} className={`select ${errors.sex ? 'input-error' : ''}`}>
            <option>Male</option><option>Female</option><option>Prefer not to say</option>
          </select>
        </div>
        <div>
          <label className="label">Age</label>
          <input type="number" disabled={isView} {...register('age')} className="input" placeholder="Age" min="0" max="120" />
        </div>
        <div>
          <label className="label">Sector <span className="text-red-500">*</span></label>
          <select disabled={isView} {...register('sector')} className={`select ${errors.sector ? 'input-error' : ''}`}>
            <option value="">Select sector</option>
            {['Faculty', 'Staff', 'Student', 'Administrator', 'Community', 'External Partner', 'Other'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          {errors.sector && <p className="form-error">{errors.sector.message}</p>}
        </div>
        <div>
          <label className="label">Academic Year</label>
          <input type="text" disabled={isView} {...register('academic_year')} className="input" placeholder="2024-2025" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">College / Office</label>
          <input type="text" disabled={isView} {...register('college_or_office')} className="input" placeholder="College or Office" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Notes</label>
          <textarea disabled={isView} {...register('notes')} rows={3} className="input resize-none" placeholder="Additional notes..." />
        </div>
      </div>

      {!isView && (
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Saving...' : mode === 'create' ? 'Add Beneficiary' : 'Save Changes'}
          </button>
        </div>
      )}
    </form>
  );
}
