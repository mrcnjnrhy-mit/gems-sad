import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Upload, Download, Search, Filter, Pencil, Trash2, Eye, EyeOff, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StudentForm from './StudentForm';
import { studentService } from '../../services/studentService';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import { getGenderBadgeClass, getStatusBadgeClass } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { saveAs } from 'file-saver';

const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year', 'Graduate'];

export default function StudentsPage() {
  const { canWrite, canDelete, canApprove } = useAuthStore();
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: '', sex: '', college: '', year_level: '', gad_activity: '' });
  const [filterOptions, setFilterOptions] = useState({ colleges: [], courses: [] });
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [formModal, setFormModal] = useState({ open: false, mode: 'create', data: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null, name: '' });
  const [importModal, setImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [importLoading, setImportLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await studentService.getAll(filters);
      setData(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error('Failed to load student data');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    studentService.getFilters().then((res) => setFilterOptions(res.data || {})).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, search, page: 1 })), 400);
    return () => clearTimeout(t);
  }, [search]);

  const handleDelete = async () => {
    try {
      await studentService.delete(deleteDialog.id);
      toast.success('Student deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleteDialog({ open: false, id: null, name: '' });
    }
  };

  const handleAnonymize = async (id, isAnonymized) => {
    try {
      await studentService.toggleAnonymize(id);
      toast.success(`Student ${isAnonymized ? 'de-anonymized' : 'anonymized'}`);
      loadData();
    } catch {
      toast.error('Failed to toggle anonymization');
    }
  };

  const handleImport = async () => {
    if (!csvFile) { toast.error('Please select a CSV file'); return; }
    setImportLoading(true);
    try {
      const res = await studentService.importCSV(csvFile);
      const { created, updated, skipped } = res.data;
      toast.success(`Import complete: ${created} created, ${updated} updated, ${skipped} skipped`);
      loadData();
      setImportModal(false);
      setCsvFile(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setImportLoading(false);
    }
  };

  const columns = [
    {
      accessorKey: 'student_id',
      header: 'Student ID',
      cell: ({ getValue, row }) => (
        <span className={cn('font-mono text-xs font-medium', row.original.is_anonymized ? 'text-gray-400' : 'text-gray-700 dark:text-gray-300')}>
          {getValue()}
        </span>
      ),
    },
    {
      id: 'name',
      header: 'Name',
      cell: ({ row }) => {
        const s = row.original;
        if (s.is_anonymized) {
          return <span className="text-sm text-gray-400 italic">Anonymous Student</span>;
        }
        return (
          <div>
            <p className="font-medium text-sm text-gray-800 dark:text-gray-200">{s.last_name}, {s.first_name}</p>
            <p className="text-xs text-gray-500">{s.course}</p>
          </div>
        );
      },
    },
    {
      accessorKey: 'sex',
      header: 'Sex',
      cell: ({ getValue }) => <span className={cn('badge text-xs', getGenderBadgeClass(getValue()))}>{getValue()}</span>,
    },
    {
      accessorKey: 'college',
      header: 'College',
      cell: ({ getValue }) => <span className="text-xs text-gray-500 dark:text-gray-400 block max-w-[120px] truncate">{getValue()?.replace('College of ', 'CoL ')}</span>,
    },
    {
      accessorKey: 'year_level',
      header: 'Year',
      cell: ({ getValue }) => <span className="badge badge-gray text-xs">{getValue()}</span>,
    },
    {
      accessorKey: 'scholarship_type',
      header: 'Scholarship',
      cell: ({ getValue }) => <span className="text-xs text-gray-500">{getValue()}</span>,
    },
    {
      id: 'gad',
      header: 'GAD',
      cell: ({ row }) => row.original.gad_activity_flag && <span className="badge badge-green text-xs">Active</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => <span className={cn('badge text-xs', getStatusBadgeClass(getValue()))}>{getValue()}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setFormModal({ open: true, mode: 'view', data: row.original })} className="btn-ghost btn-icon btn-sm text-gray-500">
            <Eye size={15} />
          </button>
          {canWrite() && (
            <button onClick={() => setFormModal({ open: true, mode: 'edit', data: row.original })} className="btn-ghost btn-icon btn-sm text-blue-500">
              <Pencil size={15} />
            </button>
          )}
          {canApprove() && (
            <button
              onClick={() => handleAnonymize(row.original._id, row.original.is_anonymized)}
              className={cn('btn-ghost btn-icon btn-sm', row.original.is_anonymized ? 'text-yellow-500' : 'text-gray-400')}
              title={row.original.is_anonymized ? 'De-anonymize' : 'Anonymize'}
            >
              {row.original.is_anonymized ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
          )}
          {canDelete() && (
            <button
              onClick={() => setDeleteDialog({ open: true, id: row.original._id, name: `${row.original.first_name} ${row.original.last_name}` })}
              className="btn-ghost btn-icon btn-sm text-red-500"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeader
        title="Student Management"
        subtitle="Manage sex-disaggregated student records with privacy controls"
        breadcrumbs={['Students']}
        actions={
          <div className="flex gap-2 flex-wrap">
            {canWrite() && (
              <>
                <button onClick={() => setImportModal(true)} className="btn-secondary btn-sm"><Upload size={15} /> Import CSV</button>
                <button onClick={() => setFormModal({ open: true, mode: 'create', data: null })} className="btn-primary btn-sm"><Plus size={15} /> Add Student</button>
              </>
            )}
            <button onClick={async () => { const r = await studentService.exportCSV(filters); saveAs(r.data, `students_${Date.now()}.csv`); }} className="btn-secondary btn-sm">
              <Download size={15} /> Export
            </button>
          </div>
        }
      />

      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search by name, student ID, course..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" />
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowFilters(!showFilters)} className={cn('btn-secondary btn-sm', showFilters && 'bg-primary-50 border-primary-300 text-primary-700')}><Filter size={15} /> Filters</button>
            <button onClick={loadData} className="btn-ghost btn-sm"><RefreshCw size={15} /></button>
          </div>
        </div>
        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
            <select value={filters.sex} onChange={(e) => setFilters((f) => ({ ...f, sex: e.target.value, page: 1 }))} className="select">
              <option value="">All Sexes</option>
              <option>Male</option><option>Female</option><option>Prefer not to say</option>
            </select>
            <select value={filters.college} onChange={(e) => setFilters((f) => ({ ...f, college: e.target.value, page: 1 }))} className="select">
              <option value="">All Colleges</option>
              {filterOptions.colleges?.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={filters.year_level} onChange={(e) => setFilters((f) => ({ ...f, year_level: e.target.value, page: 1 }))} className="select">
              <option value="">All Year Levels</option>
              {YEAR_LEVELS.map((y) => <option key={y}>{y}</option>)}
            </select>
            <select value={filters.gad_activity} onChange={(e) => setFilters((f) => ({ ...f, gad_activity: e.target.value, page: 1 }))} className="select">
              <option value="">GAD: All</option>
              <option value="true">GAD Active</option>
              <option value="false">Not Active</option>
            </select>
          </div>
        )}
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">
            Student Records {pagination && <span className="ml-2 text-sm font-normal text-gray-500">({pagination.totalItems.toLocaleString()} total)</span>}
          </h2>
        </div>
        <div className="p-4">
          <DataTable data={data} columns={columns} loading={loading} pagination={pagination}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
            onLimitChange={(l) => setFilters((f) => ({ ...f, limit: l, page: 1 }))}
            emptyMessage="No student records found"
          />
        </div>
      </div>

      <Modal isOpen={formModal.open} onClose={() => setFormModal({ open: false, mode: 'create', data: null })}
        title={formModal.mode === 'create' ? 'Add Student' : formModal.mode === 'edit' ? 'Edit Student' : 'Student Details'} size="xl">
        <StudentForm mode={formModal.mode} initialData={formModal.data} filterOptions={filterOptions}
          onSuccess={() => { setFormModal({ open: false, mode: 'create', data: null }); loadData(); }}
          onCancel={() => setFormModal({ open: false, mode: 'create', data: null })} />
      </Modal>

      <Modal isOpen={importModal} onClose={() => { setImportModal(false); setCsvFile(null); }} title="Import Students from CSV" size="sm"
        footer={<><button onClick={() => setImportModal(false)} className="btn-secondary">Cancel</button><button onClick={handleImport} disabled={importLoading || !csvFile} className="btn-primary">{importLoading ? 'Importing...' : 'Import'}</button></>}>
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">Required: student_id, first_name, last_name, sex, course, college, year_level</p>
          <div><label className="label">Select CSV File</label>
            <input type="file" accept=".csv" onChange={(e) => setCsvFile(e.target.files[0])} className="input py-2" />
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null, name: '' })}
        onConfirm={handleDelete} title="Delete Student" message={`Delete student "${deleteDialog.name}"? This is a soft delete.`} confirmText="Delete" type="danger" />
    </div>
  );
}
