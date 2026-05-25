const Beneficiary = require('../models/Beneficiary');
const Program = require('../models/Program');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { getPagination, buildPaginationMeta, buildSort, getClientIP } = require('../utils/helpers');
const { parseCSV, generateCSV, cleanupFile } = require('../services/csvService');

const getAllBeneficiaries = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, sex, sector, college_or_office, academic_year, sort } = req.query;

    const filter = {};
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { college_or_office: regex }];
    }
    if (sex) filter.sex = sex;
    if (sector) filter.sector = sector;
    if (college_or_office) filter.college_or_office = new RegExp(college_or_office, 'i');
    if (academic_year) filter.academic_year = academic_year;

    const sortObj = buildSort(sort, { createdAt: -1 });

    const [data, total] = await Promise.all([
      Beneficiary.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      Beneficiary.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, data, pagination: buildPaginationMeta(total, page, limit) });
  } catch (error) {
    next(error);
  }
};

const getBeneficiaryById = async (req, res, next) => {
  try {
    const beneficiary = await Beneficiary.findById(req.params.id)
      .populate('program_references.program', 'title program_code status');
    if (!beneficiary) throw ApiError.notFound('Beneficiary not found');
    res.status(200).json({ success: true, data: beneficiary });
  } catch (error) {
    next(error);
  }
};

const createBeneficiary = async (req, res, next) => {
  try {
    const beneficiary = await Beneficiary.create({ ...req.body, createdBy: req.user._id });

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'CREATE',
      entity: 'Beneficiary',
      entity_id: beneficiary._id,
      description: `Created beneficiary: ${beneficiary.name}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(201).json({ success: true, message: 'Beneficiary created', data: beneficiary });
  } catch (error) {
    next(error);
  }
};

const updateBeneficiary = async (req, res, next) => {
  try {
    const { id } = req.params;
    const beneficiary = await Beneficiary.findById(id);
    if (!beneficiary) throw ApiError.notFound('Beneficiary not found');

    const updated = await Beneficiary.findByIdAndUpdate(
      id,
      { ...req.body, updatedBy: req.user._id },
      { new: true, runValidators: true }
    );

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'UPDATE',
      entity: 'Beneficiary',
      entity_id: id,
      description: `Updated beneficiary: ${updated.name}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Beneficiary updated', data: updated });
  } catch (error) {
    next(error);
  }
};

const deleteBeneficiary = async (req, res, next) => {
  try {
    const { id } = req.params;
    const beneficiary = await Beneficiary.findById(id);
    if (!beneficiary) throw ApiError.notFound('Beneficiary not found');

    beneficiary.isDeleted = true;
    beneficiary.deletedAt = new Date();
    beneficiary.deletedBy = req.user._id;
    await beneficiary.save();

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'DELETE',
      entity: 'Beneficiary',
      entity_id: id,
      description: `Deleted beneficiary: ${beneficiary.name}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Beneficiary deleted' });
  } catch (error) {
    next(error);
  }
};

const registerForProgram = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { program_id } = req.body;

    const [beneficiary, program] = await Promise.all([
      Beneficiary.findById(id),
      Program.findById(program_id),
    ]);

    if (!beneficiary) throw ApiError.notFound('Beneficiary not found');
    if (!program) throw ApiError.notFound('Program not found');

    const alreadyRegistered = beneficiary.program_references.some(
      (ref) => ref.program.toString() === program_id
    );

    if (alreadyRegistered) {
      throw ApiError.conflict('Beneficiary is already registered for this program');
    }

    beneficiary.program_references.push({ program: program_id });
    await beneficiary.save();

    // Update program beneficiary list
    await Program.findByIdAndUpdate(program_id, {
      $addToSet: { beneficiaries: id },
    });

    res.status(200).json({ success: true, message: 'Registered for program successfully', data: beneficiary });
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

    const results = { created: 0, skipped: 0, errors: [] };

    const validSectors = ['Faculty', 'Staff', 'Student', 'Administrator', 'Community', 'External Partner', 'Other'];
    const validSex = ['Male', 'Female', 'Prefer not to say'];

    for (const row of rows) {
      const rowNum = row._rowNumber;
      delete row._rowNumber;

      if (!row.name?.trim()) {
        results.errors.push(`Row ${rowNum}: name is required`);
        results.skipped++;
        continue;
      }
      if (!row.sex?.trim() || !validSex.includes(row.sex)) {
        results.errors.push(`Row ${rowNum}: sex must be Male, Female, or "Prefer not to say"`);
        results.skipped++;
        continue;
      }
      if (!row.sector?.trim() || !validSectors.includes(row.sector)) {
        results.errors.push(`Row ${rowNum}: sector must be one of ${validSectors.join(', ')}`);
        results.skipped++;
        continue;
      }

      try {
        await Beneficiary.create({ ...row, createdBy: req.user._id });
        results.created++;
      } catch (err) {
        results.errors.push(`Row ${rowNum}: ${err.message}`);
        results.skipped++;
      }
    }

    res.status(200).json({ success: true, message: 'Import completed', data: results });
  } catch (error) {
    next(error);
  } finally {
    if (filePath) cleanupFile(filePath);
  }
};

const exportCSV = async (req, res, next) => {
  try {
    const { sex, sector, college_or_office, academic_year } = req.query;
    const filter = {};
    if (sex) filter.sex = sex;
    if (sector) filter.sector = sector;
    if (college_or_office) filter.college_or_office = college_or_office;
    if (academic_year) filter.academic_year = academic_year;

    const beneficiaries = await Beneficiary.find(filter).lean();

    const columns = [
      { key: 'name', header: 'Name' },
      { key: 'sex', header: 'Sex' },
      { key: 'age', header: 'Age' },
      { key: 'age_group', header: 'Age Group' },
      { key: 'sector', header: 'Sector' },
      { key: 'college_or_office', header: 'College/Office' },
      { key: 'academic_year', header: 'Academic Year' },
    ];

    const csvData = await generateCSV(beneficiaries, columns);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=beneficiaries_${Date.now()}.csv`);
    res.status(200).send(csvData);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllBeneficiaries,
  getBeneficiaryById,
  createBeneficiary,
  updateBeneficiary,
  deleteBeneficiary,
  registerForProgram,
  importCSV,
  exportCSV,
};
