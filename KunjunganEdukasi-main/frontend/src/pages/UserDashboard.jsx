import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFeedback } from '../context/FeedbackContext';
import api from '../services/api';
import InvoiceModal from '../components/InvoiceModal';
import {
  Calendar,
  Clock,
  Users,
  FileText,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Plus,
  RefreshCw,
  Phone,
  Mail,
  Printer,
  X,
  Info,
  Pencil,
  Check,
  Building2,
  ChevronDown,
  ChevronUp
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

const BOOKING_GUIDE_STEPS = [
  {
    num: '01',
    title: 'Buat Booking',
    desc: 'Klik Buat Booking Baru, isi data sekolah, jadwal, minimal 20 siswa, dan pilih tepat 2 aktivitas aktif.'
  },
  {
    num: '02',
    title: 'Review Admin',
    desc: 'Tunggu admin meninjau jadwal. Jika ada catatan revisi, perbaiki data lalu kirim ulang.'
  },
  {
    num: '03',
    title: 'Bayar Registrasi Awal',
    desc: 'Setelah disetujui, transfer Rp 100.000 ke rekening BLU Polinela dan unggah bukti transfer.'
  },
  {
    num: '04',
    title: 'Verifikasi & Cetak Tiket',
    desc: 'Admin memverifikasi bukti bayar registrasi. Setelah terkonfirmasi, cetak Tiket Kunjungan dan Invoice 1.'
  },
  {
    num: '05',
    title: 'Hadir & Bayar di Lokasi',
    desc: 'Datang sesuai jadwal, bayar biaya siswa hadir aktual di lokasi (guru gratis), lalu unduh Invoice 2.'
  }
];

const getNextStepHint = (status) => {
  switch (status) {
    case 'PENDING_REVIEW':
      return 'Arahan berikutnya: Tunggu admin Polinela meninjau jadwal dan data rombongan Anda. Pembayaran registrasi akan terbuka otomatis setelah disetujui.';
    case 'APPROVED':
      return 'Arahan berikutnya: Booking telah disetujui. Klik tombol Bayar pada Tahap 1 untuk transfer registrasi awal Rp 100.000 dan unggah bukti transfer.';
    case 'PAYMENT_SUBMITTED':
      return 'Arahan berikutnya: Bukti transfer registrasi awal sedang diperiksa oleh Admin Polinela. Setelah terverifikasi, Anda dapat mencetak Tiket Kunjungan.';
    case 'CONFIRMED':
      return 'Arahan berikutnya: Klik Cetak Tiket Kunjungan dan bawa pada hari kunjungan. Pembayaran peserta dilakukan di lokasi sesuai jumlah siswa yang hadir (guru gratis).';
    case 'COMPLETED':
      return 'Kunjungan telah selesai dan lunas. Anda dapat mencetak Invoice 1 (Registrasi Awal) dan Invoice 2 (Pembayaran Lokasi) sebagai arsip.';
    default:
      return null;
  }
};

const UserDashboard = () => {
  const { user } = useAuth();
  const { showToast } = useFeedback();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [showGuide, setShowGuide] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [printModalBooking, setPrintModalBooking] = useState(null);

  // Revision Modal states
  const [editModalBooking, setEditModalBooking] = useState(null);
  const [activitiesList, setActivitiesList] = useState([]);
  const [editForm, setEditForm] = useState({
    schoolName: '',
    visitDate: '',
    visitTimeSlot: 'Pagi (08:30 - 11:30 WIB)',
    studentCount: 20,
    teacherCount: 0,
    selectedActivities: [],
    notes: ''
  });
  const [editError, setEditError] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);

  // Invoice Modal states
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalData, setInvoiceModalData] = useState(null);
  const [invoiceModalType, setInvoiceModalType] = useState('registrasi');

  const navigate = useNavigate();
  const todayStr = new Date().toISOString().slice(0, 10);

  const fetchMyBookings = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const response = await api.get('/api/bookings/my');
      setBookings(response.data || []);
    } catch (err) {
      console.error('Failed to fetch user bookings:', err);
      setFetchError('Gagal memuat daftar booking Anda. Periksa koneksi internet lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyBookings();
  }, [fetchMyBookings]);

  // Escape key closes open dashboard modals
  useEffect(() => {
    if (!selectedBooking && !printModalBooking && !editModalBooking) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (editModalBooking) setEditModalBooking(null);
        else if (printModalBooking) setPrintModalBooking(null);
        else if (selectedBooking) setSelectedBooking(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBooking, printModalBooking, editModalBooking]);

  const handleOpenInvoice = async (bookingId, type) => {
    try {
      const res = await api.get(`/api/keuangan/invoice/${bookingId}/${type}`);
      setInvoiceModalData(res.data);
      setInvoiceModalType(type);
      setInvoiceModalOpen(true);
    } catch (err) {
      showToast('Gagal mengambil data invoice: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const handleOpenRevisionModal = async (booking) => {
    setEditError('');
    setEditForm({
      schoolName: booking.schoolName || '',
      visitDate: booking.visitDate || '',
      visitTimeSlot: booking.visitTimeSlot || 'Pagi (08:30 - 11:30 WIB)',
      studentCount: booking.studentCount || 20,
      teacherCount: booking.teacherCount || 0,
      selectedActivities: parseActivities(booking.selectedActivities),
      notes: booking.notes || ''
    });
    setEditModalBooking(booking);

    if (activitiesList.length === 0) {
      try {
        const res = await api.get('/api/activities');
        setActivitiesList(res.data || []);
      } catch {
        setEditError('Gagal memuat daftar aktivitas. Coba tutup dan buka kembali.');
      }
    }
  };

  const handleEditActivityToggle = (act) => {
    if (act.isAvailable === false || act.isActive === false) return;
    const current = [...editForm.selectedActivities];
    if (current.includes(act.name)) {
      setEditForm({ ...editForm, selectedActivities: current.filter(a => a !== act.name) });
      setEditError('');
    } else {
      if (current.length >= 2) {
        setEditError('Pilih tepat 2 aktivitas. Batalkan salah satu pilihan terlebih dahulu.');
        return;
      }
      setEditForm({ ...editForm, selectedActivities: [...current, act.name] });
      setEditError('');
    }
  };

  const handleSubmitRevision = async (e) => {
    e.preventDefault();
    if (!editModalBooking) return;
    setEditError('');

    const sCount = parseInt(editForm.studentCount, 10) || 0;
    const tCount = parseInt(editForm.teacherCount, 10) || 0;

    if (!editForm.schoolName.trim() || !editForm.visitDate) {
      setEditError('Nama sekolah dan tanggal kunjungan wajib diisi.');
      return;
    }
    if (sCount < 20) {
      setEditError('Jumlah siswa minimal adalah 20 anak.');
      return;
    }
    if (tCount < 0) {
      setEditError('Jumlah guru/pendamping tidak boleh negatif.');
      return;
    }
    if (editForm.selectedActivities.length !== 2) {
      setEditError('Anda wajib memilih tepat 2 aktivitas kunjungan.');
      return;
    }

    setEditSubmitting(true);
    try {
      await api.put(`/api/bookings/${editModalBooking.id}`, {
        schoolName: editForm.schoolName.trim(),
        visitDate: editForm.visitDate,
        visitTimeSlot: editForm.visitTimeSlot,
        studentCount: sCount,
        teacherCount: tCount,
        selectedActivities: editForm.selectedActivities,
        notes: editForm.notes.trim()
      });
      showToast('Perbaikan data booking berhasil dikirim ulang ke admin.', 'success');
      setEditModalBooking(null);
      fetchMyBookings();
    } catch (err) {
      setEditError(err.response?.data?.message || 'Gagal menyimpan perbaikan data booking.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING_REVIEW':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 border border-amber-200 text-amber-800">
            <Clock className="w-3.5 h-3.5" />
            Menunggu Persetujuan Admin
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 border border-blue-200 text-blue-900">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Disetujui: Bayar Registrasi
          </span>
        );
      case 'PAYMENT_SUBMITTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 border border-blue-200 text-blue-800">
            <CreditCard className="w-3.5 h-3.5" />
            Bukti Registrasi Diperiksa
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 border border-emerald-200 text-emerald-900">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            Booking Dikonfirmasi (Siap Hadir)
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-700 text-white">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Kunjungan Selesai & Lunas
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 border border-rose-200 text-rose-800">
            <AlertCircle className="w-3.5 h-3.5" />
            Booking Tidak Disetujui
          </span>
        );
      case 'REVISION_REQUESTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 border border-amber-300 text-amber-900">
            <AlertCircle className="w-3.5 h-3.5" />
            Perlu Perbaikan Data
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
            {status}
          </span>
        );
    }
  };

  const getStatusStepIndex = (status) => {
    switch (status) {
      case 'PENDING_REVIEW': return 1;
      case 'REVISION_REQUESTED': return 1;
      case 'APPROVED': return 2;
      case 'PAYMENT_SUBMITTED': return 3;
      case 'CONFIRMED': return 4;
      case 'COMPLETED': return 5;
      default: return 1;
    }
  };

  const handlePrint = () => {
    const prevTitle = document.title;
    const safeCode = String(printModalBooking?.bookingCode || 'Polinela').replace(/[^a-zA-Z0-9-_]/g, '-');
    document.title = `Tiket-Kunjungan-${safeCode}`;

    const restoreTitle = () => {
      document.title = prevTitle;
      window.removeEventListener('afterprint', restoreTitle);
    };
    window.addEventListener('afterprint', restoreTitle);

    window.print();
    setTimeout(restoreTitle, 1500);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-28 pb-20 font-sans selection:bg-blue-600 selection:text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header Profile Summary */}
        <div className="mb-8 p-6 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
            <div className="w-14 h-14 rounded-xl bg-blue-700 text-white font-extrabold text-xl flex items-center justify-center shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{user?.name}</h1>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-800 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                  Pengunjung
                </span>
              </div>
              <p className="text-slate-600 text-xs sm:text-sm mt-1 flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
                <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {user?.email}</span>
                <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {user?.phone || '-'}</span>
                {user?.institutionName && (
                  <span className="flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5 text-slate-400" /> {user.institutionName}</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/booking')}
              className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Booking Baru</span>
            </button>
          </div>
        </div>

        {/* Panduan Alur Booking Kunjungan */}
        <section aria-labelledby="booking-guide-heading" className="mb-8 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-100">
            <div>
              <h2 id="booking-guide-heading" className="text-sm sm:text-base font-extrabold text-slate-900">
                Panduan Alur Booking Kunjungan Edukasi
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Ikuti 5 tahapan berikut mulai dari pengajuan booking hingga kunjungan selesai.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide((prev) => !prev)}
              aria-expanded={showGuide}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
            >
              <span>{showGuide ? 'Sembunyikan' : 'Tampilkan'}</span>
              {showGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {showGuide && (
            <ol className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {BOOKING_GUIDE_STEPS.map((item) => (
                <li
                  key={item.num}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-1.5"
                >
                  <span className="text-xs font-mono font-extrabold text-blue-700">{item.num}</span>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Section Title */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">Daftar Booking Saya</h2>
            <p className="text-slate-600 text-xs sm:text-sm font-normal mt-0.5">
              Pantau status persetujuan, tagihan registrasi awal, dan pembayaran lokasi Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchMyBookings}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-white hover:bg-slate-100 rounded-xl text-slate-700 transition-colors border border-slate-200 cursor-pointer"
            title="Muat Ulang Data"
            aria-label="Muat ulang daftar booking"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Booking Cards List */}
        {loading ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-slate-200">
            <div className="animate-spin rounded-full h-10 w-10 border-t-4 border-b-4 border-blue-700 mx-auto mb-3"></div>
            <p className="text-slate-600 text-sm">Memuat daftar booking Anda...</p>
          </div>
        ) : fetchError ? (
          <div className="py-12 px-6 text-center bg-white rounded-2xl border border-rose-200 max-w-xl mx-auto">
            <AlertCircle className="w-12 h-12 text-rose-600 mx-auto mb-3" />
            <h3 className="text-lg font-extrabold text-slate-900 mb-1.5">Gagal Memuat Booking</h3>
            <p className="text-slate-600 text-sm mb-5">{fetchError}</p>
            <button
              type="button"
              onClick={fetchMyBookings}
              className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Coba Lagi</span>
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-14 px-6 text-center bg-white rounded-2xl border border-slate-200 max-w-xl mx-auto">
            <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-extrabold text-slate-900 mb-1.5">Belum Ada Booking</h3>
            <p className="text-slate-600 text-sm mb-6 font-normal">
              Anda belum membuat reservasi Paket Kunjungan Edukasi Polinela.
            </p>
            <button
              type="button"
              onClick={() => navigate('/booking')}
              className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-sm transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Booking Pertama</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => {
              const currentStep = getStatusStepIndex(booking.status);
              const isRegVerified = booking.registrationPaymentStatus === 'VERIFIED';
              const isRegSubmitted = booking.registrationPaymentStatus === 'SUBMITTED';
              const isRegRejected = booking.registrationPaymentStatus === 'REJECTED';
              const isLokasiPaid = booking.locationPaymentStatus === 'PAID';

              return (
                <article
                  key={booking.id}
                  className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm"
                >
                  {/* Top Bar Card */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5 mb-1">
                        <span className="text-xs uppercase tracking-wider font-mono text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg font-bold border border-blue-200">
                          {booking.bookingCode}
                        </span>
                        <span className="text-xs text-slate-500 font-normal">
                          Dibuat: {new Date(booking.createdAt).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                        {booking.schoolName}
                      </h3>
                    </div>

                    <div>
                      {getStatusBadge(booking.status)}
                    </div>
                  </div>

                  {/* Admin Feedback Banners (REJECTED / REVISION_REQUESTED) */}
                  {booking.status === 'REVISION_REQUESTED' && (
                    <div className="mt-5 p-4 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="text-xs sm:text-sm text-amber-950">
                        <p className="font-bold flex items-center gap-1.5 mb-1">
                          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                          Admin Meminta Perbaikan Data Booking
                        </p>
                        <p className="text-amber-900">
                          {booking.revisionNote || booking.adminNotes || 'Mohon periksa dan perbaiki data kunjungan Anda.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenRevisionModal(booking)}
                        className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Perbaiki Data Booking</span>
                      </button>
                    </div>
                  )}

                  {booking.status === 'REJECTED' && (
                    <div className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-900">
                      <p className="font-bold flex items-center gap-1.5 mb-1">
                        <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                        Alasan Penolakan dari Admin
                      </p>
                      <p>{booking.rejectionReason || booking.adminNotes || 'Permintaan booking tidak dapat disetujui pada jadwal tersebut.'}</p>
                    </div>
                  )}

                  {/* Booking Status Timeline Progress */}
                  <div className="py-5 border-b border-slate-200">
                    {getNextStepHint(booking.status) && (
                      <div className="mb-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-start gap-2">
                        <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                        <span>{getNextStepHint(booking.status)}</span>
                      </div>
                    )}
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                      Progress Alur Pemesanan & Pembayaran:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                      <div className={`p-2.5 rounded-xl border ${currentStep >= 1 ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                        <div className="font-bold mb-0.5">1. Review Admin</div>
                        <span className="text-xs block opacity-85">Pemeriksaan Jadwal</span>
                      </div>

                      <div className={`p-2.5 rounded-xl border ${currentStep >= 2 ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                        <div className="font-bold mb-0.5">2. Registrasi Awal</div>
                        <span className="text-xs block opacity-85">Transfer Rp 100.000</span>
                      </div>

                      <div className={`p-2.5 rounded-xl border ${isRegVerified ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold' : isRegSubmitted ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                        <div className="font-bold mb-0.5">3. Verifikasi Admin</div>
                        <span className="text-xs block opacity-85">{isRegVerified ? 'Terverifikasi ✓' : 'Cek Bukti Transfer'}</span>
                      </div>

                      <div className={`p-2.5 rounded-xl border ${isLokasiPaid ? 'bg-emerald-100 border-emerald-300 text-emerald-950 font-bold' : currentStep >= 4 ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                        <div className="font-bold mb-0.5">4. Hari Kunjungan</div>
                        <span className="text-xs block opacity-85">{isLokasiPaid ? 'Lunas di Lokasi ✓' : 'Bayar Siswa Hadir'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Dual Payment Stage Cards */}
                  <div className="py-5 border-b border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">

                    {/* TAHAP 1: REGISTRASI AWAL */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <span className="text-xs uppercase font-bold text-blue-800 bg-blue-100 px-2.5 py-0.5 rounded-full">
                          Tahap 1: Registrasi Awal
                        </span>
                        <span className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full ${
                          isRegVerified ? 'bg-emerald-100 text-emerald-800' :
                          isRegSubmitted ? 'bg-blue-100 text-blue-800' :
                          isRegRejected ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {isRegVerified ? 'Terverifikasi' : isRegSubmitted ? 'Menunggu Cek' : isRegRejected ? 'Ditolak' : 'Belum Bayar'}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-xs text-slate-500 block">Nominal Registrasi:</span>
                          <span className="text-xl font-extrabold text-blue-800 font-mono">Rp 100.000</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenInvoice(booking.id, 'registrasi')}
                            className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-blue-700" />
                            <span>Invoice 1</span>
                          </button>

                          {(booking.status === 'APPROVED' || isRegRejected) && !isRegVerified && (
                            <button
                              type="button"
                              onClick={() => navigate(`/booking/${booking.id}/payment`)}
                              className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>{isRegRejected ? 'Upload Ulang' : 'Bayar'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {(booking.registrationNotes || booking.registrationRejectionReason) && isRegRejected && (
                        <p className="mt-2.5 text-xs text-rose-800 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
                          Catatan: {booking.registrationNotes || booking.registrationRejectionReason}
                        </p>
                      )}
                    </div>

                    {/* TAHAP 2: PEMBAYARAN LOKASI */}
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                        <span className="text-xs uppercase font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                          Tahap 2: Pembayaran Lokasi
                        </span>
                        <span className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full ${
                          isLokasiPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {isLokasiPaid ? 'Lunas' : 'Belum Lunas'}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-xs text-slate-500 block">
                            {isLokasiPaid ? `Siswa Aktual (${booking.actualStudentCount} anak):` : 'Estimasi Peserta Hadir:'}
                          </span>
                          <span className="text-xl font-extrabold text-emerald-700 font-mono">
                            Rp {Number(booking.locationPaymentTotal || booking.totalEstimatedCost || 0).toLocaleString('id-ID')}
                          </span>
                        </div>

                        {isLokasiPaid ? (
                          <button
                            type="button"
                            onClick={() => handleOpenInvoice(booking.id, 'lokasi')}
                            className="px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Invoice 2 (Lokasi)</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500 max-w-[180px] sm:text-right">
                            Dibayar di lokasi saat hari kunjungan (Guru gratis)
                          </span>
                        )}
                      </div>
                    </div>

                  </div>

                  {/* Detail Summary Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-b border-slate-200 text-xs sm:text-sm">
                    <div>
                      <span className="text-slate-500 block mb-1">Tanggal & Waktu Kunjungan:</span>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-blue-700 shrink-0" />
                        <span>{booking.visitDate} ({booking.visitTimeSlot})</span>
                      </p>
                    </div>

                    <div>
                      <span className="text-slate-500 block mb-1">Jumlah Peserta Terdaftar:</span>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>{booking.studentCount} Siswa ({booking.teacherCount || 0} Pendamping Gratis)</span>
                      </p>
                    </div>

                    <div>
                      <span className="text-slate-500 block mb-1">Paket Kunjungan:</span>
                      <p className="font-extrabold text-blue-700 text-sm">
                        {booking.packageName || 'PAKET EDUKASI'}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedBooking(booking)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-colors flex items-center gap-1.5 border border-slate-200 cursor-pointer"
                    >
                      <Info className="w-4 h-4 text-blue-700" />
                      <span>Rincian Lengkap Booking</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {(booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') && (
                        <button
                          type="button"
                          onClick={() => setPrintModalBooking(booking)}
                          className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Cetak Tiket Kunjungan</span>
                        </button>
                      )}
                    </div>
                  </div>

                </article>
              );
            })}
          </div>
        )}

      </div>

      {/* MODAL 1: RINCIAN BOOKING DETAIL */}
      {selectedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-booking-title"
          data-lenis-prevent
          onClick={() => setSelectedBooking(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 max-w-2xl w-full text-slate-900 shadow-lg relative max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              onClick={() => setSelectedBooking(null)}
              aria-label="Tutup rincian booking"
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-wrap items-center gap-2 mb-2 pr-12">
              <span className="text-xs uppercase tracking-wider font-mono text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg font-bold border border-blue-200">
                {selectedBooking.bookingCode}
              </span>
              {getStatusBadge(selectedBooking.status)}
            </div>

            <h3 id="detail-booking-title" className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-5">
              Detail Permintaan Booking
            </h3>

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
                <p className="font-bold text-blue-800 uppercase tracking-wider text-xs mb-2">2. Data Kunjungan & Biaya</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-700">
                  <p><strong className="text-slate-900">Tanggal Kunjungan:</strong> {selectedBooking.visitDate}</p>
                  <p><strong className="text-slate-900">Waktu:</strong> {selectedBooking.visitTimeSlot}</p>
                  <p><strong className="text-slate-900">Jumlah Siswa:</strong> {selectedBooking.studentCount} anak</p>
                  <p><strong className="text-slate-900">Guru/Pendamping:</strong> {selectedBooking.teacherCount} orang (Gratis)</p>
                  <p><strong className="text-slate-900">Registrasi Awal:</strong> <span className="font-mono font-bold text-blue-700">Rp 100.000</span></p>
                  <p><strong className="text-slate-900">Pembayaran Peserta:</strong> Dibayar di lokasi saat hari H</p>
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
                {selectedBooking.notes && (
                  <p className="mt-3 pt-3 border-t border-slate-200 text-slate-700 text-xs">
                    <strong className="text-slate-900">Catatan Khusus:</strong> {selectedBooking.notes}
                  </p>
                )}
              </div>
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

      {/* MODAL 2: PRINTABLE BOOKING PASS CONFIRMATION TICKET */}
      {printModalBooking && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-modal-title"
          data-lenis-prevent
          onClick={() => setPrintModalBooking(null)}
          className="print-modal-root fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="print-modal-card bg-white border-2 border-blue-700 rounded-2xl p-6 sm:p-8 print:p-6 max-w-xl w-full text-slate-900 shadow-lg relative max-h-[90vh] overflow-y-auto overscroll-contain print:border-2 print:border-blue-700 print:rounded-xl"
          >
            <button
              type="button"
              onClick={() => setPrintModalBooking(null)}
              aria-label="Tutup tiket kunjungan"
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 print:hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pb-5 border-b border-dashed border-slate-300 mb-5">
              <div className="flex items-center justify-center gap-3 mb-3">
                <img src="/logo-upb-sm.png" alt="Logo UPB Polinela" width="48" height="48" className="h-12 w-auto object-contain" />
                <img src="/logo-blu-speed-sm.png" alt="Logo BLU Speed" width="70" height="48" className="h-12 w-auto object-contain" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-900 bg-blue-100 px-3 py-1 rounded-full border border-blue-200">
                Bukti Konfirmasi Kunjungan Resmi
              </span>
              <h2 id="ticket-modal-title" className="text-2xl font-extrabold text-slate-900 mt-3">
                Politeknik Negeri Lampung
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">Unit Pengelola Bisnis (UPB) BLU Polinela</p>
            </div>

            <div className="space-y-4 text-xs sm:text-sm mb-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <span className="text-slate-500 block mb-1 font-bold text-xs">KODE BOOKING:</span>
                <span className="font-mono font-extrabold text-blue-700 text-xl sm:text-2xl">
                  {printModalBooking.bookingCode}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3.5">
                <div>
                  <span className="text-slate-500 block text-xs">Nama Pemesan / PIC:</span>
                  <span className="font-bold text-slate-900">{printModalBooking.visitorName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Sekolah / Instansi:</span>
                  <span className="font-bold text-slate-900">{printModalBooking.schoolName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Tujuan:</span>
                  <span className="font-bold text-slate-900">Politeknik Negeri Lampung</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Alamat:</span>
                  <span className="font-bold text-slate-900 text-xs">Jl. Soekarno Hatta No. 10, Rajabasa Raya, Bandar Lampung</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Tanggal Kunjungan:</span>
                  <span className="font-bold text-blue-700">{printModalBooking.visitDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Waktu / Jam:</span>
                  <span className="font-bold text-slate-900">{printModalBooking.visitTimeSlot}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Jumlah Peserta:</span>
                  <span className="font-bold text-slate-900">{printModalBooking.studentCount} Siswa (+{printModalBooking.teacherCount} Guru Gratis)</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">Registrasi Awal:</span>
                  <span className="font-bold text-emerald-700">TERVERIFIKASI (Rp 100.000)</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center text-emerald-900 text-xs font-bold">
                ✓ Tiket Kunjungan Sah & Resmi
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-200 print:hidden">
              <button
                type="button"
                onClick={() => setPrintModalBooking(null)}
                className="px-4 py-2 bg-slate-100 text-xs font-bold rounded-xl text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Download PDF</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL 3: PERBAIKAN DATA BOOKING (REVISION_REQUESTED) */}
      {editModalBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revision-modal-title"
          data-lenis-prevent
          onClick={() => setEditModalBooking(null)}
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
        >
          <div
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 max-w-2xl w-full text-slate-900 shadow-lg relative max-h-[90vh] overflow-y-auto overscroll-contain"
          >
            <button
              type="button"
              onClick={() => setEditModalBooking(null)}
              aria-label="Tutup form perbaikan booking"
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-100 border border-amber-300 px-3 py-1 rounded-full">
              Perbaikan Data: {editModalBooking.bookingCode}
            </span>
            <h3 id="revision-modal-title" className="text-xl font-extrabold text-slate-900 mt-3 mb-2">
              Perbaiki Data Booking
            </h3>
            {editModalBooking.revisionNote && (
              <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Catatan Admin:</strong> {editModalBooking.revisionNote}
              </div>
            )}

            {editError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitRevision} className="space-y-4">
              <div>
                <label htmlFor="rev-school" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Sekolah / Instansi *
                </label>
                <input
                  id="rev-school"
                  type="text"
                  required
                  value={editForm.schoolName}
                  onChange={(e) => setEditForm({ ...editForm, schoolName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rev-date" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Tanggal Kunjungan *
                  </label>
                  <input
                    id="rev-date"
                    type="date"
                    required
                    min={todayStr}
                    value={editForm.visitDate}
                    onChange={(e) => setEditForm({ ...editForm, visitDate: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="rev-slot" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Sesi Waktu *
                  </label>
                  <select
                    id="rev-slot"
                    value={editForm.visitTimeSlot}
                    onChange={(e) => setEditForm({ ...editForm, visitTimeSlot: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  >
                    <option value="Pagi (08:30 - 11:30 WIB)">Pagi (08:30 - 11:30 WIB)</option>
                    <option value="Siang (13:00 - 15:30 WIB)">Siang (13:00 - 15:30 WIB)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rev-students" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Jumlah Siswa (Min. 20) *
                  </label>
                  <input
                    id="rev-students"
                    type="number"
                    min={20}
                    required
                    value={editForm.studentCount}
                    onChange={(e) => setEditForm({ ...editForm, studentCount: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
                <div>
                  <label htmlFor="rev-teachers" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Jumlah Guru / Pendamping (Gratis)
                  </label>
                  <input
                    id="rev-teachers"
                    type="number"
                    min={0}
                    value={editForm.teacherCount}
                    onChange={(e) => setEditForm({ ...editForm, teacherCount: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl py-2.5 px-3.5 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Pilih Aktivitas ({editForm.selectedActivities.length}/2) *
                  </span>
                  <span className={`text-xs font-bold ${editForm.selectedActivities.length === 2 ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {editForm.selectedActivities.length === 2 ? '✓ 2 Aktivitas Dipilih' : 'Wajib pilih 2 aktivitas'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activitiesList.map((act) => {
                    const isSelected = editForm.selectedActivities.includes(act.name);
                    const isUnavailable = act.isAvailable === false || act.isActive === false;
                    return (
                      <button
                        type="button"
                        key={act.id || act.name}
                        disabled={isUnavailable}
                        onClick={() => handleEditActivityToggle(act)}
                        className={`text-left px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                          isUnavailable
                            ? 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                            : isSelected
                              ? 'bg-blue-50 border-blue-600 text-blue-900 cursor-pointer'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-blue-400 cursor-pointer'
                        }`}
                      >
                        <span className="truncate">{act.name}</span>
                        {isSelected && <Check className="w-4 h-4 text-blue-700 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="rev-notes" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Catatan Tambahan
                </label>
                <textarea
                  id="rev-notes"
                  rows={2}
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
                ></textarea>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditModalBooking(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {editSubmitting ? 'Mengirim...' : 'Kirim Ulang ke Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Invoice Modal Component */}
      <InvoiceModal
        isOpen={invoiceModalOpen}
        onClose={() => setInvoiceModalOpen(false)}
        invoiceData={invoiceModalData}
        type={invoiceModalType}
      />

    </div>
  );
};

export default UserDashboard;
