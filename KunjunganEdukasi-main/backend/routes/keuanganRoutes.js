'use strict';
const express = require('express');
const router = express.Router();
const keuanganController = require('../controllers/keuanganController');
const verifyToken = require('../middlewares/verifyToken');
const requireRole = require('../middlewares/requireRole');

// Invoice endpoint (dapat diakses oleh pengunjung pemilik booking, admin, dan keuangan)
// Mendukung route params (/invoice/:bookingId/:type) maupun query params (/invoice/:bookingId?type=registrasi)
const handleInvoice = async (req, res, next) => {
  const type = req.params.type || req.query.type || 'registrasi';
  req.params.type = type;

  // If user is visitor, ensure they own the booking
  if (req.user.role === 'user') {
    const { Booking } = require('../models');
    const b = await Booking.findByPk(req.params.bookingId);
    if (!b || b.userId !== req.user.id) {
      return res.status(403).json({ message: 'Akses ditolak ke invoice ini.' });
    }
  }
  return keuanganController.getInvoiceData(req, res);
};

router.get('/invoice/:bookingId/:type', verifyToken, handleInvoice);
router.get('/invoice/:bookingId', verifyToken, handleInvoice);

// Endpoint Khusus Role Keuangan Polinela & Admin (Read-only review & finance controls)
router.use(verifyToken, requireRole('keuangan', 'admin'));

// Dashboard Stats & Laporan Keuangan Riil
router.get('/dashboard', keuanganController.getDashboardStats);
router.get('/dashboard-stats', keuanganController.getDashboardStats);

// Registrasi Awal (Verifikasi & Penolakan dengan catatan)
router.get('/registrasi', keuanganController.getRegistrasiList);
router.post('/registrasi/:bookingId/verify', keuanganController.verifyRegistrasi);
router.post('/registrasi/:bookingId/reject', keuanganController.rejectRegistrasi);

// Pembayaran Lokasi (Pencatatan aktual siswa, pelunasan LUNAS, terbitkan invoice lokasi)
router.get('/lokasi', keuanganController.getLokasiList);
router.post('/lokasi/:bookingId/record', keuanganController.recordLokasiPayment);

// Ekspor Laporan Keuangan
router.get('/export', keuanganController.getExportData);

module.exports = router;
