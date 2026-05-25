import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Filter, Pencil, Trash2, Eye, CheckCircle, RefreshCw, DollarSign } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ProgramForm from './ProgramForm';
import { programService } from '../../services/programService';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';
import { formatDate, formatCurrency, getStatusBadgeClass } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const STATUSES = ['Draft', 'Proposed', 'Approved', 'Ongoing', 'Completed', 'Cancelled', 'On Hold'];
const CLASSIFICATIONS = ['Women Empowerment', 'Gender Equality', 'Anti-VAWC', 'Gender-Fair Education', 'GAD Mainstreaming', 'Capacity Building', 'Research', 'Advocacy', 'Other'];

export default function ProgramsPage() {
  const { canWrite, canDelete, canApprove } = useAuthStore();
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: '', status: '', compliance_classification: '', academic_year: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [formModal, setFormModal] = useState({ open: false, mode: 'create', data: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null, title: '' });
  const [approveDialog, setApproveDialog] = useState({ open: false, id: null, action: '', title: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await programService.getAll(filters);
      setData(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error('Failed to load programs');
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
      await programService.delete(deleteDialog.id);
      toast.success('Program deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleteDialog({ open: false, id: null, title: '' });
    }
  };

  const handleApprove = async () => {
    try {
      await programService.approve(approveDialog.id, approveDialog.action);
      toast.success(`Program ${approveDialog.action}d successfully`);
      loadData();
    } catch {
      toast.error('Action failed');
    } finally {
      setApproveDialog({ open: false, id: null, action: '', title: '' });
    }
  };

  const columns = [
    {
      accessorKey: 'program_code',
      header: 'Code',
      cell: ({ getValue }) => <span className="font-mono text-xs font-medium text-primary-600 dark:text-primary-400">{getValue()}</span>,
    },
    {
      accessorKey: 'title',
      header: 'Program Title',
      cell: ({ getValue, row }) => (
        <div className="max-w-[250px]">
          <p className="font-medium text-sm text-gray-800 dark:text-gray-200 truncate">{getValue()}</p>
          <p className="text-xs text-gray-500">{row.original.implementing_unit}</p>
        </div>
      ),
    },
    {
      accessorKey: 'compliance_classification',
      header: 'Classification',
      cell: ({ getValue }) => <span className="badge badge-purple text-xs">{getValue()}</span>,
    },
    {
      accessorKey: 'budget',
      header: 'Budget',
      cell: ({ getValue, row }) => (
        <div>
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{formatCurrency(getValue())}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 w-16">
              <div
                className="bg-emerald-500 h-1.5 rounded-full"
                style={{ width: `${getValue() > 0 ? Math.min(100, (row.original.budget_utilized / getValue()) * 100) : 0}%` }}
              />
            </div>
            <span className="text-xs text-gray-400">
              {getValue() > 0 ? ((row.original.budget_utilized / getValue()) * 100).toFixed(0) : 0}%
            </span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => <span className={cn('badge text-xs', getStatusBadgeClass(getValue()))}>{getValue()}</span>,
    },
    {
      accessorKey: 'approval_status',
      header: 'Approval',
      cell: ({ getValue }) => {
        const map = { Approved: 'badge-green', Pending: 'badge-yellow', Rejected: 'badge-red' };
        return <span className={cn('badge text-xs', map[getValue()] || 'badge-gray')}>{getValue()}</span>;
      },
    },
    {
      id: 'dates',
      header: 'Period',
      cell: ({ row }) => (
        <div className="text-xs text-gray-500">
          <p>{formatDate(row.original.start_date, 'MMM yyyy')} –</p>
          <p>{formatDate(row.original.end_date, 'MMM yyyy')}</p>
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button onClick={() => setFormModal({ open: true, mode: 'view', data: row.original })} className="btn-ghost btn-icon btn-sm text-gray-500"><Eye size={15} /></button>
          {canWrite() && (
            <button onClick={() => setFormModal({ open: true, mode: 'edit', data: row.original })} className="btn-ghost btn-icon btn-sm text-blue-500"><Pencil size={15} /></button>
          )}
          {canApprove() && row.original.approval_status === 'Pending' && (
            <button
              onClick={() => setApproveDialog({ open: true, id: row.original._id, action: 'approve', title: row.original.title })}
              className="btn-ghost btn-icon btn-sm text-emerald-500"
              title="Approve"
            >
              <CheckCircle size={15} />
            </button>
          )}
          {canDelete() && (
            <button onClick={() => setDeleteDialog({ open: true, id: row.original._id, title: row.original.title })} className="btn-ghost btn-icon btn-sm text-red-500"><Trash2 size={15} /></button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeader
        title="GAD Program Management"
        subtitle="Track and manage Gender and Development programs"
        breadcrumbs={['Programs']}
        actions={
          <div className="flex gap-2">
            {canWrite() && (
              <button onClick={() => setFormModal({ open: true, mode: 'create', data: null })} className="btn-primary btn-sm">
                <Plus size={15} /> Add Program
              </button>
            )}
          </div>
        }
      />

      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search programs..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" />
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowFilters(!showFilters)} className="btn-secondary btn-sm"><Filter size={15} /> Filters</button>
            <button onClick={loadData} className="btn-ghost btn-sm"><RefreshCw size={15} /></button>
          </div>
        </div>
        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
            <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))} className="select">
              <option value="">All Statuses</option>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select value={filters.compliance_classification} onChange={(e) => setFilters((f) => ({ ...f, compliance_classification: e.target.value, page: 1 }))} className="select">
              <option value="">All Classifications</option>
              {CLASSIFICATIONS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={filters.academic_year} onChange={(e) => setFilters((f) => ({ ...f, academic_year: e.target.value, page: 1 }))} className="select">
              <option value="">All Years</option>
              <option>2024-2025</option><option>2023-2024</option><option>2022-2023</option>
            </select>
          </div>
        )}
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">
            GAD Programs {pagination && <span className="ml-2 text-sm font-normal text-gray-500">({pagination.totalItems} total)</span>}
          </h2>
        </div>
        <div className="p-4">
          <DataTable data={data} columns={columns} loading={loading} pagination={pagination}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
            onLimitChange={(l) => setFilters((f) => ({ ...f, limit: l, page: 1 }))}
            emptyMessage="No programs found" />
        </div>
      </div>

      <Modal isOpen={formModal.open} onClose={() => setFormModal({ open: false, mode: 'create', data: null })}
        title={formModal.mode === 'create' ? 'Create GAD Program' : formModal.mode === 'edit' ? 'Edit Program' : 'Program Details'} size="xl">
        <ProgramForm mode={formModal.mode} initialData={formModal.data}
          onSuccess={() => { setFormModal({ open: false, mode: 'create', data: null }); loadData(); }}
          onCancel={() => setFormModal({ open: false, mode: 'create', data: null })} />
      </Modal>

      <ConfirmDialog isOpen={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null, title: '' })}
        onConfirm={handleDelete} title="Delete Program" message={`Delete program "${deleteDialog.title}"?`} confirmText="Delete" type="danger" />

      <ConfirmDialog isOpen={approveDialog.open} onClose={() => setApproveDialog({ open: false, id: null, action: '', title: '' })}
        onConfirm={handleApprove} title="Approve Program" message={`Approve program "${approveDialog.title}"?`} confirmText="Approve" type="success" />
    </div>
  );
}
