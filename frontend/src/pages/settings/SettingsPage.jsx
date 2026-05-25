import React, { useState } from 'react';
import { Sun, Moon, Shield, Lock, User, Bell, Database } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import useUIStore from '../../store/uiStore';
import useAuthStore from '../../store/authStore';
import { authService } from '../../services/authService';
import toast from 'react-hot-toast';
import { getRoleDisplayName } from '../../utils/formatters';

export default function SettingsPage() {
  const { theme, toggleTheme } = useUIStore();
  const { user } = useAuthStore();
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwdLoading, setPwdLoading] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (pwdForm.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setPwdLoading(true);
    try {
      await authService.changePassword(pwdForm.currentPassword, pwdForm.newPassword);
      toast.success('Password changed successfully');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setPwdLoading(false);
    }
  };

  return (
    <div className="page-container max-w-3xl">
      <PageHeader title="Settings" subtitle="Manage your account and system preferences" breadcrumbs={['Settings']} />

      {/* Profile Info */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-4">
          <User size={18} className="text-gray-400" />
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">Account Information</h2>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Username', user?.username],
            ['Email', user?.email],
            ['Full Name', user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || '—'],
            ['Role', getRoleDisplayName(user?.role)],
            ['College', user?.college || '—'],
            ['Last Login', user?.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'N/A'],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-gray-500 dark:text-gray-400 text-xs mb-0.5">{label}</p>
              <p className="text-gray-800 dark:text-gray-200 font-medium">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Theme */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Sun size={18} className="text-gray-400" />
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">Appearance</h2>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Theme</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Switch between light and dark mode</p>
          </div>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            {theme === 'dark' ? <><Sun size={16} /> Switch to Light</> : <><Moon size={16} /> Switch to Dark</>}
          </button>
        </div>
      </div>

      {/* Change Password */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Lock size={18} className="text-gray-400" />
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">Change Password</h2>
        </div>
        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-sm">
          <div>
            <label className="label">Current Password</label>
            <input type="password" value={pwdForm.currentPassword} onChange={(e) => setPwdForm((f) => ({ ...f, currentPassword: e.target.value }))} className="input" placeholder="Current password" />
          </div>
          <div>
            <label className="label">New Password</label>
            <input type="password" value={pwdForm.newPassword} onChange={(e) => setPwdForm((f) => ({ ...f, newPassword: e.target.value }))} className="input" placeholder="Min 8 characters" />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input type="password" value={pwdForm.confirmPassword} onChange={(e) => setPwdForm((f) => ({ ...f, confirmPassword: e.target.value }))} className="input" placeholder="Confirm password" />
          </div>
          <button type="submit" disabled={pwdLoading} className="btn-primary">
            {pwdLoading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* System Info */}
      <div className="card p-6">
        <div className="flex items-center gap-3 mb-4">
          <Database size={18} className="text-gray-400" />
          <h2 className="font-semibold text-gray-800 dark:text-gray-200">System Information</h2>
        </div>
        <div className="space-y-2 text-sm">
          {[
            ['System', 'GEMS - Gender Equity Management System'],
            ['Version', '1.0.0 MVP'],
            ['Compliance', 'RA 9710 · RA 10173'],
            ['Security', 'JWT Authentication · RBAC · AES-256'],
            ['Data Retention', '2 years (Audit Logs)'],
          ].map(([label, value]) => (
            <div key={label} className="flex gap-2">
              <span className="w-32 text-gray-500 dark:text-gray-400">{label}:</span>
              <span className="text-gray-700 dark:text-gray-300 font-medium">{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
