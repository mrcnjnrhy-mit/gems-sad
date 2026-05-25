import React, { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Header from '../components/common/Header';
import useUIStore from '../store/uiStore';
import { cn } from '../utils/cn';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/faculty': 'Faculty & Staff Management',
  '/students': 'Student Management',
  '/programs': 'GAD Programs',
  '/beneficiaries': 'Beneficiary Management',
  '/reports': 'Reports',
  '/audit-logs': 'Audit Logs',
  '/users': 'User Management',
  '/settings': 'Settings',
};

export default function MainLayout() {
  const { sidebarOpen } = useUIStore();
  const location = useLocation();

  const title = Object.entries(PAGE_TITLES).find(([path]) =>
    location.pathname.startsWith(path)
  )?.[1] || 'GEMS';

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar />

      {/* Use static Tailwind classes so the JIT scanner can detect them at build time */}
      <div
        className={cn(
          'transition-all duration-300',
          sidebarOpen ? 'lg:ml-64' : 'lg:ml-0'
        )}
      >
        <Header title={title} />
        <main className="p-4 lg:p-6 min-h-[calc(100vh-64px)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
