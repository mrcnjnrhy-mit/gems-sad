const express = require('express');
const router = express.Router();
const { getAllAuditLogs, getAuditLogById, exportAuditLogs, getAuditStats } = require('../controllers/auditController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate);
router.use(authorize('super_admin', 'gad_coordinator'));

router.get('/', getAllAuditLogs);
router.get('/stats', getAuditStats);
router.get('/export', exportAuditLogs);
router.get('/:id', getAuditLogById);

module.exports = router;
