const express = require('express');
const router = express.Router();
const { getDashboardStats, getDepartmentBreakdown, getTrendData, getGADTrainingStats } = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');
const { restrictToCollege } = require('../middleware/rbac');

router.use(authenticate);

router.get('/stats', restrictToCollege, getDashboardStats);
router.get('/department-breakdown', restrictToCollege, getDepartmentBreakdown);
router.get('/trends', getTrendData);
router.get('/gad-training', restrictToCollege, getGADTrainingStats);

module.exports = router;
