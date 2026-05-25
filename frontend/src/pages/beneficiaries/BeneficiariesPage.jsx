import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Upload, Download, Search, Pencil, Trash2, Eye, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import BeneficiaryForm from './BeneficiaryForm';
import { beneficiaryService } from '../../services/beneficiaryService';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import { getGenderBadgeClass } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import { saveAs } from 'file-saver';

const SECTORS = ['Faculty', 'Staff', 'Student', 'Administrator', 'Community', 'External Partner', 'Other'];

export default function BeneficiariesPage() {
  const { canWrite, canDelete } = useAuthStore();
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: '', sex: '', sector: '' });
  const [search, setSearch] = useState('');
  const [formModal, setFormModal] = useState({ open: false, mode: 'create', data: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null, name: '' });
  const [importModal, setImportModal] = useState(false);
  const [csvFile, setCsvFile] = useState(null);
  const [importLoading, setImportLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await beneficiaryService.getAll(filters);
      setData(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error('Failed to load beneficiaries');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, search, page: 1 })), 400);
    return () => clearTimeout(t);
  }, [search]);

  const handleDelete = async () => {
    try {
      await beneficiaryService.delete(deleteDialog.id);
      toast.success('Beneficiary deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleteDialog({ open: false, id: null, name: '' });
    }
  };

  const handleImport = async () => {
    if (!csvFile) return toast.error('Select a CSV file');
    setImportLoading(true);
    try {
      const res = await beneficiaryService.importCSV(csvFile);
      toast.success(`Import complete: ${res.data.created} created`);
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
    { accessorKey: 'name', header: 'Name', cell: ({ getValue }) => <span className="font-medium text-sm text-gray-800 dark:text-gray-200">{getValue()}</span> },
    { accessorKey: 'sex', header: 'Sex', cell: ({ getValue }) => <span className={cn('badge text-xs', getGenderBadgeClass(getValue()))}>{getValue()}</span> },
    { accessorKey: 'age', header: 'Age', cell: ({ getValue }) => <span className="text-sm text-gray-600 dark:text-gray-400">{getValue() || '—'}</span> },
    { accessorKey: 'sector', header: 'Sector', cell: ({ getValue }) => <span className="badge badge-blue text-xs">{getValue()}</span> },
    { accessorKey: 'college_or_office', header: 'College/Office', cell: ({ getValue }) => <span className="text-xs text-gray-500 block max-w-[150px] truncate">{getValue() || '—'}</span> },
    { id: 'programs', header: 'Programs', cell: ({ row }) => <span className="text-sm text-gray-600">{row.original.program_references?.length || 0}</span> },
    { accessorKey: 'academic_year', header: 'Year', cell: ({ getValue }) => <span className="badge badge-gray text-xs">{getValue()}</span> },
    {
      id: 'actions', header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setFormModal({ open: true, mode: 'view', data: row.original })} className="btn-ghost btn-icon btn-sm text-gray-500"><Eye size={15} /></button>
          {canWrite() && <button onClick={() => setFormModal({ open: true, mode: 'edit', data: row.original })} className="btn-ghost btn-icon btn-sm text-blue-500"><Pencil size={15} /></button>}
          {canDelete() && <button onClick={() => setDeleteDialog({ open: true, id: row.original._id, name: row.original.name })} className="btn-ghost btn-icon btn-sm text-red-500"><Trash2 size={15} /></button>}
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeader title="Beneficiary Management" subtitle="Track GAD program beneficiaries and participation" breadcrumbs={['Beneficiaries']}
        actions={
          <div className="flex gap-2">
            {canWrite() && (
              <>
                <button onClick={() => setImportModal(true)} className="btn-secondary btn-sm"><Upload size={15} /> Import</button>
                <button onClick={() => setFormModal({ open: true, mode: 'create', data: null })} className="btn-primary btn-sm"><Plus size={15} /> Add Beneficiary</button>
              </>
            )}
            <button onClick={async () => { const r = await beneficiaryService.exportCSV(filters); saveAs(new Blob([r.data]), `beneficiaries_${Date.now()}.csv`); }} className="btn-secondary btn-sm"><Download size={15} /> Export</button>
          </div>
        }
      />

      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search beneficiaries..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" />
          </div>
          <div className="flex gap-2">
            <select value={filters.sex} onChange={(e) => setFilters((f) => ({ ...f, sex: e.target.value, page: 1 }))} className="select w-32">
              <option value="">All Sexes</option><option>Male</option><option>Female</option>
            </select>
            <select value={filters.sector} onChange={(e) => setFilters((f) => ({ ...f, sector: e.target.value, page: 1 }))} className="select w-36">
              <option value="">All Sectors</option>
              {SECTORS.map((s) => <option key={s}>{s}</option>)}
            </select>
            <button onClick={loadData} className="btn-ghost btn-sm"><RefreshCw size={15} /></button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">
            Beneficiaries {pagination && <span className="ml-2 text-sm font-normal text-gray-500">({pagination.totalItems} total)</span>}
          </h2>
        </div>
        <div className="p-4">
          <DataTable data={data} columns={columns} loading={loading} pagination={pagination}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
            onLimitChange={(l) => setFilters((f) => ({ ...f, limit: l, page: 1 }))}
            emptyMessage="No beneficiaries found" />
        </div>
      </div>

      <Modal isOpen={formModal.open} onClose={() => setFormModal({ open: false, mode: 'create', data: null })}
        title={formModal.mode === 'create' ? 'Add Beneficiary' : formModal.mode === 'edit' ? 'Edit Beneficiary' : 'Beneficiary Details'} size="lg">
        <BeneficiaryForm mode={formModal.mode} initialData={formModal.data}
          onSuccess={() => { setFormModal({ open: false, mode: 'create', data: null }); loadData(); }}
          onCancel={() => setFormModal({ open: false, mode: 'create', data: null })} />
      </Modal>

      <Modal isOpen={importModal} onClose={() => { if (!importLoading) { setImportModal(false); setCsvFile(null); } }} title="Import Beneficiaries" size="sm"
        footer={
          <>
            <button onClick={() => { setImportModal(false); setCsvFile(null); }} className="btn-secondary" disabled={importLoading}>Cancel</button>
            <button onClick={handleImport} className="btn-primary" disabled={importLoading || !csvFile}>
              {importLoading ? (
                <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Importing...</>
              ) : 'Import'}
            </button>
          </>
        }>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Required columns: name, sex, sector</p>
        <input type="file" accept=".csv" onChange={(e) => setCsvFile(e.target.files[0])} className="input py-2" />
      </Modal>

      <ConfirmDialog isOpen={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null, name: '' })}
        onConfirm={handleDelete} title="Delete Beneficiary" message={`Delete "${deleteDialog.name}"?`} confirmText="Delete" type="danger" />
    </div>
  );
}
