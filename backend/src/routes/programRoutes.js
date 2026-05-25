const express = require('express');
const router = express.Router();
const {
  getAllPrograms, getProgramById, createProgram, updateProgram,
  deleteProgram, approveProgram, addBeneficiary, getProgramStats,
} = require('../controllers/programController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');

router.use(authenticate);

router.get('/', getAllPrograms);
router.get('/stats', getProgramStats);
router.get('/:id', getProgramById);

router.post('/', authorize('super_admin', 'gad_coordinator', 'dean_admin'), createProgram);
router.put('/:id', authorize('super_admin', 'gad_coordinator', 'dean_admin'), updateProgram);
router.delete('/:id', authorize('super_admin', 'gad_coordinator'), deleteProgram);
router.patch('/:id/approve', authorize('super_admin', 'gad_coordinator'), approveProgram);
router.patch('/:id/beneficiaries', authorize('super_admin', 'gad_coordinator', 'office_encoder'), addBeneficiary);

module.exports = router;
