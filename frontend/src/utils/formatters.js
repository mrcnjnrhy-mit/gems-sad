import { format, formatDistanceToNow, parseISO } from 'date-fns';

/**
 * Format a date string or Date object
 */
export const formatDate = (date, fmt = 'MMM dd, yyyy') => {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return format(d, fmt);
  } catch {
    return '—';
  }
};

/**
 * Format relative time (e.g., "2 hours ago")
 */
export const formatRelativeTime = (date) => {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return '—';
  }
};

/**
 * Format currency in Philippine Peso
 */
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined) return '₱0.00';
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
  }).format(amount);
};

/**
 * Format number with commas
 */
export const formatNumber = (num) => {
  if (num === null || num === undefined) return '0';
  return new Intl.NumberFormat('en-PH').format(num);
};

/**
 * Format percentage
 */
export const formatPercent = (value, decimals = 1) => {
  if (value === null || value === undefined) return '0%';
  return `${parseFloat(value).toFixed(decimals)}%`;
};

/**
 * Truncate text
 */
export const truncate = (text, length = 50) => {
  if (!text) return '—';
  return text.length > length ? `${text.substring(0, length)}...` : text;
};

/**
 * Get gender badge color
 */
export const getGenderBadgeClass = (sex) => {
  switch (sex) {
    case 'Male': return 'badge-blue';
    case 'Female': return 'badge-purple';
    default: return 'badge-gray';
  }
};

/**
 * Get status badge color
 */
export const getStatusBadgeClass = (status) => {
  const map = {
    Active: 'badge-green',
    Completed: 'badge-green',
    Approved: 'badge-green',
    Enrolled: 'badge-green',
    Ongoing: 'badge-blue',
    'In Progress': 'badge-blue',
    Draft: 'badge-gray',
    Pending: 'badge-yellow',
    Proposed: 'badge-yellow',
    'On Hold': 'badge-yellow',
    Inactive: 'badge-gray',
    Cancelled: 'badge-red',
    Rejected: 'badge-red',
    Graduated: 'badge-purple',
    Dropped: 'badge-red',
  };
  return map[status] || 'badge-gray';
};

/**
 * Get role display name
 */
export const getRoleDisplayName = (role) => {
  const map = {
    super_admin: 'Super Administrator',
    gad_coordinator: 'GAD Coordinator',
    office_encoder: 'Office Encoder',
    dean_admin: 'Dean / Admin',
    research_viewer: 'Research Viewer',
  };
  return map[role] || role;
};

/**
 * Get role badge class
 */
export const getRoleBadgeClass = (role) => {
  const map = {
    super_admin: 'badge-red',
    gad_coordinator: 'badge-purple',
    office_encoder: 'badge-blue',
    dean_admin: 'badge-yellow',
    research_viewer: 'badge-green',
  };
  return map[role] || 'badge-gray';
};

/**
 * Get action badge color for audit logs
 */
export const getActionBadgeClass = (action) => {
  if (['CREATE', 'BULK_IMPORT'].includes(action)) return 'badge-green';
  if (['UPDATE', 'APPROVED', 'SETTINGS_CHANGED'].includes(action)) return 'badge-blue';
  if (['DELETE', 'BULK_DELETE', 'REJECTED'].includes(action)) return 'badge-red';
  if (['LOGIN', 'TOKEN_REFRESHED'].includes(action)) return 'badge-purple';
  if (['LOGOUT'].includes(action)) return 'badge-gray';
  if (['LOGIN_FAILED', 'PERMISSION_DENIED', 'ACCOUNT_LOCKED'].includes(action)) return 'badge-red';
  if (['EXPORT_CSV', 'EXPORT_EXCEL', 'REPORT_GENERATED'].includes(action)) return 'badge-yellow';
  return 'badge-gray';
};

/**
 * Calculate utilization rate color
 */
export const getUtilizationColor = (rate) => {
  const r = parseFloat(rate);
  if (r >= 90) return 'text-red-500';
  if (r >= 70) return 'text-yellow-500';
  if (r >= 30) return 'text-emerald-500';
  return 'text-gray-500';
};
