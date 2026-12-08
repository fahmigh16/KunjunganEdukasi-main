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
router.post('/change-password', verifyToken, authController.changePassword);

// Dedicated Staff Auth (Admin & Keuangan) with Rate Limiting
router.post('/staff/login', rateLimiter(5, 15 * 60 * 1000), authController.staffLogin);
router.post('/staff/change-password', verifyToken, requireRole('admin', 'keuangan', 'pimpinan'), authController.changeStaffPassword);

// User Management (Admin & Keuangan read-only list; tambah, edit, nonaktif, dan hapus akun KHUSUS Pimpinan)
router.get('/users', verifyToken, requireRole('admin', 'keuangan', 'pimpinan'), authController.getAllUsers);
router.post('/users', verifyToken, requireRole('pimpinan'), authController.createUser);
router.put('/users/:id', verifyToken, requireRole('pimpinan'), authController.updateUser);
router.patch('/users/:id/status', verifyToken, requireRole('pimpinan'), authController.toggleUserStatus);
router.delete('/users/:id', verifyToken, requireRole('pimpinan'), authController.deleteUser);

module.exports = router;
