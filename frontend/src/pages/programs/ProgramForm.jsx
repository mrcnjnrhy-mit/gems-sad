import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { programService } from '../../services/programService';
import toast from 'react-hot-toast';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  implementing_unit: z.string().min(1, 'Implementing unit is required'),
  college: z.string().optional(),
  budget: z.number().min(0).or(z.string().transform(Number)).optional(),
  budget_utilized: z.number().min(0).or(z.string().transform(Number)).optional(),
  funding_source: z.string().optional(),
  start_date: z.string().min(1, 'Start date is required'),
  end_date: z.string().min(1, 'End date is required'),
  compliance_classification: z.string().min(1, 'Classification is required'),
  status: z.string().optional(),
  academic_year: z.string().optional(),
  semester: z.string().optional(),
  description: z.string().optional(),
  remarks: z.string().optional(),
});

const CLASSIFICATIONS = ['Women Empowerment', 'Gender Equality', 'Anti-VAWC', 'Gender-Fair Education', 'GAD Mainstreaming', 'Capacity Building', 'Research', 'Advocacy', 'Other'];
const STATUSES = ['Draft', 'Proposed', 'Approved', 'Ongoing', 'Completed', 'Cancelled', 'On Hold'];
const FUNDING_SOURCES = ['GAA', 'SUC Fund', 'External Grant', 'Donor', 'Other'];

export default function ProgramForm({ mode, initialData, onSuccess, onCancel }) {
  const isView = mode === 'view';

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialData ? {
      ...initialData,
      start_date: initialData.start_date ? initialData.start_date.substring(0, 10) : '',
      end_date: initialData.end_date ? initialData.end_date.substring(0, 10) : '',
    } : {
      funding_source: 'GAA', status: 'Draft', compliance_classification: '',
      semester: 'Annual', budget: 0, budget_utilized: 0,
    },
  });

  const onSubmit = async (data) => {
    try {
      const payload = { ...data, budget: Number(data.budget), budget_utilized: Number(data.budget_utilized) };
      if (mode === 'create') {
        await programService.create(payload);
        toast.success('Program created successfully');
      } else {
        await programService.update(initialData._id, payload);
        toast.success('Program updated successfully');
      }
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const Field = ({ name, label, type = 'text', options, required, colSpan = 1, rows }) => (
    <div className={colSpan === 2 ? 'sm:col-span-2' : ''}>
      <label className="label">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
      {type === 'select' ? (
        <select disabled={isView} {...register(name)} className={`select ${errors[name] ? 'input-error' : ''}`}>
          <option value="">Select {label}</option>
          {options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : type === 'textarea' ? (
        <textarea disabled={isView} rows={rows || 3} {...register(name)} className={`input resize-none ${errors[name] ? 'input-error' : ''}`} placeholder={label} />
      ) : (
        <input type={type} disabled={isView} {...register(name, type === 'number' ? { valueAsNumber: true } : {})} className={`input ${errors[name] ? 'input-error' : ''}`} placeholder={label} />
      )}
      {errors[name] && <p className="form-error">{errors[name].message}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-1.5 border-b border-gray-100 dark:border-gray-700">Program Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field name="title" label="Program Title" required colSpan={2} />
          <Field name="description" label="Description" type="textarea" colSpan={2} rows={2} />
          <Field name="implementing_unit" label="Implementing Unit" required colSpan={2} />
          <Field name="college" label="College (if specific)" colSpan={2} />
          <Field name="compliance_classification" label="Compliance Classification" type="select" options={CLASSIFICATIONS} required />
          <Field name="status" label="Status" type="select" options={STATUSES} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-1.5 border-b border-gray-100 dark:border-gray-700">Budget & Funding</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field name="budget" label="Total Budget (PHP)" type="number" />
          <Field name="budget_utilized" label="Budget Utilized (PHP)" type="number" />
          <Field name="funding_source" label="Funding Source" type="select" options={FUNDING_SOURCES} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-1.5 border-b border-gray-100 dark:border-gray-700">Schedule</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field name="start_date" label="Start Date" type="date" required />
          <Field name="end_date" label="End Date" type="date" required />
          <Field name="academic_year" label="Academic Year" placeholder="2024-2025" />
          <Field name="semester" label="Semester" type="select" options={['1st Semester', '2nd Semester', 'Summer', 'Annual', 'Multi-year']} />
        </div>
      </div>

      <Field name="remarks" label="Remarks / Notes" type="textarea" colSpan={2} rows={2} />

      {!isView && (
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create Program' : 'Save Changes'}
          </button>
        </div>
      )}
    </form>
  );
}
