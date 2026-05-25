import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, Heart, FileText,
  ClipboardList, UserCog, Settings, LogOut, X, Shield, ChevronRight,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useUIStore from '../../store/uiStore';
import { authService } from '../../services/authService';
import ConfirmDialog from './ConfirmDialog';
import toast from 'react-hot-toast';
import { cn } from '../../utils/cn';

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', roles: ['all'] },
  { to: '/faculty', icon: Users, label: 'Faculty & Staff', roles: ['super_admin', 'gad_coordinator', 'office_encoder', 'dean_admin', 'research_viewer'] },
  { to: '/students', icon: GraduationCap, label: 'Students', roles: ['super_admin', 'gad_coordinator', 'office_encoder', 'dean_admin', 'research_viewer'] },
  { to: '/programs', icon: BookOpen, label: 'GAD Programs', roles: ['all'] },
  { to: '/beneficiaries', icon: Heart, label: 'Beneficiaries', roles: ['super_admin', 'gad_coordinator', 'office_encoder', 'dean_admin'] },
  { to: '/reports', icon: FileText, label: 'Reports', roles: ['all'] },
  { to: '/audit-logs', icon: ClipboardList, label: 'Audit Logs', roles: ['super_admin', 'gad_coordinator'] },
  { to: '/users', icon: UserCog, label: 'User Management', roles: ['super_admin'] },
  { to: '/settings', icon: Settings, label: 'Settings', roles: ['all'] },
];

function NavItem({ to, icon: Icon, label, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group',
          isActive
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-gray-300 hover:bg-white/10 hover:text-white'
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={18} className={cn('flex-shrink-0', isActive ? 'text-white' : 'text-gray-400 group-hover:text-white')} />
          <span>{label}</span>
          {isActive && <ChevronRight size={14} className="ml-auto" />}
        </>
      )}
    </NavLink>
  );
}

export default function Sidebar() {
  const { user, clearAuth } = useAuthStore();
  const { sidebarOpen, mobileSidebarOpen, setMobileSidebarOpen } = useUIStore();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const handleLogoutConfirmed = async () => {
    setLogoutLoading(true);
    try {
      await authService.logout();
    } catch { /* ignore — always clear local session */ } finally {
      setLogoutLoading(false);
      setConfirmOpen(false);
      clearAuth();
      navigate('/login');
      toast.success('You have been signed out.');
    }
  };

  const filteredItems = NAV_ITEMS.filter((item) =>
    item.roles.includes('all') || item.roles.includes(user?.role)
  );

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
        <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center shadow-sm flex-shrink-0">
          <Shield className="text-primary-700" size={20} />
        </div>
        <div>
          <h1 className="text-white font-bold text-lg leading-none">GEMS</h1>
          <p className="text-gray-400 text-xs mt-0.5">Gender Equity System</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="mb-2">
          <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Main Menu</p>
          {filteredItems.slice(0, 6).map((item) => (
            <NavItem key={item.to} {...item} onClick={() => setMobileSidebarOpen(false)} />
          ))}
        </div>

        {filteredItems.slice(6).length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Administration</p>
            {filteredItems.slice(6).map((item) => (
              <NavItem key={item.to} {...item} onClick={() => setMobileSidebarOpen(false)} />
            ))}
          </div>
        )}
      </nav>

      {/* User Info + Logout */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/5 mb-3">
          <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
            {user?.firstName?.[0] || user?.username?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-white text-sm font-medium truncate">{user?.fullName || user?.username}</p>
            <p className="text-gray-400 text-xs truncate capitalize">{user?.role?.replace(/_/g, ' ')}</p>
          </div>
        </div>
        <button
          onClick={() => setConfirmOpen(true)}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-300 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors duration-150"
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col fixed inset-y-0 left-0 z-50 bg-gray-900 transition-all duration-300',
          sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 lg:hidden flex flex-col transition-transform duration-300',
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <button
          onClick={() => setMobileSidebarOpen(false)}
          className="absolute top-4 right-4 text-gray-400 hover:text-white"
        >
          <X size={20} />
        </button>
        {sidebarContent}
      </aside>

      {/* Logout confirmation — rendered outside the sidebar so it centres on the full viewport */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleLogoutConfirmed}
        title="Sign Out"
        message="Are you sure you want to sign out of GEMS? Any unsaved changes will be lost."
        confirmText="Sign Out"
        cancelText="Stay"
        type="warning"
        isLoading={logoutLoading}
      />
    </>
  );
}
