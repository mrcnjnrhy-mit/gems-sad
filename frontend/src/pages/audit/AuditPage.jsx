import React, { useState, useEffect, useCallback } from 'react';
import { Search, Filter, Download, RefreshCw, Shield } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import { auditService } from '../../services/auditService';
import toast from 'react-hot-toast';
import { formatDate, formatRelativeTime, getActionBadgeClass } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const ACTIONS = ['LOGIN', 'LOGOUT', 'LOGIN_FAILED', 'CREATE', 'UPDATE', 'DELETE', 'BULK_IMPORT', 'REPORT_GENERATED', 'EXPORT_CSV', 'APPROVED', 'REJECTED', 'ANONYMIZED', 'PERMISSION_DENIED'];
const ENTITIES = ['User', 'FacultyStaff', 'Student', 'Program', 'Beneficiary', 'Report', 'Auth', 'System'];

export default function AuditPage() {
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ page: 1, limit: 20, action: '', entity: '', status: '', date_from: '', date_to: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditService.getAll(filters);
      setData(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleExport = async () => {
    try {
      await auditService.exportCSV(filters);
      toast.success('Audit logs exported');
    } catch {
      toast.error('Export failed');
    }
  };

  const columns = [
    {
      id: 'user',
      header: 'User',
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{row.original.user_info?.username || 'System'}</p>
          <p className="text-xs text-gray-500">{row.original.user_info?.role?.replace(/_/g, ' ')}</p>
        </div>
      ),
    },
    {
      accessorKey: 'action',
      header: 'Action',
      cell: ({ getValue }) => <span className={cn('badge text-xs', getActionBadgeClass(getValue()))}>{getValue()}</span>,
    },
    {
      accessorKey: 'entity',
      header: 'Entity',
      cell: ({ getValue }) => <span className="badge badge-gray text-xs">{getValue()}</span>,
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ getValue }) => <span className="text-xs text-gray-600 dark:text-gray-400 max-w-[250px] truncate block">{getValue() || '—'}</span>,
    },
    {
      accessorKey: 'ip_address',
      header: 'IP Address',
      cell: ({ getValue }) => <span className="font-mono text-xs text-gray-500">{getValue() || '—'}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ getValue }) => {
        const map = { SUCCESS: 'badge-green', FAILED: 'badge-red', WARNING: 'badge-yellow' };
        return <span className={cn('badge text-xs', map[getValue()] || 'badge-gray')}>{getValue()}</span>;
      },
    },
    {
      accessorKey: 'createdAt',
      header: 'Timestamp',
      cell: ({ getValue }) => (
        <div>
          <p className="text-xs text-gray-600 dark:text-gray-400">{formatDate(getValue(), 'MMM dd, yyyy')}</p>
          <p className="text-xs text-gray-400">{formatDate(getValue(), 'HH:mm:ss')}</p>
        </div>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <button onClick={() => setSelectedLog(row.original)} className="btn-ghost btn-sm text-xs text-primary-600 dark:text-primary-400">
          Details
        </button>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeader
        title="Audit Logs"
        subtitle="Complete system activity trail for compliance and monitoring"
        breadcrumbs={['Audit Logs']}
        actions={
          <button onClick={handleExport} className="btn-secondary btn-sm">
            <Download size={15} /> Export CSV
          </button>
        }
      />

      {/* Security notice */}
      <div className="card p-4 border-l-4 border-yellow-500">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200">Security Monitoring</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              All system actions are logged for security and compliance purposes. Logs are retained for 2 years per RA 10173 requirements.
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex gap-2">
            <button onClick={() => setShowFilters(!showFilters)} className={cn('btn-secondary btn-sm', showFilters && 'border-primary-300 text-primary-700')}>
              <Filter size={15} /> Filters
            </button>
            <button onClick={loadData} className="btn-ghost btn-sm"><RefreshCw size={15} /></button>
          </div>
          {showFilters && (
            <div className="flex flex-wrap gap-2 flex-1">
              <select value={filters.action} onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value, page: 1 }))} className="select w-36 text-xs">
                <option value="">All Actions</option>
                {ACTIONS.map((a) => <option key={a}>{a}</option>)}
              </select>
              <select value={filters.entity} onChange={(e) => setFilters((f) => ({ ...f, entity: e.target.value, page: 1 }))} className="select w-32 text-xs">
                <option value="">All Entities</option>
                {ENTITIES.map((e) => <option key={e}>{e}</option>)}
              </select>
              <select value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))} className="select w-28 text-xs">
                <option value="">All Statuses</option>
                <option>SUCCESS</option><option>FAILED</option><option>WARNING</option>
              </select>
              <input type="date" value={filters.date_from || ''} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value, page: 1 }))} className="input w-36 text-xs" />
              <input type="date" value={filters.date_to || ''} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value, page: 1 }))} className="input w-36 text-xs" />
              <button onClick={() => setFilters({ page: 1, limit: 20, action: '', entity: '', status: '', date_from: '', date_to: '' })} className="btn-ghost btn-sm text-xs">Clear</button>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">
            Audit Log Entries {pagination && <span className="ml-2 text-sm font-normal text-gray-500">({pagination.totalItems.toLocaleString()})</span>}
          </h2>
        </div>
        <div className="p-4">
          <DataTable data={data} columns={columns} loading={loading} pagination={pagination}
            onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
            onLimitChange={(l) => setFilters((f) => ({ ...f, limit: l, page: 1 }))}
            emptyMessage="No audit logs found" />
        </div>
      </div>

      {/* Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setSelectedLog(null)}>
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-6 max-w-lg w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Audit Log Detail</h3>
            <div className="space-y-2">
              {[
                ['User', selectedLog.user_info?.username],
                ['Role', selectedLog.user_info?.role],
                ['Action', selectedLog.action],
                ['Entity', selectedLog.entity],
                ['Entity ID', selectedLog.entity_id],
                ['Description', selectedLog.description],
                ['IP Address', selectedLog.ip_address],
                ['Status', selectedLog.status],
                ['Timestamp', formatDate(selectedLog.createdAt, 'MMM dd, yyyy HH:mm:ss')],
              ].map(([label, value]) => value && (
                <div key={label} className="flex gap-3 text-sm">
                  <span className="w-28 flex-shrink-0 text-gray-500 font-medium">{label}:</span>
                  <span className="text-gray-700 dark:text-gray-300 break-all">{value}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end">
              <button onClick={() => setSelectedLog(null)} className="btn-secondary btn-sm">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
