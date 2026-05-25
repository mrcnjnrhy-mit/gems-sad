const express = require('express');
const router = express.Router();
const { login, logout, refreshToken, getMe, changePassword } = require('../controllers/authController');
const { authenticate, authenticateRefresh } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

// Public routes
router.post('/login', login);
router.post('/refresh-token', authenticateRefresh, refreshToken);

// Protected routes
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.put('/change-password', authenticate, changePassword);

module.exports = router;
