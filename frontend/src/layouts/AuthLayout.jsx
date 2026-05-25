import React from 'react';
import { Outlet } from 'react-router-dom';
import { Shield } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800 flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex flex-col justify-center items-start w-1/2 px-16 py-12">
        <div className="max-w-md">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-lg">
              <Shield className="text-primary-700 w-7 h-7" />
            </div>
            <div>
              <h1 className="text-white font-bold text-2xl leading-none">GEMS</h1>
              <p className="text-primary-300 text-sm">Gender Equity Management System</p>
            </div>
          </div>

          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            Empowering Gender Equity in Higher Education
          </h2>
          <p className="text-primary-200 text-lg leading-relaxed mb-8">
            A comprehensive platform for university GAD offices to manage sex-disaggregated data,
            track programs, and generate compliance reports.
          </p>

          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'RA 9710', desc: 'Magna Carta of Women' },
              { label: 'RA 10173', desc: 'Data Privacy Act' },
              { label: 'Sex-Disaggregated', desc: 'Data Management' },
              { label: 'RBAC Security', desc: 'Role-Based Access' },
            ].map((item) => (
              <div key={item.label} className="bg-white/10 rounded-xl p-4">
                <p className="text-white font-semibold text-sm">{item.label}</p>
                <p className="text-primary-300 text-xs mt-0.5">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8 justify-center">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
              <Shield className="text-primary-700 w-6 h-6" />
            </div>
            <div>
              <h1 className="text-white font-bold text-xl">GEMS</h1>
              <p className="text-primary-300 text-xs">Gender Equity Management System</p>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8">
            <Outlet />
          </div>

          <p className="text-center text-primary-300/70 text-xs mt-6">
            © {new Date().getFullYear()} GEMS - Gender Equity Management System
            <br />
            Protected by enterprise-grade security
          </p>
        </div>
      </div>
    </div>
  );
}
