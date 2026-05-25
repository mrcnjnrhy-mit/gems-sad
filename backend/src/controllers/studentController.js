const Student = require('../models/Student');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { getPagination, buildPaginationMeta, buildSort, anonymizeName, getClientIP } = require('../utils/helpers');
const { parseCSV, generateCSV, validateStudentRow, cleanupFile } = require('../services/csvService');

const getAllStudents = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, sex, college, year_level, course, scholarship_type, academic_year, semester, gad_activity, sort } = req.query;

    const filter = {};
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { first_name: regex },
        { last_name: regex },
        { student_id: regex },
        { course: regex },
      ];
    }
    if (sex) filter.sex = sex;
    if (college) filter.college = college;
    if (year_level) filter.year_level = year_level;
    if (course) filter.course = new RegExp(course, 'i');
    if (scholarship_type) filter.scholarship_type = scholarship_type;
    if (academic_year) filter.academic_year = academic_year;
    if (semester) filter.semester = semester;
    if (gad_activity !== undefined) filter.gad_activity_flag = gad_activity === 'true';
    if (req.collegeFilter) filter.college = req.collegeFilter;

    const sortObj = buildSort(sort, { last_name: 1 });

    const [rawData, total] = await Promise.all([
      Student.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      Student.countDocuments(filter),
    ]);

    // Anonymization rules:
    //  • super_admin / gad_coordinator → always see real data (they can de-anonymize)
    //  • research_viewer              → always sees anonymized data (privacy-by-default)
    //  • everyone else                → respects the per-record is_anonymized flag
    const privilegedRoles = ['super_admin', 'gad_coordinator'];
    const alwaysAnonymize = req.user?.role === 'research_viewer';

    const data = rawData.map((s) => {
      const shouldMask = alwaysAnonymize || (!privilegedRoles.includes(req.user?.role) && s.is_anonymized);
      if (!shouldMask) return s;
      return {
        ...s,
        first_name: '***',
        middle_name: '***',
        last_name: '***',
        student_id: s.student_id.slice(0, 4) + '****',
        is_anonymized: true,
      };
    });

    res.status(200).json({
      success: true,
      data,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

const getStudentById = async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) throw ApiError.notFound('Student not found');

    // Anonymize if needed
    if (student.is_anonymized && req.user?.role !== 'super_admin' && req.user?.role !== 'gad_coordinator') {
      return res.status(200).json({
        success: true,
        data: {
          ...student.toObject(),
          first_name: '***',
          middle_name: '***',
          last_name: '***',
          student_id: student.student_id.slice(0, 4) + '****',
        },
      });
    }

    res.status(200).json({ success: true, data: student });
  } catch (error) {
    next(error);
  }
};

const createStudent = async (req, res, next) => {
  try {
    const existing = await Student.findOne({ student_id: req.body.student_id?.toUpperCase() });
    if (existing) throw ApiError.conflict(`Student ID ${req.body.student_id} already exists`);

    const student = await Student.create({ ...req.body, createdBy: req.user._id });

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'CREATE',
      entity: 'Student',
      entity_id: student._id,
      description: `Created student: ${student.student_id}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(201).json({ success: true, message: 'Student created successfully', data: student });
  } catch (error) {
    next(error);
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);
    if (!student) throw ApiError.notFound('Student not found');

    if (req.body.student_id && req.body.student_id !== student.student_id) {
      const dup = await Student.findOne({ student_id: req.body.student_id.toUpperCase(), _id: { $ne: id } });
      if (dup) throw ApiError.conflict(`Student ID ${req.body.student_id} already exists`);
    }

    const updated = await Student.findByIdAndUpdate(
      id,
      { ...req.body, updatedBy: req.user._id },
      { new: true, runValidators: true }
    );

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'UPDATE',
      entity: 'Student',
      entity_id: id,
      description: `Updated student: ${updated.student_id}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Student updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
};

const deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);
    if (!student) throw ApiError.notFound('Student not found');

    student.isDeleted = true;
    student.deletedAt = new Date();
    student.deletedBy = req.user._id;
    await student.save();

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'DELETE',
      entity: 'Student',
      entity_id: id,
      description: `Soft deleted student: ${student.student_id}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Student deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const toggleAnonymize = async (req, res, next) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);
    if (!student) throw ApiError.notFound('Student not found');

    student.is_anonymized = !student.is_anonymized;
    student.anonymized_at = student.is_anonymized ? new Date() : null;
    student.anonymized_by = student.is_anonymized ? req.user._id : null;
    await student.save();

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: student.is_anonymized ? 'ANONYMIZED' : 'DE_ANONYMIZED',
      entity: 'Student',
      entity_id: id,
      description: `Student ${student.student_id} ${student.is_anonymized ? 'anonymized' : 'de-anonymized'}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      message: `Student ${student.is_anonymized ? 'anonymized' : 'de-anonymized'} successfully`,
      data: { is_anonymized: student.is_anonymized },
    });
  } catch (error) {
    next(error);
  }
};

const importCSV = async (req, res, next) => {
  const filePath = req.file?.path;
  try {
    if (!req.file) throw ApiError.badRequest('CSV file is required');

    const rows = await parseCSV(filePath);
    if (rows.length === 0) throw ApiError.badRequest('CSV file is empty');
    if (rows.length > 2000) throw ApiError.badRequest('CSV cannot exceed 2000 rows per import');

    const results = { created: 0, updated: 0, skipped: 0, errors: [] };

    for (const row of rows) {
      const rowNum = row._rowNumber;
      delete row._rowNumber;

      const errors = validateStudentRow(row, rowNum);
      if (errors.length > 0) {
        results.errors.push(...errors);
        results.skipped++;
        continue;
      }

      try {
        const studentId = row.student_id?.toUpperCase().trim();
        const existing = await Student.findOne({ student_id: studentId }).setOptions({ includeDeleted: true });

        if (existing) {
          await Student.findByIdAndUpdate(existing._id, {
            ...row, student_id: studentId, updatedBy: req.user._id, isDeleted: false, deletedAt: null,
          }, { runValidators: true });
          results.updated++;
        } else {
          await Student.create({ ...row, student_id: studentId, createdBy: req.user._id });
          results.created++;
        }
      } catch (err) {
        results.errors.push(`Row ${rowNum}: ${err.message}`);
        results.skipped++;
      }
    }

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'BULK_IMPORT',
      entity: 'Student',
      description: `CSV Import: ${results.created} created, ${results.updated} updated, ${results.skipped} skipped`,
      ip_address: getClientIP(req),
      status: results.errors.length > 0 ? 'WARNING' : 'SUCCESS',
      metadata: results,
    });

    res.status(200).json({ success: true, message: 'CSV import completed', data: results });
  } catch (error) {
    next(error);
  } finally {
    if (filePath) cleanupFile(filePath);
  }
};

const exportCSV = async (req, res, next) => {
  try {
    const { college, sex, year_level, academic_year } = req.query;
    const filter = {};
    if (college) filter.college = college;
    if (sex) filter.sex = sex;
    if (year_level) filter.year_level = year_level;
    if (academic_year) filter.academic_year = academic_year;
    if (req.collegeFilter) filter.college = req.collegeFilter;

    const students = await Student.find(filter).lean();

    const columns = [
      { key: 'student_id', header: 'Student ID', accessor: (r) => r.is_anonymized ? r.student_id.slice(0, 4) + '****' : r.student_id },
      { key: 'first_name', header: 'First Name', accessor: (r) => r.is_anonymized ? '***' : r.first_name },
      { key: 'last_name', header: 'Last Name', accessor: (r) => r.is_anonymized ? '***' : r.last_name },
      { key: 'sex', header: 'Sex' },
      { key: 'course', header: 'Course' },
      { key: 'college', header: 'College' },
      { key: 'year_level', header: 'Year Level' },
      { key: 'scholarship_type', header: 'Scholarship' },
      { key: 'gad_activity_flag', header: 'GAD Activity', accessor: (r) => r.gad_activity_flag ? 'Yes' : 'No' },
      { key: 'academic_year', header: 'Academic Year' },
      { key: 'semester', header: 'Semester' },
      { key: 'status', header: 'Status' },
    ];

    const csvData = await generateCSV(students, columns);

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'EXPORT_CSV',
      entity: 'Student',
      description: `Exported ${students.length} student records`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=students_${Date.now()}.csv`);
    res.status(200).send(csvData);
  } catch (error) {
    next(error);
  }
};

const getStudentFilters = async (req, res, next) => {
  try {
    const [colleges, courses] = await Promise.all([
      Student.distinct('college'),
      Student.distinct('course'),
    ]);

    res.status(200).json({
      success: true,
      data: {
        colleges: colleges.filter(Boolean).sort(),
        courses: courses.filter(Boolean).sort(),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  toggleAnonymize,
  importCSV,
  exportCSV,
  getStudentFilters,
};
