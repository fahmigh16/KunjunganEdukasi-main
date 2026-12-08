'use strict';
const { Booking, Payment, EducationalPackage, Activity, User, BookingStatusHistory, Notification } = require('../models');
const { Op } = require('sequelize');

/**
 * Helper to build Sequelize where clause based on filter period
 */
const buildDateWhere = (period, startDate, endDate) => {
  const where = {};
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  if (period === 'today') {
    where.visitDate = todayStr;
  } else if (period === 'weekly' || period === 'this_week') {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);
    const startStr = sevenDaysAgo.toISOString().slice(0, 10);
    where.visitDate = { [Op.gte]: startStr };
  } else if (period === 'monthly' || period === 'this_month') {
    const monthStr = todayStr.slice(0, 7);
    where.visitDate = { [Op.like]: `${monthStr}%` };
  } else if (period === 'yearly' || period === 'this_year') {
    const yearStr = todayStr.slice(0, 4);
    where.visitDate = { [Op.like]: `${yearStr}%` };
  } else if (period === 'custom') {
    if (startDate && endDate) {
      where.visitDate = { [Op.between]: [startDate, endDate] };
    } else if (startDate) {
      where.visitDate = { [Op.gte]: startDate };
    } else if (endDate) {
      where.visitDate = { [Op.lte]: endDate };
    }
  }

  return where;
};

/**
 * Standardize education level categories
 */
const normalizeEducationLevel = (rawLevel) => {
  if (!rawLevel) return 'Lainnya';
  const lvl = String(rawLevel).trim().toUpperCase();
  if (lvl.includes('TK') || lvl.includes('PAUD') || lvl.includes('KB') || lvl.includes('RA')) return 'TK/PAUD';
  if (lvl.includes('SD') || lvl.includes('MI')) return 'SD/MI';
  if (lvl.includes('SMP') || lvl.includes('MTS')) return 'SMP/MTs';
  if (lvl.includes('SMA') || lvl.includes('SMK') || lvl.includes('MA')) return 'SMA/SMK/MA';
  if (lvl.includes('KULIAH') || lvl.includes('PERGURUAN') || lvl.includes('MAHASISWA') || lvl.includes('POLINELA') || lvl.includes('UNIVERSITAS') || lvl.includes('POLITEKNIK')) return 'Perguruan Tinggi';
  return 'Lainnya / Umum';
};

/**
 * GET /api/keuangan/dashboard
 * Dashboard Keuangan Polinela dengan pemisahan riil Registrasi Awal dan Pembayaran Lokasi
 */
exports.getDashboardStats = async (req, res) => {
  try {
    const { period = 'all', startDate, endDate } = req.query;
    const dateWhere = buildDateWhere(period, startDate, endDate);

    const bookings = await Booking.findAll({
      where: dateWhere,
      include: [{ model: Payment, as: 'payment', required: false }],
      order: [['visitDate', 'ASC']]
    });

    const allActivities = await Activity.findAll({ order: [['name', 'ASC']] });
    const allPackages = await EducationalPackage.findAll({ where: { isActive: true }, order: [['id', 'ASC']] });

    // 1. Ringkasan Registrasi Awal (Rp100.000)
    const totalBookings = bookings.length;
    const regVerifiedCount = bookings.filter(b => b.registrationPaymentStatus === 'VERIFIED').length;
    const regSubmittedCount = bookings.filter(b => b.registrationPaymentStatus === 'SUBMITTED').length;
    const regUnpaidCount = bookings.filter(b => b.registrationPaymentStatus === 'UNPAID' || !b.registrationPaymentStatus).length;
    const regRejectedCount = bookings.filter(b => b.registrationPaymentStatus === 'REJECTED').length;
    // Total pendapatan registrasi awal HANYA dari yang sudah terverifikasi
    const regTotalRevenue = regVerifiedCount * 100000;

    // 2. Ringkasan Pembayaran Lokasi (di lokasi hari H)
    const locPaidCount = bookings.filter(b => b.locationPaymentStatus === 'PAID').length;
    const locUnpaidCount = bookings.filter(b => b.locationPaymentStatus !== 'PAID').length;
    // Total pendapatan lokasi HANYA dari transaksi yang sudah berstatus PAID (Lunas)
    const locTotalRevenue = bookings.reduce((sum, b) => {
      if (b.locationPaymentStatus === 'PAID') {
        return sum + (parseFloat(b.locationPaymentTotal) || 0);
      }
      return sum;
    }, 0);

    // 3. Total Keseluruhan Pendapatan (dipisah & gabungan)
    const overallRevenue = {
      total: regTotalRevenue + locTotalRevenue,
      registrasiAwal: regTotalRevenue,
      pembayaranLokasi: locTotalRevenue
    };

    // 4. Total Peserta & Kunjungan
    const totalParticipants = bookings.reduce((sum, b) => {
      const actual = b.actualStudentCount !== null && b.actualStudentCount !== undefined
        ? parseInt(b.actualStudentCount, 10)
        : (parseInt(b.studentCount, 10) || 0);
      const teacher = b.actualTeacherCount !== null && b.actualTeacherCount !== undefined
        ? parseInt(b.actualTeacherCount, 10)
        : (parseInt(b.teacherCount, 10) || 0);
      return sum + (actual + teacher);
    }, 0);

    // 5. Grafik: Kegiatan Paling & Kurang Diminati
    const activityCountMap = {};
    allActivities.forEach(act => {
      activityCountMap[act.name] = { name: act.name, category: act.category, count: 0 };
    });
    bookings.forEach(b => {
      if (b.selectedActivities) {
        try {
          const list = typeof b.selectedActivities === 'string' ? JSON.parse(b.selectedActivities) : b.selectedActivities;
          if (Array.isArray(list)) {
            list.forEach(name => {
              if (activityCountMap[name]) activityCountMap[name].count += 1;
            });
          }
        } catch (e) {}
      }
    });
    const activityPopularity = Object.values(activityCountMap).sort((a, b) => b.count - a.count);

    // 6. Grafik: Kunjungan per Jenjang Pendidikan
    const eduLevelMap = { 'TK/PAUD': 0, 'SD/MI': 0, 'SMP/MTs': 0, 'SMA/SMK/MA': 0, 'Perguruan Tinggi': 0, 'Lainnya / Umum': 0 };
    bookings.forEach(b => {
      const lvl = normalizeEducationLevel(b.educationLevel);
      eduLevelMap[lvl] = (eduLevelMap[lvl] || 0) + 1;
    });

    // 7. Grafik: Pendapatan & Kunjungan per Periode Terpisah (Registrasi vs Lokasi + Tren Kunjungan)
    const monthlyFinanceMap = {};
    bookings.forEach(b => {
      const ym = (b.visitDate || '').slice(0, 7) || 'Lainnya';
      if (!monthlyFinanceMap[ym]) {
        monthlyFinanceMap[ym] = { month: ym, registrasi: 0, lokasi: 0, total: 0, visits: 0, participants: 0 };
      }
      monthlyFinanceMap[ym].visits += 1;
      const students = b.actualStudentCount !== null && b.actualStudentCount !== undefined
        ? parseInt(b.actualStudentCount, 10)
        : (parseInt(b.studentCount, 10) || 0);
      const teachers = b.actualTeacherCount !== null && b.actualTeacherCount !== undefined
        ? parseInt(b.actualTeacherCount, 10)
        : (parseInt(b.teacherCount, 10) || 0);
      monthlyFinanceMap[ym].participants += (students + teachers);

      if (b.registrationPaymentStatus === 'VERIFIED') {
        monthlyFinanceMap[ym].registrasi += 100000;
        monthlyFinanceMap[ym].total += 100000;
      }
      if (b.locationPaymentStatus === 'PAID') {
        const locAmt = parseFloat(b.locationPaymentTotal) || 0;
        monthlyFinanceMap[ym].lokasi += locAmt;
        monthlyFinanceMap[ym].total += locAmt;
      }
    });
    const revenueTrend = Object.values(monthlyFinanceMap).sort((a, b) => a.month.localeCompare(b.month));

    // Hitung pertumbuhan kunjungan antarperiode (Tren Pimpinan)
    const visitTrend = revenueTrend.map((item, idx) => {
      if (idx === 0) {
        return { ...item, growthPercent: 0, statusTrend: 'STABIL' };
      }
      const prev = revenueTrend[idx - 1].visits || 0;
      const diff = item.visits - prev;
      const growthPercent = prev > 0 ? Math.round((diff / prev) * 100) : (item.visits > 0 ? 100 : 0);
      const statusTrend = diff > 0 ? 'NAIK' : diff < 0 ? 'TURUN' : 'STABIL';
      return { ...item, growthPercent, statusTrend };
    });

    // 8. Grafik: Perbandingan Paket Edukasi (Analitik Pimpinan)
    const packageMap = {};
    allPackages.forEach(pkg => {
      packageMap[pkg.name] = { name: pkg.name, count: 0, participants: 0, revenue: 0 };
    });
    bookings.forEach(b => {
      const pName = b.packageName || 'Paket Lainnya';
      if (!packageMap[pName]) {
        packageMap[pName] = { name: pName, count: 0, participants: 0, revenue: 0 };
      }
      packageMap[pName].count += 1;
      const sCount = b.actualStudentCount !== null && b.actualStudentCount !== undefined
        ? parseInt(b.actualStudentCount, 10)
        : (parseInt(b.studentCount, 10) || 0);
      packageMap[pName].participants += sCount;
      if (b.locationPaymentStatus === 'PAID') {
        packageMap[pName].revenue += parseFloat(b.locationPaymentTotal) || 0;
      }
    });
    const packageStats = Object.values(packageMap).sort((a, b) => b.count - a.count);

    // 9. Grafik: Distribusi Status Pemesanan (Analitik Pimpinan)
    const bookingStatusLabels = {
      PENDING_REVIEW: 'Menunggu Review',
      APPROVED: 'Disetujui (Belum Bayar)',
      PAYMENT_SUBMITTED: 'Menunggu Verifikasi',
      CONFIRMED: 'Terkonfirmasi',
      COMPLETED: 'Selesai / Lunas',
      REJECTED: 'Ditolak / Batal',
      CANCELLED: 'Dibatalkan'
    };
    const bookingStatusMap = {};
    bookings.forEach(b => {
      const label = bookingStatusLabels[b.status] || b.status || 'Lainnya';
      bookingStatusMap[label] = (bookingStatusMap[label] || 0) + 1;
    });
    const bookingStatusStats = Object.entries(bookingStatusMap).map(([status, count]) => ({ status, count }));

    // 10. Estimasi vs Kas Riil (Transparansi Akuntansi BLU Polinela)
    const estimatedLocationRevenue = bookings.reduce((sum, b) => {
      if (['REJECTED', 'CANCELLED'].includes(b.status)) return sum;
      return sum + (parseFloat(b.totalEstimatedCost) || 0);
    }, 0);
    const activeVisitsCount = bookings.filter(b =>
      ['APPROVED', 'PAYMENT_SUBMITTED', 'CONFIRMED', 'COMPLETED'].includes(b.status)
    ).length;

    // 11. Grafik: Status Transaksi Registrasi & Lokasi
    const registrationStatusDistribution = [
      { status: 'Terverifikasi', count: regVerifiedCount },
      { status: 'Menunggu Verifikasi', count: regSubmittedCount },
      { status: 'Menunggu Pembayaran', count: regUnpaidCount },
      { status: 'Ditolak', count: regRejectedCount }
    ];

    const locationStatusDistribution = [
      { status: 'Lunas', count: locPaidCount },
      { status: 'Belum Lunas / Belum Dicatat', count: locUnpaidCount }
    ];

    const distribusiJenjang = Object.entries(eduLevelMap)
      .filter(([, count]) => count > 0)
      .map(([educationLevel, count]) => ({ educationLevel, count }))
      .sort((a, b) => b.count - a.count);

    const topActivities = activityPopularity.filter(a => a.count > 0).slice(0, 5);
    const leastActivities = [...activityPopularity].sort((a, b) => a.count - b.count).slice(0, 5);

    res.json({
      success: true,
      // Field langsung untuk kompatibilitas UI Dashboard Keuangan
      registrasi: {
        totalBooking: totalBookings,
        terverifikasi: regVerifiedCount,
        menungguVerifikasi: regSubmittedCount,
        belumBayar: regUnpaidCount,
        ditolak: regRejectedCount,
        totalPendapatan: regTotalRevenue
      },
      lokasi: {
        lunas: locPaidCount,
        belumLunas: locUnpaidCount,
        totalKunjungan: activeVisitsCount,
        totalPendapatan: locTotalRevenue
      },
      grandTotalPendapatan: overallRevenue.total,
      distribusiJenjang,
      topActivities,
      pimpinan: {
        totalBookings,
        activeVisitsCount,
        totalParticipants,
        estimatedLocationRevenue,
        realTotalRevenue: overallRevenue.total,
        realizationRate: estimatedLocationRevenue > 0
          ? Math.min(100, Math.round((locTotalRevenue / estimatedLocationRevenue) * 100))
          : 0,
        mostPopularActivity: activityPopularity[0] || null,
        leastPopularActivity: leastActivities[0] || null
      },
      summary: {
        totalBookings,
        totalParticipants,
        overallRevenue,
        registrasi: {
          totalBookings,
          verifiedCount: regVerifiedCount,
          submittedCount: regSubmittedCount,
          unpaidCount: regUnpaidCount,
          rejectedCount: regRejectedCount,
          revenueVerified: regTotalRevenue
        },
        lokasi: {
          paidCount: locPaidCount,
          unpaidCount: locUnpaidCount,
          revenuePaid: locTotalRevenue
        }
      },
      charts: {
        activityPopularity,
        leastActivities,
        educationLevels: eduLevelMap,
        distribusiJenjang,
        revenueTrend,
        visitTrend,
        packageStats,
        bookingStatusStats,
        registrationStatusDistribution,
        locationStatusDistribution
      }
    });
  } catch (err) {
    console.error('Keuangan getDashboardStats error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengambil statistik keuangan.' });
  }
};

/**
 * GET /api/keuangan/registrasi
 * Daftar transaksi registrasi awal
 */
exports.getRegistrasiList = async (req, res) => {
  try {
    const { status, search, period = 'all', startDate, endDate, page = 1, limit = 100 } = req.query;
    const where = { ...buildDateWhere(period, startDate, endDate) };

    if (status && String(status).toLowerCase() !== 'all') {
      where.registrationPaymentStatus = status;
    }

    if (search) {
      where[Op.or] = [
        { bookingCode: { [Op.like]: `%${search}%` } },
        { schoolName: { [Op.like]: `%${search}%` } },
        { visitorName: { [Op.like]: `%${search}%` } },
        { registrationInvoiceNo: { [Op.like]: `%${search}%` } }
      ];
    }

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const { count, rows } = await Booking.findAndCountAll({
      where,
      include: [{ model: Payment, as: 'payment', required: false }],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit, 10),
      offset
    });

    res.json({
      success: true,
      data: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / parseInt(limit, 10)),
        currentPage: parseInt(page, 10),
        limit: parseInt(limit, 10)
      }
    });
  } catch (err) {
    console.error('Keuangan getRegistrasiList error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengambil data registrasi awal.' });
  }
};

/**
 * POST /api/keuangan/registrasi/:bookingId/verify
 * Verifikasi bukti transfer registrasi awal Rp100.000
 */
exports.verifyRegistrasi = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const booking = await Booking.findByPk(bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });

    const payment = await Payment.findOne({ where: { bookingId: booking.id } });
    if (!booking.registrationProofUrl && !payment) {
      return res.status(400).json({ success: false, message: 'Bukti transfer registrasi awal belum diunggah oleh pemesan.' });
    }

    const nowStr = new Date().toISOString();
    booking.registrationPaymentStatus = 'VERIFIED';
    booking.paymentStatus = 'VERIFIED';
    booking.registrationVerifiedById = req.user.id;
    booking.registrationVerifiedByName = req.user.name;
    booking.registrationVerifiedAt = nowStr;
    booking.registrationNotes = 'Pembayaran registrasi awal Rp100.000 telah diverifikasi oleh Admin Polinela.';

    const oldStatus = booking.status;
    booking.status = 'CONFIRMED';
    await booking.save();

    // Update Payment record
    if (payment) {
      payment.status = 'VERIFIED';
      payment.verifiedById = req.user.id;
      await payment.save();
    }

    // Audit log
    await BookingStatusHistory.create({
      bookingId: booking.id,
      oldStatus,
      newStatus: 'CONFIRMED',
      changedById: req.user.id,
      changedByName: req.user.name,
      notes: 'Pembayaran registrasi awal (Rp 100.000) diverifikasi sah oleh Admin Polinela.'
    });

    // Notifikasi ke user
    await Notification.create({
      userId: booking.userId,
      title: 'Registrasi Terverifikasi! 🎉',
      message: `Pembayaran registrasi awal untuk booking #${booking.bookingCode} telah diverifikasi oleh Admin Polinela. Kunjungan resmi dikonfirmasi.`,
      type: 'PAYMENT_VERIFIED',
      link: `/dashboard`
    });

    res.json({ success: true, message: 'Registrasi awal berhasil diverifikasi.', booking });
  } catch (err) {
    console.error('Keuangan verifyRegistrasi error:', err);
    res.status(500).json({ success: false, message: 'Gagal memverifikasi registrasi.' });
  }
};

/**
 * POST /api/keuangan/registrasi/:bookingId/reject
 * Tolak bukti transfer registrasi awal dengan catatan wajib
 */
exports.rejectRegistrasi = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const rejectionReason = req.body.rejectionReason || req.body.reason;

    if (!rejectionReason || !rejectionReason.trim()) {
      return res.status(400).json({ success: false, message: 'Catatan/alasan penolakan bukti transfer wajib diisi.' });
    }

    const booking = await Booking.findByPk(bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });

    const payment = await Payment.findOne({ where: { bookingId: booking.id } });
    if (!booking.registrationProofUrl && !payment) {
      return res.status(400).json({ success: false, message: 'Bukti transfer registrasi awal belum diunggah oleh pemesan.' });
    }

    booking.registrationPaymentStatus = 'REJECTED';
    booking.registrationNotes = rejectionReason;
    booking.paymentStatus = 'UNPAID';
    const oldStatus = booking.status;
    booking.status = 'APPROVED'; // Kembali ke status approved agar user bisa re-upload
    await booking.save();

    if (payment) {
      payment.status = 'REJECTED';
      payment.rejectionReason = rejectionReason;
      await payment.save();
    }

    await BookingStatusHistory.create({
      bookingId: booking.id,
      oldStatus,
      newStatus: 'APPROVED',
      changedById: req.user.id,
      changedByName: req.user.name,
      notes: `Bukti transfer registrasi ditolak oleh Admin Polinela: ${rejectionReason}. Pengunjung diminta mengunggah ulang.`
    });

    await Notification.create({
      userId: booking.userId,
      title: 'Bukti Registrasi Perlu Diunggah Ulang',
      message: `Bukti transfer registrasi awal untuk #${booking.bookingCode} ditolak: ${rejectionReason}. Silakan unggah ulang.`,
      type: 'PAYMENT_REJECTED',
      link: `/booking/${booking.id}/payment`
    });

    res.json({ success: true, message: 'Bukti registrasi ditolak dengan catatan.', booking });
  } catch (err) {
    console.error('Keuangan rejectRegistrasi error:', err);
    res.status(500).json({ success: false, message: 'Gagal menolak bukti registrasi.' });
  }
};

/**
 * GET /api/keuangan/lokasi
 * Daftar booking untuk pencatatan pembayaran peserta di lokasi
 */
exports.getLokasiList = async (req, res) => {
  try {
    const { status, search, period = 'all', startDate, endDate, page = 1, limit = 100 } = req.query;
    const where = { ...buildDateWhere(period, startDate, endDate) };

    if (status === 'PAID') {
      where.locationPaymentStatus = 'PAID';
    } else if (status === 'UNPAID') {
      where.locationPaymentStatus = { [Op.ne]: 'PAID' };
    }

    if (search) {
      where[Op.or] = [
        { bookingCode: { [Op.like]: `%${search}%` } },
        { schoolName: { [Op.like]: `%${search}%` } },
        { visitorName: { [Op.like]: `%${search}%` } },
        { locationInvoiceNo: { [Op.like]: `%${search}%` } }
      ];
    }

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const { count, rows } = await Booking.findAndCountAll({
      where,
      order: [['visitDate', 'ASC'], ['createdAt', 'DESC']],
      limit: parseInt(limit, 10),
      offset
    });

    res.json({
      success: true,
      data: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / parseInt(limit, 10)),
        currentPage: parseInt(page, 10),
        limit: parseInt(limit, 10)
      }
    });
  } catch (err) {
    console.error('Keuangan getLokasiList error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengambil data pembayaran lokasi.' });
  }
};

/**
 * POST /api/keuangan/lokasi/:bookingId/record
 * Catat pembayaran peserta di lokasi (Jumlah aktual × tarif resmi; guru/pendamping gratis)
 * Status berubah LUNAS hanya setelah dicatat Keuangan
 */
exports.recordLokasiPayment = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { actualStudentCount, actualTeacherCount, paymentMethod = 'TUNAI', notes = '' } = req.body;

    const studentNum = parseInt(actualStudentCount, 10);
    if (isNaN(studentNum) || studentNum < 1) {
      return res.status(400).json({ success: false, message: 'Jumlah peserta aktual minimal 1 siswa.' });
    }

    const booking = await Booking.findByPk(bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });

    if (booking.registrationPaymentStatus !== 'VERIFIED') {
      return res.status(400).json({
        success: false,
        message: 'Pembayaran lokasi hanya dapat dicatat setelah pembayaran registrasi awal terverifikasi.'
      });
    }

    // Ambil tarif resmi per anak (snapshot)
    const ratePerStudent = parseFloat(booking.packagePrice) || 35000;
    const teacherCount = actualTeacherCount !== undefined && actualTeacherCount !== '' && actualTeacherCount !== null
      ? parseInt(actualTeacherCount, 10)
      : (parseInt(booking.teacherCount, 10) || 0);
    if (isNaN(teacherCount) || teacherCount < 0) {
      return res.status(400).json({ success: false, message: 'Jumlah guru/pendamping aktual tidak boleh negatif.' });
    }
    const totalAmount = studentNum * ratePerStudent; // Guru/pendamping gratis!

    const todayStr = new Date().toISOString().slice(0, 10);
    const invLokNo = `INV-LOK-${(booking.bookingCode || '').replace('POL-', '') || booking.id}`;

    booking.actualStudentCount = studentNum;
    booking.actualPricePerStudent = ratePerStudent;
    booking.actualTeacherCount = teacherCount;
    booking.locationPaymentTotal = totalAmount;
    booking.locationInvoiceNo = invLokNo;
    booking.locationPaymentStatus = 'PAID'; // Lunas
    booking.locationPaymentDate = todayStr;
    booking.locationPaymentMethod = paymentMethod;
    booking.locationRecordedById = req.user.id;
    booking.locationRecordedByName = req.user.name;
    booking.locationRecordedAt = new Date().toISOString();
    booking.locationNotes = notes;

    const oldStatus = booking.status;
    booking.status = 'COMPLETED';
    await booking.save();

    await BookingStatusHistory.create({
      bookingId: booking.id,
      oldStatus,
      newStatus: 'COMPLETED',
      changedById: req.user.id,
      changedByName: req.user.name,
      notes: `Pembayaran lokasi dicatat lunas oleh Admin Polinela (${studentNum} anak × Rp ${ratePerStudent.toLocaleString('id-ID')} = Rp ${totalAmount.toLocaleString('id-ID')}, ${teacherCount} guru gratis, metode: ${paymentMethod}).`
    });

    await Notification.create({
      userId: booking.userId,
      title: 'Pembayaran Lokasi Lunas ✅',
      message: `Pembayaran kunjungan di lokasi untuk #${booking.bookingCode} telah diterima dan tercatat LUNAS. Invoice lokasi telah diterbitkan.`,
      type: 'PAYMENT_COMPLETED',
      link: `/dashboard`
    });

    res.json({
      success: true,
      message: 'Pembayaran peserta di lokasi berhasil dicatat LUNAS dan Invoice Lokasi telah diterbitkan.',
      booking
    });
  } catch (err) {
    console.error('Keuangan recordLokasiPayment error:', err);
    res.status(500).json({ success: false, message: 'Gagal mencatat pembayaran lokasi.' });
  }
};

/**
 * GET /api/keuangan/invoice/:bookingId/:type
 * Mengambil detail invoice resmi: 'registrasi' atau 'lokasi'
 */
exports.getInvoiceData = async (req, res) => {
  try {
    const { bookingId, type } = req.params;
    const booking = await Booking.findByPk(bookingId);
    if (!booking) return res.status(404).json({ success: false, message: 'Booking tidak ditemukan.' });

    // Format identitas kop surat resmi
    const institutionIdentity = {
      institution: 'KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI',
      subInstitution: 'POLITEKNIK NEGERI LAMPUNG',
      unit: 'UNIT PENGELOLA BISNIS (UPB) - BLU POLINELA',
      address: 'Jl. Soekarno Hatta No. 10, Rajabasa, Bandar Lampung, Lampung 35144',
      contact: 'WhatsApp: 0852-6732-6913 | Email: upb@polinela.ac.id | Website: polinela.ac.id',
      bankInfo: {
        bankName: 'BNI',
        accountName: 'Rek BLU Polinela',
        accountNumber: '7102525626'
      }
    };

    if (type === 'registrasi') {
      const activities = typeof booking.selectedActivities === 'string'
        ? JSON.parse(booking.selectedActivities || '[]')
        : (booking.selectedActivities || []);

      return res.json({
        success: true,
        invoiceType: 'REGISTRASI_AWAL',
        invoiceTitle: 'INVOICE REGISTRASI AWAL KUNJUNGAN EDUKASI',
        invoiceNumber: booking.registrationInvoiceNo || `INV-REG-${(booking.bookingCode || '').replace('POL-', '')}`,
        bookingCode: booking.bookingCode,
        createdAt: booking.createdAt,
        visitDate: booking.visitDate,
        visitTimeSlot: booking.visitTimeSlot,
        institutionName: booking.schoolName,
        visitorName: booking.visitorName,
        phone: booking.phone || booking.whatsapp,
        educationLevel: booking.educationLevel,
        city: booking.city || '',
        province: booking.province || '',
        packageName: booking.packageName,
        selectedActivities: activities,
        amount: parseFloat(booking.registrationFee) || 100000,
        amountFormatted: 'Rp 100.000',
        paymentStatus: booking.registrationPaymentStatus || 'UNPAID',
        paymentDate: booking.registrationPaymentDate || null,
        proofUrl: booking.registrationProofUrl || null,
        verifiedByName: booking.registrationVerifiedByName || null,
        notes: 'Pembayaran ini merupakan registrasi awal kunjungan edukasi.',
        institutionIdentity
      });
    }

    if (type === 'lokasi') {
      const actualCount = booking.actualStudentCount !== null && booking.actualStudentCount !== undefined
        ? booking.actualStudentCount
        : booking.studentCount;
      const rate = parseFloat(booking.actualPricePerStudent || booking.packagePrice || 35000);
      const teacherCount = parseInt(booking.actualTeacherCount !== null && booking.actualTeacherCount !== undefined ? booking.actualTeacherCount : (booking.teacherCount || 0), 10);
      const totalCost = actualCount * rate;
      const activities = typeof booking.selectedActivities === 'string'
        ? JSON.parse(booking.selectedActivities || '[]')
        : (booking.selectedActivities || []);

      return res.json({
        success: true,
        invoiceType: 'PEMBAYARAN_LOKASI',
        invoiceTitle: 'INVOICE PEMBAYARAN PESERTA DI LOKASI',
        invoiceNumber: booking.locationInvoiceNo || `INV-LOK-${(booking.bookingCode || '').replace('POL-', '')}`,
        bookingCode: booking.bookingCode,
        createdAt: booking.locationRecordedAt || booking.createdAt,
        visitDate: booking.visitDate,
        visitTimeSlot: booking.visitTimeSlot,
        institutionName: booking.schoolName,
        visitorName: booking.visitorName,
        phone: booking.phone || booking.whatsapp,
        educationLevel: booking.educationLevel,
        city: booking.city || '',
        province: booking.province || '',
        packageName: booking.packageName,
        selectedActivities: activities,
        actualStudentCount: actualCount,
        ratePerStudent: rate,
        actualTeacherCount: teacherCount,
        teacherNote: 'Guru dan pendamping bebas biaya (GRATIS)',
        totalAmount: totalCost,
        totalAmountFormatted: `Rp ${totalCost.toLocaleString('id-ID')}`,
        paymentStatus: booking.locationPaymentStatus || 'UNPAID',
        paymentDate: booking.locationPaymentDate || null,
        paymentMethod: booking.locationPaymentMethod || 'TUNAI',
        recordedByName: booking.locationRecordedByName || null,
        notes: 'Pembayaran dilakukan langsung di lokasi pada hari kunjungan.',
        institutionIdentity
      });
    }

    res.status(400).json({ success: false, message: "Tipe invoice tidak valid ('registrasi' atau 'lokasi')." });
  } catch (err) {
    console.error('Keuangan getInvoiceData error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengambil data invoice.' });
  }
};

/**
 * GET /api/keuangan/export
 * Data export untuk laporan keuangan lengkap
 */
exports.getExportData = async (req, res) => {
  try {
    const { period = 'all', startDate, endDate, format } = req.query;
    const dateWhere = buildDateWhere(period, startDate, endDate);

    const bookings = await Booking.findAll({
      where: dateWhere,
      order: [['visitDate', 'ASC']]
    });

    const rows = bookings.map((b, idx) => {
      const regStatus = b.registrationPaymentStatus || 'UNPAID';
      const locStatus = b.locationPaymentStatus || 'UNPAID';
      const actualCount = b.actualStudentCount !== null && b.actualStudentCount !== undefined ? b.actualStudentCount : '-';
      const locTotal = b.locationPaymentTotal ? parseFloat(b.locationPaymentTotal) : 0;

      return {
        no: idx + 1,
        bookingCode: b.bookingCode,
        visitDate: b.visitDate,
        schoolName: b.schoolName,
        educationLevel: b.educationLevel,
        packageName: b.packageName,
        regInvoiceNo: b.registrationInvoiceNo || '-',
        regFee: 100000,
        regStatus,
        locInvoiceNo: b.locationInvoiceNo || '-',
        actualStudentCount: actualCount,
        teacherCount: b.teacherCount || 0,
        locTotal,
        locStatus,
        locMethod: b.locationPaymentMethod || '-',
        bookingStatus: b.status
      };
    });

    if (format === 'csv') {
      const headers = [
        'No', 'Kode Booking', 'Tanggal Kunjungan', 'Nama Sekolah', 'Jenjang',
        'Paket', 'No Invoice Registrasi', 'Biaya Registrasi', 'Status Registrasi',
        'No Invoice Lokasi', 'Siswa Aktual', 'Guru', 'Total Lokasi',
        'Status Lokasi', 'Metode Lokasi', 'Status Booking'
      ];
      const escapeCsv = (val) => {
        const str = val === null || val === undefined ? '' : String(val);
        return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
      };
      const csvLines = [
        headers.join(','),
        ...rows.map((r) => [
          r.no, r.bookingCode, r.visitDate, r.schoolName, r.educationLevel,
          r.packageName, r.regInvoiceNo, r.regFee, r.regStatus,
          r.locInvoiceNo, r.actualStudentCount, r.teacherCount, r.locTotal,
          r.locStatus, r.locMethod, r.bookingStatus
        ].map(escapeCsv).join(','))
      ];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="laporan-keuangan-polinela.csv"');
      return res.send('\uFEFF' + csvLines.join('\r\n'));
    }

    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('Keuangan getExportData error:', err);
    res.status(500).json({ success: false, message: 'Gagal mengekspor data laporan keuangan.' });
  }
};
