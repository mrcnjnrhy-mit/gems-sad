const AuditLog = require('../models/AuditLog');
const { getPagination, buildPaginationMeta, getClientIP } = require('../utils/helpers');
const { generateCSV } = require('../services/csvService');

const getAllAuditLogs = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { action, entity, user_id, status, date_from, date_to } = req.query;

    const filter = {};
    if (action) filter.action = action;
    if (entity) filter.entity = entity;
    if (user_id) filter.user = user_id;
    if (status) filter.status = status;

    if (date_from || date_to) {
      filter.createdAt = {};
      if (date_from) filter.createdAt.$gte = new Date(date_from);
      if (date_to) {
        const endDate = new Date(date_to);
        endDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = endDate;
      }
    }

    const [data, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'username email role')
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, data, pagination: buildPaginationMeta(total, page, limit) });
  } catch (error) {
    next(error);
  }
};

const getAuditLogById = async (req, res, next) => {
  try {
    const log = await AuditLog.findById(req.params.id).populate('user', 'username email role');
    if (!log) {
      return res.status(404).json({ success: false, message: 'Audit log not found' });
    }
    res.status(200).json({ success: true, data: log });
  } catch (error) {
    next(error);
  }
};

const exportAuditLogs = async (req, res, next) => {
  try {
    const { action, entity, date_from, date_to } = req.query;

    const filter = {};
    if (action) filter.action = action;
    if (entity) filter.entity = entity;
    if (date_from || date_to) {
      filter.createdAt = {};
      if (date_from) filter.createdAt.$gte = new Date(date_from);
      if (date_to) {
        const endDate = new Date(date_to);
        endDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = endDate;
      }
    }

    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).lean();

    const columns = [
      { key: 'user_info.username', header: 'User', accessor: (r) => r.user_info?.username || 'System' },
      { key: 'user_info.role', header: 'Role', accessor: (r) => r.user_info?.role || '' },
      { key: 'action', header: 'Action' },
      { key: 'entity', header: 'Entity' },
      { key: 'entity_id', header: 'Entity ID' },
      { key: 'description', header: 'Description' },
      { key: 'ip_address', header: 'IP Address' },
      { key: 'status', header: 'Status' },
      { key: 'createdAt', header: 'Timestamp', accessor: (r) => new Date(r.createdAt).toISOString() },
    ];

    const csvData = await generateCSV(logs, columns);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=audit_logs_${Date.now()}.csv`);
    res.status(200).send(csvData);
  } catch (error) {
    next(error);
  }
};

const getAuditStats = async (req, res, next) => {
  try {
    const last30Days = new Date();
    last30Days.setDate(last30Days.getDate() - 30);

    const [byAction, byEntity, byUser, failedLogins] = await Promise.all([
      AuditLog.aggregate([
        { $match: { createdAt: { $gte: last30Days } } },
        { $group: { _id: '$action', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      AuditLog.aggregate([
        { $match: { createdAt: { $gte: last30Days } } },
        { $group: { _id: '$entity', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      AuditLog.aggregate([
        { $match: { createdAt: { $gte: last30Days } } },
        { $group: { _id: '$user_info.username', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      AuditLog.countDocuments({ action: 'LOGIN_FAILED', createdAt: { $gte: last30Days } }),
    ]);

    res.status(200).json({
      success: true,
      data: { byAction, byEntity, byUser, failedLogins, period: 'Last 30 days' },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllAuditLogs, getAuditLogById, exportAuditLogs, getAuditStats };
