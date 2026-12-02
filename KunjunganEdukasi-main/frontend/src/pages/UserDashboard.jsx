import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { motion } from 'framer-motion';
import InvoiceModal from '../components/InvoiceModal';

import { 
  Calendar, 
  Clock, 
  Users, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  CreditCard, 
  Download, 
  ChevronRight, 
  Plus, 
  RefreshCw, 
  User, 
  Building2, 
  Phone, 
  Mail, 
  Printer, 
  X,
  Info,
  ShieldCheck,
  Settings
} from 'lucide-react';

const UserDashboard = () => {
  const { user, logout, switchAccount, isAdmin } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [printModalBooking, setPrintModalBooking] = useState(null);

  // Invoice Modal states
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceModalData, setInvoiceModalData] = useState(null);
  const [invoiceModalType, setInvoiceModalType] = useState('registrasi');

  const navigate = useNavigate();

  const fetchMyBookings = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:5000/api/bookings/my');
      setBookings(response.data || []);
    } catch (err) {
      console.error('Failed to fetch user bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyBookings();
  }, []);

  const handleOpenInvoice = async (bookingId, type) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/keuangan/invoice/${bookingId}/${type}`);
      setInvoiceModalData(res.data);
      setInvoiceModalType(type);
      setInvoiceModalOpen(true);
    } catch (err) {
      alert('Gagal mengambil data invoice: ' + (err.response?.data?.message || err.message));
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING_REVIEW':
        return (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-amber-50 border border-amber-200 text-amber-800">
            <Clock className="w-3.5 h-3.5 animate-spin" />
            Menunggu Persetujuan Admin
          </span>
        );
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-blue-100 border border-blue-200 text-blue-900">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Booking Disetujui — Bayar Registrasi
          </span>
        );
      case 'PAYMENT_SUBMITTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-purple-50 border border-purple-200 text-purple-800">
            <CreditCard className="w-3.5 h-3.5" />
            Bukti Registrasi Sedang Diperiksa
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-emerald-100 border border-emerald-200 text-emerald-900">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            Booking Dikonfirmasi (Siap Hadir)
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-emerald-700 text-white shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Kunjungan Selesai & Lunas
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-rose-50 border border-rose-200 text-rose-800">
            <AlertCircle className="w-3.5 h-3.5" />
            Booking Tidak Disetujui
          </span>
        );
      case 'REVISION_REQUESTED':
        return (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black bg-orange-50 border border-orange-200 text-orange-800">
            <AlertCircle className="w-3.5 h-3.5" />
            Perlu Perbaikan Data
          </span>
        );
      default:
        return (
          <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-slate-100 text-slate-700 border border-slate-200">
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
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-28 pb-20 font-sans selection:bg-blue-600 selection:text-white">
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Profile Summary */}
        <div className="mb-10 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5 text-center md:text-left">
            <div className="w-16 h-16 rounded-2xl bg-blue-700 text-white font-black text-2xl flex items-center justify-center shadow-md shrink-0">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <div className="flex items-center justify-center md:justify-start gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{user?.name}</h1>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-800 bg-blue-50 border border-blue-200 px-3 py-0.5 rounded-full">
                  Pemesan
                </span>
              </div>
              <p className="text-slate-600 text-xs sm:text-sm mt-1 flex items-center justify-center md:justify-start gap-4">
                <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-slate-400" /> {user?.email}</span>
                <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" /> {user?.phone || '-'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                onClick={() => navigate('/admin')}
                className="px-5 py-3 bg-slate-800 hover:bg-slate-900 text-white font-extrabold rounded-full text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Settings className="w-4 h-4" />
                <span>Panel Admin</span>
              </button>
            )}

            {(user?.role === 'keuangan' || user?.role === 'pimpinan') && (
              <button
                onClick={() => navigate('/keuangan')}
                className="px-5 py-3 bg-blue-800 hover:bg-blue-900 text-white font-extrabold rounded-full text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer shadow-md"
              >
                <ShieldCheck className="w-4 h-4 text-cyan-300" />
                <span>Dashboard Keuangan</span>
              </button>
            )}

            <Link
              to="/staff/login"
              className="px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-full text-xs sm:text-sm transition-all flex items-center gap-2 cursor-pointer shadow-sm border border-slate-700"
              title="Akses Portal Staff Polinela"
            >
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Portal Staff</span>
            </Link>

            <button
              onClick={() => navigate('/booking')}
              className="px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white font-extrabold rounded-full text-xs sm:text-sm shadow-md shadow-blue-600/20 hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Booking Baru</span>
            </button>
          </div>
        </div>

        {/* Section Title */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Daftar Booking Saya</h2>
            <p className="text-slate-600 text-xs sm:text-sm font-normal mt-0.5">
              Pantau status persetujuan, tagihan registrasi awal, dan pembayaran lokasi Anda.
            </p>
          </div>
          <button
            onClick={fetchMyBookings}
            className="p-2.5 bg-white hover:bg-slate-100 rounded-xl text-slate-700 transition-colors border border-slate-200 cursor-pointer shadow-sm"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Booking Cards List */}
        {loading ? (
          <div className="py-20 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
            <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-blue-700 mx-auto mb-4"></div>
            <p className="text-slate-600 text-sm">Memuat daftar booking Anda...</p>
          </div>
        ) : bookings.length === 0 ? (
          <div className="py-16 px-6 text-center bg-white rounded-3xl border border-slate-200 shadow-xl max-w-xl mx-auto">
            <FileText className="w-16 h-16 text-slate-400 mx-auto mb-4" />
            <h3 className="text-xl font-extrabold text-slate-900 mb-2">Belum ada booking</h3>
            <p className="text-slate-600 text-sm mb-6 font-normal">
              Anda belum membuat reservasi Paket Kunjungan Edukasi Polinela.
            </p>
            <button
              onClick={() => navigate('/booking')}
              className="px-8 py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-extrabold rounded-full text-sm shadow-md hover:scale-105 transition-all inline-flex items-center gap-2 cursor-pointer"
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
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xl relative overflow-hidden"
                >
                  {/* Top Bar Card */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-xs uppercase tracking-wider font-mono text-blue-700 bg-blue-50 px-3 py-1 rounded-lg font-bold border border-blue-200">
                          {booking.bookingCode}
                        </span>
                        <span className="text-xs text-slate-500 font-normal">
                          Dibuat: {new Date(booking.createdAt).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                        {booking.schoolName}
                      </h3>
                    </div>

                    <div>
                      {getStatusBadge(booking.status)}
                    </div>
                  </div>

                  {/* Booking Status Timeline Progress */}
                  <div className="py-6 border-b border-slate-200">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
                      Progress Alur Pemesanan & Pembayaran:
                    </p>
                    <div className="grid grid-cols-4 gap-2 text-center text-xs">
                      
                      <div className={`p-2.5 rounded-xl border ${currentStep >= 1 ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                        <div className="font-extrabold mb-0.5">1. Review Admin</div>
                        <span className="text-[10px] block opacity-80">Pemeriksaan Jadwal</span>
                      </div>

                      <div className={`p-2.5 rounded-xl border ${currentStep >= 2 ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                        <div className="font-extrabold mb-0.5">2. Registrasi Awal</div>
                        <span className="text-[10px] block opacity-80">Transfer Rp 100.000</span>
                      </div>

                      <div className={`p-2.5 rounded-xl border ${isRegVerified ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-bold' : isRegSubmitted ? 'bg-purple-50 border-purple-200 text-purple-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                        <div className="font-extrabold mb-0.5">3. Verifikasi Keuangan</div>
                        <span className="text-[10px] block opacity-80">{isRegVerified ? 'Terverifikasi ✓' : 'Cek Bukti Bank'}</span>
                      </div>

                      <div className={`p-2.5 rounded-xl border ${isLokasiPaid ? 'bg-emerald-100 border-emerald-300 text-emerald-950 font-black' : currentStep >= 4 ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-slate-50 border-slate-200 text-slate-400'}`}>
                        <div className="font-extrabold mb-0.5">4. Hari Kunjungan</div>
                        <span className="text-[10px] block opacity-80">{isLokasiPaid ? 'Lunas di Lokasi ✓' : 'Bayar Siswa Hadir'}</span>
                      </div>

                    </div>
                  </div>

                  {/* Dual Payment Stage Cards */}
                  <div className="py-6 border-b border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    {/* TAHAP 1: REGISTRASI AWAL */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                        <span className="text-[11px] uppercase font-black text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full">
                          Tahap 1: Registrasi Awal
                        </span>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          isRegVerified ? 'bg-emerald-100 text-emerald-800' :
                          isRegSubmitted ? 'bg-purple-100 text-purple-800' :
                          isRegRejected ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {isRegVerified ? 'Terverifikasi' : isRegSubmitted ? 'Menunggu Cek' : isRegRejected ? 'Ditolak' : 'Belum Bayar'}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div>
                          <span className="text-[11px] text-slate-500 block">Nominal Registrasi:</span>
                          <span className="text-xl font-black text-blue-800 font-mono">Rp 100.000</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenInvoice(booking.id, 'registrasi')}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer shadow-sm"
                          >
                            <Printer className="w-3.5 h-3.5 text-blue-700" />
                            <span>Invoice 1</span>
                          </button>

                          {(booking.status === 'APPROVED' || isRegRejected) && !isRegVerified && (
                            <button
                              onClick={() => navigate(`/booking/${booking.id}/payment`)}
                              className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-black shadow-sm flex items-center gap-1 cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>{isRegRejected ? 'Upload Ulang' : 'Bayar'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {(booking.registrationNotes || booking.registrationRejectionReason) && isRegRejected && (
                        <p className="mt-2 text-[11px] text-rose-700 bg-rose-50 p-2 rounded-lg border border-rose-200">
                          Catatan: {booking.registrationNotes || booking.registrationRejectionReason}
                        </p>
                      )}
                    </div>

                    {/* TAHAP 2: PEMBAYARAN LOKASI */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                        <span className="text-[11px] uppercase font-black text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                          Tahap 2: Pembayaran Peserta (Lokasi)
                        </span>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          isLokasiPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {isLokasiPaid ? 'Lunas' : 'Belum Lunas'}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div>
                          <span className="text-[11px] text-slate-500 block">
                            {isLokasiPaid ? `Siswa Aktual (${booking.actualStudentCount} anak):` : 'Estimasi Peserta Hadir:'}
                          </span>
                          <span className="text-xl font-black text-emerald-700 font-mono">
                            Rp {Number(booking.locationPaymentTotal || booking.totalEstimatedCost || 0).toLocaleString('id-ID')}
                          </span>
                        </div>

                        {isLokasiPaid ? (
                          <button
                            onClick={() => handleOpenInvoice(booking.id, 'lokasi')}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-black shadow-sm flex items-center gap-1 cursor-pointer transition-all hover:scale-105"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Invoice 2 (Lokasi)</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500 italic max-w-[150px] text-right">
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
                        <Calendar className="w-4 h-4 text-blue-700" />
                        {booking.visitDate} ({booking.visitTimeSlot})
                      </p>
                    </div>

                    <div>
                      <span className="text-slate-500 block mb-1">Jumlah Peserta Terdaftar:</span>
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-600" />
                        {booking.studentCount} Siswa ({booking.teacherCount || 0} Pendamping Gratis)
                      </p>
                    </div>

                    <div>
                      <span className="text-slate-500 block mb-1">Paket Kunjungan:</span>
                      <p className="font-black text-blue-700 text-sm">
                        {booking.packageName || 'Paket Edukasi Polinela'}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="pt-4 flex flex-wrap items-center justify-between gap-4">
                    <button
                      onClick={() => setSelectedBooking(booking)}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-colors flex items-center gap-1.5 border border-slate-200 cursor-pointer"
                    >
                      <Info className="w-4 h-4 text-blue-700" />
                      <span>Rincian Lengkap Booking</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {booking.status === 'CONFIRMED' && (
                        <button
                          onClick={() => setPrintModalBooking(booking)}
                          className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-black rounded-xl text-xs shadow-md shadow-blue-600/20 hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Cetak Tiket Kunjungan</span>
                        </button>
                      )}
                    </div>
                  </div>

                </motion.div>
              );
            })}
          </div>
        )}

      </div>

      {/* MODAL 1: RINCIAN BOOKING DETAIL */}
      {selectedBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 max-w-2xl w-full text-slate-900 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedBooking(null)}
              className="absolute top-6 right-6 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs uppercase tracking-wider font-mono text-blue-700 bg-blue-50 px-3 py-1 rounded-lg font-bold border border-blue-200">
                {selectedBooking.bookingCode}
              </span>
              {getStatusBadge(selectedBooking.status)}
            </div>

            <h3 className="text-2xl font-extrabold text-slate-900 mb-6">Detail Permintaan Booking</h3>

            <div className="space-y-6 text-xs sm:text-sm">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <p className="font-extrabold text-blue-800 uppercase tracking-wider text-[11px] mb-2">1. Data Pemesan & Sekolah</p>
                <div className="grid grid-cols-2 gap-3 text-slate-700">
                  <p><strong className="text-slate-900">Pemesan:</strong> {selectedBooking.visitorName} ({selectedBooking.picPosition})</p>
                  <p><strong className="text-slate-900">Sekolah/Instansi:</strong> {selectedBooking.schoolName}</p>
                  <p><strong className="text-slate-900">Jenjang:</strong> {selectedBooking.educationLevel}</p>
                  <p><strong className="text-slate-900">Kota/Prov:</strong> {selectedBooking.city}, {selectedBooking.province}</p>
                  <p><strong className="text-slate-900">Alamat:</strong> {selectedBooking.schoolAddress || '-'}</p>
                  <p><strong className="text-slate-900">No Telepon/WA:</strong> {selectedBooking.phone}</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <p className="font-extrabold text-blue-800 uppercase tracking-wider text-[11px] mb-2">2. Data Kunjungan & Biaya</p>
                <div className="grid grid-cols-2 gap-3 text-slate-700">
                  <p><strong className="text-slate-900">Tanggal Kunjungan:</strong> {selectedBooking.visitDate}</p>
                  <p><strong className="text-slate-900">Waktu:</strong> {selectedBooking.visitTimeSlot}</p>
                  <p><strong className="text-slate-900">Jumlah Siswa:</strong> {selectedBooking.studentCount} anak</p>
                  <p><strong className="text-slate-900">Guru/Pendamping:</strong> {selectedBooking.teacherCount} orang (GRATIS)</p>
                  <p><strong className="text-slate-900">Registrasi Awal:</strong> <span className="font-mono font-bold text-blue-700">Rp 100.000</span></p>
                  <p><strong className="text-slate-900">Pembayaran Peserta:</strong> Dibayar di lokasi saat hari H</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <p className="font-extrabold text-blue-800 uppercase tracking-wider text-[11px] mb-2">3. Pilihan Aktivitas</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedBooking.selectedActivities ? (
                    (typeof selectedBooking.selectedActivities === 'string'
                      ? JSON.parse(selectedBooking.selectedActivities || '[]')
                      : selectedBooking.selectedActivities
                    ).map((act, i) => (
                      <span key={i} className="px-3 py-1 bg-blue-100 border border-blue-200 text-blue-900 rounded-full font-bold text-xs">
                        ✓ {act}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400 font-normal">Belum memilih aktivitas</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={() => setSelectedBooking(null)}
                className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: PRINTABLE BOOKING PASS CONFIRMATION TICKET */}
      {printModalBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print:bg-white print:text-black">
          <div className="bg-white border-2 border-blue-600 rounded-3xl p-8 max-w-xl w-full text-slate-900 shadow-2xl relative print:border-none print:shadow-none">
            
            <button
              onClick={() => setPrintModalBooking(null)}
              className="absolute top-6 right-6 p-2 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 print:hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center pb-6 border-b border-dashed border-slate-300 mb-6">
              <span className="text-xs font-extrabold uppercase tracking-widest text-blue-900 bg-blue-100 px-3 py-1 rounded-full border border-blue-200">
                BUKTI KONFIRMASI KUNJUNGAN RESMI
              </span>
              <h2 className="text-2xl font-black text-slate-900 mt-3">Politeknik Negeri Lampung</h2>
              <p className="text-xs text-slate-600 mt-0.5">Unit Pengelola Bisnis (UPB) BLU Polinela</p>
            </div>

            <div className="space-y-4 text-xs sm:text-sm mb-6">
              <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-500 block mb-1 font-bold text-xs">KODE BOOKING:</span>
                  <span className="font-mono font-black text-blue-700 text-xl sm:text-2xl">{printModalBooking.bookingCode}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-500 block text-[11px]">NAMA PEMESAN / PIC:</span>
                  <span className="font-bold text-slate-900">{printModalBooking.visitorName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">SEKOLAH / INSTANSI:</span>
                  <span className="font-bold text-slate-900">{printModalBooking.schoolName}</span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-slate-500 block text-[11px]">TUJUAN:</span>
                  <span className="font-bold text-slate-900">Politeknik Negeri Lampung</span>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <span className="text-slate-500 block text-[11px]">ALAMAT:</span>
                  <span className="font-bold text-slate-900 text-xs">Jl. Soekarno Hatta No. 10, Rajabasa Raya, Bandar Lampung</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">TANGGAL KUNJUNGAN:</span>
                  <span className="font-bold text-blue-700">{printModalBooking.visitDate}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">WAKTU / JAM:</span>
                  <span className="font-bold text-slate-900">{printModalBooking.visitTimeSlot}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">JUMLAH PESERTA:</span>
                  <span className="font-bold text-slate-900">{printModalBooking.studentCount} Siswa (+{printModalBooking.teacherCount} Guru Gratis)</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[11px]">REGISTRASI AWAL:</span>
                  <span className="font-bold text-emerald-600">TERVERIFIKASI (Rp 100.000)</span>
                </div>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center text-emerald-900 text-xs font-extrabold">
                ✓ Tiket Kunjungan Sah & Resmi
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-200 print:hidden">
              <button
                onClick={() => setPrintModalBooking(null)}
                className="px-4 py-2 bg-slate-100 text-xs font-bold rounded-xl text-slate-700 hover:bg-slate-200"
              >
                Tutup
              </button>
              <button
                onClick={handlePrint}
                className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-2 hover:scale-105 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Download PDF</span>
              </button>
            </div>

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
