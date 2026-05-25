const FacultyStaff = require('../models/FacultyStaff');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { getPagination, buildPaginationMeta, buildSort, getClientIP } = require('../utils/helpers');
const { parseCSV, generateCSV, generateExcel, validateFacultyRow, cleanupFile } = require('../services/csvService');

/**
 * @swagger
 * /faculty:
 *   get:
 *     tags: [Faculty & Staff]
 *     summary: Get all faculty/staff with filtering and pagination
 */
const getAllFaculty = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, sex, college, department, employment_type, gad_training, academic_year, sort } = req.query;

    const filter = {};

    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { first_name: regex },
        { last_name: regex },
        { employee_id: regex },
        { department: regex },
        { position: regex },
      ];
    }
    if (sex) filter.sex = sex;
    if (college) filter.college = college;
    if (department) filter.department = new RegExp(department, 'i');
    if (employment_type) filter.employment_type = employment_type;
    if (gad_training !== undefined) filter.gad_training_flag = gad_training === 'true';
    if (academic_year) filter.academic_year = academic_year;

    // College restriction for dean_admin
    if (req.collegeFilter) filter.college = req.collegeFilter;

    const sortObj = buildSort(sort, { last_name: 1 });

    const [data, total] = await Promise.all([
      FacultyStaff.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'username email')
        .lean(),
      FacultyStaff.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data,
      pagination: buildPaginationMeta(total, page, limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @swagger
 * /faculty/{id}:
 *   get:
 *     tags: [Faculty & Staff]
 *     summary: Get a single faculty/staff member
 */
const getFacultyById = async (req, res, next) => {
  try {
    const faculty = await FacultyStaff.findById(req.params.id)
      .populate('createdBy', 'username email')
      .populate('updatedBy', 'username email');

    if (!faculty) throw ApiError.notFound('Faculty/Staff member not found');

    res.status(200).json({ success: true, data: faculty });
  } catch (error) {
    next(error);
  }
};

/**
 * @swagger
 * /faculty:
 *   post:
 *     tags: [Faculty & Staff]
 *     summary: Create a new faculty/staff member
 */
const createFaculty = async (req, res, next) => {
  try {
    const ip = getClientIP(req);

    // Check for duplicate employee_id
    const existing = await FacultyStaff.findOne({ employee_id: req.body.employee_id?.toUpperCase() });
    if (existing) throw ApiError.conflict(`Employee ID ${req.body.employee_id} already exists`);

    const faculty = await FacultyStaff.create({
      ...req.body,
      createdBy: req.user._id,
    });

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'CREATE',
      entity: 'FacultyStaff',
      entity_id: faculty._id,
      description: `Created faculty/staff: ${faculty.first_name} ${faculty.last_name} (${faculty.employee_id})`,
      ip_address: ip,
      status: 'SUCCESS',
    });

    res.status(201).json({
      success: true,
      message: 'Faculty/Staff member created successfully',
      data: faculty,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @swagger
 * /faculty/{id}:
 *   put:
 *     tags: [Faculty & Staff]
 *     summary: Update a faculty/staff member
 */
const updateFaculty = async (req, res, next) => {
  try {
    const ip = getClientIP(req);
    const { id } = req.params;

    const faculty = await FacultyStaff.findById(id);
    if (!faculty) throw ApiError.notFound('Faculty/Staff member not found');

    // Check duplicate employee_id if changing
    if (req.body.employee_id && req.body.employee_id !== faculty.employee_id) {
      const dup = await FacultyStaff.findOne({
        employee_id: req.body.employee_id.toUpperCase(),
        _id: { $ne: id },
      });
      if (dup) throw ApiError.conflict(`Employee ID ${req.body.employee_id} already exists`);
    }

    const before = faculty.toObject();
    const updated = await FacultyStaff.findByIdAndUpdate(
      id,
      { ...req.body, updatedBy: req.user._id },
      { new: true, runValidators: true }
    );

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'UPDATE',
      entity: 'FacultyStaff',
      entity_id: id,
      description: `Updated faculty/staff: ${updated.first_name} ${updated.last_name}`,
      changes: { before, after: updated.toObject() },
      ip_address: ip,
      status: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      message: 'Faculty/Staff updated successfully',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @swagger
 * /faculty/{id}:
 *   delete:
 *     tags: [Faculty & Staff]
 *     summary: Soft delete a faculty/staff member
 */
const deleteFaculty = async (req, res, next) => {
  try {
    const ip = getClientIP(req);
    const { id } = req.params;

    const faculty = await FacultyStaff.findById(id);
    if (!faculty) throw ApiError.notFound('Faculty/Staff member not found');

    faculty.isDeleted = true;
    faculty.deletedAt = new Date();
    faculty.deletedBy = req.user._id;
    await faculty.save();

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'DELETE',
      entity: 'FacultyStaff',
      entity_id: id,
      description: `Deleted (soft) faculty/staff: ${faculty.first_name} ${faculty.last_name}`,
      ip_address: ip,
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Faculty/Staff deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * Bulk CSV Import
 */
const importCSV = async (req, res, next) => {
  const filePath = req.file?.path;
  try {
    if (!req.file) throw ApiError.badRequest('CSV file is required');

    const ip = getClientIP(req);
    const rows = await parseCSV(filePath);

    if (rows.length === 0) throw ApiError.badRequest('CSV file is empty');
    if (rows.length > 1000) throw ApiError.badRequest('CSV cannot exceed 1000 rows per import');

    const results = { created: 0, updated: 0, skipped: 0, errors: [] };

    for (const row of rows) {
      const rowNum = row._rowNumber;
      delete row._rowNumber;

      // Validate
      const errors = validateFacultyRow(row, rowNum);
      if (errors.length > 0) {
        results.errors.push(...errors);
        results.skipped++;
        continue;
      }

      try {
        const employeeId = row.employee_id?.toUpperCase().trim();
        const existing = await FacultyStaff.findOne({ employee_id: employeeId }).setOptions({ includeDeleted: true });

        if (existing) {
          await FacultyStaff.findByIdAndUpdate(existing._id, {
            ...row,
            employee_id: employeeId,
            updatedBy: req.user._id,
            isDeleted: false,
            deletedAt: null,
          }, { runValidators: true });
          results.updated++;
        } else {
          await FacultyStaff.create({
            ...row,
            employee_id: employeeId,
            createdBy: req.user._id,
          });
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
      entity: 'FacultyStaff',
      description: `CSV Import: ${results.created} created, ${results.updated} updated, ${results.skipped} skipped`,
      ip_address: ip,
      status: results.errors.length > 0 ? 'WARNING' : 'SUCCESS',
      metadata: results,
    });

    res.status(200).json({
      success: true,
      message: 'CSV import completed',
      data: results,
    });
  } catch (error) {
    next(error);
  } finally {
    if (filePath) cleanupFile(filePath);
  }
};

/**
 * Export to CSV
 */
const exportCSV = async (req, res, next) => {
  try {
    const { college, sex, employment_type, academic_year } = req.query;
    const filter = {};
    if (college) filter.college = college;
    if (sex) filter.sex = sex;
    if (employment_type) filter.employment_type = employment_type;
    if (academic_year) filter.academic_year = academic_year;
    if (req.collegeFilter) filter.college = req.collegeFilter;

    const faculty = await FacultyStaff.find(filter).lean();

    const columns = [
      { key: 'employee_id', header: 'Employee ID' },
      { key: 'first_name', header: 'First Name' },
      { key: 'middle_name', header: 'Middle Name' },
      { key: 'last_name', header: 'Last Name' },
      { key: 'sex', header: 'Sex' },
      { key: 'gender_identity', header: 'Gender Identity' },
      { key: 'college', header: 'College' },
      { key: 'department', header: 'Department' },
      { key: 'position', header: 'Position' },
      { key: 'employment_type', header: 'Employment Type' },
      { key: 'civil_status', header: 'Civil Status' },
      { key: 'gad_training_flag', header: 'GAD Training', accessor: (r) => r.gad_training_flag ? 'Yes' : 'No' },
      { key: 'gad_committee_flag', header: 'GAD Committee', accessor: (r) => r.gad_committee_flag ? 'Yes' : 'No' },
      { key: 'email', header: 'Email' },
      { key: 'mobile_number', header: 'Mobile' },
      { key: 'academic_year', header: 'Academic Year' },
      { key: 'status', header: 'Status' },
    ];

    const csvData = await generateCSV(faculty, columns);

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'EXPORT_CSV',
      entity: 'FacultyStaff',
      description: `Exported ${faculty.length} faculty/staff records to CSV`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=faculty_staff_${Date.now()}.csv`);
    res.status(200).send(csvData);
  } catch (error) {
    next(error);
  }
};

/**
 * Get unique values for filters (colleges, departments)
 */
const getFacultyFilters = async (req, res, next) => {
  try {
    const [colleges, departments, positions] = await Promise.all([
      FacultyStaff.distinct('college'),
      FacultyStaff.distinct('department'),
      FacultyStaff.distinct('position'),
    ]);

    res.status(200).json({
      success: true,
      data: {
        colleges: colleges.filter(Boolean).sort(),
        departments: departments.filter(Boolean).sort(),
        positions: positions.filter(Boolean).sort(),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  importCSV,
  exportCSV,
  getFacultyFilters,
};
