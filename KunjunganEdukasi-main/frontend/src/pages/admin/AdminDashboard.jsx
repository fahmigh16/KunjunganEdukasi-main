import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFeedback } from '../../context/FeedbackContext';
import api from '../../services/api';
import InvoiceModal from '../../components/InvoiceModal';
import {
  LayoutDashboard,
  BookOpen,
  Calendar as CalendarIcon,
  CreditCard,
  Users,
  Settings,
  AlertCircle,
  Search,
  X,
  ThumbsUp,
  ThumbsDown,
  Edit3,
  LogOut,
  Package,
  Building,
  RefreshCw,
  Globe,
  FileText,
  Info,
  Plus,
  User as UserIcon,
  Mail,
  Phone,
  Building2,
  Lock,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Printer
} from 'lucide-react';

const parseActivities = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const getStatusLabel = (status) => {
  switch (status) {
    case 'PENDING_REVIEW': return 'Menunggu Review';
    case 'APPROVED': return 'Disetujui (Belum Bayar)';
    case 'PAYMENT_SUBMITTED': return 'Bukti Masuk';
    case 'CONFIRMED': return 'Dikonfirmasi';
    case 'COMPLETED': return 'Selesai & Lunas';
    case 'REJECTED': return 'Ditolak';
    case 'REVISION_REQUESTED': return 'Perlu Revisi';
    case 'CANCELLED': return 'Dibatalkan';
    default: return status;
  }
};

const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'PENDING_REVIEW':
      return 'bg-amber-50 text-amber-800 border border-amber-200';
    case 'APPROVED':
      return 'bg-blue-50 text-blue-800 border border-blue-200';
    case 'PAYMENT_SUBMITTED':
      return 'bg-blue-100 text-blue-900 border border-blue-200';
    case 'CONFIRMED':
      return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    case 'COMPLETED':
      return 'bg-emerald-700 text-white border border-emerald-700';
    case 'REVISION_REQUESTED':
      return 'bg-amber-100 text-amber-900 border border-amber-300';
    case 'REJECTED':
    case 'CANCELLED':
      return 'bg-rose-50 text-rose-800 border border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200';
  }
};

const ADMIN_GUIDE_STEPS = [
  {
    num: '01',
    title: 'Tinjau Pengajuan Baru',
    desc: 'Buka Manajemen Booking untuk memeriksa jadwal, jumlah siswa (min. 20 anak), dan 2 aktivitas pilihan pengunjung.'
  },
  {
    num: '02',
    title: 'Approve, Revisi, atau Tolak',
    desc: 'Klik Approve untuk membuka akses pembayaran, Revisi bila data perlu diperbaiki, atau Tolak dengan alasan jelas.'
  },
  {
    num: '03',
    title: 'Verifikasi Registrasi Awal',
    desc: 'Buka Verifikasi Pembayaran untuk mengecek bukti transfer Rp 100.000 (gambar/PDF), lalu Verifikasi Lunas atau Tolak Bukti.'
  },
  {
    num: '04',
    title: 'Kelola Paket & Aktivitas',
    desc: 'Tambah, edit, atau aktifkan/nonaktifkan paket dan 13 kegiatan edukasi sesuai ketersediaan di menu Paket & Aktivitas.'
  },
  {
    num: '05',
    title: 'Pengguna & Pengaturan',
    desc: 'Lihat daftar akun di Pengguna Terdaftar, atur rekening tujuan di Pengaturan Pembayaran, dan perbarui akun di Profil Saya.'
  }
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout, updateProfile, changeStaffPassword } = useAuth();
  const { showToast } = useFeedback();
  const [activeTab, setActiveTab] = useState('overview');
  const [showAdminGuide, setShowAdminGuide] = useState(true);

  const [bookings, setBookings] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [packages, setPackages] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');

  // Filters & Selected State
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [selectedSchool, setSelectedSchool] = useState(null);

  // Action Modals State
  const [approveModal, setApproveModal] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [revisionModal, setRevisionModal] = useState(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [rejectPaymentModal, setRejectPaymentModal] = useState(null);
  const [paymentRejectionReason, setPaymentRejectionReason] = useState('');
  const [paymentActionNotice, setPaymentActionNotice] = useState(null);
  const [processingPaymentId, setProcessingPaymentId] = useState(null);

  // Record Lokasi Payment Modal & Invoice Modal
  const [recordModalBooking, setRecordModalBooking] = useState(null);
  const [recordActualStudents, setRecordActualStudents] = useState('');
  const [recordActualTeachers, setRecordActualTeachers] = useState('');
  const [recordPaymentMethod, setRecordPaymentMethod] = useState('Tunai');
  const [recordNotes, setRecordNotes] = useState('');
  const [recordingLokasi, setRecordingLokasi] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalData, setInvoiceModalData] = useState(null);
  const [invoiceModalType, setInvoiceModalType] = useState('lokasi');

  // Settings Form (supports array response from GET /api/payments/settings)
  const [bankForm, setBankForm] = useState({
    id: null,
    bankName: '',
    accountName: '',
    accountNumber: '',
    instructions: ''
  });
  const [savingSettings, setSavingSettings] = useState(false);

  // Package Management Modal State
  const [packageModalOpen, setPackageModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState(null);
  const [packageForm, setPackageForm] = useState({
    name: '',
    price: 35000,
    minParticipants: 20,
    visitCount: 2,
    duration: '180 Menit',
    shortDescription: '',
    facilities: '',
    isActive: true
  });
  const [savingPackage, setSavingPackage] = useState(false);
  const [togglingPackageId, setTogglingPackageId] = useState(null);

  // Admin Profile & Password State
  const [adminProfileForm, setAdminProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    institutionName: user?.institutionName || ''
  });
  const [savingAdminProfile, setSavingAdminProfile] = useState(false);
  const [adminProfileFeedback, setAdminProfileFeedback] = useState({ type: '', message: '' });

  const [adminPasswordForm, setAdminPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [savingAdminPassword, setSavingAdminPassword] = useState(false);
  const [adminPasswordFeedback, setAdminPasswordFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    if (user) {
      setAdminProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        institutionName: user.institutionName || ''
      });
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/staff/login');
  };

  const fetchData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setFetchError('');
    }
    try {
      const [bRes, uRes, pRes, aRes, sRes] = await Promise.all([
        api.get('/api/bookings/admin/all'),
        api.get('/api/auth/users'),
        api.get('/api/packages?includeInactive=true'),
        api.get('/api/activities'),
        api.get('/api/payments/settings')
      ]);

      setBookings(bRes.data || []);
      setUsersList(uRes.data || []);
      setPackages(pRes.data || []);
      setActivities(aRes.data || []);

      const settingsData = Array.isArray(sRes.data) ? sRes.data[0] : sRes.data;
      if (settingsData && !silent) {
        setBankForm({
          id: settingsData.id || null,
          bankName: settingsData.bankName || '',
          accountName: settingsData.accountName || '',
          accountNumber: settingsData.accountNumber || '',
          instructions: settingsData.instructions || ''
        });
      }
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
      if (!silent) {
        setFetchError('Gagal memuat data panel admin. Periksa koneksi atau coba muat ulang.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(false);
    const interval = setInterval(() => {
      fetchData(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Escape key closes whichever modal is open
  useEffect(() => {
    const hasOpenModal = Boolean(
      selectedBooking ||
      selectedSchool ||
      approveModal ||
      rejectModal ||
      revisionModal ||
      rejectPaymentModal ||
      packageModalOpen ||
      recordModalBooking
    );
    if (!hasOpenModal) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (recordModalBooking) setRecordModalBooking(null);
        else if (packageModalOpen) setPackageModalOpen(false);
        else if (rejectPaymentModal) setRejectPaymentModal(null);
        else if (revisionModal) setRevisionModal(null);
        else if (rejectModal) setRejectModal(null);
        else if (approveModal) setApproveModal(null);
        else if (selectedBooking) setSelectedBooking(null);
        else if (selectedSchool) setSelectedSchool(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBooking, selectedSchool, approveModal, rejectModal, revisionModal, rejectPaymentModal, packageModalOpen, recordModalBooking]);

  // Stats calculation
  const totalBookings = bookings.length;
  const waitingPaymentCount = bookings.filter(b => b.status === 'APPROVED').length;
  const waitingVerificationCount = bookings.filter(b => b.status === 'PAYMENT_SUBMITTED' || b.status === 'PENDING_REVIEW').length;
  const confirmedCount = bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED').length;
  const totalAnak = bookings.reduce((sum, b) => sum + (b.studentCount || 0), 0);
  const totalGuru = bookings.reduce((sum, b) => sum + (b.teacherCount || 0), 0);
  const aktivitasTersedia = activities.filter(a => a.isAvailable !== false && a.isActive !== false).length;
  const aktivitasTidakTersedia = activities.filter(a => a.isAvailable === false || a.isActive === false).length;
  const pendingCount = bookings.filter(b => b.status === 'PENDING_REVIEW').length;
  const paymentSubmittedCount = bookings.filter(b => b.status === 'PAYMENT_SUBMITTED').length;

  // Schools Summary
  const schoolsList = Object.values(bookings.reduce((acc, b) => {
    const key = b.schoolName || 'Tanpa Nama Instansi';
    if (!acc[key]) {
      acc[key] = {
        schoolName: key,
        visitorName: b.visitorName,
        phone: b.phone,
        city: b.city,
        province: b.province,
        totalBookings: 0,
        totalAnak: 0,
        totalGuru: 0,
        waitingPayment: 0,
        waitingVerification: 0,
        approved: 0,
        rejected: 0,
        bookings: []
      };
    }
    const s = acc[key];
    s.totalBookings += 1;
    s.totalAnak += (b.studentCount || 0);
    s.totalGuru += (b.teacherCount || 0);
    if (b.status === 'APPROVED') s.waitingPayment += 1;
    if (b.status === 'PAYMENT_SUBMITTED') s.waitingVerification += 1;
    if (b.status === 'CONFIRMED' || b.status === 'COMPLETED') s.approved += 1;
    if (b.status === 'REJECTED') s.rejected += 1;
    s.bookings.push(b);
    return acc;
  }, {}));

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = statusFilter === 'ALL' || b.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      !q ||
      b.bookingCode?.toLowerCase().includes(q) ||
      b.schoolName?.toLowerCase().includes(q) ||
      b.visitorName?.toLowerCase().includes(q) ||
      b.phone?.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  // Action: Approve Booking
  const handleApprove = async () => {
    if (!approveModal) return;
    try {
      await api.patch(`/api/bookings/${approveModal.id}/status`, {
        status: 'APPROVED',
        adminNotes: 'Booking disetujui admin. Silakan lakukan pembayaran registrasi awal.'
      });
      showToast(`Booking ${approveModal.bookingCode} berhasil disetujui.`, 'success');
      setApproveModal(null);
      fetchData(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal menyetujui booking.', 'error');
    }
  };

  // Action: Reject Booking with Mandatory Reason
  const handleReject = async () => {
    if (!rejectModal || !rejectionReason.trim()) {
      showToast('Alasan penolakan wajib diisi.', 'warning');
      return;
    }
    try {
      await api.patch(`/api/bookings/${rejectModal.id}/status`, {
        status: 'REJECTED',
        rejectionReason: rejectionReason.trim()
      });
      showToast(`Booking ${rejectModal.bookingCode} ditolak.`, 'info');
      setRejectModal(null);
      setRejectionReason('');
      fetchData(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal menolak booking.', 'error');
    }
  };

  // Action: Request Revision with Mandatory Note
  const handleRequestRevision = async () => {
    if (!revisionModal || !revisionNote.trim()) {
      showToast('Catatan perbaikan wajib diisi.', 'warning');
      return;
    }
    try {
      await api.patch(`/api/bookings/${revisionModal.id}/status`, {
        status: 'REVISION_REQUESTED',
        revisionNote: revisionNote.trim()
      });
      showToast(`Permintaan revisi dikirim untuk ${revisionModal.bookingCode}.`, 'success');
      setRevisionModal(null);
      setRevisionNote('');
      fetchData(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal meminta perbaikan booking.', 'error');
    }
  };

  // Action: Verify Payment
  const handleVerifyPayment = async (bookingId) => {
    setProcessingPaymentId(bookingId);
    setPaymentActionNotice(null);
    try {
      const res = await api.post(`/api/payments/${bookingId}/verify`);
      setBookings((currentBookings) => currentBookings.map((booking) => (
        booking.id === bookingId
          ? {
              ...booking,
              status: res.data.booking?.status || 'CONFIRMED',
              registrationPaymentStatus: 'VERIFIED',
              payment: { ...booking.payment, ...res.data.payment, status: 'VERIFIED' }
            }
          : booking
      )));
      setPaymentActionNotice({
        type: 'success',
        message: res.data.message || 'Pembayaran registrasi awal berhasil diverifikasi.'
      });
      await fetchData(true);
    } catch (err) {
      setPaymentActionNotice({
        type: 'error',
        message: err.response?.data?.message || 'Gagal memverifikasi pembayaran. Silakan coba lagi.'
      });
    } finally {
      setProcessingPaymentId(null);
    }
  };

  // Action: Reject Payment Proof
  const handleRejectPayment = async () => {
    if (!rejectPaymentModal || !paymentRejectionReason.trim()) {
      showToast('Alasan penolakan bukti pembayaran wajib diisi.', 'warning');
      return;
    }
    const bookingId = rejectPaymentModal.id;
    setProcessingPaymentId(bookingId);
    setPaymentActionNotice(null);
    try {
      const res = await api.post(`/api/payments/${bookingId}/reject`, {
        rejectionReason: paymentRejectionReason.trim()
      });
      setBookings((currentBookings) => currentBookings.map((booking) => (
        booking.id === bookingId
          ? {
              ...booking,
              status: res.data.booking?.status || 'APPROVED',
              registrationPaymentStatus: 'REJECTED',
              payment: { ...booking.payment, ...res.data.payment, status: 'REJECTED', rejectionReason: paymentRejectionReason.trim() }
            }
          : booking
      )));
      setRejectPaymentModal(null);
      setPaymentRejectionReason('');
      setPaymentActionNotice({
        type: 'success',
        message: res.data.message || `Bukti pembayaran ${rejectPaymentModal.bookingCode} ditolak.`
      });
      await fetchData(true);
    } catch (err) {
      setPaymentActionNotice({
        type: 'error',
        message: err.response?.data?.message || 'Gagal menolak bukti pembayaran. Silakan coba lagi.'
      });
    } finally {
      setProcessingPaymentId(null);
    }
  };

  // Action: Open Record Lokasi Modal
  const openRecordLokasiModal = (booking) => {
    setRecordModalBooking(booking);
    setRecordActualStudents(booking.actualStudentCount || booking.studentCount || 20);
    setRecordActualTeachers(booking.actualTeacherCount || booking.teacherCount || 0);
    setRecordPaymentMethod(booking.locationPaymentMethod || 'Tunai');
    setRecordNotes(booking.locationNotes || '');
  };

  // Action: Submit Record Lokasi Payment (Admin Only)
  const handleRecordLokasiSubmit = async (e) => {
    e.preventDefault();
    if (!recordModalBooking) return;
    const students = parseInt(recordActualStudents, 10);
    if (!students || students <= 0) {
      showToast('Jumlah siswa aktual harus lebih dari 0.', 'warning');
      return;
    }

    setRecordingLokasi(true);
    try {
      await api.post(`/api/keuangan/lokasi/${recordModalBooking.id}/record`, {
        actualStudentCount: students,
        actualTeacherCount: parseInt(recordActualTeachers, 10) || 0,
        paymentMethod: recordPaymentMethod,
        notes: recordNotes
      });
      showToast(`Pembayaran lokasi ${recordModalBooking.bookingCode} berhasil dicatat LUNAS.`, 'success');
      setRecordModalBooking(null);
      fetchData(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal mencatat pembayaran lokasi.', 'error');
    } finally {
      setRecordingLokasi(false);
    }
  };

  // Action: Open Invoice Modal
  const handleOpenInvoice = async (bookingId, type = 'lokasi') => {
    try {
      const res = await api.get(`/api/keuangan/invoice/${bookingId}/${type}`);
      setInvoiceModalData(res.data);
      setInvoiceModalType(type);
      setInvoiceModalOpen(true);
    } catch (err) {
      showToast('Gagal mengambil data invoice.', 'error');
    }
  };

  // Action: Save Payment Settings
  const handleSaveBankSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await api.put('/api/payments/settings', bankForm);
      showToast('Pengaturan rekening pembayaran berhasil diperbarui.', 'success');
      fetchData(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal memperbarui pengaturan pembayaran.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  // Action: Toggle Activity Availability
  const handleToggleActivity = async (activityId) => {
    try {
      const res = await api.patch(`/api/activities/${activityId}/toggle`);
      showToast(res.data?.message || 'Status aktivitas diperbarui.', 'success');
      fetchData(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal mengubah ketersediaan aktivitas.', 'error');
    }
  };

  // Action: Open Create Package Modal
  const handleOpenCreatePackage = () => {
    setEditingPackage(null);
    setPackageForm({
      name: '',
      price: 35000,
      minParticipants: 20,
      visitCount: 2,
      duration: '180 Menit',
      shortDescription: '',
      facilities: '',
      isActive: true
    });
    setPackageModalOpen(true);
  };

  // Action: Open Edit Package Modal
  const handleOpenEditPackage = (pkg) => {
    setEditingPackage(pkg);
    setPackageForm({
      name: pkg.name || '',
      price: Number(pkg.price || 35000),
      minParticipants: pkg.minParticipants || 20,
      visitCount: pkg.visitCount || 2,
      duration: pkg.duration || '180 Menit',
      shortDescription: pkg.shortDescription || '',
      facilities: pkg.facilities || '',
      isActive: pkg.isActive !== false
    });
    setPackageModalOpen(true);
  };

  // Action: Save (Create or Update) Package
  const handleSavePackage = async (e) => {
    e.preventDefault();
    if (!packageForm.name.trim()) {
      showToast('Nama paket wajib diisi.', 'warning');
      return;
    }
    setSavingPackage(true);
    try {
      const payload = {
        name: packageForm.name.trim(),
        price: Number(packageForm.price),
        minParticipants: parseInt(packageForm.minParticipants, 10) || 20,
        visitCount: parseInt(packageForm.visitCount, 10) || 2,
        duration: packageForm.duration.trim() || '180 Menit',
        shortDescription: packageForm.shortDescription.trim(),
        description: packageForm.shortDescription.trim(),
        facilities: packageForm.facilities.trim(),
        isActive: packageForm.isActive
      };

      const res = editingPackage
        ? await api.put(`/api/packages/${editingPackage.id}`, payload)
        : await api.post('/api/packages', payload);

      showToast(res.data?.message || 'Paket berhasil disimpan.', 'success');
      setPackageModalOpen(false);
      setEditingPackage(null);
      fetchData(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal menyimpan paket.', 'error');
    } finally {
      setSavingPackage(false);
    }
  };

  // Action: Toggle Package Active Status
  const handleTogglePackage = async (packageId) => {
    setTogglingPackageId(packageId);
    try {
      const res = await api.patch(`/api/packages/${packageId}/toggle`);
      showToast(res.data?.message || 'Status paket diperbarui.', 'success');
      fetchData(false);
    } catch (err) {
      showToast(err.response?.data?.message || 'Gagal mengubah status paket.', 'error');
    } finally {
      setTogglingPackageId(null);
    }
  };

  // Action: Save Admin Profile
  const handleSaveAdminProfile = async (e) => {
    e.preventDefault();
    setAdminProfileFeedback({ type: '', message: '' });

    if (!adminProfileForm.name.trim() || !adminProfileForm.phone.trim()) {
      setAdminProfileFeedback({ type: 'error', message: 'Nama lengkap dan nomor telepon wajib diisi.' });
      return;
    }

    setSavingAdminProfile(true);
    const res = await updateProfile({
      name: adminProfileForm.name.trim(),
      phone: adminProfileForm.phone.trim(),
      institutionName: adminProfileForm.institutionName.trim()
    });
    setSavingAdminProfile(false);

    if (res.success) {
      setAdminProfileFeedback({ type: 'success', message: res.message || 'Profil admin berhasil diperbarui.' });
      showToast('Profil admin berhasil diperbarui.', 'success');
    } else {
      setAdminProfileFeedback({ type: 'error', message: res.message || 'Gagal memperbarui profil admin.' });
    }
  };

  // Action: Change Admin Password
  const handleChangeAdminPassword = async (e) => {
    e.preventDefault();
    setAdminPasswordFeedback({ type: '', message: '' });

    if (!adminPasswordForm.oldPassword || !adminPasswordForm.newPassword || !adminPasswordForm.confirmPassword) {
      setAdminPasswordFeedback({ type: 'error', message: 'Mohon lengkapi seluruh kolom kata sandi.' });
      return;
    }
    if (adminPasswordForm.newPassword.length < 6) {
      setAdminPasswordFeedback({ type: 'error', message: 'Kata sandi baru minimal harus 6 karakter.' });
      return;
    }
    if (adminPasswordForm.newPassword !== adminPasswordForm.confirmPassword) {
      setAdminPasswordFeedback({ type: 'error', message: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }
    if (adminPasswordForm.oldPassword === adminPasswordForm.newPassword) {
      setAdminPasswordFeedback({ type: 'error', message: 'Kata sandi baru harus berbeda dari kata sandi lama.' });
      return;
    }

    setSavingAdminPassword(true);
    const res = await changeStaffPassword(adminPasswordForm.oldPassword, adminPasswordForm.newPassword);
    setSavingAdminPassword(false);

    if (res.success) {
      setAdminPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setAdminPasswordFeedback({ type: 'success', message: res.message || 'Kata sandi berhasil diperbarui.' });
      showToast('Kata sandi admin berhasil diperbarui.', 'success');
    } else {
      setAdminPasswordFeedback({ type: 'error', message: res.message || 'Gagal memperbarui kata sandi.' });
    }
  };

  const navItems = [
    { id: 'overview', label: 'Ringkasan Dashboard', icon: LayoutDashboard },
    { id: 'schools', label: 'Rekap Sekolah', icon: Building },
    { id: 'bookings', label: 'Manajemen Booking', icon: BookOpen, badge: pendingCount, badgeColor: 'bg-rose-600' },
    { id: 'payments', label: 'Verifikasi Pembayaran', icon: CreditCard, badge: paymentSubmittedCount, badgeColor: 'bg-blue-600' },
    { id: 'calendar', label: 'Jadwal & Kalender', icon: CalendarIcon },
    { id: 'packages', label: 'Paket & Aktivitas', icon: Package },
    { id: 'users', label: 'Pengguna Terdaftar', icon: Users },
    { id: 'settings', label: 'Pengaturan Pembayaran', icon: Settings },
    { id: 'profile', label: 'Profil Saya', icon: UserIcon }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col lg:flex-row">

      {/* SIDEBAR NAVIGATION */}
      <aside className="w-full lg:w-64 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-slate-900 border-r border-slate-800 p-5 flex flex-col justify-between shrink-0 text-white">
        <div>
          {/* Admin Header Branding */}
          <Link to="/" className="flex items-center gap-3 mb-7">
            <div className="flex items-center gap-1.5 rounded-xl bg-white px-2 py-1.5 shrink-0">
              <img src="/logo-upb-sm.png" alt="Logo UPB Polinela" width="28" height="28" className="h-7 w-auto object-contain" />
              <div className="h-5 w-px bg-slate-200" />
              <img src="/logo-blu-speed-sm.png" alt="Logo BLU Speed" width="42" height="28" className="h-7 w-auto object-contain" />
            </div>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm text-white leading-tight truncate">Admin Polinela</h2>
              <p className="text-xs text-blue-300 font-semibold uppercase tracking-wider">Panel Kontrol</p>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav aria-label="Menu admin" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-xs text-white font-bold ${item.badgeColor}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="pt-5 border-t border-slate-800 mt-6">
          <div className="flex items-center gap-3 mb-3 px-1">
            <div className="w-8 h-8 rounded-lg bg-blue-700 flex items-center justify-center font-bold text-xs text-white shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
          <div className="space-y-2">
            <Link
              to="/"
              className="w-full flex items-center justify-center gap-2 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-bold transition-colors border border-slate-700"
            >
              <Globe className="w-4 h-4 text-blue-300" /> Lihat Web Utama
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2 bg-rose-950/60 hover:bg-rose-900 border border-rose-500/30 text-rose-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-5 sm:p-6 lg:p-8 overflow-y-auto">

        {/* Top Action Bar */}
        <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              {activeTab === 'overview' && 'Ringkasan Dashboard'}
              {activeTab === 'bookings' && 'Manajemen Booking Kunjungan'}
              {activeTab === 'schools' && 'Rekap Booking Per Sekolah'}
              {activeTab === 'payments' && 'Verifikasi Pembayaran'}
              {activeTab === 'calendar' && 'Kalender & Jadwal Kunjungan'}
              {activeTab === 'packages' && 'Kelola Paket & Aktivitas'}
              {activeTab === 'users' && 'Pengguna Terdaftar'}
              {activeTab === 'settings' && 'Pengaturan Rekening Pembayaran'}
              {activeTab === 'profile' && 'Profil Administrator'}
            </h1>
            <p className="text-slate-600 text-xs sm:text-sm font-normal mt-0.5">
              Unit Pengelola Bisnis Politeknik Negeri Lampung
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchData(false)}
            aria-label="Muat ulang data admin"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 transition-colors cursor-pointer"
            title="Muat Ulang Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Fetch Error Banner */}
        {fetchError && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <span>{fetchError}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchData(false)}
              className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white font-bold rounded-lg text-xs inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Coba Lagi</span>
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW STATS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">

            {/* Panduan Operasional Admin */}
            <section aria-labelledby="admin-guide-heading" className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-100">
                <div>
                  <h2 id="admin-guide-heading" className="text-sm sm:text-base font-extrabold text-slate-900">
                    Panduan Operasional Admin
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Petunjuk singkat alur tugas admin dalam mengelola reservasi, paket, aktivitas, dan akun pengguna.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdminGuide((prev) => !prev)}
                  aria-expanded={showAdminGuide}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                >
                  <span>{showAdminGuide ? 'Sembunyikan' : 'Tampilkan'}</span>
                  {showAdminGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {showAdminGuide && (
                <ol className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {ADMIN_GUIDE_STEPS.map((step) => (
                    <li
                      key={step.num}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-1.5"
                    >
                      <span className="text-xs font-mono font-extrabold text-blue-700">{step.num}</span>
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">{step.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{step.desc}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* Stats Cards (Aligned with DESIGN.md palette) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs uppercase tracking-wider text-slate-500 font-bold block mb-1">Total Pesanan</span>
                <span className="text-2xl font-extrabold text-slate-900">{totalBookings}</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-sm">
                <span className="text-xs uppercase tracking-wider text-amber-800 font-bold block mb-1">Menunggu Pembayaran</span>
                <span className="text-2xl font-extrabold text-amber-700">{waitingPaymentCount}</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-blue-200 shadow-sm">
                <span className="text-xs uppercase tracking-wider text-blue-800 font-bold block mb-1">Perlu Review / Cek</span>
                <span className="text-2xl font-extrabold text-blue-700">{waitingVerificationCount}</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-sm">
                <span className="text-xs uppercase tracking-wider text-emerald-800 font-bold block mb-1">Terkonfirmasi / Selesai</span>
                <span className="text-2xl font-extrabold text-emerald-700">{confirmedCount}</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs uppercase tracking-wider text-slate-500 font-bold block mb-1">Total Siswa</span>
                <span className="text-2xl font-extrabold text-blue-700">{totalAnak}</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                <span className="text-xs uppercase tracking-wider text-slate-500 font-bold block mb-1">Total Pendamping</span>
                <span className="text-2xl font-extrabold text-slate-800">{totalGuru}</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-sm">
                <span className="text-xs uppercase tracking-wider text-emerald-800 font-bold block mb-1">Aktivitas Aktif</span>
                <span className="text-2xl font-extrabold text-emerald-700">{aktivitasTersedia}</span>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-sm">
                <span className="text-xs uppercase tracking-wider text-rose-800 font-bold block mb-1">Aktivitas Nonaktif</span>
                <span className="text-2xl font-extrabold text-rose-700">{aktivitasTidakTersedia}</span>
              </div>
            </div>

            {/* Quick Pending Review Table */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Booking Menunggu Persetujuan ({pendingCount})
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className="text-xs text-blue-700 hover:underline font-bold cursor-pointer"
                >
                  Lihat Semua →
                </button>
              </div>

              {pendingCount === 0 ? (
                <p className="text-slate-500 text-xs text-center py-8 font-normal">
                  Tidak ada booking yang menunggu persetujuan saat ini.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-3">Kode Booking</th>
                        <th className="p-3">Pemesan & Sekolah</th>
                        <th className="p-3">Tanggal</th>
                        <th className="p-3">Peserta</th>
                        <th className="p-3">Estimasi</th>
                        <th className="p-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {bookings.filter(b => b.status === 'PENDING_REVIEW').slice(0, 5).map(b => (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-blue-700">{b.bookingCode}</td>
                          <td className="p-3">
                            <p className="font-bold text-slate-900">{b.schoolName}</p>
                            <p className="text-xs text-slate-500">{b.visitorName}</p>
                          </td>
                          <td className="p-3 font-medium">{b.visitDate}</td>
                          <td className="p-3 font-medium">{b.studentCount} Siswa</td>
                          <td className="p-3 font-bold text-blue-700">Rp {Number(b.totalEstimatedCost).toLocaleString('id-ID')}</td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => { setSelectedBooking(b); setActiveTab('bookings'); }}
                              className="px-3 py-1.5 bg-blue-700 text-white font-bold rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                            >
                              Periksa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: MANAJEMEN BOOKING */}
        {activeTab === 'bookings' && (
          <div className="space-y-5">

            {/* Filter Pills */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                {['ALL', 'PENDING_REVIEW', 'APPROVED', 'PAYMENT_SUBMITTED', 'CONFIRMED', 'COMPLETED', 'REVISION_REQUESTED', 'REJECTED'].map((st) => (
                  <button
                    type="button"
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      statusFilter === st
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {st === 'ALL' ? 'Semua' : getStatusLabel(st)}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-64 shrink-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  aria-label="Cari kode booking, sekolah, atau pemesan"
                  placeholder="Cari kode/sekolah/nama..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 text-slate-900 text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>
            </div>

            {/* Bookings Data Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="p-4">Kode Booking</th>
                      <th className="p-4">Pemesan & Sekolah</th>
                      <th className="p-4">Tanggal & Sesi</th>
                      <th className="p-4">Jumlah Peserta</th>
                      <th className="p-4">Estimasi Biaya</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Aksi Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredBookings.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500 font-normal">
                          Tidak ada data booking yang sesuai filter.
                        </td>
                      </tr>
                    ) : (
                      filteredBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 font-mono font-bold text-blue-700">{b.bookingCode}</td>
                          <td className="p-4">
                            <p className="font-bold text-slate-900 text-sm">{b.schoolName}</p>
                            <p className="text-xs text-slate-500">{b.visitorName} ({b.phone})</p>
                          </td>
                          <td className="p-4">
                            <p className="font-bold text-slate-900">{b.visitDate}</p>
                            <p className="text-xs text-slate-500">{b.visitTimeSlot}</p>
                          </td>
                          <td className="p-4 font-medium">{b.studentCount} Siswa ({b.teacherCount || 0} Guru)</td>
                          <td className="p-4 font-bold text-blue-700">Rp {Number(b.totalEstimatedCost).toLocaleString('id-ID')}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold inline-block whitespace-nowrap ${getStatusBadgeClass(b.status)}`}>
                              {getStatusLabel(b.status)}
                            </span>
                          </td>
                          <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedBooking(b)}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg transition-colors cursor-pointer border border-slate-300"
                            >
                              Detail
                            </button>

                            {b.status === 'PENDING_REVIEW' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setApproveModal(b)}
                                  className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-lg transition-colors cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRevisionModal(b)}
                                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg transition-colors cursor-pointer"
                                >
                                  Revisi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectModal(b)}
                                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-lg transition-colors cursor-pointer"
                                >
                                  Tolak
                                </button>
                              </>
                            )}

                            {b.status === 'PAYMENT_SUBMITTED' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleVerifyPayment(b.id)}
                                  disabled={processingPaymentId === b.id}
                                  className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60 text-white font-bold rounded-lg transition-colors cursor-pointer"
                                >
                                  {processingPaymentId === b.id ? 'Memproses...' : 'Verifikasi Bayar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectPaymentModal(b)}
                                  disabled={processingPaymentId === b.id}
                                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60 text-white font-bold rounded-lg transition-colors cursor-pointer"
                                >
                                  Tolak Bukti
                                </button>
                              </>
                            )}

                            {b.status === 'CONFIRMED' && b.locationPaymentStatus !== 'PAID' && (
                              <button
                                type="button"
                                onClick={() => openRecordLokasiModal(b)}
                                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg transition-colors cursor-pointer"
                              >
                                Catat Bayar Lokasi
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: VERIFIKASI PEMBAYARAN */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-4">
                Daftar Bukti Pembayaran Registrasi Masuk
              </h2>

              {paymentActionNotice && (
                <div
                  role="status"
                  className={`mb-5 rounded-xl border p-4 text-xs sm:text-sm font-semibold ${
                    paymentActionNotice.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-rose-200 bg-rose-50 text-rose-900'
                  }`}
                >
                  {paymentActionNotice.message}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {bookings.filter(b => b.payment || b.status === 'PAYMENT_SUBMITTED').length === 0 ? (
                  <p className="text-slate-500 text-xs text-center col-span-2 py-8 font-normal">
                    Belum ada bukti pembayaran yang masuk.
                  </p>
                ) : (
                  bookings.filter(b => b.payment || b.status === 'PAYMENT_SUBMITTED').map(b => {
                    const paymentStatus = b.payment?.status || (b.status === 'PAYMENT_SUBMITTED' ? 'SUBMITTED' : '');
                    const isWaitingVerification = b.status === 'PAYMENT_SUBMITTED' && paymentStatus === 'SUBMITTED';
                    const proofUrl = b.payment?.proofUrl || b.registrationProofUrl || '';
                    const isImageProof = proofUrl.startsWith('data:image');
                    const isPdfProof = proofUrl.startsWith('data:application/pdf');
                    const statusLabel = paymentStatus === 'VERIFIED'
                      ? 'Terverifikasi'
                      : paymentStatus === 'REJECTED'
                        ? 'Bukti Ditolak'
                        : isWaitingVerification
                          ? 'Menunggu Verifikasi'
                          : getStatusLabel(b.status);

                    return (
                      <div key={b.id} className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                        <div className="flex justify-between items-center gap-2">
                          <span className="font-mono font-bold text-blue-700 text-sm">{b.bookingCode}</span>
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                            paymentStatus === 'VERIFIED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : paymentStatus === 'REJECTED'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-blue-100 text-blue-800'
                          }`}>
                            {statusLabel}
                          </span>
                        </div>

                        <p className="font-bold text-slate-900 text-base">{b.schoolName}</p>
                        <p className="text-xs text-slate-600">Pengirim: {b.payment?.senderName || b.visitorName}</p>
                        <p className="text-xs text-slate-600">
                          Nominal Registrasi: <strong className="text-blue-700 font-bold">Rp {Number(b.payment?.amount || 100000).toLocaleString('id-ID')}</strong>
                        </p>

                        {paymentStatus === 'VERIFIED' && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                            <p className="font-bold">Pembayaran registrasi awal sudah diverifikasi.</p>
                            <p className="mt-0.5">Status booking telah dikonfirmasi.</p>
                          </div>
                        )}

                        {paymentStatus === 'REJECTED' && (
                          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
                            <p className="font-bold">Bukti pembayaran ditolak. Pengunjung diminta mengunggah ulang.</p>
                            <p className="mt-1"><strong>Alasan:</strong> {b.payment?.rejectionReason || b.registrationNotes || '-'}</p>
                          </div>
                        )}

                        {isWaitingVerification && (
                          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                            Bukti pembayaran sudah diterima dan menunggu verifikasi.
                          </p>
                        )}

                        {isImageProof && (
                          <div className="p-2 bg-white rounded-xl border border-slate-200">
                            <img src={proofUrl} alt="Bukti Transfer" className="max-h-48 mx-auto rounded-lg object-contain" />
                          </div>
                        )}

                        {isPdfProof && (
                          <div className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <FileText className="w-6 h-6 text-blue-700 shrink-0" />
                              <div>
                                <p className="text-xs font-bold text-slate-900">Dokumen Bukti Transfer (PDF)</p>
                                <p className="text-xs text-slate-500">Klik tombol untuk membuka / mengunduh</p>
                              </div>
                            </div>
                            <a
                              href={proofUrl}
                              download={`Bukti-Transfer-${b.bookingCode}.pdf`}
                              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-bold shrink-0"
                            >
                              Unduh PDF
                            </a>
                          </div>
                        )}

                        {isWaitingVerification && (
                          <div className="flex gap-2 pt-2">
                            <button
                              type="button"
                              onClick={() => handleVerifyPayment(b.id)}
                              disabled={processingPaymentId === b.id}
                              className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                            >
                              {processingPaymentId === b.id ? 'Memproses...' : '✓ Verifikasi Lunas'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRejectPaymentModal(b)}
                              disabled={processingPaymentId === b.id}
                              className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                            >
                              ✕ Tolak Bukti
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Pembayaran Peserta di Lokasi (Tahap 2 - Khusus Admin) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
              <div className="mb-4">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Pembayaran Peserta di Lokasi (Tahap 2)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Catat pelunasan pembayaran peserta aktual pada hari kunjungan (guru &amp; pendamping gratis).
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Kode Booking</th>
                      <th className="p-3.5">Sekolah / Instansi</th>
                      <th className="p-3.5">Tgl Kunjungan</th>
                      <th className="p-3.5">Peserta</th>
                      <th className="p-3.5">Total Biaya Lokasi</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Aksi Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED' || b.locationPaymentStatus === 'PAID').length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          Belum ada booking terkonfirmasi untuk pembayaran lokasi.
                        </td>
                      </tr>
                    ) : (
                      bookings
                        .filter(b => b.status === 'CONFIRMED' || b.status === 'COMPLETED' || b.locationPaymentStatus === 'PAID')
                        .map((b) => {
                          const isPaid = b.locationPaymentStatus === 'PAID';
                          const actualStudents = b.actualStudentCount || b.studentCount;
                          const actualTeachers = b.actualTeacherCount || b.teacherCount || 0;
                          const unitPrice = Number(b.actualPricePerStudent || b.packagePrice || 35000);
                          const totalLokasi = b.locationPaymentTotal || (actualStudents * unitPrice);

                          return (
                            <tr key={`lok-${b.id}`} className="hover:bg-slate-50">
                              <td className="p-3.5 font-mono font-bold text-blue-700">{b.bookingCode}</td>
                              <td className="p-3.5">
                                <p className="font-bold text-slate-900">{b.schoolName}</p>
                                <p className="text-xs text-slate-500">{b.packageName}</p>
                              </td>
                              <td className="p-3.5 font-semibold">{b.visitDate}</td>
                              <td className="p-3.5">
                                <span className="font-bold text-slate-900">{actualStudents} Siswa</span>
                                <span className="text-xs text-emerald-700 block">+{actualTeachers} Guru Gratis</span>
                              </td>
                              <td className="p-3.5 font-mono font-bold text-slate-900">
                                Rp {Number(totalLokasi).toLocaleString('id-ID')}
                              </td>
                              <td className="p-3.5">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                  isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {isPaid ? 'Lunas' : 'Belum Lunas'}
                                </span>
                              </td>
                              <td className="p-3.5 text-right whitespace-nowrap">
                                {!isPaid ? (
                                  <button
                                    type="button"
                                    onClick={() => openRecordLokasiModal(b)}
                                    className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                  >
                                    <CreditCard className="w-3.5 h-3.5" />
                                    <span>Catat Bayar</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenInvoice(b.id, 'lokasi')}
                                    className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                    <span>Invoice Lokasi</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: KALENDER & JADWAL */}
        {activeTab === 'calendar' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-4">Jadwal Kunjungan per Tanggal</h2>
            {bookings.length === 0 ? (
              <p className="text-slate-500 text-xs text-center py-10">
                Belum ada jadwal kunjungan yang terdaftar saat ini.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {bookings.map(b => (
                  <div key={b.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-bold text-blue-700 text-sm">{b.visitDate}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-900">{b.visitTimeSlot}</span>
                    </div>
                    <p className="font-bold text-slate-900 text-sm">{b.schoolName}</p>
                    <p className="text-xs text-slate-600 mt-1">{b.studentCount} Siswa ({b.teacherCount || 0} Guru)</p>
                    <span className={`inline-block mt-2.5 text-xs font-bold px-2.5 py-0.5 rounded-full ${getStatusBadgeClass(b.status)}`}>
                      {getStatusLabel(b.status)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: KELOLA PAKET & AKTIVITAS */}
        {activeTab === 'packages' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Kelola Daftar Paket Edukasi</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Total: <strong className="text-blue-700">{packages.length}</strong> Paket ({packages.filter(p => p.isActive !== false).length} Aktif, {packages.filter(p => p.isActive === false).length} Nonaktif)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenCreatePackage}
                  className="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Paket Baru</span>
                </button>
              </div>

              <div className="mb-4 p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Hanya paket berstatus <span className="font-bold text-emerald-700">Aktif</span> yang tampil di halaman utama dan dapat dipilih pengunjung saat membuat booking. Paket <span className="font-bold text-rose-700">Nonaktif</span> disembunyikan dari pemesanan baru tanpa menghapus riwayat transaksi.
                </p>
              </div>

              {packages.length === 0 ? (
                <p className="text-slate-500 text-xs text-center py-8">Belum ada paket edukasi. Klik "Tambah Paket Baru" untuk membuat paket pertama.</p>
              ) : (
                <div className="space-y-3">
                  {packages.map(p => {
                    const isActive = p.isActive !== false;
                    return (
                      <div key={p.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className={`text-base font-bold ${!isActive ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                              {p.name}
                            </h3>
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </div>
                          {p.shortDescription && (
                            <p className="text-xs text-slate-600 font-normal mt-1">{p.shortDescription}</p>
                          )}
                          <p className="text-xs text-slate-500 mt-1.5">
                            Min. {p.minParticipants || 20} siswa · {p.visitCount || 2} pilihan aktivitas · {p.duration || '180 Menit'}
                            {p.facilities ? ` · ${p.facilities}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 shrink-0">
                          <div className="lg:text-right mr-1">
                            <span className="text-lg sm:text-xl font-extrabold text-blue-700 font-mono">
                              Rp {Number(p.price).toLocaleString('id-ID')}
                            </span>
                            <span className="text-xs text-slate-500 block font-normal">/ anak</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenEditPackage(p)}
                              className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-blue-700" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={togglingPackageId === p.id}
                              onClick={() => handleTogglePackage(p.id)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                                isActive
                                  ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
                              }`}
                            >
                              {togglingPackageId === p.id ? 'Memproses...' : isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Kelola Status Aktivitas Edukasi</h2>
                <span className="text-xs text-slate-600">
                  Total: <strong className="text-blue-700">{activities.length}</strong> Aktivitas ({aktivitasTersedia} Aktif, {aktivitasTidakTersedia} Nonaktif)
                </span>
              </div>

              <div className="mb-4 p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Pengaturan Status Kegiatan:</strong> Kegiatan berstatus <span className="font-bold text-emerald-700">Aktif</span> dapat dipilih pengunjung pada form pemesanan baru. Kegiatan berstatus <span className="font-bold text-rose-700">Nonaktif</span> tidak dapat dipilih untuk pemesanan baru, namun riwayat transaksi tetap tersimpan untuk pelaporan.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activities.map(a => {
                  const isActive = a.isAvailable !== false && a.isActive !== false;
                  return (
                    <div key={a.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <p className={`font-bold text-sm ${!isActive ? 'line-through text-slate-400' : 'text-slate-900'}`}>{a.name}</p>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                            {isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                        <p className="text-xs text-blue-700 font-semibold">{a.category}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleActivity(a.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors shrink-0 ${
                          isActive
                            ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                            : 'bg-emerald-700 text-white hover:bg-emerald-800'
                        }`}
                      >
                        {isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: PENGGUNA TERDAFTAR (READ-ONLY) */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
            <div className="mb-4">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Pengguna Terdaftar ({usersList.length})</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Daftar seluruh akun pengunjung dan staff yang terdaftar pada sistem (pengelolaan akun dilakukan oleh Pimpinan).
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">Nama</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Telepon</th>
                    <th className="p-3">Instansi</th>
                    <th className="p-3">Role</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {usersList.map(u => (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-bold text-slate-900">{u.name}</td>
                      <td className="p-3">{u.email}</td>
                      <td className="p-3">{u.phone || '-'}</td>
                      <td className="p-3">{u.institutionName || '-'}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-blue-50 text-blue-800 border border-blue-200">
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          u.isActive !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {u.isActive !== false ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {usersList.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500">
                        Belum ada data pengguna terdaftar.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: PENGATURAN PEMBAYARAN */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-sm max-w-2xl">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1">Pengaturan Rekening Pembayaran</h2>
            <p className="text-xs text-slate-600 mb-5">
              Rekening ini ditampilkan kepada pengunjung pada halaman pembayaran registrasi awal.
            </p>

            <form onSubmit={handleSaveBankSettings} className="space-y-4">
              <div>
                <label htmlFor="bank-name" className="block text-xs font-bold text-slate-700 uppercase mb-1">Nama Bank *</label>
                <input
                  id="bank-name"
                  type="text"
                  required
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div>
                <label htmlFor="account-number" className="block text-xs font-bold text-slate-700 uppercase mb-1">Nomor Rekening *</label>
                <input
                  id="account-number"
                  type="text"
                  required
                  value={bankForm.accountNumber}
                  onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm font-mono font-bold focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div>
                <label htmlFor="account-name" className="block text-xs font-bold text-slate-700 uppercase mb-1">Nama Pemilik Rekening *</label>
                <input
                  id="account-name"
                  type="text"
                  required
                  value={bankForm.accountName}
                  onChange={(e) => setBankForm({ ...bankForm, accountName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div>
                <label htmlFor="payment-instructions" className="block text-xs font-bold text-slate-700 uppercase mb-1">Instruksi Pembayaran</label>
                <textarea
                  id="payment-instructions"
                  rows={3}
                  value={bankForm.instructions}
                  onChange={(e) => setBankForm({ ...bankForm, instructions: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Rekening'}
              </button>
            </form>
          </div>
        )}

        {/* TAB: PROFIL ADMIN */}
        {activeTab === 'profile' && (
          <div className="space-y-6 max-w-5xl">
            {/* Profile Summary Banner */}
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-5">
              <div className="w-16 h-16 rounded-2xl bg-blue-700 text-white font-extrabold text-2xl flex items-center justify-center shrink-0">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
              </div>
              <div className="text-center sm:text-left min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h2 className="text-xl font-extrabold text-slate-900 truncate">{user?.name || 'Administrator'}</h2>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                    Administrator
                  </span>
                </div>
                <p className="text-slate-600 text-xs sm:text-sm mt-1 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {user?.email}
                  </span>
                  {user?.phone && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {user.phone}
                    </span>
                  )}
                  {user?.institutionName && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      {user.institutionName}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Edit Profile Info */}
              <section className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="mb-5 pb-4 border-b border-slate-200">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <UserIcon className="w-5 h-5 text-blue-700" />
                    Informasi Profil
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Perbarui nama, nomor kontak, dan unit kerja akun administrator Anda.
                  </p>
                </div>

                {adminProfileFeedback.message && (
                  <div
                    className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                      adminProfileFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {adminProfileFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{adminProfileFeedback.message}</span>
                  </div>
                )}

                <form onSubmit={handleSaveAdminProfile} className="space-y-4">
                  <div>
                    <label htmlFor="admin-profile-email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Email Akun
                    </label>
                    <input
                      id="admin-profile-email"
                      type="email"
                      disabled
                      value={user?.email || ''}
                      className="w-full bg-slate-100 border border-slate-200 rounded-xl py-2.5 px-3.5 text-slate-500 text-sm cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-profile-name" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Nama Lengkap *
                    </label>
                    <input
                      id="admin-profile-name"
                      type="text"
                      required
                      value={adminProfileForm.name}
                      onChange={(e) => setAdminProfileForm({ ...adminProfileForm, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-profile-phone" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Nomor Telepon / WhatsApp *
                    </label>
                    <input
                      id="admin-profile-phone"
                      type="tel"
                      required
                      placeholder="081234567890"
                      value={adminProfileForm.phone}
                      onChange={(e) => setAdminProfileForm({ ...adminProfileForm, phone: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-profile-unit" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Unit / Instansi
                    </label>
                    <input
                      id="admin-profile-unit"
                      type="text"
                      placeholder="Unit Pengelola Bisnis (UPB) Polinela"
                      value={adminProfileForm.institutionName}
                      onChange={(e) => setAdminProfileForm({ ...adminProfileForm, institutionName: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                    />
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingAdminProfile}
                      className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingAdminProfile ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                    </button>
                  </div>
                </form>
              </section>

              {/* Right: Change Password */}
              <section className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="mb-5 pb-4 border-b border-slate-200">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Lock className="w-5 h-5 text-blue-700" />
                    Ganti Kata Sandi
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Gunakan minimal 6 karakter untuk menjaga keamanan akun staff.
                  </p>
                </div>

                {adminPasswordFeedback.message && (
                  <div
                    className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm flex items-start gap-2.5 ${
                      adminPasswordFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {adminPasswordFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{adminPasswordFeedback.message}</span>
                  </div>
                )}

                <form onSubmit={handleChangeAdminPassword} className="space-y-4">
                  <div>
                    <label htmlFor="admin-old-pass" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Kata Sandi Lama *
                    </label>
                    <div className="relative">
                      <input
                        id="admin-old-pass"
                        type={showOldPass ? 'text' : 'password'}
                        required
                        value={adminPasswordForm.oldPassword}
                        onChange={(e) => setAdminPasswordForm({ ...adminPasswordForm, oldPassword: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 pl-3.5 pr-11 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowOldPass(!showOldPass)}
                        aria-label={showOldPass ? 'Sembunyikan kata sandi lama' : 'Tampilkan kata sandi lama'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {showOldPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="admin-new-pass" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Kata Sandi Baru *
                    </label>
                    <div className="relative">
                      <input
                        id="admin-new-pass"
                        type={showNewPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={adminPasswordForm.newPassword}
                        onChange={(e) => setAdminPasswordForm({ ...adminPasswordForm, newPassword: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 pl-3.5 pr-11 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass(!showNewPass)}
                        aria-label={showNewPass ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="admin-confirm-pass" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Konfirmasi Kata Sandi Baru *
                    </label>
                    <div className="relative">
                      <input
                        id="admin-confirm-pass"
                        type={showConfirmPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={adminPasswordForm.confirmPassword}
                        onChange={(e) => setAdminPasswordForm({ ...adminPasswordForm, confirmPassword: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 pl-3.5 pr-11 text-slate-900 text-sm focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPass(!showConfirmPass)}
                        aria-label={showConfirmPass ? 'Sembunyikan konfirmasi kata sandi' : 'Tampilkan konfirmasi kata sandi'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingAdminPassword}
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{savingAdminPassword ? 'Memperbarui...' : 'Perbarui Kata Sandi'}</span>
                    </button>
                  </div>
                </form>
              </section>
            </div>
          </div>
        )}

        {/* TAB: REKAP SEKOLAH */}
        {activeTab === 'schools' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Rekap Booking Per Sekolah</h2>
              <p className="text-xs text-slate-500 mt-0.5">Daftar semua sekolah dan riwayat booking mereka.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-4">Nama Sekolah</th>
                    <th className="p-4">Kota/Provinsi</th>
                    <th className="p-4">Total Booking</th>
                    <th className="p-4">Total Siswa</th>
                    <th className="p-4">Total Guru</th>
                    <th className="p-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {schoolsList.map((s, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-bold text-slate-900">{s.schoolName}</td>
                      <td className="p-4">{s.city || '-'}{s.province ? `, ${s.province}` : ''}</td>
                      <td className="p-4 font-bold text-blue-700">{s.totalBookings} Booking</td>
                      <td className="p-4">{s.totalAnak}</td>
                      <td className="p-4">{s.totalGuru}</td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedSchool(s)}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg transition-colors cursor-pointer border border-slate-300"
                        >
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                  {schoolsList.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500 font-normal">Belum ada data sekolah.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </main>

      {/* MODAL 1: RINCIAN BOOKING DETAIL (ADMIN) */}
      {selectedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-booking-detail-title"
          data-lenis-prevent
          onClick={() => setSelectedBooking(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 max-w-2xl w-full text-slate-900 shadow-lg relative max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              onClick={() => setSelectedBooking(null)}
              aria-label="Tutup detail booking"
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5 pr-12">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-xs uppercase tracking-wider font-mono text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg font-bold border border-blue-200">
                  {selectedBooking.bookingCode}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBadgeClass(selectedBooking.status)}`}>
                  {getStatusLabel(selectedBooking.status)}
                </span>
              </div>
              <h3 id="admin-booking-detail-title" className="text-xl font-extrabold text-slate-900">Detail Booking</h3>
            </div>

            <div className="space-y-4 text-xs sm:text-sm">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p className="font-bold text-blue-800 uppercase tracking-wider text-xs mb-2">1. Data Pemesan & Sekolah</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-700">
                  <p><strong className="text-slate-900">Pemesan:</strong> {selectedBooking.visitorName} ({selectedBooking.picPosition})</p>
                  <p><strong className="text-slate-900">Sekolah/Instansi:</strong> {selectedBooking.schoolName}</p>
                  <p><strong className="text-slate-900">Jenjang:</strong> {selectedBooking.educationLevel}</p>
                  <p><strong className="text-slate-900">Kota/Prov:</strong> {selectedBooking.city}{selectedBooking.province ? `, ${selectedBooking.province}` : ''}</p>
                  <p><strong className="text-slate-900">Alamat:</strong> {selectedBooking.schoolAddress || '-'}</p>
                  <p><strong className="text-slate-900">No Telepon/WA:</strong> {selectedBooking.phone}</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p className="font-bold text-blue-800 uppercase tracking-wider text-xs mb-2">2. Data Kunjungan & Paket</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-700">
                  <p><strong className="text-slate-900">Tanggal Kunjungan:</strong> {selectedBooking.visitDate}</p>
                  <p><strong className="text-slate-900">Waktu:</strong> {selectedBooking.visitTimeSlot}</p>
                  <p><strong className="text-slate-900">Jumlah Siswa:</strong> {selectedBooking.studentCount} anak</p>
                  <p><strong className="text-slate-900">Jumlah Guru/Pendamping:</strong> {selectedBooking.teacherCount} orang</p>
                  <p><strong className="text-slate-900">Paket Utama:</strong> {selectedBooking.packageName} (Rp {Number(selectedBooking.packagePrice || 35000).toLocaleString('id-ID')} / anak)</p>
                  <p><strong className="text-slate-900">Estimasi Total:</strong> <span className="text-blue-700 font-bold">Rp {Number(selectedBooking.totalEstimatedCost).toLocaleString('id-ID')}</span></p>

                  {selectedBooking.alternativePackage1Name && (
                    <p><strong className="text-amber-700">Alternatif 1:</strong> <span className="text-amber-900 font-semibold">{selectedBooking.alternativePackage1Name}</span></p>
                  )}
                  {selectedBooking.alternativePackage2Name && (
                    <p><strong className="text-amber-700">Alternatif 2:</strong> <span className="text-amber-900 font-semibold">{selectedBooking.alternativePackage2Name}</span></p>
                  )}
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <p className="font-bold text-blue-800 uppercase tracking-wider text-xs mb-2">3. Pilihan Aktivitas</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {parseActivities(selectedBooking.selectedActivities).length > 0 ? (
                    parseActivities(selectedBooking.selectedActivities).map((act, i) => (
                      <span key={i} className="px-3 py-1 bg-blue-100 border border-blue-200 text-blue-900 rounded-full font-bold text-xs">
                        ✓ {act}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-500 font-normal">Belum memilih aktivitas</span>
                  )}
                </div>
              </div>

              {selectedBooking.notes && (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-900 uppercase tracking-wider text-xs mb-1">Catatan Pemesan:</p>
                  <p className="text-slate-700 font-normal">{selectedBooking.notes}</p>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REKAP SEKOLAH */}
      {selectedSchool && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="school-recap-title"
          data-lenis-prevent
          onClick={() => setSelectedSchool(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 max-w-5xl w-full text-slate-900 shadow-lg relative max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              onClick={() => setSelectedSchool(null)}
              aria-label="Tutup rekap sekolah"
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5 pr-12">
              <h3 id="school-recap-title" className="text-xl font-extrabold text-slate-900">Rekap Booking Per Sekolah</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Riwayat booking instansi: <span className="font-bold text-slate-900">{selectedSchool.schoolName}</span>
              </p>
            </div>

            {/* Statistik */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-6">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-xs uppercase text-slate-500 font-bold block mb-1">Total Booking</span>
                <span className="text-xl font-extrabold text-slate-900">{selectedSchool.totalBookings}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-blue-200">
                <span className="text-xs uppercase text-blue-800 font-bold block mb-1">Total Siswa</span>
                <span className="text-xl font-extrabold text-blue-700">{selectedSchool.totalAnak}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                <span className="text-xs uppercase text-slate-600 font-bold block mb-1">Total Guru</span>
                <span className="text-xl font-extrabold text-slate-800">{selectedSchool.totalGuru}</span>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-emerald-200">
                <span className="text-xs uppercase text-emerald-800 font-bold block mb-1">Terkonfirmasi</span>
                <span className="text-xl font-extrabold text-emerald-700">{selectedSchool.approved}</span>
              </div>
            </div>

            {/* Riwayat Booking */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="p-3">Kode Booking</th>
                      <th className="p-3">Tgl Daftar</th>
                      <th className="p-3">Tgl Kunjungan</th>
                      <th className="p-3">Pemesan</th>
                      <th className="p-3">Siswa / Guru</th>
                      <th className="p-3">Aktivitas</th>
                      <th className="p-3">Estimasi</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {selectedSchool.bookings.map(b => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-blue-700">{b.bookingCode}</td>
                        <td className="p-3">{new Date(b.createdAt).toLocaleDateString('id-ID')}</td>
                        <td className="p-3 font-bold">{b.visitDate}</td>
                        <td className="p-3">{b.visitorName}</td>
                        <td className="p-3">{b.studentCount} / {b.teacherCount || 0}</td>
                        <td className="p-3">
                          <p className="text-xs text-slate-600 max-w-[160px] truncate">
                            {parseActivities(b.selectedActivities).join(', ') || '-'}
                          </p>
                        </td>
                        <td className="p-3 font-bold text-blue-700">Rp {Number(b.totalEstimatedCost).toLocaleString('id-ID')}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-bold whitespace-nowrap ${getStatusBadgeClass(b.status)}`}>
                            {getStatusLabel(b.status)}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded font-bold transition-colors cursor-pointer"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* APPROVAL MODAL */}
      {approveModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-modal-title"
          data-lenis-prevent
          onClick={() => setApproveModal(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 max-w-md w-full text-slate-900 shadow-lg text-center"
          >
            <ThumbsUp className="w-11 h-11 text-blue-700 mx-auto mb-3" />
            <h3 id="approve-modal-title" className="text-lg font-extrabold mb-2">Setujui Booking Ini?</h3>
            <p className="text-xs sm:text-sm text-slate-600 mb-6 font-normal">
              Booking <strong className="text-blue-700">#{approveModal.bookingCode}</strong> ({approveModal.schoolName}) akan disetujui dan akses pembayaran registrasi awal akan dibuka.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setApproveModal(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleApprove}
                className="flex-1 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Approve Booking
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECTION MODAL */}
      {rejectModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-modal-title"
          data-lenis-prevent
          onClick={() => setRejectModal(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 max-w-md w-full text-slate-900 shadow-lg"
          >
            <ThumbsDown className="w-11 h-11 text-rose-600 mx-auto mb-3" />
            <h3 id="reject-modal-title" className="text-lg font-extrabold text-center mb-2">Tolak Booking Ini</h3>
            <p className="text-xs sm:text-sm text-slate-600 mb-4 font-normal text-center">
              Masukkan alasan penolakan untuk booking <strong className="text-blue-700">#{rejectModal.bookingCode}</strong>.
            </p>

            <textarea
              rows={3}
              required
              aria-label="Alasan penolakan booking"
              placeholder="Alasan penolakan..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 text-xs sm:text-sm mb-5 focus:border-rose-600 focus-visible:ring-2 focus-visible:ring-blue-500"
            ></textarea>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRejectModal(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleReject}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Tolak Booking
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REQUEST REVISION MODAL */}
      {revisionModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revision-admin-modal-title"
          data-lenis-prevent
          onClick={() => setRevisionModal(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 max-w-md w-full text-slate-900 shadow-lg"
          >
            <Edit3 className="w-11 h-11 text-amber-600 mx-auto mb-3" />
            <h3 id="revision-admin-modal-title" className="text-lg font-extrabold text-center mb-2">Minta Perbaikan Data</h3>
            <p className="text-xs sm:text-sm text-slate-600 mb-4 font-normal text-center">
              Sampaikan data yang perlu diperbaiki oleh pemesan <strong className="text-blue-700">#{revisionModal.bookingCode}</strong>.
            </p>

            <textarea
              rows={3}
              required
              aria-label="Catatan perbaikan data booking"
              placeholder="Catatan perbaikan yang dibutuhkan..."
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 text-xs sm:text-sm mb-5 focus:border-amber-600 focus-visible:ring-2 focus-visible:ring-blue-500"
            ></textarea>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRevisionModal(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleRequestRevision}
                className="flex-1 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Minta Perbaikan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REJECT PAYMENT PROOF MODAL */}
      {rejectPaymentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-payment-modal-title"
          data-lenis-prevent
          onClick={() => setRejectPaymentModal(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 max-w-md w-full text-slate-900 shadow-lg"
          >
            <AlertCircle className="w-11 h-11 text-rose-600 mx-auto mb-3" />
            <h3 id="reject-payment-modal-title" className="text-lg font-extrabold text-center mb-2">Tolak Bukti Pembayaran</h3>
            <p className="text-xs sm:text-sm text-slate-600 mb-4 font-normal text-center">
              Masukkan alasan penolakan bukti pembayaran untuk <strong className="text-blue-700">#{rejectPaymentModal.bookingCode}</strong>.
            </p>

            <textarea
              rows={3}
              required
              aria-label="Alasan penolakan bukti pembayaran"
              placeholder="Contoh: Nominal pembayaran belum sesuai atau bukti transfer buram..."
              value={paymentRejectionReason}
              onChange={(e) => setPaymentRejectionReason(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 text-xs sm:text-sm mb-5 focus:border-rose-600 focus-visible:ring-2 focus-visible:ring-blue-500"
            ></textarea>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRejectPaymentModal(null)}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleRejectPayment}
                disabled={processingPaymentId === rejectPaymentModal.id}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50"
              >
                {processingPaymentId === rejectPaymentModal.id ? 'Memproses...' : 'Tolak Bukti Transfer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PACKAGE CREATE / EDIT MODAL */}
      {packageModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="package-modal-title"
          data-lenis-prevent
          onClick={() => setPackageModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 max-w-xl w-full text-slate-900 shadow-lg relative max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              onClick={() => setPackageModalOpen(false)}
              aria-label="Tutup form paket"
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 id="package-modal-title" className="text-lg sm:text-xl font-extrabold text-slate-900 mb-1 pr-12">
              {editingPackage ? 'Edit Paket Edukasi' : 'Tambah Paket Edukasi Baru'}
            </h3>
            <p className="text-xs text-slate-600 mb-5">
              Lengkapi informasi paket kunjungan edukasi yang akan ditawarkan kepada pengunjung.
            </p>

            <form onSubmit={handleSavePackage} className="space-y-4">
              <div>
                <label htmlFor="pkg-name" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Nama Paket *
                </label>
                <input
                  id="pkg-name"
                  type="text"
                  required
                  placeholder="Contoh: PAKET EDUKASI 2"
                  value={packageForm.name}
                  onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pkg-price" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Tarif per Anak (Rp) *
                  </label>
                  <input
                    id="pkg-price"
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={packageForm.price}
                    onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 font-mono focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor="pkg-min" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Minimal Peserta (Siswa) *
                  </label>
                  <input
                    id="pkg-min"
                    type="number"
                    min={1}
                    required
                    value={packageForm.minParticipants}
                    onChange={(e) => setPackageForm({ ...packageForm, minParticipants: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="pkg-visits" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Jumlah Aktivitas
                  </label>
                  <input
                    id="pkg-visits"
                    type="number"
                    min={1}
                    max={10}
                    value={packageForm.visitCount}
                    onChange={(e) => setPackageForm({ ...packageForm, visitCount: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>

                <div>
                  <label htmlFor="pkg-duration" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Durasi Kunjungan
                  </label>
                  <input
                    id="pkg-duration"
                    type="text"
                    placeholder="Contoh: 180 Menit"
                    value={packageForm.duration}
                    onChange={(e) => setPackageForm({ ...packageForm, duration: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pkg-desc" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  id="pkg-desc"
                  rows={2}
                  placeholder="Ringkasan pengalaman belajar yang didapat peserta..."
                  value={packageForm.shortDescription}
                  onChange={(e) => setPackageForm({ ...packageForm, shortDescription: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                ></textarea>
              </div>

              <div>
                <label htmlFor="pkg-facilities" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Fasilitas Termasuk (Opsional)
                </label>
                <input
                  id="pkg-facilities"
                  type="text"
                  placeholder="Contoh: Pendamping praktisi, Hasil panen/bibit, Dokumentasi"
                  value={packageForm.facilities}
                  onChange={(e) => setPackageForm({ ...packageForm, facilities: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-1">
                <input
                  id="pkg-active"
                  type="checkbox"
                  checked={packageForm.isActive}
                  onChange={(e) => setPackageForm({ ...packageForm, isActive: e.target.checked })}
                  className="w-4 h-4 text-blue-700 border-slate-300 rounded cursor-pointer"
                />
                <label htmlFor="pkg-active" className="text-xs font-semibold text-slate-800 cursor-pointer">
                  Aktifkan paket (tampil di halaman utama & form booking pengunjung)
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPackageModalOpen(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPackage}
                  className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingPackage ? 'Menyimpan...' : editingPackage ? 'Simpan Perubahan' : 'Tambah Paket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD LOKASI PAYMENT MODAL (ADMIN ONLY) */}
      {recordModalBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-record-modal-title"
          data-lenis-prevent
          onClick={() => setRecordModalBooking(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-7 text-slate-900 shadow-lg relative max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              aria-label="Tutup modal catat bayar"
              onClick={() => setRecordModalBooking(null)}
              className="absolute top-4 right-4 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-xs font-bold text-emerald-700 mb-1">Pencatatan Pembayaran di Lokasi</p>
            <h3 id="admin-record-modal-title" className="text-xl font-extrabold text-slate-900 mb-1 pr-10">
              Catat Pembayaran Peserta
            </h3>
            <p className="text-xs text-slate-600 mb-5">
              Instansi: <strong className="text-slate-900">{recordModalBooking.schoolName}</strong> ({recordModalBooking.bookingCode})
            </p>

            <form onSubmit={handleRecordLokasiSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="adm-lok-students" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Jumlah Siswa Hadir *
                  </label>
                  <input
                    id="adm-lok-students"
                    type="number"
                    min="1"
                    required
                    value={recordActualStudents}
                    onChange={(e) => setRecordActualStudents(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm font-bold text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                  <span className="text-xs text-slate-600 mt-0.5 block">
                    Tarif: Rp {Number(recordModalBooking.actualPricePerStudent || recordModalBooking.packagePrice || 35000).toLocaleString('id-ID')} / anak
                  </span>
                </div>

                <div>
                  <label htmlFor="adm-lok-teachers" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Guru / Pendamping (Gratis)
                  </label>
                  <input
                    id="adm-lok-teachers"
                    type="number"
                    min="0"
                    value={recordActualTeachers}
                    onChange={(e) => setRecordActualTeachers(e.target.value)}
                    className="w-full min-h-[44px] bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm font-bold text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                  <span className="text-xs text-emerald-700 font-bold mt-0.5 block">Gratis (Rp 0)</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-xs font-bold text-emerald-900 uppercase block">
                  Total Biaya yang Diterima di Lokasi:
                </span>
                <span className="text-2xl font-extrabold text-emerald-700 font-mono">
                  Rp {Number((parseInt(recordActualStudents, 10) || 0) * Number(recordModalBooking.actualPricePerStudent || recordModalBooking.packagePrice || 35000)).toLocaleString('id-ID')}
                </span>
                <span className="text-xs text-emerald-800 block mt-0.5">
                  ({parseInt(recordActualStudents, 10) || 0} siswa × Rp {Number(recordModalBooking.actualPricePerStudent || recordModalBooking.packagePrice || 35000).toLocaleString('id-ID')}, guru gratis)
                </span>
              </div>

              <div>
                <label htmlFor="adm-lok-method" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Metode Pembayaran *
                </label>
                <select
                  id="adm-lok-method"
                  value={recordPaymentMethod}
                  onChange={(e) => setRecordPaymentMethod(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs font-bold text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <option value="Tunai">Tunai (Cash di Lokasi)</option>
                  <option value="QRIS">QRIS BLU Polinela</option>
                  <option value="Transfer BNI">Transfer Bank BNI Langsung</option>
                  <option value="EDC / Debit">Mesin EDC / Debit</option>
                </select>
              </div>

              <div>
                <label htmlFor="adm-lok-notes" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                  Catatan Transaksi (Opsional)
                </label>
                <input
                  id="adm-lok-notes"
                  type="text"
                  placeholder="Catatan kwitansi atau nama penyetor di lokasi"
                  value={recordNotes}
                  onChange={(e) => setRecordNotes(e.target.value)}
                  className="w-full min-h-[44px] bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRecordModalBooking(null)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={recordingLokasi}
                  className="min-h-[40px] px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  {recordingLokasi ? 'Menyimpan...' : 'Simpan Transaksi (LUNAS)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INVOICE MODAL */}
      <InvoiceModal
        isOpen={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        invoiceData={invoiceModalData}
        type={invoiceModalType}
      />

    </div>
  );
};

export default AdminDashboard;
