const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const verifyToken = require('../middlewares/verifyToken');
const requireRole = require('../middlewares/requireRole');
const rateLimiter = require('../middlewares/rateLimiter');

// Public User Auth
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', verifyToken, authController.me);
router.put('/profile', verifyToken, authController.updateProfile);

// Dedicated Staff Auth (Admin & Keuangan) with Rate Limiting
router.post('/staff/login', rateLimiter(5, 15 * 60 * 1000), authController.staffLogin);
router.post('/staff/change-password', verifyToken, requireRole('admin', 'keuangan'), authController.changeStaffPassword);

// Admin User Management
router.get('/users', verifyToken, requireRole('admin'), authController.getAllUsers);
router.patch('/users/:id/status', verifyToken, requireRole('admin'), authController.toggleUserStatus);

module.exports = router;
