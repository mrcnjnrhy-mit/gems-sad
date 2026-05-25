import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { facultyService } from '../../services/facultyService';
import toast from 'react-hot-toast';

const schema = z.object({
  employee_id: z.string().min(1, 'Employee ID is required'),
  first_name: z.string().min(1, 'First name is required'),
  middle_name: z.string().optional(),
  last_name: z.string().min(1, 'Last name is required'),
  sex: z.enum(['Male', 'Female', 'Prefer not to say']),
  gender_identity: z.string().optional(),
  civil_status: z.string().optional(),
  department: z.string().min(1, 'Department is required'),
  college: z.string().min(1, 'College is required'),
  employment_type: z.enum(['Full-time', 'Part-time', 'Contract of Service', 'Job Order']),
  position: z.string().min(1, 'Position is required'),
  email: z.string().email().optional().or(z.literal('')),
  mobile_number: z.string().optional(),
  gad_training_flag: z.boolean().optional(),
  gad_committee_flag: z.boolean().optional(),
  status: z.string().optional(),
  academic_year: z.string().optional(),
});

const FIELD_GROUPS = [
  {
    title: 'Personal Information',
    fields: [
      { name: 'employee_id', label: 'Employee ID', type: 'text', required: true, colSpan: 1 },
      { name: 'first_name', label: 'First Name', type: 'text', required: true, colSpan: 1 },
      { name: 'middle_name', label: 'Middle Name', type: 'text', colSpan: 1 },
      { name: 'last_name', label: 'Last Name', type: 'text', required: true, colSpan: 1 },
      { name: 'sex', label: 'Sex', type: 'select', options: ['Male', 'Female', 'Prefer not to say'], required: true, colSpan: 1 },
      { name: 'gender_identity', label: 'Gender Identity', type: 'select', options: ['Man', 'Woman', 'Non-binary', 'Transgender Man', 'Transgender Woman', 'Genderqueer', 'Prefer not to say', 'Other'], colSpan: 1 },
      { name: 'civil_status', label: 'Civil Status', type: 'select', options: ['Single', 'Married', 'Widowed', 'Separated', 'Divorced'], colSpan: 1 },
    ],
  },
  {
    title: 'Work Information',
    fields: [
      { name: 'college', label: 'College', type: 'text', required: true, colSpan: 2 },
      { name: 'department', label: 'Department', type: 'text', required: true, colSpan: 2 },
      { name: 'position', label: 'Position', type: 'text', required: true, colSpan: 2 },
      { name: 'employment_type', label: 'Employment Type', type: 'select', options: ['Full-time', 'Part-time', 'Contract of Service', 'Job Order'], required: true, colSpan: 1 },
      { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive', 'On Leave', 'Retired', 'Resigned'], colSpan: 1 },
      { name: 'academic_year', label: 'Academic Year', type: 'text', placeholder: '2024-2025', colSpan: 1 },
    ],
  },
  {
    title: 'Contact Information',
    fields: [
      { name: 'email', label: 'Email Address', type: 'email', colSpan: 2 },
      { name: 'mobile_number', label: 'Mobile Number', type: 'text', colSpan: 1 },
    ],
  },
  {
    title: 'GAD Participation',
    fields: [
      { name: 'gad_training_flag', label: 'Completed GAD Training', type: 'checkbox', colSpan: 1 },
      { name: 'gad_committee_flag', label: 'GAD Committee Member', type: 'checkbox', colSpan: 1 },
    ],
  },
];

export default function FacultyForm({ mode, initialData, filterOptions, onSuccess, onCancel }) {
  const isView = mode === 'view';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialData || {
      sex: 'Male',
      gender_identity: 'Prefer not to say',
      civil_status: 'Single',
      employment_type: 'Full-time',
      status: 'Active',
      gad_training_flag: false,
      gad_committee_flag: false,
    },
  });

  const onSubmit = async (data) => {
    try {
      if (mode === 'create') {
        await facultyService.create(data);
        toast.success('Faculty member created successfully');
      } else {
        await facultyService.update(initialData._id, data);
        toast.success('Faculty member updated successfully');
      }
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {FIELD_GROUPS.map((group) => (
        <div key={group.title}>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-1.5 border-b border-gray-100 dark:border-gray-700">
            {group.title}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {group.fields.map((field) => (
              <div key={field.name} className={field.colSpan === 2 ? 'sm:col-span-2' : ''}>
                {field.type === 'checkbox' ? (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isView}
                      {...register(field.name)}
                      className="w-4 h-4 text-primary-600 rounded border-gray-300 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{field.label}</span>
                  </label>
                ) : field.type === 'select' ? (
                  <>
                    <label className="label">{field.label}{field.required && <span className="text-red-500 ml-0.5">*</span>}</label>
                    <select
                      disabled={isView}
                      {...register(field.name)}
                      className={`select ${errors[field.name] ? 'input-error' : ''}`}
                    >
                      <option value="">Select {field.label}</option>
                      {field.options?.map((opt) => <option key={opt}>{opt}</option>)}
                    </select>
                  </>
                ) : (
                  <>
                    <label className="label">{field.label}{field.required && <span className="text-red-500 ml-0.5">*</span>}</label>
                    <input
                      type={field.type}
                      disabled={isView}
                      placeholder={field.placeholder || field.label}
                      {...register(field.name)}
                      className={`input ${errors[field.name] ? 'input-error' : ''}`}
                    />
                  </>
                )}
                {errors[field.name] && (
                  <p className="form-error">{errors[field.name].message}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {!isView && (
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create Faculty' : 'Save Changes'}
          </button>
        </div>
      )}
    </form>
  );
}
