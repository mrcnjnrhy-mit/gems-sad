const crypto = require('crypto');

/**
 * Build pagination object from query params
 */
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Build pagination response metadata
 */
const buildPaginationMeta = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return {
    currentPage: page,
    totalPages,
    totalItems: total,
    itemsPerPage: limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

/**
 * Build sort object from query string (e.g. "-createdAt,name")
 */
const buildSort = (sortQuery, defaultSort = { createdAt: -1 }) => {
  if (!sortQuery) return defaultSort;
  const sort = {};
  const fields = sortQuery.split(',');
  fields.forEach((field) => {
    const trimmed = field.trim();
    if (trimmed.startsWith('-')) {
      sort[trimmed.slice(1)] = -1;
    } else {
      sort[trimmed] = 1;
    }
  });
  return sort;
};

/**
 * Build search filter for text fields
 */
const buildSearchFilter = (searchTerm, fields) => {
  if (!searchTerm || !fields.length) return {};
  const regex = new RegExp(searchTerm.trim(), 'i');
  return { $or: fields.map((field) => ({ [field]: regex })) };
};

/**
 * Anonymize a name (for student privacy)
 */
const anonymizeName = (name) => {
  if (!name) return '***';
  const parts = name.split(' ');
  return parts.map((part) => part[0] + '***').join(' ');
};

/**
 * Generate a random password
 */
const generateRandomPassword = (length = 12) => {
  return crypto.randomBytes(length).toString('base64').slice(0, length);
};

/**
 * Calculate age from birth date
 */
const calculateAge = (birthDate) => {
  if (!birthDate) return null;
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

/**
 * Format currency (Philippine Peso)
 */
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
  }).format(amount || 0);
};

/**
 * Get current academic year (e.g., "2024-2025")
 */
const getCurrentAcademicYear = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  if (month >= 8) {
    return `${year}-${year + 1}`;
  }
  return `${year - 1}-${year}`;
};

/**
 * Get client IP from request
 */
const getClientIP = (req) => {
  return (
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.headers['x-real-ip'] ||
    req.socket?.remoteAddress ||
    req.ip ||
    'unknown'
  );
};

/**
 * Pick specific fields from an object
 */
const pick = (obj, keys) => {
  return keys.reduce((acc, key) => {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      acc[key] = obj[key];
    }
    return acc;
  }, {});
};

/**
 * Clean undefined/null values from object
 */
const cleanObject = (obj) => {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '')
  );
};

module.exports = {
  getPagination,
  buildPaginationMeta,
  buildSort,
  buildSearchFilter,
  anonymizeName,
  generateRandomPassword,
  calculateAge,
  formatCurrency,
  getCurrentAcademicYear,
  getClientIP,
  pick,
  cleanObject,
};
