const express = require('express');
const router = express.Router();
const {
  getAllStudents, getStudentById, createStudent, updateStudent,
  deleteStudent, toggleAnonymize, importCSV, exportCSV, getStudentFilters,
} = require('../controllers/studentController');
const { authenticate } = require('../middleware/auth');
const { authorize, restrictToCollege } = require('../middleware/rbac');
const { uploadCSV } = require('../middleware/upload');

router.use(authenticate);

router.get('/', restrictToCollege, getAllStudents);
router.get('/filters', getStudentFilters);
router.get('/export', restrictToCollege, authorize('super_admin', 'gad_coordinator', 'office_encoder', 'dean_admin'), exportCSV);
router.get('/:id', getStudentById);

router.post('/', authorize('super_admin', 'gad_coordinator', 'office_encoder'), createStudent);
router.put('/:id', authorize('super_admin', 'gad_coordinator', 'office_encoder'), updateStudent);
router.delete('/:id', authorize('super_admin', 'gad_coordinator'), deleteStudent);
router.patch('/:id/anonymize', authorize('super_admin', 'gad_coordinator'), toggleAnonymize);
router.post('/import/csv', authorize('super_admin', 'gad_coordinator', 'office_encoder'), uploadCSV.single('file'), importCSV);

module.exports = router;
