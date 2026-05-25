const express = require('express');
const router = express.Router();
const {
  getAllBeneficiaries, getBeneficiaryById, createBeneficiary, updateBeneficiary,
  deleteBeneficiary, registerForProgram, importCSV, exportCSV,
} = require('../controllers/beneficiaryController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const { uploadCSV } = require('../middleware/upload');

router.use(authenticate);

router.get('/', getAllBeneficiaries);
router.get('/export', authorize('super_admin', 'gad_coordinator', 'office_encoder'), exportCSV);
router.get('/:id', getBeneficiaryById);

router.post('/', authorize('super_admin', 'gad_coordinator', 'office_encoder'), createBeneficiary);
router.put('/:id', authorize('super_admin', 'gad_coordinator', 'office_encoder'), updateBeneficiary);
router.delete('/:id', authorize('super_admin', 'gad_coordinator'), deleteBeneficiary);
router.post('/:id/register', authorize('super_admin', 'gad_coordinator', 'office_encoder'), registerForProgram);
router.post('/import/csv', authorize('super_admin', 'gad_coordinator', 'office_encoder'), uploadCSV.single('file'), importCSV);

module.exports = router;
