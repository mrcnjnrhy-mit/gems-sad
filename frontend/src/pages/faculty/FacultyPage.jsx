import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Upload, Download, Search, Filter, Pencil, Trash2, Eye, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import FacultyForm from './FacultyForm';
import { facultyService } from '../../services/facultyService';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import { formatDate, getGenderBadgeClass, getStatusBadgeClass } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { saveAs } from 'file-saver';

const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Contract of Service', 'Job Order'];

export default function FacultyPage() {
  const { canWrite, canDelete } = useAuthStore();

  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: '', sex: '', college: '', employment_type: '' });
  const [filterOptions, setFilterOptions] = useState({ colleges: [], departments: [] });
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');

  // Modal states
  const [formModal, setFormModal] = useState({ open: false, mode: 'create', data: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null, name: '' });
  const [importModal, setImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [importLoading, setImportLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await facultyService.getAll(filters);
      setData(res.data);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Failed to load faculty data');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    facultyService.getFilters().then((res) => {
      setFilterOptions(res.data || {});
    }).catch(() => {});
  }, []);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => ({ ...f, search, page: 1 }));
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const handleDelete = async () => {
    try {
      await facultyService.delete(deleteDialog.id);
      toast.success('Faculty member deleted successfully');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    } finally {
      setDeleteDialog({ open: false, id: null, name: '' });
    }
  };

  const handleExport = async () => {
    try {
      const res = await facultyService.exportCSV(filters);
      // res.data is already a Blob when responseType:'blob' is used
      saveAs(res.data, `faculty_${Date.now()}.csv`);
      toast.success('Export started');
    } catch {
      toast.error('Export failed');
    }
  };

  const handleImport = async () => {
    if (!csvFile) { toast.error('Please select a CSV file'); return; }
    setImportLoading(true);
    try {
      const res = await facultyService.importCSV(csvFile);
      const { created, updated, skipped, errors } = res.data;
      toast.success(`Import complete: ${created} created, ${updated} updated, ${skipped} skipped`);
      if (errors?.length) {
        toast.error(`${errors.length} rows had errors`, { duration: 6000 });
      }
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
      accessorKey: 'employee_id',
      header: 'Employee ID',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-medium text-gray-700 dark:text-gray-300">
          {row.original.employee_id}
        </span>
      ),
    },
    {
      id: 'name',
      header: 'Name',
      cell: ({ row }) => {
        const f = row.original;
        return (
          <div>
            <p className="font-medium text-gray-800 dark:text-gray-200 text-sm">
              {f.last_name}, {f.first_name} {f.middle_name ? f.middle_name[0] + '.' : ''}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{f.position}</p>
          </div>
        );
      },
    },
    {
      accessorKey: 'sex',
      header: 'Sex',
      cell: ({ getValue }) => (
        <span className={cn('badge text-xs', getGenderBadgeClass(getValue()))}>{getValue()}</span>
      ),
    },
    {
      accessorKey: 'college',
      header: 'College',
      cell: ({ getValue }) => (
        <span className="text-xs text-gray-600 dark:text-gray-400 max-w-[150px] truncate block">
          {getValue()?.replace('College of ', 'CoL ')}
        </span>
      ),
    },
    {
      accessorKey: 'employment_type',
      header: 'Type',
      cell: ({ getValue }) => (
        <span className="badge badge-gray text-xs">{getValue()}</span>
      ),
    },
    {
      id: 'gad',
      header: 'GAD',
      cell: ({ row }) => (
        <div className="flex gap-1">
          {row.original.gad_training_flag && <span className="badge badge-green text-xs">Trained</span>}
          {row.original.gad_committee_flag && <span className="badge badge-blue text-xs">Committee</span>}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => (
        <span className={cn('badge text-xs', getStatusBadgeClass(getValue()))}>{getValue()}</span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); setFormModal({ open: true, mode: 'view', data: row.original }); }}
            className="btn-ghost btn-icon btn-sm text-gray-500"
            title="View"
          >
            <Eye size={15} />
          </button>
          {canWrite() && (
            <button
              onClick={(e) => { e.stopPropagation(); setFormModal({ open: true, mode: 'edit', data: row.original }); }}
              className="btn-ghost btn-icon btn-sm text-blue-500"
              title="Edit"
            >
              <Pencil size={15} />
            </button>
          )}
          {canDelete() && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setDeleteDialog({ open: true, id: row.original._id, name: `${row.original.first_name} ${row.original.last_name}` });
              }}
              className="btn-ghost btn-icon btn-sm text-red-500"
              title="Delete"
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
        title="Faculty & Staff Management"
        subtitle="Manage sex-disaggregated faculty and staff records"
        breadcrumbs={['Faculty & Staff']}
        actions={
          <div className="flex gap-2 flex-wrap">
            {canWrite() && (
              <>
                <button onClick={() => setImportModal(true)} className="btn-secondary btn-sm">
                  <Upload size={15} /> Import CSV
                </button>
                <button onClick={() => setFormModal({ open: true, mode: 'create', data: null })} className="btn-primary btn-sm">
                  <Plus size={15} /> Add Faculty
                </button>
              </>
            )}
            <button onClick={handleExport} className="btn-secondary btn-sm">
              <Download size={15} /> Export
            </button>
          </div>
        }
      />

      {/* Search & Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, employee ID, position..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={cn('btn-secondary btn-sm', showFilters && 'bg-primary-50 border-primary-300 text-primary-700 dark:bg-primary-900/20')}
            >
              <Filter size={15} /> Filters {showFilters ? '▲' : '▼'}
            </button>
            <button onClick={loadData} className="btn-ghost btn-sm" title="Refresh">
              <RefreshCw size={15} />
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
            <select
              value={filters.sex}
              onChange={(e) => setFilters((f) => ({ ...f, sex: e.target.value, page: 1 }))}
              className="select"
            >
              <option value="">All Sexes</option>
              <option>Male</option>
              <option>Female</option>
              <option>Prefer not to say</option>
            </select>
            <select
              value={filters.college}
              onChange={(e) => setFilters((f) => ({ ...f, college: e.target.value, page: 1 }))}
              className="select"
            >
              <option value="">All Colleges</option>
              {filterOptions.colleges?.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select
              value={filters.employment_type}
              onChange={(e) => setFilters((f) => ({ ...f, employment_type: e.target.value, page: 1 }))}
              className="select"
            >
              <option value="">All Types</option>
              {EMPLOYMENT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <select
              value={filters.gad_training}
              onChange={(e) => setFilters((f) => ({ ...f, gad_training: e.target.value, page: 1 }))}
              className="select"
            >
              <option value="">GAD Training: All</option>
              <option value="true">Trained</option>
              <option value="false">Not Trained</option>
            </select>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">
            Faculty & Staff Records
            {pagination && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                ({pagination.totalItems.toLocaleString()} total)
              </span>
            )}
          </h2>
        </div>
        <div className="p-4">
          <DataTable
            data={data}
            columns={columns}
            loading={loading}
            pagination={pagination}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
            onLimitChange={(l) => setFilters((f) => ({ ...f, limit: l, page: 1 }))}
            emptyMessage="No faculty/staff records found"
          />
        </div>
      </div>

      {/* Faculty Form Modal */}
      <Modal
        isOpen={formModal.open}
        onClose={() => setFormModal({ open: false, mode: 'create', data: null })}
        title={formModal.mode === 'create' ? 'Add Faculty/Staff' : formModal.mode === 'edit' ? 'Edit Faculty/Staff' : 'View Faculty/Staff'}
        size="xl"
      >
        <FacultyForm
          mode={formModal.mode}
          initialData={formModal.data}
          filterOptions={filterOptions}
          onSuccess={() => {
            setFormModal({ open: false, mode: 'create', data: null });
            loadData();
          }}
          onCancel={() => setFormModal({ open: false, mode: 'create', data: null })}
        />
      </Modal>

      {/* Import Modal */}
      <Modal
        isOpen={importModal}
        onClose={() => { setImportModal(false); setCsvFile(null); }}
        title="Import Faculty/Staff from CSV"
        size="sm"
        footer={
          <>
            <button onClick={() => { setImportModal(false); setCsvFile(null); }} className="btn-secondary">Cancel</button>
            <button onClick={handleImport} className="btn-primary" disabled={importLoading || !csvFile}>
              {importLoading ? 'Importing...' : 'Import'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">CSV Format Requirements:</p>
            <p className="text-xs text-blue-600 dark:text-blue-300">
              Required columns: employee_id, first_name, last_name, sex, department, college, employment_type, position
            </p>
          </div>
          <div>
            <label className="label">Select CSV File</label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setCsvFile(e.target.files[0])}
              className="input py-2"
            />
          </div>
          {csvFile && <p className="text-sm text-gray-600 dark:text-gray-400">Selected: {csvFile.name}</p>}
        </div>
      </Modal>

      {/* Delete Dialog */}
      <ConfirmDialog
        isOpen={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, id: null, name: '' })}
        onConfirm={handleDelete}
        title="Delete Faculty Member"
        message={`Are you sure you want to delete ${deleteDialog.name}? This action can be reversed by an admin.`}
        confirmText="Delete"
        type="danger"
      />
    </div>
  );
}
