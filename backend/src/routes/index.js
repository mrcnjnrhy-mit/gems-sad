const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const facultyRoutes = require('./facultyRoutes');
const studentRoutes = require('./studentRoutes');
const programRoutes = require('./programRoutes');
const beneficiaryRoutes = require('./beneficiaryRoutes');
const reportRoutes = require('./reportRoutes');
const auditRoutes = require('./auditRoutes');
const userRoutes = require('./userRoutes');

router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/faculty', facultyRoutes);
router.use('/students', studentRoutes);
router.use('/programs', programRoutes);
router.use('/beneficiaries', beneficiaryRoutes);
router.use('/reports', reportRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/users', userRoutes);

module.exports = router;
