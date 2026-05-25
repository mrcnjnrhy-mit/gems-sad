const express = require('express');
const router = express.Router();
const {
  getAllFaculty, getFacultyById, createFaculty, updateFaculty,
  deleteFaculty, importCSV, exportCSV, getFacultyFilters,
} = require('../controllers/facultyController');
const { authenticate } = require('../middleware/auth');
const { authorize, restrictToCollege } = require('../middleware/rbac');
const { uploadCSV } = require('../middleware/upload');

router.use(authenticate);

// Read - all authenticated users
router.get('/', restrictToCollege, getAllFaculty);
router.get('/filters', getFacultyFilters);
router.get('/export', restrictToCollege, authorize('super_admin', 'gad_coordinator', 'office_encoder', 'dean_admin'), exportCSV);
router.get('/:id', getFacultyById);

// Write - encoders and above
router.post('/', authorize('super_admin', 'gad_coordinator', 'office_encoder'), createFaculty);
router.put('/:id', authorize('super_admin', 'gad_coordinator', 'office_encoder'), updateFaculty);
router.delete('/:id', authorize('super_admin', 'gad_coordinator'), deleteFaculty);

// CSV Import
router.post('/import/csv', authorize('super_admin', 'gad_coordinator', 'office_encoder'), uploadCSV.single('file'), importCSV);

module.exports = router;
