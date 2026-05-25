const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    user_info: {
      username: { type: String, default: 'System' },
      email: { type: String, default: '' },
      role: { type: String, default: '' },
    },
    action: {
      type: String,
      required: [true, 'Action is required'],
      enum: [
        // Auth
        'LOGIN',
        'LOGOUT',
        'LOGIN_FAILED',
        'PASSWORD_CHANGED',
        'TOKEN_REFRESHED',
        'ACCOUNT_LOCKED',
        // CRUD
        'CREATE',
        'READ',
        'UPDATE',
        'DELETE',
        'RESTORE',
        'BULK_IMPORT',
        'BULK_DELETE',
        // Reports
        'REPORT_GENERATED',
        'EXPORT_CSV',
        'EXPORT_EXCEL',
        'EXPORT_PDF',
        // Approval
        'APPROVED',
        'REJECTED',
        'SUBMITTED',
        // Privacy
        'ANONYMIZED',
        'DE_ANONYMIZED',
        // System
        'SYSTEM_ERROR',
        'PERMISSION_DENIED',
        'SETTINGS_CHANGED',
      ],
    },
    entity: {
      type: String,
      enum: [
        'User',
        'FacultyStaff',
        'Student',
        'Program',
        'Beneficiary',
        'Report',
        'AuditLog',
        'Auth',
        'System',
      ],
      default: 'System',
    },
    entity_id: {
      type: String,
      default: null,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    changes: {
      before: { type: mongoose.Schema.Types.Mixed, default: null },
      after: { type: mongoose.Schema.Types.Mixed, default: null },
    },
    ip_address: {
      type: String,
      trim: true,
      default: 'unknown',
    },
    user_agent: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED', 'WARNING'],
      default: 'SUCCESS',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    // Audit logs should not be deletable via normal means
    strict: true,
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
auditLogSchema.index({ user: 1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ entity: 1 });
auditLogSchema.index({ entity_id: 1 });
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ status: 1 });
auditLogSchema.index({ ip_address: 1 });
// TTL index - auto-delete logs older than 2 years (63072000 seconds)
auditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 63072000 });

// ─── Static Methods ────────────────────────────────────────────────────────────
auditLogSchema.statics.log = async function ({
  user = null,
  user_info = {},
  action,
  entity = 'System',
  entity_id = null,
  description = '',
  changes = {},
  ip_address = 'unknown',
  user_agent = '',
  status = 'SUCCESS',
  metadata = {},
}) {
  try {
    return await this.create({
      user,
      user_info,
      action,
      entity,
      entity_id: entity_id ? String(entity_id) : null,
      description,
      changes,
      ip_address,
      user_agent,
      status,
      metadata,
    });
  } catch (err) {
    // Never let audit logging break the application
    console.error('Audit log error:', err.message);
    return null;
  }
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
module.exports = AuditLog;
