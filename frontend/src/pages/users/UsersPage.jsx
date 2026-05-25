import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, ToggleLeft, ToggleRight, Key, RefreshCw } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import UserForm from './UserForm';
import { userService } from '../../services/userService';
import toast from 'react-hot-toast';
import { formatDate, formatRelativeTime, getRoleDisplayName, getRoleBadgeClass } from '../../utils/formatters';
import { cn } from '../../utils/cn';

export default function UsersPage() {
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: '', role: '' });
  const [search, setSearch] = useState('');
  const [formModal, setFormModal] = useState({ open: false, mode: 'create', data: null });
  const [deleteDialog, setDeleteDialog] = useState({ open: false, id: null, name: '' });
  const [resetPwdDialog, setResetPwdDialog] = useState({ open: false, id: null, name: '', newPassword: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userService.getAll(filters);
      setData(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, search, page: 1 })), 400);
    return () => clearTimeout(t);
  }, [search]);

  const handleToggleStatus = async (id, currentStatus, name) => {
    try {
      await userService.toggleStatus(id);
      toast.success(`User ${currentStatus ? 'deactivated' : 'activated'}: ${name}`);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to toggle status');
    }
  };

  const handleDelete = async () => {
    try {
      await userService.delete(deleteDialog.id);
      toast.success('User deleted');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    } finally {
      setDeleteDialog({ open: false, id: null, name: '' });
    }
  };

  const handleResetPassword = async () => {
    if (!resetPwdDialog.newPassword || resetPwdDialog.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters'); return;
    }
    try {
      await userService.resetPassword(resetPwdDialog.id, resetPwdDialog.newPassword);
      toast.success('Password reset successfully');
      setResetPwdDialog({ open: false, id: null, name: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    }
  };

  const columns = [
    {
      id: 'user',
      header: 'User',
      cell: ({ row }) => {
        const u = row.original;
        return (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-700 dark:text-primary-400 text-sm font-semibold flex-shrink-0">
              {u.firstName?.[0] || u.username?.[0]?.toUpperCase() || 'U'}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{u.firstName} {u.lastName}</p>
              <p className="text-xs text-gray-500">@{u.username}</p>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: 'email',
      header: 'Email',
      cell: ({ getValue }) => <span className="text-sm text-gray-600 dark:text-gray-400">{getValue()}</span>,
    },
    {
      accessorKey: 'role',
      header: 'Role',
      cell: ({ getValue }) => <span className={cn('badge text-xs', getRoleBadgeClass(getValue()))}>{getRoleDisplayName(getValue())}</span>,
    },
    {
      accessorKey: 'college',
      header: 'College',
      cell: ({ getValue }) => <span className="text-xs text-gray-500">{getValue() || '—'}</span>,
    },
    {
      accessorKey: 'isActive',
      header: 'Status',
      cell: ({ getValue }) => (
        <span className={cn('badge text-xs', getValue() ? 'badge-green' : 'badge-red')}>
          {getValue() ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      accessorKey: 'lastLogin',
      header: 'Last Login',
      cell: ({ getValue }) => <span className="text-xs text-gray-500">{getValue() ? formatRelativeTime(getValue()) : 'Never'}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => {
        const u = row.original;
        return (
          <div className="flex items-center gap-1">
            <button onClick={() => setFormModal({ open: true, mode: 'edit', data: u })} className="btn-ghost btn-icon btn-sm text-blue-500" title="Edit">
              <Pencil size={15} />
            </button>
            <button onClick={() => handleToggleStatus(u._id, u.isActive, u.username)} className={cn('btn-ghost btn-icon btn-sm', u.isActive ? 'text-yellow-500' : 'text-emerald-500')} title={u.isActive ? 'Deactivate' : 'Activate'}>
              {u.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
            </button>
            <button onClick={() => setResetPwdDialog({ open: true, id: u._id, name: u.username, newPassword: '' })} className="btn-ghost btn-icon btn-sm text-purple-500" title="Reset Password">
              <Key size={15} />
            </button>
            <button onClick={() => setDeleteDialog({ open: true, id: u._id, name: u.username })} className="btn-ghost btn-icon btn-sm text-red-500" title="Delete">
              <Trash2 size={15} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="page-container">
      <PageHeader title="User Management" subtitle="Manage system users and role-based access control" breadcrumbs={['User Management']}
        actions={
          <div className="flex gap-2">
            <button onClick={() => setFormModal({ open: true, mode: 'create', data: null })} className="btn-primary btn-sm"><Plus size={15} /> Add User</button>
          </div>
        }
      />

      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="input pl-9" />
          </div>
          <div className="flex gap-2">
            <select value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 1 }))} className="select w-44">
              <option value="">All Roles</option>
              {['super_admin', 'gad_coordinator', 'office_encoder', 'dean_admin', 'research_viewer'].map((r) => (
                <option key={r} value={r}>{getRoleDisplayName(r)}</option>
              ))}
            </select>
            <button onClick={loadData} className="btn-ghost btn-sm"><RefreshCw size={15} /></button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">
            System Users {pagination && <span className="ml-2 text-sm font-normal text-gray-500">({pagination.totalItems})</span>}
          </h2>
        </div>
        <div className="p-4">
          <DataTable data={data} columns={columns} loading={loading} pagination={pagination}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
            onLimitChange={(l) => setFilters((f) => ({ ...f, limit: l, page: 1 }))}
            emptyMessage="No users found" />
        </div>
      </div>

      <Modal isOpen={formModal.open} onClose={() => setFormModal({ open: false, mode: 'create', data: null })}
        title={formModal.mode === 'create' ? 'Create User' : 'Edit User'} size="md">
        <UserForm mode={formModal.mode} initialData={formModal.data}
          onSuccess={() => { setFormModal({ open: false, mode: 'create', data: null }); loadData(); }}
          onCancel={() => setFormModal({ open: false, mode: 'create', data: null })} />
      </Modal>

      <ConfirmDialog isOpen={deleteDialog.open} onClose={() => setDeleteDialog({ open: false, id: null, name: '' })}
        onConfirm={handleDelete} title="Delete User" message={`Delete user "${deleteDialog.name}"? This cannot be undone.`} confirmText="Delete" type="danger" />

      <Modal isOpen={resetPwdDialog.open} onClose={() => setResetPwdDialog({ open: false, id: null, name: '', newPassword: '' })}
        title={`Reset Password: ${resetPwdDialog.name}`} size="sm"
        footer={<><button onClick={() => setResetPwdDialog({ open: false, id: null, name: '', newPassword: '' })} className="btn-secondary">Cancel</button><button onClick={handleResetPassword} className="btn-primary">Reset Password</button></>}>
        <div>
          <label className="label">New Password</label>
          <input type="password" value={resetPwdDialog.newPassword} onChange={(e) => setResetPwdDialog((d) => ({ ...d, newPassword: e.target.value }))} className="input" placeholder="Min 8 characters" />
          <p className="text-xs text-gray-400 mt-1">Must be at least 8 characters long.</p>
        </div>
      </Modal>
    </div>
  );
}
