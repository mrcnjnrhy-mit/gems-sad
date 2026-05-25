const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const { generateTokens } = require('../middleware/auth');
const { getClientIP } = require('../utils/helpers');
const logger = require('../utils/logger');

/**
 * @swagger
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: User login
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 example: admin@gems.edu.ph
 *               password:
 *                 type: string
 *                 example: Admin@12345
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const ip = getClientIP(req);
    const userAgent = req.headers['user-agent'] || '';

    if (!email || !password) {
      throw ApiError.badRequest('Email and password are required');
    }

    // Find user with password
    const user = await User.findOne({ email: email.toLowerCase().trim() })
      .select('+password +refreshToken +loginAttempts +lockUntil');

    // Check if account is locked
    if (user && user.isLocked) {
      await AuditLog.log({
        user: user._id,
        user_info: { username: user.username, email: user.email, role: user.role },
        action: 'ACCOUNT_LOCKED',
        entity: 'Auth',
        description: 'Login attempt on locked account',
        ip_address: ip,
        user_agent: userAgent,
        status: 'FAILED',
      });
      throw ApiError.unauthorized('Account is temporarily locked. Try again after 30 minutes.');
    }

    // Validate credentials
    if (!user || !(await user.comparePassword(password))) {
      if (user) {
        await user.incLoginAttempts();
        await AuditLog.log({
          user: user._id,
          user_info: { username: user.username, email: user.email, role: user.role },
          action: 'LOGIN_FAILED',
          entity: 'Auth',
          description: 'Failed login attempt - invalid password',
          ip_address: ip,
          user_agent: userAgent,
          status: 'FAILED',
          metadata: { attempts: user.loginAttempts + 1 },
        });
      }
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (!user.isActive) {
      throw ApiError.unauthorized('Your account has been deactivated. Contact admin.');
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user._id);

    // Update user: save refresh token, reset login attempts
    user.refreshToken = refreshToken;
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    user.lastLogin = new Date();
    await user.save();

    // Audit log
    await AuditLog.log({
      user: user._id,
      user_info: { username: user.username, email: user.email, role: user.role },
      action: 'LOGIN',
      entity: 'Auth',
      description: `User ${user.username} logged in successfully`,
      ip_address: ip,
      user_agent: userAgent,
      status: 'SUCCESS',
    });

    logger.info(`User ${user.email} logged in from ${ip}`);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        accessToken,
        refreshToken,
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
          college: user.college,
          fullName: user.fullName,
          lastLogin: user.lastLogin,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: User logout
 *     responses:
 *       200:
 *         description: Logout successful
 */
const logout = async (req, res, next) => {
  try {
    const ip = getClientIP(req);
    const user = req.user;

    // Clear refresh token
    await User.findByIdAndUpdate(user._id, { refreshToken: null });

    await AuditLog.log({
      user: user._id,
      user_info: { username: user.username, email: user.email, role: user.role },
      action: 'LOGOUT',
      entity: 'Auth',
      description: `User ${user.username} logged out`,
      ip_address: ip,
      user_agent: req.headers['user-agent'] || '',
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Logout successful' });
  } catch (error) {
    next(error);
  }
};

/**
 * @swagger
 * /auth/refresh-token:
 *   post:
 *     tags: [Auth]
 *     summary: Refresh access token
 *     security: []
 */
const refreshToken = async (req, res, next) => {
  try {
    const user = req.user;
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(user._id);

    await User.findByIdAndUpdate(user._id, { refreshToken: newRefreshToken });

    await AuditLog.log({
      user: user._id,
      user_info: { username: user.username, email: user.email, role: user.role },
      action: 'TOKEN_REFRESHED',
      entity: 'Auth',
      description: 'Access token refreshed',
      ip_address: getClientIP(req),
      status: 'SUCCESS',
    });

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: { accessToken, refreshToken: newRefreshToken },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @swagger
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Get current user profile
 */
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password -refreshToken -loginAttempts -lockUntil');

    if (!user) throw ApiError.notFound('User not found');

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change password
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const ip = getClientIP(req);

    if (!currentPassword || !newPassword) {
      throw ApiError.badRequest('Current password and new password are required');
    }

    if (newPassword.length < 8) {
      throw ApiError.badRequest('New password must be at least 8 characters');
    }

    const user = await User.findById(req.user._id).select('+password');

    if (!user || !(await user.comparePassword(currentPassword))) {
      throw ApiError.unauthorized('Current password is incorrect');
    }

    user.password = newPassword;
    await user.save();

    await AuditLog.log({
      user: user._id,
      user_info: { username: user.username, email: user.email, role: user.role },
      action: 'PASSWORD_CHANGED',
      entity: 'Auth',
      description: 'User changed their password',
      ip_address: ip,
      status: 'SUCCESS',
    });

    res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { login, logout, refreshToken, getMe, changePassword };
