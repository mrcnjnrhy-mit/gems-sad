const { ROLES } = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Role-Based Access Control Middleware
 *
 * Role hierarchy (highest to lowest):
 * super_admin > gad_coordinator > office_encoder > dean_admin > research_viewer
 */

// Permission definitions per role per entity
const PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: {
    users: ['create', 'read', 'update', 'delete'],
    faculty: ['create', 'read', 'update', 'delete', 'import', 'export'],
    students: ['create', 'read', 'update', 'delete', 'import', 'export', 'anonymize'],
    programs: ['create', 'read', 'update', 'delete', 'approve', 'export'],
    beneficiaries: ['create', 'read', 'update', 'delete', 'import', 'export'],
    reports: ['create', 'read', 'export'],
    audit: ['read', 'export'],
    settings: ['read', 'update'],
    dashboard: ['read'],
  },
  [ROLES.GAD_COORDINATOR]: {
    users: ['read'],
    faculty: ['create', 'read', 'update', 'import', 'export'],
    students: ['create', 'read', 'update', 'import', 'export', 'anonymize'],
    programs: ['create', 'read', 'update', 'approve', 'export'],
    beneficiaries: ['create', 'read', 'update', 'import', 'export'],
    reports: ['create', 'read', 'export'],
    audit: ['read'],
    settings: ['read'],
    dashboard: ['read'],
  },
  [ROLES.OFFICE_ENCODER]: {
    users: [],
    faculty: ['create', 'read', 'update', 'import', 'export'],
    students: ['create', 'read', 'update', 'import', 'export'],
    programs: ['read'],
    beneficiaries: ['create', 'read', 'update', 'import'],
    reports: ['read'],
    audit: [],
    settings: ['read'],
    dashboard: ['read'],
  },
  [ROLES.DEAN_ADMIN]: {
    users: [],
    faculty: ['read', 'export'],
    students: ['read', 'export'],
    programs: ['create', 'read', 'export'],
    beneficiaries: ['read'],
    reports: ['read', 'export'],
    audit: [],
    settings: ['read'],
    dashboard: ['read'],
  },
  [ROLES.RESEARCH_VIEWER]: {
    users: [],
    faculty: ['read'],
    students: ['read'],
    programs: ['read'],
    beneficiaries: ['read'],
    reports: ['read'],
    audit: [],
    settings: ['read'],
    dashboard: ['read'],
  },
};

/**
 * Check if a role has permission for a resource/action
 */
const hasPermission = (role, resource, action) => {
  const rolePerms = PERMISSIONS[role];
  if (!rolePerms) return false;
  const resourcePerms = rolePerms[resource];
  if (!resourcePerms) return false;
  return resourcePerms.includes(action);
};

/**
 * Middleware factory: require specific roles
 * Usage: authorize('super_admin', 'gad_coordinator')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Access denied. Required roles: ${roles.join(', ')}. Your role: ${req.user.role}`
        )
      );
    }

    next();
  };
};

/**
 * Middleware factory: require permission for resource and action
 * Usage: requirePermission('faculty', 'create')
 */
const requirePermission = (resource, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }

    if (!hasPermission(req.user.role, resource, action)) {
      return next(
        ApiError.forbidden(
          `Permission denied: ${action} on ${resource} is not allowed for role ${req.user.role}`
        )
      );
    }

    next();
  };
};

/**
 * Middleware: allow super_admin always, then check role
 */
const adminOrRole = (...roles) => {
  const allRoles = [ROLES.SUPER_ADMIN, ...roles];
  return authorize(...allRoles);
};

/**
 * Middleware: restrict a user to only see their own college data
 * (for dean_admin role)
 */
const restrictToCollege = (req, res, next) => {
  if (req.user.role === ROLES.DEAN_ADMIN && req.user.college) {
    req.collegeFilter = req.user.college;
  }
  next();
};

module.exports = {
  authorize,
  requirePermission,
  adminOrRole,
  restrictToCollege,
  hasPermission,
  PERMISSIONS,
};
