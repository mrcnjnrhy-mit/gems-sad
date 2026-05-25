import React from 'react';
import { AlertTriangle, Trash2, CheckCircle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'danger', // 'danger' | 'warning' | 'success'
  isLoading = false,
}) {
  const config = {
    danger: {
      icon: Trash2,
      iconClass: 'text-red-600',
      iconBg: 'bg-red-100 dark:bg-red-900/30',
      btnClass: 'btn-danger',
    },
    warning: {
      icon: AlertTriangle,
      iconClass: 'text-yellow-600',
      iconBg: 'bg-yellow-100 dark:bg-yellow-900/30',
      btnClass: 'btn bg-yellow-500 text-white hover:bg-yellow-600',
    },
    success: {
      icon: CheckCircle,
      iconClass: 'text-emerald-600',
      iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
      btnClass: 'btn-success',
    },
  };

  const { icon: Icon, iconClass, iconBg, btnClass } = config[type] || config.danger;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      showClose={false}
      footer={
        <>
          <button onClick={onClose} className="btn-secondary" disabled={isLoading}>
            {cancelText}
          </button>
          <button onClick={onConfirm} className={btnClass} disabled={isLoading}>
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Processing...
              </span>
            ) : confirmText}
          </button>
        </>
      }
    >
      <div className="text-center py-2">
        <div className={`w-14 h-14 rounded-full ${iconBg} flex items-center justify-center mx-auto mb-4`}>
          <Icon className={`w-7 h-7 ${iconClass}`} />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">{title}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">{message}</p>
      </div>
    </Modal>
  );
}
