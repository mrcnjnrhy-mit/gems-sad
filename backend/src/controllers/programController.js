const Program = require('../models/Program');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { getPagination, buildPaginationMeta, buildSort, getClientIP } = require('../utils/helpers');

const getAllPrograms = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, status, compliance_classification, academic_year, college, funding_source, sort } = req.query;

    const filter = {};
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { implementing_unit: regex }, { program_code: regex }];
    }
    if (status) filter.status = status;
    if (compliance_classification) filter.compliance_classification = compliance_classification;
    if (academic_year) filter.academic_year = academic_year;
    if (college) filter.college = college;
    if (funding_source) filter.funding_source = funding_source;

    // Dean can only see their college's programs
    if (req.user?.role === 'dean_admin' && req.user.college) {
      filter.college = req.user.college;
    }

    const sortObj = buildSort(sort, { createdAt: -1 });

    const [data, total] = await Promise.all([
      Program.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'username email')
        .populate('approved_by', 'username email')
        .lean(),
      Program.countDocuments(filter),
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

const getProgramById = async (req, res, next) => {
  try {
    const program = await Program.findById(req.params.id)
      .populate('beneficiaries')
      .populate('createdBy', 'username email')
      .populate('approved_by', 'username email');

    if (!program) throw ApiError.notFound('Program not found');

    res.status(200).json({ success: true, data: program });
  } catch (error) {
    next(error);
  }
};

const createProgram = async (req, res, next) => {
  try {
    const program = await Program.create({ ...req.body, createdBy: req.user._id });

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'CREATE',
      entity: 'Program',
      entity_id: program._id,
      description: `Created GAD program: ${program.title} (${program.program_code})`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(201).json({ success: true, message: 'Program created successfully', data: program });
  } catch (error) {
    next(error);
  }
};

const updateProgram = async (req, res, next) => {
  try {
    const { id } = req.params;
    const program = await Program.findById(id);
    if (!program) throw ApiError.notFound('Program not found');

    // Only creator or admin can update
    if (req.user.role === 'office_encoder' && program.createdBy.toString() !== req.user._id.toString()) {
      throw ApiError.forbidden('You can only update programs you created');
    }

    const before = program.toObject();
    const updated = await Program.findByIdAndUpdate(
      id,
      { ...req.body, updatedBy: req.user._id },
      { new: true, runValidators: true }
    );

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'UPDATE',
      entity: 'Program',
      entity_id: id,
      description: `Updated program: ${updated.title}`,
      changes: { before, after: updated.toObject() },
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Program updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
};

const deleteProgram = async (req, res, next) => {
  try {
    const { id } = req.params;
    const program = await Program.findById(id);
    if (!program) throw ApiError.notFound('Program not found');

    program.isDeleted = true;
    program.deletedAt = new Date();
    program.deletedBy = req.user._id;
    await program.save();

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'DELETE',
      entity: 'Program',
      entity_id: id,
      description: `Deleted program: ${program.title}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Program deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const approveProgram = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action, remarks } = req.body; // action: 'approve' | 'reject'

    const program = await Program.findById(id);
    if (!program) throw ApiError.notFound('Program not found');

    if (!['approve', 'reject'].includes(action)) {
      throw ApiError.badRequest('Action must be "approve" or "reject"');
    }

    program.approval_status = action === 'approve' ? 'Approved' : 'Rejected';
    if (action === 'approve') {
      program.status = 'Approved';
      program.approved_by = req.user._id;
      program.approved_at = new Date();
    }
    if (remarks) program.remarks = remarks;
    await program.save();

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: action === 'approve' ? 'APPROVED' : 'REJECTED',
      entity: 'Program',
      entity_id: id,
      description: `Program "${program.title}" ${action}d by ${req.user.username}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      message: `Program ${action}d successfully`,
      data: program,
    });
  } catch (error) {
    next(error);
  }
};

const addBeneficiary = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { beneficiary_id } = req.body;

    const program = await Program.findByIdAndUpdate(
      id,
      { $addToSet: { beneficiaries: beneficiary_id } },
      { new: true }
    );

    if (!program) throw ApiError.notFound('Program not found');

    res.status(200).json({ success: true, message: 'Beneficiary added to program', data: program });
  } catch (error) {
    next(error);
  }
};

const getProgramStats = async (req, res, next) => {
  try {
    const { academic_year } = req.query;
    const filter = academic_year ? { academic_year } : {};

    const stats = await Program.aggregate([
      { $match: { ...filter, isDeleted: false } },
      {
        $group: {
          _id: '$compliance_classification',
          count: { $sum: 1 },
          total_budget: { $sum: '$budget' },
          total_utilized: { $sum: '$budget_utilized' },
        },
      },
      { $sort: { count: -1 } },
    ]);

    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllPrograms,
  getProgramById,
  createProgram,
  updateProgram,
  deleteProgram,
  approveProgram,
  addBeneficiary,
  getProgramStats,
};
