const express = require('express');
const router = express.Router();
const {
  generateFacultyReport, generateStudentReport, generateProgramReport,
  generateBeneficiaryReport, generateAnnualReport,
} = require('../controllers/reportController');
const { authenticate } = require('../middleware/auth');
const { authorize, restrictToCollege } = require('../middleware/rbac');

router.use(authenticate);
router.use(authorize('super_admin', 'gad_coordinator', 'office_encoder', 'dean_admin', 'research_viewer'));

router.get('/faculty', restrictToCollege, generateFacultyReport);
router.get('/students', restrictToCollege, generateStudentReport);
router.get('/programs', generateProgramReport);
router.get('/beneficiaries', generateBeneficiaryReport);
router.get('/annual', authorize('super_admin', 'gad_coordinator'), generateAnnualReport);

module.exports = router;
