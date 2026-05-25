import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { studentService } from '../../services/studentService';
import toast from 'react-hot-toast';

const schema = z.object({
  student_id: z.string().min(1, 'Student ID is required'),
  first_name: z.string().min(1, 'First name is required'),
  middle_name: z.string().optional(),
  last_name: z.string().min(1, 'Last name is required'),
  sex: z.enum(['Male', 'Female', 'Prefer not to say']),
  gender_identity: z.string().optional(),
  course: z.string().min(1, 'Course is required'),
  college: z.string().min(1, 'College is required'),
  year_level: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Graduate']),
  scholarship_type: z.string().optional(),
  gad_activity_flag: z.boolean().optional(),
  academic_year: z.string().optional(),
  semester: z.string().optional(),
  status: z.string().optional(),
});

export default function StudentForm({ mode, initialData, filterOptions, onSuccess, onCancel }) {
  const isView = mode === 'view';

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialData || {
      sex: 'Male', gender_identity: 'Prefer not to say', year_level: '1st Year',
      scholarship_type: 'None', gad_activity_flag: false, status: 'Enrolled', semester: '1st Semester',
    },
  });

  const onSubmit = async (data) => {
    try {
      if (mode === 'create') {
        await studentService.create(data);
        toast.success('Student created successfully');
      } else {
        await studentService.update(initialData._id, data);
        toast.success('Student updated successfully');
      }
      onSuccess?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    }
  };

  const Field = ({ name, label, type = 'text', options, required, placeholder, colSpan = 1 }) => (
    <div className={colSpan === 2 ? 'sm:col-span-2' : ''}>
      {type === 'checkbox' ? (
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" disabled={isView} {...register(name)} className="w-4 h-4 text-primary-600 rounded border-gray-300" />
          <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
        </label>
      ) : type === 'select' ? (
        <>
          <label className="label">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
          <select disabled={isView} {...register(name)} className={`select ${errors[name] ? 'input-error' : ''}`}>
            <option value="">Select {label}</option>
            {options?.map((o) => <option key={o}>{o}</option>)}
          </select>
        </>
      ) : (
        <>
          <label className="label">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
          <input type={type} disabled={isView} placeholder={placeholder || label} {...register(name)} className={`input ${errors[name] ? 'input-error' : ''}`} />
        </>
      )}
      {errors[name] && <p className="form-error">{errors[name].message}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-1.5 border-b border-gray-100 dark:border-gray-700">Personal Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field name="student_id" label="Student ID" required />
          <Field name="sex" label="Sex" type="select" options={['Male', 'Female', 'Prefer not to say']} required />
          <Field name="first_name" label="First Name" required />
          <Field name="middle_name" label="Middle Name" />
          <Field name="last_name" label="Last Name" required />
          <Field name="gender_identity" label="Gender Identity" type="select" options={['Man', 'Woman', 'Non-binary', 'Transgender Man', 'Transgender Woman', 'Genderqueer', 'Prefer not to say', 'Other']} />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-1.5 border-b border-gray-100 dark:border-gray-700">Academic Information</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field name="course" label="Course" required colSpan={2} />
          <Field name="college" label="College" required colSpan={2} />
          <Field name="year_level" label="Year Level" type="select" options={['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Graduate']} required />
          <Field name="scholarship_type" label="Scholarship Type" type="select" options={['None', 'CHED', 'DOST', 'University', 'Local Government', 'Private', 'Other']} />
          <Field name="academic_year" label="Academic Year" placeholder="2024-2025" />
          <Field name="semester" label="Semester" type="select" options={['1st Semester', '2nd Semester', 'Summer']} />
          <Field name="status" label="Status" type="select" options={['Enrolled', 'Graduated', 'Dropped', 'Leave of Absence', 'Transferee']} />
          <Field name="gad_activity_flag" label="Participates in GAD Activities" type="checkbox" />
        </div>
      </div>

      {!isView && (
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create Student' : 'Save Changes'}
          </button>
        </div>
      )}
    </form>
  );
}
