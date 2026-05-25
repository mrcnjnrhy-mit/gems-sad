const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { getPagination, buildPaginationMeta, getClientIP } = require('../utils/helpers');

const getAllUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPagination(req.query);
    const { search, role, isActive } = req.query;

    const filter = {};
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ username: regex }, { email: regex }, { firstName: regex }, { lastName: regex }];
    }
    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const [data, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      User.countDocuments(filter),
    ]);

    res.status(200).json({ success: true, data, pagination: buildPaginationMeta(total, page, limit) });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password -refreshToken');
    if (!user) throw ApiError.notFound('User not found');
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { username, email, password, role, firstName, lastName, college } = req.body;

    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      throw ApiError.conflict(existing.email === email ? 'Email already in use' : 'Username already taken');
    }

    const user = await User.create({
      username,
      email,
      password,
      role,
      firstName,
      lastName,
      college,
      createdBy: req.user._id,
    });

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'CREATE',
      entity: 'User',
      entity_id: user._id,
      description: `Created user: ${user.username} (${user.role})`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.refreshToken;

    res.status(201).json({ success: true, message: 'User created successfully', data: userResponse });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.user._id.toString() && req.body.role && req.body.role !== req.user.role) {
      throw ApiError.forbidden('Cannot change your own role');
    }

    const user = await User.findById(id);
    if (!user) throw ApiError.notFound('User not found');

    // Don't allow password update through this route
    const { password, refreshToken, ...updateData } = req.body;

    const updated = await User.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
      .select('-password -refreshToken');

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'UPDATE',
      entity: 'User',
      entity_id: id,
      description: `Updated user: ${updated.username}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'User updated successfully', data: updated });
  } catch (error) {
    next(error);
  }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.user._id.toString()) {
      throw ApiError.forbidden('Cannot deactivate your own account');
    }

    const user = await User.findById(id);
    if (!user) throw ApiError.notFound('User not found');

    user.isActive = !user.isActive;
    await user.save();

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'UPDATE',
      entity: 'User',
      entity_id: id,
      description: `${user.isActive ? 'Activated' : 'Deactivated'} user: ${user.username}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { isActive: user.isActive },
    });
  } catch (error) {
    next(error);
  }
};

const resetUserPassword = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 8) {
      throw ApiError.badRequest('New password must be at least 8 characters');
    }

    const user = await User.findById(id);
    if (!user) throw ApiError.notFound('User not found');

    user.password = newPassword;
    await user.save();

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'PASSWORD_CHANGED',
      entity: 'User',
      entity_id: id,
      description: `Password reset for user: ${user.username}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (id === req.user._id.toString()) {
      throw ApiError.forbidden('Cannot delete your own account');
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) throw ApiError.notFound('User not found');

    await AuditLog.log({
      user: req.user._id,
      user_info: { username: req.user.username, email: req.user.email, role: req.user.role },
      action: 'DELETE',
      entity: 'User',
      entity_id: id,
      description: `Deleted user: ${user.username}`,
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllUsers, getUserById, createUser, updateUser, toggleUserStatus, resetUserPassword, deleteUser };
